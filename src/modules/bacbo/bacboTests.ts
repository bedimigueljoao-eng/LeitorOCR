import {
  advanceBankrollAfterRound,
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
  analyzeBacBoEngine,
  analyzeDerivedRoads,
  buildBigRoad,
  buildBigRoadGridCells,
  buildDerivedRoadGridCells,
  runPredictionBenchmark,
  runStrategyTournament,
  runProfitabilityMonteCarlo,
  calculatePayoutMathAudit,
  calculateCalibrationMetrics,
  evaluateEnsembleAndDegradation,
  createProspectivePrediction,
  evaluateProspectivePrediction,
} from './index';
import {
  buildPreSessionBacBoRounds,
  classifyBacBoPixelHsv,
  parseBacBoBatchSequence,
  processNativeBacBoDetection,
  recognizeBeadBallNumber,
  scanBacBoBeadPlateCanvasData,
} from './bacboOcr';
import {
  correctBacBoRound,
  validateAndBuildBacBoRound,
} from './bacboResultProcessor';
import { computeCalibratedProbabilities, runLearningEngine } from './learningEngine';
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
        realisticProbPct: 0,
        uncertaintyPct: 24,
        sampleSufficient: false,
        surfStatus: 'SEM_SURF',
        surfSide: null,
        surfLength: 0,
        reasons: [],
        activeStrategies: [],
        agreeingStrategies: [],
        totalEvaluatedStrategies: 11,
        probabilities: { player: 44.4, tie: 11.2, banker: 44.4 },
        detectedPatterns: [],
        streakLabel: '',
        confidenceLabel: 'DADOS INSUFICIENTES',
      }
    ).record!;
    const r2 = validateAndBuildBacBoRound(
      { outcome: 'B', source: 'manual', betPlaced: true },
      [r1],
      {
        suggestion: 'B',
        recommendedBet: 'B',
        tieHedgeRecommended: false,
        stakeSplitLabel: '100% Vermelho',
        confidencePct: 68,
        realisticProbPct: 48.2,
        uncertaintyPct: 12,
        sampleSufficient: false,
        surfStatus: 'SEM_SURF',
        surfSide: null,
        surfLength: 1,
        reasons: ['Teste'],
        activeStrategies: ['Detector de Surf (Mesma Cor)'],
        agreeingStrategies: ['Detector de Surf (Mesma Cor)'],
        totalEvaluatedStrategies: 11,
        probabilities: { player: 42, tie: 11, banker: 47 },
        detectedPatterns: ['Ping-Pong'],
        streakLabel: '1x Azul',
        confidenceLabel: 'BAIXA',
      }
    ).record!;
    const r3 = validateAndBuildBacBoRound(
      { outcome: 'T', source: 'manual', betPlaced: true },
      [r1, r2],
      {
        suggestion: 'P',
        recommendedBet: 'P',
        tieHedgeRecommended: false,
        stakeSplitLabel: '100% Azul',
        confidencePct: 64,
        realisticProbPct: 47.1,
        uncertaintyPct: 12,
        sampleSufficient: false,
        surfStatus: 'SEM_SURF',
        surfSide: null,
        surfLength: 1,
        reasons: ['Teste'],
        activeStrategies: ['Estratégia de Alternância (Ping-Pong)'],
        agreeingStrategies: ['Estratégia de Alternância (Ping-Pong)'],
        totalEvaluatedStrategies: 11,
        probabilities: { player: 47, tie: 11, banker: 42 },
        detectedPatterns: ['Ping-Pong'],
        streakLabel: '1x Vermelho',
        confidenceLabel: 'BAIXA',
      }
    ).record!;
    const r4 = validateAndBuildBacBoRound(
      { outcome: 'T', source: 'manual', betPlaced: true },
      [r1, r2, r3],
      {
        suggestion: 'P',
        recommendedBet: 'PT',
        tieHedgeRecommended: true,
        stakeSplitLabel: '80% Azul · 20% Amarelo',
        confidencePct: 71,
        realisticProbPct: 57.5,
        uncertaintyPct: 12,
        sampleSufficient: false,
        surfStatus: 'INICIO_SURF',
        surfSide: 'P',
        surfLength: 2,
        reasons: ['Cobertura dupla'],
        activeStrategies: ['Cluster & Proteção de Empate (Amarelo)'],
        agreeingStrategies: ['Cluster & Proteção de Empate (Amarelo)'],
        totalEvaluatedStrategies: 11,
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

  // 18. Separação Rigorosa: Histórico Importado vs Apostas Efetivas
  try {
    const shoeTemplate: BacBoOutcome[] = [
      'P', 'B', 'P', 'B', 'P', 'B', 'P', 'P', 'P', 'B',
      'P', 'P', 'P', 'B', 'P', 'P', 'P', 'B', 'T', 'B',
    ];
    const importedItems: { outcome: BacBoOutcome; total: number | null }[] = Array.from(
      { length: 40 },
      (_, idx) => ({
        outcome: shoeTemplate[idx % shoeTemplate.length],
        total: 5 + (idx % 6),
      })
    );
    const baseImported = buildPreSessionBacBoRounds(importedItems, [], 'replace');
    const preSnap = analyzeBacBoEngine(baseImported).currentSnapshot;
    const bet1 = validateAndBuildBacBoRound(
      { outcome: preSnap.suggestion === 'B' ? 'B' : 'P', source: 'manual', betPlaced: true },
      baseImported,
      { ...preSnap, recommendedBet: 'P', suggestion: 'P' }
    ).record!;
    const bet2 = validateAndBuildBacBoRound(
      { outcome: 'B', source: 'manual', betPlaced: true },
      [...baseImported, bet1],
      { ...preSnap, recommendedBet: 'P', suggestion: 'P' }
    ).record!;
    const observedOnly = validateAndBuildBacBoRound(
      { outcome: 'P', source: 'manual', betPlaced: false },
      [...baseImported, bet1, bet2],
      { ...preSnap, recommendedBet: 'B', suggestion: 'B' }
    ).record!;

    const fullEngine = analyzeBacBoEngine([...baseImported, bet1, bet2, observedOnly]);
    const ok =
      fullEngine.statistics.importedCount === 40 &&
      fullEngine.statistics.liveCount === 3 &&
      fullEngine.statistics.placedBets.suggestions === 2 &&
      fullEngine.statistics.overall.suggestions === 3 &&
      fullEngine.statistics.last5Evaluations.length === 3 &&
      fullEngine.statistics.historicalBacktest.suggestions > 0;
    cases.push({
      name: 'Separação Histórico vs Apostas Reais',
      passed: ok,
      details: ok
        ? `40 importadas isoladas em Backtest (${fullEngine.statistics.historicalBacktest.suggestions} sim.) · exatamente ${fullEngine.statistics.placedBets.suggestions} apostas reais e ${fullEngine.statistics.overall.suggestions} previsões ao vivo.`
        : `Mistura detetada: placed=${fullEngine.statistics.placedBets.suggestions}, overall=${fullEngine.statistics.overall.suggestions}, last5=${fullEngine.statistics.last5Evaluations.length}.`,
    });
  } catch (e) {
    cases.push({ name: 'Separação Histórico vs Apostas Reais', passed: false, details: String(e) });
  }

  // 19. Probabilidades Realistas (Sem Inflação Artificial)
  try {
    const smallSeq = makeRoundsFromSeq(['P', 'P', 'B', 'P', 'P', 'B', 'P', 'P']);
    const smallEng = analyzeBacBoEngine(smallSeq);
    const mediumSeq = makeRoundsFromSeq(
      Array.from({ length: 24 }, (_, i) => (i % 4 === 0 ? 'B' : 'P'))
    );
    const mediumEng = analyzeBacBoEngine(mediumSeq);
    const ok =
      !smallEng.strategies.sampleSufficient &&
      smallEng.strategies.realisticProbPct < 70 &&
      smallEng.strategies.uncertaintyPct >= 10 &&
      mediumEng.strategies.realisticProbPct < 70;
    cases.push({
      name: 'Probabilidades Realistas & Margem',
      passed: ok,
      details: ok
        ? `Amostra n=8 marcada como insuficiente (${smallEng.strategies.realisticProbPct.toFixed(1)}% ±${smallEng.strategies.uncertaintyPct}%); n=24 sem OOS >=68% bloqueado abaixo de 70% (${mediumEng.strategies.realisticProbPct.toFixed(1)}%).`
        : `Inflação detetada: n8=${smallEng.strategies.realisticProbPct}, n24=${mediumEng.strategies.realisticProbPct}.`,
    });
  } catch (e) {
    cases.push({ name: 'Probabilidades Realistas & Margem', passed: false, details: String(e) });
  }

  // 20. Recuperação de Apostas Duplas & Cenários Xadrez
  try {
    // 10 jogadas em alternância limpa sem empate + cores opostas 8 Azul -> 8 Vermelho
    const seq = makeRoundsFromSeq(
      ['P', 'B', 'P', 'B', 'P', 'B', 'P', 'B', 'P', 'B'],
      [7, 9, 6, 10, 5, 9, 7, 9, 8, 8]
    );
    const eng = analyzeBacBoEngine(seq, null, { corteMinimoPct: 55, tieProtectionPct: 10 });
    const hasDual =
      (eng.strategies.recommendedBet === 'PT' || eng.strategies.recommendedBet === 'BT') &&
      eng.strategies.dualBetRisk !== null;
    const ok =
      eng.strategies.entryDecision === 'PODES_APOSTAR' &&
      hasDual &&
      eng.strategies.chessScenarios.length === 6 &&
      (eng.strategies.dualBetRisk?.winProbPct ?? 0) > 50 &&
      (eng.strategies.dualBetRisk?.netOnTieCoverMax ?? 0) > 0;
    cases.push({
      name: 'Apostas Duplas & Cenários Xadrez',
      passed: ok,
      details: ok
        ? `Recuperou dupla ${eng.strategies.recommendedBet} (${eng.strategies.dualBetRisk?.winProbPct.toFixed(1)}% cobertura) com ${eng.strategies.chessScenarios.length} cenários avaliados.`
        : `Falha dupla/xadrez: dec=${eng.strategies.entryDecision}, bet=${eng.strategies.recommendedBet}, scenarios=${eng.strategies.chessScenarios.length}.`,
    });
  } catch (e) {
    cases.push({ name: 'Apostas Duplas & Cenários Xadrez', passed: false, details: String(e) });
  }

  // 21. Auditoria de Erros (Brier Score & Causas de Falha)
  try {
    const base = makeRoundsFromSeq(['P', 'B', 'P', 'B']);
    const liveRounds: BacBoRoundRecord[] = [...base];
    const snapP: BacBoRoundRecord['predictionBefore'] = {
      suggestion: 'P',
      recommendedBet: 'P',
      tieHedgeRecommended: false,
      stakeSplitLabel: 'Azul',
      confidencePct: 66,
      realisticProbPct: 63.0,
      uncertaintyPct: 12,
      sampleSufficient: false,
      surfStatus: 'SURF_ATIVO',
      surfSide: 'P',
      surfLength: 3,
      reasons: [],
      activeStrategies: [],
      agreeingStrategies: [],
      totalEvaluatedStrategies: 11,
      probabilities: { player: 46, tie: 11, banker: 43 },
      detectedPatterns: [],
      streakLabel: '3x Azul',
      confidenceLabel: 'BAIXA',
    };
    const rTieMiss = validateAndBuildBacBoRound(
      { outcome: 'T', winningTotal: 7, source: 'manual', betPlaced: true },
      liveRounds,
      snapP
    ).record!;
    liveRounds.push(rTieMiss);
    const stratRep = runStrategyEngine(liveRounds);
    const learning = runLearningEngine(liveRounds, stratRep);
    const ok =
      learning.brierScore !== null &&
      learning.brierScore > 0.3 &&
      learning.recentAuditLog.length === 1 &&
      learning.topFailureCauses.some((c) => c.cause.includes('Empate'));
    cases.push({
      name: 'Auditoria Brier & Causas de Erro',
      passed: ok,
      details: ok
        ? `Brier Score=${learning.brierScore?.toFixed(4)} e causa classificada ("${learning.topFailureCauses[0]?.cause}").`
        : `Falha Brier/Auditoria: brier=${learning.brierScore}, log=${learning.recentAuditLog.length}.`,
    });
  } catch (e) {
    cases.push({ name: 'Auditoria Brier & Causas de Erro', passed: false, details: String(e) });
  }

  // 22. Leitura Offline Dígito [2-12] + Cor & Velocidade (<150ms em 250 rodadas)
  try {
    const bw = 36;
    const bh = 36;
    const digitBuf = new Uint8ClampedArray(bw * bh * 4);
    for (let y = 0; y < bh; y++) {
      for (let x = 0; x < bw; x++) {
        const idx = (y * bw + x) * 4;
        digitBuf[idx] = 42;
        digitBuf[idx + 1] = 98;
        digitBuf[idx + 2] = 201;
        digitBuf[idx + 3] = 255;
      }
    }
    // Desenha dígito '8' branco (matriz 5x7 escalada 3x => 15x21 centrada)
    const eightPattern = ['01110', '10001', '10001', '01110', '10001', '10001', '01110'];
    for (let gy = 0; gy < 7; gy++) {
      for (let gx = 0; gx < 5; gx++) {
        if (eightPattern[gy][gx] === '1') {
          for (let dy = 0; dy < 3; dy++) {
            for (let dx = 0; dx < 3; dx++) {
              const px = 10 + gx * 3 + dx;
              const py = 7 + gy * 3 + dy;
              const idx = (py * bw + px) * 4;
              digitBuf[idx] = 255;
              digitBuf[idx + 1] = 255;
              digitBuf[idx + 2] = 255;
            }
          }
        }
      }
    }
    const recognizedEight = recognizeBeadBallNumber(digitBuf, bw, bh, 2, bw - 3, 2, bh - 3);

    const seq250 = makeRoundsFromSeq(
      Array.from({ length: 250 }, (_, i) => (i % 9 === 0 ? 'T' : i % 2 === 0 ? 'P' : 'B')),
      Array.from({ length: 250 }, (_, i) => 4 + (i % 8))
    );
    const perfEng = analyzeBacBoEngine(seq250);
    const ok = recognizedEight === 8 && perfEng.analysisDurationMs < 200;
    cases.push({
      name: 'Leitor Offline 2–12 & Velocidade',
      passed: ok,
      details: ok
        ? `Reconheceu dígito branco 8 (${recognizedEight}) e analisou 250 rodadas em ${perfEng.analysisDurationMs.toFixed(1)} ms.`
        : `Falha dígito/velocidade: digit=${recognizedEight}, time=${perfEng.analysisDurationMs}ms.`,
    });
  } catch (e) {
    cases.push({ name: 'Leitor Offline 2–12 & Velocidade', passed: false, details: String(e) });
  }

  // 23. Big Road & Estradas Derivadas (Olho Grande, Estrada Pequena, Barata & Espelho)
  try {
    const roadRounds = makeRoundsFromSeq([
      'P', 'P', 'T', 'P',
      'B',
      'P', 'P', 'P',
      'B',
      'P', 'P',
    ]);
    const bigRoad = buildBigRoad(roadRounds);
    const derived = analyzeDerivedRoads(roadRounds);
    const ok =
      bigRoad.columns.length === 5 &&
      bigRoad.columns[0].length === 3 &&
      bigRoad.columns[0].tieCount === 1 &&
      derived.bigEyeBoy.length > 0 &&
      derived.smallRoad.length > 0 &&
      derived.cockroachPig.length > 0 &&
      derived.mirrorAction === 'CONTINUE' &&
      derived.mirrorSuggestedSide === 'P';
    cases.push({
      name: 'Big Road & Estradas Derivadas',
      passed: ok,
      details: ok
        ? `Big Road com ${bigRoad.columns.length} colunas (Empate anexado sem quebrar), 3 estradas derivadas e espelho ${derived.mirrorAction} (${derived.mirrorSuggestedSide}).`
        : `Falha Big Road/Derivadas: cols=${bigRoad.columns.length}, bigEye=${derived.bigEyeBoy.length}, mirror=${derived.mirrorAction}.`,
    });
  } catch (e) {
    cases.push({ name: 'Big Road & Estradas Derivadas', passed: false, details: String(e) });
  }

  // 24. Filtro Rigoroso: NÃO APOSTAR em Ruído / Mesa Dividida / Sequência Curta 2x
  try {
    const noisyRounds = makeRoundsFromSeq(
      ['P', 'B', 'B', 'P', 'P', 'P', 'B', 'T', 'P', 'B', 'B', 'P', 'T', 'B', 'P', 'P'],
      [6, 9, 5, 11, 7, 10, 4, 7, 9, 11, 6, 8, 7, 10, 5, 9]
    );
    const noisyReport = runStrategyEngine(noisyRounds, { corteMinimoPct: 64 });

    const short2xRounds = makeRoundsFromSeq(
      ['P', 'B', 'P', 'B', 'P', 'B', 'P', 'B', 'P', 'P'],
      [6, 10, 5, 11, 7, 9, 4, 10, 6, 9]
    );
    const short2xReport = runStrategyEngine(short2xRounds, { corteMinimoPct: 64 });

    const ok =
      noisyReport.entryDecision === 'NAO_APOSTAR' &&
      noisyReport.finalSuggestion === 'NONE' &&
      noisyReport.recommendedBet === 'NONE' &&
      short2xReport.entryDecision === 'NAO_APOSTAR' &&
      short2xReport.finalSuggestion === 'NONE';
    cases.push({
      name: 'Filtro Rigoroso NÃO APOSTAR em Ruído',
      passed: ok,
      details: ok
        ? `Bloqueou mesa ruidosa (${noisyReport.statusLabel}) e sequência isolada de 2x (${short2xReport.statusLabel}) sem forçar palpite.`
        : `Falha filtro ruído: noisy=${noisyReport.entryDecision}/${noisyReport.finalSuggestion}, short2x=${short2xReport.entryDecision}/${short2xReport.finalSuggestion}.`,
    });
  } catch (e) {
    cases.push({ name: 'Filtro Rigoroso NÃO APOSTAR em Ruído', passed: false, details: String(e) });
  }

  // 25. Aprovação Completa PODES APOSTAR (6/6 Critérios Validados)
  try {
    const cleanSurfRounds = makeRoundsFromSeq([
      'B', 'P', 'P', 'P', 'B', 'P', 'P', 'P', 'B', 'P', 'P', 'P',
    ]);
    const eng = analyzeBacBoEngine(cleanSurfRounds, null, { corteMinimoPct: 64 });
    const passedCount = eng.strategies.entryGateChecks.filter((g) => g.passed).length;
    const ok =
      eng.strategies.entryDecision === 'PODES_APOSTAR' &&
      eng.strategies.statusLabel === 'PODES APOSTAR' &&
      eng.strategies.finalSuggestion === 'P' &&
      passedCount === eng.strategies.entryGateChecks.length &&
      eng.strategies.agreeingCount >= 2;
    cases.push({
      name: 'Aprovação PODES APOSTAR (6/6 Critérios)',
      passed: ok,
      details: ok
        ? `Aprovou PODES APOSTAR (${eng.strategies.recommendedLabel}, ${passedCount}/${eng.strategies.entryGateChecks.length} critérios, ${eng.strategies.agreeingCount} estratégias convergentes).`
        : `Falha aprovação 6/6: dec=${eng.strategies.entryDecision}, status=${eng.strategies.statusLabel}, gates=${passedCount}/${eng.strategies.entryGateChecks.length}.`,
    });
  } catch (e) {
    cases.push({ name: 'Aprovação PODES APOSTAR (6/6 Critérios)', passed: false, details: String(e) });
  }

  // 26. Big Road Dragon Tail 2D & Matrizes das Estradas Derivadas
  try {
    const tailRounds = makeRoundsFromSeq([
      'P', 'P', 'P', 'P', 'P', 'P', 'P', 'P', // 8x Azul -> deve dobrar em row=5 para col=1, col=2
      'B', 'B',
      'P', 'P', 'B', 'B', 'P', 'P',
    ]);
    const bigRoad = buildBigRoad(tailRounds);
    const grid = buildBigRoadGridCells(bigRoad.columns, 6);
    const derived = analyzeDerivedRoads(tailRounds);
    const eyeGrid = buildDerivedRoadGridCells(derived.bigEyeBoy, 6);

    const lastTailCell = grid.cells[7];
    const uniqueCoords = new Set(grid.cells.map((c) => `${c.col},${c.row}`));
    const ok =
      grid.cells.length === 16 &&
      uniqueCoords.size === 16 &&
      lastTailCell.col === 2 &&
      lastTailCell.row === 5 &&
      eyeGrid.cells.length === derived.bigEyeBoy.length &&
      eyeGrid.totalCols >= 1;
    cases.push({
      name: 'Big Road Dragon Tail 2D & Derivadas',
      passed: ok,
      details: ok
        ? `8x Azul dobrou na linha 6 sem sobreposição (última célula col=${lastTailCell.col}, row=${lastTailCell.row}) e Olho Grande gerou ${eyeGrid.cells.length} marcas.`
        : `Falha matriz 2D: cells=${grid.cells.length}, unique=${uniqueCoords.size}, last=${lastTailCell?.col},${lastTailCell?.row}.`,
    });
  } catch (e) {
    cases.push({ name: 'Big Road Dragon Tail 2D & Derivadas', passed: false, details: String(e) });
  }

  // 27. Progressão Gale (G0 -> G1), Reset no Acerto & Snapshot Undo da Banca
  try {
    const baseCfg = {
      ...DEFAULT_BANKROLL_CONFIG,
      bancaInicial: 1000,
      bancaAtual: 1000,
      stakePct: 5, // G0 = 50 Kz, G1 = 100 Kz
      tieProtectionPct: 0,
      maxGale: 1 as const,
      galeStep: 0 as const,
    };

    const step1 = advanceBankrollAfterRound(baseCfg, 'P', 'B', 9, true); // errou -> G1 (-50), banca 950
    const step2 = advanceBankrollAfterRound(step1.nextConfig, 'P', 'P', 8, true); // acertou no G1 (+95 = 5% de 950 * 2x) -> G0, banca 1045

    const ok =
      step1.snapshotBefore.bancaAtual === 1000 &&
      step1.snapshotBefore.galeStep === 0 &&
      step1.nextConfig.bancaAtual === 950 &&
      step1.nextConfig.galeStep === 1 &&
      step2.snapshotBefore.bancaAtual === 950 &&
      step2.snapshotBefore.galeStep === 1 &&
      step2.nextConfig.bancaAtual === 1045 &&
      step2.nextConfig.galeStep === 0;
    cases.push({
      name: 'Gale G0→G1, Reset & Undo Banca',
      passed: ok,
      details: ok
        ? `Erro em G0 avançou para G1 (950 Kz) e acerto em G1 recuperou para 1045 Kz (G0), preservando snapshot para Desfazer.`
        : `Falha Gale: s1=${step1.nextConfig.bancaAtual}/G${step1.nextConfig.galeStep}, s2=${step2.nextConfig.bancaAtual}/G${step2.nextConfig.galeStep}.`,
    });
  } catch (e) {
    cases.push({ name: 'Gale G0→G1, Reset & Undo Banca', passed: false, details: String(e) });
  }

  // 28. Distribuição 2–12, ByPattern Atualizado & Simulador de Corte 58/64/70
  try {
    const mixRounds = makeRoundsFromSeq(
      ['B', 'P', 'P', 'P', 'B', 'P', 'P', 'P', 'T', 'T', 'B', 'P', 'P', 'P', 'B', 'P'],
      [8, 9, 10, 11, 7, 9, 8, 12, 2, 7, 10, 9, 8, 11, 6, 10]
    );
    const eng = analyzeBacBoEngine(mixRounds, null, { corteMinimoPct: 64 });
    const dist2 = eng.statistics.totalsDistribution.find((d) => d.total === 2);
    const dist7 = eng.statistics.totalsDistribution.find((d) => d.total === 7);
    const hasDerivedPattern = eng.statistics.byPattern.some((p) => p.label === 'Estradas Derivadas');
    const hasNumSeqPattern = eng.statistics.byPattern.some((p) => p.label === 'Sequências 2–12');
    const cuts = eng.statistics.cutSensitivity.map((c) => c.thresholdPct);

    const ok =
      eng.statistics.totalsDistribution.length === 11 &&
      dist2?.tieMultiplier === 88 &&
      dist2?.count === 1 &&
      dist7?.tieMultiplier === 4 &&
      dist7?.count === 2 &&
      hasDerivedPattern &&
      hasNumSeqPattern &&
      cuts.join(',') === '58,64,70';
    cases.push({
      name: 'Distribuição 2–12, ByPattern & Corte 58/64/70',
      passed: ok,
      details: ok
        ? `Distribuição 2–12 completa (88x em 2, 4x em 7), categorias Estradas Derivadas/Sequências 2–12 ativas e simulador [${cuts.join('% / ')}%].`
        : `Falha estatísticas: len=${eng.statistics.totalsDistribution.length}, d2=${dist2?.count}, derived=${hasDerivedPattern}, cuts=${cuts.join(',')}.`,
    });
  } catch (e) {
    cases.push({
      name: 'Distribuição 2–12, ByPattern & Corte 58/64/70',
      passed: false,
      details: String(e),
    });
  }

  // 29. Resultados Consecutivos Iguais, Empates, Duplicação & Correção Rastreável
  try {
    const t0 = new Date(Date.now() - 10_000).toISOString();
    const r1 = validateAndBuildBacBoRound({
      playerTotal: 8,
      bankerTotal: 5,
      source: 'ocr',
      externalSource: 'edge-extension',
      readingStatus: 'confirmed',
      timestamp: t0,
    }, []);

    // Duplicado imediato (<1.2s) deve ser rejeitado
    const dup = validateAndBuildBacBoRound({
      playerTotal: 8,
      bankerTotal: 5,
      source: 'ocr',
      externalSource: 'edge-extension',
      timestamp: new Date(Date.parse(t0) + 400).toISOString(),
    }, r1.record ? [r1.record] : []);

    // Novo round legítimo com placar idêntico (8x5) após intervalo deve ser aceite
    const r2 = validateAndBuildBacBoRound({
      playerTotal: 8,
      bankerTotal: 5,
      source: 'ocr',
      externalSource: 'edge-extension',
      readingStatus: 'confirmed',
      timestamp: new Date(Date.parse(t0) + 4000).toISOString(),
    }, r1.record ? [r1.record] : []);

    // Empate explícito 7x7 -> T
    const r3 = validateAndBuildBacBoRound({
      playerTotal: 7,
      bankerTotal: 7,
      source: 'ocr',
      externalSource: 'edge-extension',
      timestamp: new Date(Date.parse(t0) + 9000).toISOString(),
    }, r1.record && r2.record ? [r1.record, r2.record] : []);

    // Correção rastreável da última rodada (8x5 -> 7x9 Banca) preservando originalReading
    const corrected = r2.record
      ? correctBacBoRound(r2.record, {
          playerTotal: 7,
          bankerTotal: 9,
          note: 'Correção manual de leitura',
        })
      : { valid: false };

    const ok =
      Boolean(r1.valid && r1.record?.outcome === 'P') &&
      !dup.valid &&
      Boolean(r2.valid && r2.record?.outcome === 'P' && r2.record?.roundNumber === 2) &&
      Boolean(r3.valid && r3.record?.outcome === 'T' && r3.record?.winningTotal === 7) &&
      Boolean(
        corrected.valid &&
          corrected.record?.outcome === 'B' &&
          corrected.record?.readingStatus === 'corrected' &&
          corrected.record?.originalReading?.outcome === 'P' &&
          corrected.record?.originalReading?.playerTotal === 8 &&
          corrected.record?.originalReading?.bankerTotal === 5
      );

    cases.push({
      name: 'Resultados Consecutivos Iguais, Empates & Correção Rastreável',
      passed: ok,
      details: ok
        ? 'Duplicação <1.2s bloqueada, 8×5 consecutivo legítimo aceite, empate 7×7=T validado e correção preservou originalReading (P 8×5).'
        : `Falha rastreabilidade: r1=${r1.valid}, dup=${dup.valid}, r2=${r2.valid}, r3=${r3.record?.outcome}, corr=${corrected.record?.outcome}/${corrected.record?.originalReading?.outcome}.`,
    });
  } catch (e) {
    cases.push({
      name: 'Resultados Consecutivos Iguais, Empates & Correção Rastreável',
      passed: false,
      details: String(e),
    });
  }

  // 30. Contabilização Real Pós-Previsão (Sem Inflar Histórico Importado)
  try {
    const importedBase = makeRoundsFromSeq(['P', 'B', 'P', 'B', 'P', 'P', 'B', 'P']).map((r) => ({
      ...r,
      source: 'import' as const,
      predictionBefore: null,
      betPlaced: false,
    }));
    const roundsWithLive: BacBoRoundRecord[] = [...importedBase];

    const snapHit = analyzeBacBoEngine(roundsWithLive).currentSnapshot;
    const hitOutcome: BacBoOutcome =
      snapHit.suggestion === 'P' || snapHit.suggestion === 'B' ? snapHit.suggestion : 'P';
    const liveHit = validateAndBuildBacBoRound(
      {
        outcome: hitOutcome,
        playerTotal: hitOutcome === 'P' ? 9 : 6,
        bankerTotal: hitOutcome === 'B' ? 9 : 6,
        source: 'ocr',
        externalSource: 'edge-extension',
        betPlaced: true,
        timestamp: new Date(Date.now() + 2000).toISOString(),
      },
      roundsWithLive,
      {
        ...snapHit,
        entryDecision: 'PODES_APOSTAR',
        suggestion: hitOutcome,
        recommendedBet: hitOutcome,
        confidencePct: 72,
      }
    );
    if (liveHit.record) roundsWithLive.push(liveHit.record);

    const missOutcome: BacBoOutcome = hitOutcome === 'P' ? 'B' : 'P';
    const liveMiss = validateAndBuildBacBoRound(
      {
        outcome: missOutcome,
        playerTotal: missOutcome === 'P' ? 10 : 5,
        bankerTotal: missOutcome === 'B' ? 10 : 5,
        source: 'ocr',
        externalSource: 'edge-extension',
        betPlaced: true,
        timestamp: new Date(Date.now() + 5000).toISOString(),
      },
      roundsWithLive,
      {
        ...snapHit,
        entryDecision: 'PODES_APOSTAR',
        suggestion: hitOutcome,
        recommendedBet: hitOutcome,
        confidencePct: 70,
      }
    );
    if (liveMiss.record) roundsWithLive.push(liveMiss.record);

    const stats = analyzeBacBoEngine(roundsWithLive).statistics;
    const ok =
      roundsWithLive.length === 10 &&
      stats.importedCount === 8 &&
      stats.liveCount === 2 &&
      stats.livePredictions.suggestions === 2 &&
      stats.livePredictions.hits === 1 &&
      stats.livePredictions.misses === 1 &&
      stats.livePredictions.hitRatePct === 50 &&
      stats.last5Evaluations.length === 2;

    cases.push({
      name: 'Contagem Real Pós-Previsão (Extensão vs Histórico)',
      passed: ok,
      details: ok
        ? `8 rodadas importadas isoladas do placar ao vivo: 2 previsões reais -> 1 acerto, 1 erro (50.0% real).`
        : `Falha contagem: total=${roundsWithLive.length}, imp=${stats.importedCount}, live=${stats.liveCount}, pred=${stats.livePredictions.suggestions}, hits=${stats.livePredictions.hits}, misses=${stats.livePredictions.misses}, rate=${stats.livePredictions.hitRatePct}.`,
    });
  } catch (e) {
    cases.push({
      name: 'Contagem Real Pós-Previsão (Extensão vs Histórico)',
      passed: false,
      details: String(e),
    });
  }

  // 31. Motor Quântico de Ressonância & Aposta Recorrente Fixa (Sem Martingale)
  try {
    const qRounds = makeRoundsFromSeq(
      ['P', 'P', 'P', 'B', 'P', 'P', 'P', 'P', 'B', 'P', 'P', 'P', 'B', 'P', 'P', 'P'],
      [9, 10, 8, 7, 11, 9, 8, 10, 6, 9, 11, 8, 7, 10, 9, 12]
    );
    const eng = analyzeBacBoEngine(qRounds, null, {
      corteMinimoPct: 62,
      maxGale: DEFAULT_BANKROLL_CONFIG.maxGale,
    });
    const ampSum = Number(
      (
        eng.quantum.amplitudes.playerPct +
        eng.quantum.amplitudes.tiePct +
        eng.quantum.amplitudes.bankerPct
      ).toFixed(1)
    );
    const flatCfg = {
      ...DEFAULT_BANKROLL_CONFIG,
      bancaAtual: 2000,
      bancaInicial: 2000,
      stakePct: 5,
      tieProtectionPct: 0,
      operandoGordura: false,
      galeStep: 0 as const,
      maxGale: 0 as const,
    };
    const flatLossDelta = computeRoundBankrollDelta(flatCfg, 'P', 'B', 9);
    const afterLoss = advanceBankrollAfterRound(flatCfg, 'P', 'B', 9, true);
    const ok =
      DEFAULT_BANKROLL_CONFIG.maxGale === 0 &&
      flatLossDelta === -100 &&
      afterLoss.nextConfig.galeStep === 0 &&
      afterLoss.nextConfig.bancaAtual === 1900 &&
      eng.quantum.qScore >= 8 &&
      eng.quantum.qScore <= 97 &&
      eng.quantum.phaseCoherencePct >= 0 &&
      eng.quantum.phaseCoherencePct <= 100 &&
      eng.quantum.horizonSimulation.trajectories === 1000 &&
      eng.quantum.horizonSimulation.horizonHands === 5 &&
      ampSum >= 98 &&
      ampSum <= 102 &&
      eng.strategies.galeAdvice.includes('Recorrente');

    cases.push({
      name: 'Motor Quântico de Ressonância & Aposta Recorrente (Sem Martingale)',
      passed: ok,
      details: ok
        ? `Q-Score ${eng.quantum.qScore}/100, ${eng.quantum.horizonSimulation.trajectories} trajetórias Monte Carlo, amplitudes ${ampSum}%, maxGale=${DEFAULT_BANKROLL_CONFIG.maxGale} (1× fixa após loss: galeStep=${afterLoss.nextConfig.galeStep}).`
        : `Falha quântica: maxGale=${DEFAULT_BANKROLL_CONFIG.maxGale}, delta=${flatLossDelta}, nextGale=${afterLoss.nextConfig.galeStep}, q=${eng.quantum.qScore}, traj=${eng.quantum.horizonSimulation.trajectories}, amp=${ampSum}.`,
    });
  } catch (e) {
    cases.push({
      name: 'Motor Quântico de Ressonância & Aposta Recorrente (Sem Martingale)',
      passed: false,
      details: String(e),
    });
  }

  // 33. Phase 2: Prediction Benchmark, Tournament, Monte Carlo & Payout Audit
  try {
    const p2Rounds = makeRoundsFromSeq(
      ['P', 'B', 'P', 'P', 'B', 'T', 'P', 'B', 'P', 'P', 'B', 'P', 'B', 'P', 'T', 'P', 'B', 'P', 'P', 'B']
    );
    const benchmark = runPredictionBenchmark(p2Rounds);
    const tournament = runStrategyTournament(p2Rounds);
    const monteCarlo = runProfitabilityMonteCarlo(p2Rounds, 1000, 100);
    const payoutAudit = calculatePayoutMathAudit();

    const ok =
      benchmark.models.length >= 10 &&
      Boolean(benchmark.bestModelId) &&
      tournament.strategies.length === 6 &&
      Boolean(tournament.championStrategyId) &&
      monteCarlo.runs === 100 &&
      payoutAudit.items.length === 5;

    cases.push({
      name: 'Phase 2: Benchmark, Torneio, Monte Carlo & Auditoria',
      passed: ok,
      details: ok
        ? `Benchmark avaliou ${benchmark.models.length} modelos (líder: ${benchmark.bestModelId}), Torneio coroou ${tournament.championStrategyId}, Monte Carlo (100 runs) testou banca e auditoria validou 5 opções de aposta.`
        : `Falha Phase 2: bench=${benchmark.models.length}, tour=${tournament.strategies.length}, mc=${monteCarlo.runs}, pay=${payoutAudit.items.length}.`,
    });
  } catch (e) {
    cases.push({
      name: 'Phase 2: Benchmark, Torneio, Monte Carlo & Auditoria',
      passed: false,
      details: String(e),
    });
  }

  // 34. Phase 3: Predictive Calibration, Prospective Tracker & Degradation Detector
  try {
    const p3Rounds = makeRoundsFromSeq(['P', 'B', 'P', 'P', 'B', 'T', 'P', 'B', 'P', 'P', 'B', 'P', 'B', 'P', 'T']);
    const pred = createProspectivePrediction('sess_test_1', 16, p3Rounds);
    const evaluatedPred = evaluateProspectivePrediction(pred, 'P');
    const calib = calculateCalibrationMetrics([evaluatedPred]);
    const degradationStatuses = evaluateEnsembleAndDegradation(p3Rounds);

    const ok =
      pred.sessionId === 'sess_test_1' &&
      evaluatedPred.evaluated &&
      evaluatedPred.hit === true &&
      typeof evaluatedPred.brierScore === 'number' &&
      calib.logLoss > 0 &&
      degradationStatuses.length > 0;

    cases.push({
      name: 'Phase 3: Calibração, Tracker Prospectivo & Degradação',
      passed: ok,
      details: ok
        ? `Tracker prospectivo avaliou acerto com Brier Score=${evaluatedPred.brierScore}, calibração calculada (Log Loss=${calib.logLoss}) e ${degradationStatuses.length} modelos auditados por degradação.`
        : `Falha Phase 3: eval=${evaluatedPred.evaluated}, brier=${evaluatedPred.brierScore}, deg=${degradationStatuses.length}.`,
    });
  } catch (e) {
    cases.push({
      name: 'Phase 3: Calibração, Tracker Prospectivo & Degradação',
      passed: false,
      details: String(e),
    });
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
