import {
  clearPersistentMemory,
  computeRoundBankrollDelta,
  createBackupPayload,
  createEmptyPersistentMemory,
  DEFAULT_BANKROLL_CONFIG,
  incrementPersistentSessionCount,
  loadPersistentMemorySync,
  loadRoundsSync,
  parseBackupPayload,
  savePersistentMemory,
  saveRounds,
  updatePersistentMemoryWithRound,
} from './bacboDatabase';
import {
  buildPreSessionBacBoRounds,
  classifyBacBoPixelHsv,
  parseBacBoBatchSequence,
  processNativeBacBoDetection,
  scanBacBoBeadPlateCanvasData,
} from './bacboOcr';
import { validateAndBuildBacBoRound } from './bacboResultProcessor';
import { computeCalibratedProbabilities } from './learningEngine';
import { analyzePatterns } from './patternEngine';
import { computeBacBoStatistics } from './statisticsEngine';
import { BACBO_STRATEGIES, runStrategyEngine } from './strategyEngine';
import { analyzeStreaks } from './streakEngine';
import { analyzeTies, THEORETICAL_TIE_RATE_PCT } from './tieAnalyzer';
import {
  BacBoOutcome,
  BacBoRoundRecord,
  BacBoTestCaseResult,
  BacBoTestReport,
} from './types';

function makeRoundsFromSeq(
  seq: BacBoOutcome[],
  totals?: (number | null)[]
): BacBoRoundRecord[] {
  const list: BacBoRoundRecord[] = [];
  for (let i = 0; i < seq.length; i++) {
    const o = seq[i];
    const wt = totals && totals[i] !== undefined ? totals[i] : o === 'T' ? 7 : 8;
    const pTot = o === 'P' ? (wt ?? 8) : o === 'B' ? Math.max(2, (wt ?? 8) - 2) : (wt ?? 7);
    const bTot = o === 'B' ? (wt ?? 9) : o === 'P' ? Math.max(2, (wt ?? 8) - 2) : (wt ?? 7);
    const res = validateAndBuildBacBoRound(
      {
        outcome: o,
        playerTotal: pTot,
        bankerTotal: bTot,
        winningTotal: wt,
        source: 'manual',
        timestamp: new Date(Date.now() + i * 2000).toISOString(),
      },
      list
    );
    if (res.record) list.push(res.record);
  }
  return list;
}

export function runAllBacBoTests(): BacBoTestReport {
  const cases: BacBoTestCaseResult[] = [];

  // 1. Corridas (Streaks)
  try {
    const rounds = makeRoundsFromSeq(['B', 'B', 'B', 'P', 'P', 'P', 'P', 'T', 'T']);
    const streaks = analyzeStreaks(rounds);
    const ok =
      streaks.currentSide === 'T' &&
      streaks.currentLength === 2 &&
      streaks.bySide.B.maxHistoricalStreak === 3 &&
      streaks.bySide.P.maxHistoricalStreak === 4 &&
      streaks.bySide.B.byLength[1].endedCount === 1;
    cases.push({
      name: 'Corridas (Streaks)',
      passed: ok,
      details: ok
        ? 'Identificou corridas 3x Banker, 4x Player, 2x Tie e encerramento corretamente.'
        : 'Falha ao contabilizar corridas.',
    });
  } catch (e) {
    cases.push({ name: 'Corridas (Streaks)', passed: false, details: String(e) });
  }

  // 2. Ping-Pong
  try {
    const rounds = makeRoundsFromSeq(['P', 'B', 'P', 'B', 'P', 'B', 'P', 'B']);
    const pat = analyzePatterns(rounds);
    const pb = pat.discoveredPatterns.find((p) => p.id === 'pingpong_pb');
    const ok = Boolean(pb && pb.occurrences === 3);
    cases.push({
      name: 'Ping-Pong',
      passed: ok,
      details: ok
        ? `Padrão P-B-P-B detetado com ${pb!.occurrences} ocorrências.`
        : 'Falha ao detetar Ping-Pong.',
    });
  } catch (e) {
    cases.push({ name: 'Ping-Pong', passed: false, details: String(e) });
  }

  // 3. Padrão 2-1
  try {
    const rounds = makeRoundsFromSeq(['B', 'B', 'P', 'B', 'B', 'P', 'B', 'B', 'P']);
    const pat = analyzePatterns(rounds);
    const twoOne = pat.discoveredPatterns.find((p) => p.id === '2_1_bbp');
    const ok = Boolean(twoOne && twoOne.occurrences >= 2);
    cases.push({
      name: 'Padrão 2-1',
      passed: ok,
      details: ok
        ? `Ciclo B-B-P-B-B-P detetado (${twoOne!.occurrences} ocorrências).`
        : 'Falha ao detetar padrão 2-1.',
    });
  } catch (e) {
    cases.push({ name: 'Padrão 2-1', passed: false, details: String(e) });
  }

  // 4. Padrões de totais
  try {
    const rounds = makeRoundsFromSeq(
      ['P', 'B', 'T', 'T', 'B'],
      [12, 12, 2, 2, 12]
    );
    const pat = analyzePatterns(rounds);
    const ok =
      pat.totals.total12Count === 3 &&
      pat.totals.total2Count === 2 &&
      pat.totals.consecutiveEqualTotals >= 2 &&
      pat.totals.alerts.some((a) => a.includes('TOTAL 12')) &&
      pat.totals.alerts.some((a) => a.includes('TOTAL 2'));
    cases.push({
      name: 'Padrões de totais',
      passed: ok,
      details: ok
        ? 'Contabilizou repetições de total 2 e total 12 e gerou alertas corretos.'
        : 'Falha na análise de totais.',
    });
  } catch (e) {
    cases.push({ name: 'Padrões de totais', passed: false, details: String(e) });
  }

  // 5. Empates
  try {
    const seq: BacBoOutcome[] = [
      'T',
      ...Array<BacBoOutcome>(22).fill('B'),
    ];
    const rounds = makeRoundsFromSeq(seq, [12, ...Array<number>(22).fill(8)]);
    const ties = analyzeTies(rounds);
    const t12 = ties.byTotal.find((x) => x.total === 12);
    const hasDelayAlert = ties.alerts.some((a) => a.code === 'DELAYED_20_PLUS');
    const ok =
      ties.totalTies === 1 &&
      ties.roundsSinceLastTie === 22 &&
      Math.abs(ties.theoreticalTieRatePct - THEORETICAL_TIE_RATE_PCT) < 0.01 &&
      Boolean(t12 && t12.count === 1) &&
      hasDelayAlert;
    cases.push({
      name: 'Empates',
      passed: ok,
      details: ok
        ? 'Distinção de totais 2..12, referência 11.27% e alerta >20 rodadas validados.'
        : 'Falha no módulo de empates.',
    });
  } catch (e) {
    cases.push({ name: 'Empates', passed: false, details: String(e) });
  }

  // 6. Identificação de resultados
  try {
    const validDice = validateAndBuildBacBoRound(
      { playerDice: [5, 6], bankerDice: [2, 3], source: 'manual' },
      []
    );
    const invalidRange = validateAndBuildBacBoRound(
      { outcome: 'P', winningTotal: 15, source: 'manual' },
      []
    );
    const inconsistent = validateAndBuildBacBoRound(
      { outcome: 'B', playerTotal: 10, bankerTotal: 4, source: 'manual' },
      []
    );
    const ok =
      validDice.valid &&
      validDice.record?.outcome === 'P' &&
      validDice.record?.playerTotal === 11 &&
      !invalidRange.valid &&
      !inconsistent.valid;
    cases.push({
      name: 'Identificação de resultados',
      passed: ok,
      details: ok
        ? 'Validou dados 1..6, consistência P/B/T e rejeitou totais inválidos/inconsistentes.'
        : 'Falha na validação do processador de resultados.',
    });
  } catch (e) {
    cases.push({ name: 'Identificação de resultados', passed: false, details: String(e) });
  }

  // 7. Cálculo de percentagens
  try {
    const smallRounds = makeRoundsFromSeq(['P', 'B', 'P', 'B', 'P']);
    const smallStrat = runStrategyEngine(smallRounds);
    const smallProbs = computeCalibratedProbabilities(smallRounds, smallStrat);

    const largerRounds = makeRoundsFromSeq(
      Array.from({ length: 30 }, (_, i) => (i % 3 === 0 ? 'B' : i % 3 === 1 ? 'P' : 'B'))
    );
    const largerStrat = runStrategyEngine(largerRounds);
    const largerProbs = computeCalibratedProbabilities(largerRounds, largerStrat);
    const sum =
      largerProbs.modelEstimate.player +
      largerProbs.modelEstimate.tie +
      largerProbs.modelEstimate.banker;

    const ok =
      smallProbs.statisticalConfidence === 'DADOS INSUFICIENTES' &&
      largerProbs.statisticalConfidence !== 'DADOS INSUFICIENTES' &&
      Math.abs(sum - 100) <= 0.2;
    cases.push({
      name: 'Cálculo de percentagens',
      passed: ok,
      details: ok
        ? `Exibiu DADOS INSUFICIENTES (<12) e normalizou modelo calibrado (${sum.toFixed(1)}%).`
        : 'Falha no cálculo de percentagens.',
    });
  } catch (e) {
    cases.push({ name: 'Cálculo de percentagens', passed: false, details: String(e) });
  }

  // 8. Contagem de acertos, erros por cor, apostas duplas e barra das 5 últimas
  try {
    const r1 = validateAndBuildBacBoRound(
      { outcome: 'P', source: 'manual' },
      [],
      {
        suggestion: 'NONE',
        recommendedBet: 'NONE',
        tieHedgeRecommended: false,
        stakeSplitLabel: 'Aguardar',
        confidencePct: 0,
        surfStatus: 'SEM_SURF',
        surfSide: null,
        surfLength: 0,
        reasons: [],
        activeStrategies: [],
        agreeingStrategies: [],
        totalEvaluatedStrategies: 10,
        probabilities: { player: 44.4, tie: 11.2, banker: 44.4 },
        detectedPatterns: [],
        streakLabel: '',
        confidenceLabel: 'DADOS INSUFICIENTES',
      }
    ).record!;
    const r2 = validateAndBuildBacBoRound(
      { outcome: 'B', source: 'manual' },
      [r1],
      {
        suggestion: 'B',
        recommendedBet: 'B',
        tieHedgeRecommended: false,
        stakeSplitLabel: '100% Vermelho',
        confidencePct: 68,
        surfStatus: 'SEM_SURF',
        surfSide: null,
        surfLength: 1,
        reasons: ['Teste'],
        activeStrategies: ['Detector de Surf (Mesma Cor)'],
        agreeingStrategies: ['Detector de Surf (Mesma Cor)'],
        totalEvaluatedStrategies: 10,
        probabilities: { player: 42, tie: 11, banker: 47 },
        detectedPatterns: ['Ping-Pong'],
        streakLabel: '1x Azul',
        confidenceLabel: 'BAIXA',
      }
    ).record!;
    const r3 = validateAndBuildBacBoRound(
      { outcome: 'T', source: 'manual' },
      [r1, r2],
      {
        suggestion: 'P',
        recommendedBet: 'P',
        tieHedgeRecommended: false,
        stakeSplitLabel: '100% Azul',
        confidencePct: 64,
        surfStatus: 'SEM_SURF',
        surfSide: null,
        surfLength: 1,
        reasons: ['Teste'],
        activeStrategies: ['Estratégia de Alternância (Ping-Pong)'],
        agreeingStrategies: ['Estratégia de Alternância (Ping-Pong)'],
        totalEvaluatedStrategies: 10,
        probabilities: { player: 47, tie: 11, banker: 42 },
        detectedPatterns: ['Ping-Pong'],
        streakLabel: '1x Vermelho',
        confidenceLabel: 'BAIXA',
      }
    ).record!;
    const r4 = validateAndBuildBacBoRound(
      { outcome: 'T', source: 'manual' },
      [r1, r2, r3],
      {
        suggestion: 'P',
        recommendedBet: 'PT',
        tieHedgeRecommended: true,
        stakeSplitLabel: '80% Azul · 20% Amarelo',
        confidencePct: 71,
        surfStatus: 'INICIO_SURF',
        surfSide: 'P',
        surfLength: 2,
        reasons: ['Cobertura dupla'],
        activeStrategies: ['Cluster & Proteção de Empate (Amarelo)'],
        agreeingStrategies: ['Cluster & Proteção de Empate (Amarelo)'],
        totalEvaluatedStrategies: 10,
        probabilities: { player: 45, tie: 15, banker: 40 },
        detectedPatterns: ['Surf'],
        streakLabel: '2x Azul',
        confidenceLabel: 'MODERADA',
      }
    ).record!;

    const stats = computeBacBoStatistics([r1, r2, r3, r4], []);
    // r1 era NONE -> não conta; r2 acertou B (1 hit); r3 sugeriu P mas deu T (1 miss); r4 sugeriu dupla PT e deu T (1 hit!) => 3 sugestões, 2 acertos, 1 erro
    const ok =
      stats.overall.suggestions === 3 &&
      stats.overall.hits === 2 &&
      stats.overall.misses === 1 &&
      stats.byBetOption.PT.hits === 1 &&
      stats.last5Evaluations.length === 3 &&
      stats.last5Evaluations[2].tieCovered === true &&
      Math.abs(stats.overall.hitRatePct - 66.66) < 0.2;
    cases.push({
      name: 'Acertos, Duplas e Últimas 5',
      passed: ok,
      details: ok
        ? 'Validou NONE ignorado, P puro errado no Tie, Dupla PT certa no Tie (2/3) e barra das 5 últimas.'
        : `Contagem inesperada: ${stats.overall.hits}/${stats.overall.suggestions}.`,
    });

    // Teste extra: Detetor de Surf (mesma cor seguida 4x)
    const surfRounds = makeRoundsFromSeq(['B', 'P', 'P', 'P', 'P', 'B', 'P', 'P', 'P', 'P']);
    const surfStreaks = analyzeStreaks(surfRounds);
    const surfStrat = runStrategyEngine(surfRounds);
    const surfOk =
      surfStreaks.surf.status === 'SURF_ATIVO' &&
      surfStreaks.surf.side === 'P' &&
      surfStreaks.surf.length === 4 &&
      surfStrat.finalSuggestion === 'P';
    cases.push({
      name: 'Detetor de Surf (Mesma Cor)',
      passed: surfOk,
      details: surfOk
        ? `Identificou ${surfStreaks.surf.status} em Azul (${surfStreaks.surf.length}x) e sugeriu ${surfStrat.recommendedLabel}.`
        : `Surf falhou: status=${surfStreaks.surf.status}, sug=${surfStrat.finalSuggestion}.`,
    });
  } catch (e) {
    cases.push({ name: 'Acertos, Duplas e Últimas 5', passed: false, details: String(e) });
  }

  // 9. Persistência da base de dados
  try {
    const original = loadRoundsSync();
    const sample = makeRoundsFromSeq(['P', 'B', 'T']);
    saveRounds(sample);
    const loaded = loadRoundsSync();
    const backup = createBackupPayload(loaded);
    const restored = parseBackupPayload(JSON.stringify(backup));
    // Restaura estado original do utilizador sem estragar os dados reais
    saveRounds(original);

    const ok =
      loaded.length === 3 &&
      restored.length === 3 &&
      restored[0].outcome === 'P' &&
      restored[2].outcome === 'T';
    cases.push({
      name: 'Persistência da base de dados',
      passed: ok,
      details: ok
        ? 'Gravação local, leitura síncrona, cópia de segurança e restauro validados sem perda.'
        : 'Falha na persistência local.',
    });
  } catch (e) {
    cases.push({ name: 'Persistência da base de dados', passed: false, details: String(e) });
  }

  // 10. Parser de Sequência Pré-Sessão & Construção em Lote
  try {
    const parsed = parseBacBoBatchSequence('P8 B10 T7 J9 E6 P13 INVALID B');
    const builtReplace = buildPreSessionBacBoRounds(parsed.items, [], 'replace');
    const builtAppend = buildPreSessionBacBoRounds([{ outcome: 'B', total: 11 }], builtReplace, 'append');
    const ok =
      parsed.items.length === 6 &&
      parsed.invalidTokens.length === 2 &&
      parsed.items[0].outcome === 'P' &&
      parsed.items[0].total === 8 &&
      parsed.items[3].outcome === 'P' &&
      parsed.items[4].outcome === 'T' &&
      builtReplace.length === 6 &&
      builtReplace[0].source === 'import' &&
      builtAppend.length === 7 &&
      builtAppend[6].roundNumber === 7 &&
      builtAppend[6].winningTotal === 11;
    cases.push({
      name: 'Pré-carregamento em Lote',
      passed: ok,
      details: ok
        ? 'Validou tokens P/B/T/J/E com totais 2..12, rejeitou inválidos e gerou histórico cronológico.'
        : 'Falha no parser ou construtor pré-sessão.',
    });
  } catch (e) {
    cases.push({ name: 'Pré-carregamento em Lote', passed: false, details: String(e) });
  }

  // 11. Reconciliação Nativa Bac Bo (Blocos + Bead Plate)
  try {
    const existing = makeRoundsFromSeq(['P', 'B', 'P', 'B'], [8, 9, 7, 10]);
    const plateIntake = processNativeBacBoDetection(
      [
        { outcome: 'T', total: 6 },
        { outcome: 'B', total: -1 },
        { outcome: 'P', total: 7 },
        { outcome: 'B', total: 9 },
        { outcome: 'P', total: 8 },
      ],
      true,
      existing
    );
    const blockIntake = processNativeBacBoDetection(
      [{ outcome: 'P', total: 11, playerTotal: 11, bankerTotal: 4 }],
      false,
      existing
    );
    const ok =
      plateIntake.newRecords.length === 1 &&
      plateIntake.newRecords[0].outcome === 'T' &&
      plateIntake.newRecords[0].winningTotal === 6 &&
      blockIntake.newRecords.length === 1 &&
      blockIntake.newRecords[0].playerTotal === 11 &&
      blockIntake.newRecords[0].bankerTotal === 4;
    cases.push({
      name: 'Reconciliação Nativa Bac Bo',
      passed: ok,
      details: ok
        ? 'Alinhou grelha parcial mesmo com célula sem dígito e registou Jogador vs Banca 11×4.'
        : `Falha na reconciliação nativa (plate=${plateIntake.newRecords.length}, block=${blockIntake.newRecords.length}).`,
    });
  } catch (e) {
    cases.push({ name: 'Reconciliação Nativa Bac Bo', passed: false, details: String(e) });
  }

  // 12. Classificador HSV + Grelha Bead Plate 2D (Ignora Borda Castanha e Colunas Vazias)
  try {
    const w = 160;
    const h = 140;
    const buf = new Uint8ClampedArray(w * h * 4);
    // Fundo castanho da mesa Evolution (#94713E)
    for (let i = 0; i < w * h; i++) {
      buf[i * 4] = 148;
      buf[i * 4 + 1] = 113;
      buf[i * 4 + 2] = 62;
      buf[i * 4 + 3] = 255;
    }
    // Cartão branco da grelha (x=12..148, y=10..130) => 6 linhas de 20px, 3 colunas preenchidas + 2 vazias
    for (let y = 10; y < 130; y++) {
      for (let x = 12; x < 148; x++) {
        const idx = (y * w + x) * 4;
        buf[idx] = 250;
        buf[idx + 1] = 250;
        buf[idx + 2] = 250;
      }
    }
    const gridExpected: BacBoOutcome[][] = [
      ['P', 'B', 'T', 'P', 'B', 'P'],
      ['B', 'P', 'B', 'T', 'P', 'B'],
      ['T', 'T', 'P', 'B', 'B', 'P'],
    ];
    for (let col = 0; col < 3; col++) {
      const cx = 24 + col * 22;
      for (let row = 0; row < 6; row++) {
        const cy = 20 + row * 20;
        const out = gridExpected[col][row];
        const rgb: [number, number, number] =
          out === 'P' ? [42, 98, 201] : out === 'B' ? [196, 52, 42] : [200, 155, 58];
        for (let dy = -7; dy <= 7; dy++) {
          for (let dx = -7; dx <= 7; dx++) {
            if (dx * dx + dy * dy <= 49) {
              const px = cx + dx;
              const py = cy + dy;
              const idx = (py * w + px) * 4;
              // Simula dígito branco no centro 2x2
              const isDigit = Math.abs(dx) <= 1 && Math.abs(dy) <= 1;
              buf[idx] = isDigit ? 255 : rgb[0];
              buf[idx + 1] = isDigit ? 255 : rgb[1];
              buf[idx + 2] = isDigit ? 255 : rgb[2];
            }
          }
        }
      }
    }
    const scanned = scanBacBoBeadPlateCanvasData(buf, w, h);
    const flatExpected = gridExpected.flat();
    const borderCheck = classifyBacBoPixelHsv(148, 113, 62);
    const tieCheck = classifyBacBoPixelHsv(200, 155, 58);
    const ok =
      scanned.length === 18 &&
      scanned.every((c, idx) => c.outcome === flatExpected[idx]) &&
      borderCheck === null &&
      tieCheck === 'T';
    cases.push({
      name: 'Detetor Bead Plate HSV 2D',
      passed: ok,
      details: ok
        ? `Detetou exatamente 18/18 células em ordem cronológica ignorando borda castanha e colunas vazias (tieCheck=${tieCheck}, border=${String(borderCheck)}).`
        : `Esperado 18 células exatas + rejeição do feltro castanho, obtido ${scanned.length}: ${scanned.map((s) => s.outcome).join('')} (border=${String(borderCheck)}, tie=${String(tieCheck)})`,
    });
  } catch (e) {
    cases.push({ name: 'Detetor Bead Plate HSV 2D', passed: false, details: String(e) });
  }

  // 13. Método Sniper (2x2x2) & Padrão Escadinha (3-2-1)
  try {
    const sniperEval = BACBO_STRATEGIES.find((s) => s.id === 'sniper_2x2x2')!;
    const escEval = BACBO_STRATEGIES.find((s) => s.id === 'escadinha_3_2_1')!;

    const sniperRounds = makeRoundsFromSeq(['B', 'B', 'P', 'P', 'B']);
    const sniperSig = sniperEval.evaluate(sniperRounds);

    const escRounds = makeRoundsFromSeq(['B', 'B', 'B', 'P', 'P', 'B']);
    const escSig = escEval.evaluate(escRounds);

    const escTieInvalid = makeRoundsFromSeq(['B', 'B', 'T', 'P', 'P', 'B']);
    const escTieSig = escEval.evaluate(escTieInvalid);

    const ok =
      sniperSig.active &&
      sniperSig.suggestion === 'B' &&
      escSig.active &&
      escSig.suggestion === 'P' &&
      !escTieSig.active;
    cases.push({
      name: 'Sniper 2x2x2 & Escadinha 3-2-1',
      passed: ok,
      details: ok
        ? 'Validou Sniper B-B-P-P-B -> B, Escadinha B-B-B-P-P-B -> P e anulação por Empate.'
        : `Falha Sniper/Escadinha (sniper=${sniperSig.suggestion}, esc=${escSig.suggestion}).`,
    });
  } catch (e) {
    cases.push({ name: 'Sniper 2x2x2 & Escadinha 3-2-1', passed: false, details: String(e) });
  }

  // 14. Bloqueio Surf 6ª+ Casa & Pausa Obrigatória por Empate
  try {
    const sixRounds = makeRoundsFromSeq(['B', 'P', 'P', 'P', 'P', 'P', 'P']);
    const sixStreaks = analyzeStreaks(sixRounds);
    const sixReport = runStrategyEngine(sixRounds, { corteMinimoPct: 50 });

    const tiePauseRounds = makeRoundsFromSeq(['B', 'P', 'P', 'P', 'T']);
    const tiePauseStreaks = analyzeStreaks(tiePauseRounds);

    const ok =
      sixStreaks.surf.status === 'BLOQUEADO_6_MAIS' &&
      sixStreaks.surf.blockedBySixRule &&
      sixReport.finalSuggestion === 'NONE' &&
      sixReport.statusLabel === 'BLOQUEADO (SURF 6+)' &&
      tiePauseStreaks.surf.status === 'PAUSA_EMPATE' &&
      tiePauseStreaks.surf.tiePaused;
    cases.push({
      name: 'Bloqueio Surf 6+ & Pausa Empate',
      passed: ok,
      details: ok
        ? 'Bloqueou entradas na 6ª casa seguida (SURF 6+) e pausou após Empate em Surf.'
        : `Falha Surf 6+/Pausa (status6=${sixReport.statusLabel}, pause=${tiePauseStreaks.surf.status}).`,
    });
  } catch (e) {
    cases.push({ name: 'Bloqueio Surf 6+ & Pausa Empate', passed: false, details: String(e) });
  }

  // 15. Números Iguais Vertical & Cores Opostas + Parser "8 AZUL"
  try {
    const vertEval = BACBO_STRATEGIES.find((s) => s.id === 'vertical_equal_numbers')!;
    const oppEval = BACBO_STRATEGIES.find((s) => s.id === 'opposite_color_equal_numbers')!;

    const vertRounds = makeRoundsFromSeq(['P', 'P'], [9, 9]);
    const vertSig = vertEval.evaluate(vertRounds);

    const oppRounds = makeRoundsFromSeq(['P', 'B'], [8, 8]);
    const oppSig = oppEval.evaluate(oppRounds);

    const textParsed = parseBacBoBatchSequence('8 AZUL, 10 VERMELHO, 7 EMPATE');
    const ok =
      vertSig.active &&
      vertSig.suggestion === 'P' &&
      oppSig.active &&
      oppSig.suggestion === 'P' &&
      textParsed.items.length === 3 &&
      textParsed.items[0].outcome === 'P' &&
      textParsed.items[0].total === 8 &&
      textParsed.items[1].outcome === 'B' &&
      textParsed.items[1].total === 10 &&
      textParsed.items[2].outcome === 'T' &&
      textParsed.items[2].total === 7;
    cases.push({
      name: 'Números 2–12 Vertical/Oposto & Parser',
      passed: ok,
      details: ok
        ? 'Validou leitura vertical (9P-9P), cores opostas (8P-8B -> P) e formato "8 AZUL / 10 VERMELHO / 7 EMPATE".'
        : `Falha números 2–12 (vert=${vertSig.suggestion}, opp=${oppSig.suggestion}, parsed=${textParsed.items.length}).`,
    });
  } catch (e) {
    cases.push({ name: 'Números 2–12 Vertical/Oposto & Parser', passed: false, details: String(e) });
  }

  // 16. Proteção 10% Empate (90% devolução cor + 4x..88x) & Corte Mínimo
  try {
    const cfg = { ...DEFAULT_BANKROLL_CONFIG, bancaInicial: 1000, bancaAtual: 1000, stakePct: 5, tieProtectionPct: 10 };
    // Stake cor = 50, Empate = 5. Se der Empate 7 (4x): -50*0.1 + 5*4 = -5 + 20 = +15!
    const deltaTie7 = computeRoundBankrollDelta(cfg, 'PT', 'T', 7);
    // Se der Empate 12 (88x): -50*0.1 + 5*88 = -5 + 440 = +435!
    const deltaTie12 = computeRoundBankrollDelta(cfg, 'PT', 'T', 12);
    // Filtro de corte alto (84%) deve bloquear sinal (~74%), enquanto corte padrão (58%) aprova
    const sniperSeq = makeRoundsFromSeq(['B', 'B', 'P', 'P', 'B']);
    const highCut = runStrategyEngine(sniperSeq, { corteMinimoPct: 84 });
    const stdCut = runStrategyEngine(sniperSeq, { corteMinimoPct: 58 });
    const ok =
      Math.abs(deltaTie7 - 15) < 0.01 &&
      Math.abs(deltaTie12 - 435) < 0.01 &&
      highCut.finalSuggestion === 'NONE' &&
      highCut.statusLabel === 'CORTE ABAIXO DO MÍNIMO' &&
      stdCut.finalSuggestion === 'B';
    cases.push({
      name: 'Banca 10% Empate (90% + 4x/88x) & Corte',
      passed: ok,
      details: ok
        ? `Retorno líquido validado (Tie7=+${deltaTie7}, Tie12=+${deltaTie12}) e corte mínimo respeitado.`
        : `Falha banca/corte (tie7=${deltaTie7}, tie12=${deltaTie12}, status=${highCut.statusLabel}).`,
    });
  } catch (e) {
    cases.push({ name: 'Banca 10% Empate (90% + 4x/88x) & Corte', passed: false, details: String(e) });
  }

  // 17. Memória Contínua Global sobrevivendo ao Zerar Sessão
  try {
    const prevMem = loadPersistentMemorySync();
    let mem = createEmptyPersistentMemory();
    const rList = makeRoundsFromSeq(['P', 'B'], [8, 10]);
    mem = updatePersistentMemoryWithRound(mem, rList[0], null);
    mem = updatePersistentMemoryWithRound(mem, rList[1], rList[0]);
    mem = incrementPersistentSessionCount(mem);
    const reloaded = loadPersistentMemorySync();
    const ok =
      reloaded.totalLearnedRounds === 2 &&
      reloaded.sessionsCount === 2 &&
      reloaded.numberColorCounts['8_P'] === 1 &&
      reloaded.numberColorTransitions['8_P']?.B === 1;
    // Restaura estado original
    if (prevMem.totalLearnedRounds === 0 && prevMem.sessionsCount === 1) {
      clearPersistentMemory();
    } else {
      savePersistentMemory(prevMem);
    }
    cases.push({
      name: 'Memória Contínua Global',
      passed: ok,
      details: ok
        ? 'Acumulou transições [8 AZUL -> VERMELHO] e manteve histórico após incremento de sessão.'
        : 'Falha ao persistir transições na memória global.',
    });
  } catch (e) {
    cases.push({ name: 'Memória Contínua Global', passed: false, details: String(e) });
  }

  const passed = cases.filter((c) => c.passed).length;
  return {
    executedAt: new Date().toLocaleTimeString('pt-PT', { hour12: false }),
    total: cases.length,
    passed,
    failed: cases.length - passed,
    cases,
  };
}
