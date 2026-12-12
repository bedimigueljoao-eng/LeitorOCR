import { makeNumberColorKey } from './bacboDatabase';
import { BEAD_PLATE_ROWS, didBetOptionHit, formatBetOptionLabel } from './bacboHistory';
import { analyzeDerivedRoads } from './derivedRoads';
import { analyzeStreaks } from './streakEngine';
import {
  THEORETICAL_BANKER_RATE_PCT,
  THEORETICAL_PLAYER_RATE_PCT,
  THEORETICAL_TIE_RATE_PCT,
} from './tieAnalyzer';
import {
  BacBoBetOption,
  BacBoOutcome,
  BacBoPersistentMemory,
  BacBoRoundRecord,
  BacBoSuggestion,
  ChessScenarioBranch,
  DerivedRoadsReport,
  DualBetRiskSummary,
  EntryDecision,
  EntryGateCheck,
  MarketRegime,
  StrategyEngineReport,
  StrategyPerformance,
  StrategySignal,
} from './types';

export interface StrategyEvaluationContext {
  persistentMemory?: BacBoPersistentMemory | null;
  derivedRoads?: DerivedRoadsReport;
}

export interface StrategyDefinition {
  id: string;
  name: string;
  description: string;
  activationConditions: string;
  evaluate: (
    rounds: BacBoRoundRecord[],
    context?: StrategyEvaluationContext
  ) => StrategySignal;
}

function makeInactive(
  id: string,
  name: string,
  reason: string,
  patternTag = 'Geral'
): StrategySignal {
  return {
    strategyId: id,
    strategyName: name,
    active: false,
    suggestion: 'NONE',
    reason,
    patternTag,
    confidenceScore: 0,
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function sideNamePt(side: BacBoOutcome): string {
  if (side === 'P') return 'Azul';
  if (side === 'B') return 'Vermelho';
  return 'Amarelo';
}

export function detectMarketRegime(rounds: BacBoRoundRecord[]): {
  regime: MarketRegime;
  label: string;
} {
  if (rounds.length < 6) {
    return { regime: 'EQUILIBRADO', label: 'Amostra inicial em recolha' };
  }
  const recent = rounds.slice(-16).map((r) => r.outcome);
  const pbOnly = recent.filter((o) => o !== 'T');
  if (pbOnly.length < 5) {
    return { regime: 'EQUILIBRADO', label: 'Alta incidência de Empates recentes' };
  }

  let switches = 0;
  let maxRun = 1;
  let curRun = 1;
  let doubleRuns = 0;
  for (let i = 1; i < pbOnly.length; i++) {
    if (pbOnly[i] !== pbOnly[i - 1]) {
      switches++;
      if (curRun === 2) doubleRuns++;
      curRun = 1;
    } else {
      curRun++;
      if (curRun > maxRun) maxRun = curRun;
    }
  }
  if (curRun === 2) doubleRuns++;

  const switchRate = switches / Math.max(1, pbOnly.length - 1);
  if (maxRun >= 4 || (curRun >= 3 && switchRate <= 0.48)) {
    return {
      regime: 'SURF_TENDENCIA',
      label: `Mesa em Surf / Tendência (${curRun >= 3 ? `${curRun}x ativos` : `máx ${maxRun}x`})`,
    };
  }
  if (switchRate >= 0.72) {
    return {
      regime: 'ALTERNANCIA',
      label: `Mesa em Alternância / Ping-Pong (${Math.round(switchRate * 100)}% trocas)`,
    };
  }
  if (doubleRuns >= 3) {
    return {
      regime: 'BLOCOS_REPETICAO',
      label: 'Mesa em Blocos 2x / Sniper',
    };
  }
  return { regime: 'EQUILIBRADO', label: 'Mesa Mista / Equilibrada' };
}

function detectTieGeometry(rounds: BacBoRoundRecord[]): {
  active: boolean;
  reason: string | null;
  boost: number;
} {
  const n = rounds.length;
  if (n < 4) return { active: false, reason: null, boost: 0 };

  const last = rounds[n - 1];
  const prev1 = rounds[n - 2];
  const prev2 = rounds[n - 3];

  // 1. Arco saltando 1 cor: T - X - T (ou T - X - Y - T preparando próximo arco)
  if (prev2.outcome === 'T' && prev1.outcome !== 'T' && last.outcome !== 'T') {
    if (n >= 5 && rounds[n - 5]?.outcome === 'T') {
      return {
        active: true,
        reason: 'Arco de Empate simétrico detetado (saltando casas na grelha)',
        boost: 0.28,
      };
    }
  }

  // 2. Geometria posicional no Bead Plate (próxima célula alinhada na diagonal ou mesma linha com T)
  const nextIdx = n;
  const colMatchIdx = nextIdx - BEAD_PLATE_ROWS; // mesma linha da coluna anterior
  const diagUpIdx = nextIdx - (BEAD_PLATE_ROWS - 1);
  const diagDownIdx = nextIdx - (BEAD_PLATE_ROWS + 1);

  const alignedHits = [colMatchIdx, diagUpIdx, diagDownIdx].filter(
    (idx) => idx >= 0 && rounds[idx]?.outcome === 'T'
  ).length;

  if (alignedHits >= 2) {
    return {
      active: true,
      reason: `Geometria de Empate Seco alinhada na grelha (${alignedHits} pontos em linha/diagonal)`,
      boost: 0.34,
    };
  }

  // 3. Números iguais de cores diferentes geram alerta de Empate na próxima jogada
  if (
    last.winningTotal !== null &&
    prev1.winningTotal !== null &&
    last.winningTotal === prev1.winningTotal &&
    last.outcome !== 'T' &&
    prev1.outcome !== 'T' &&
    last.outcome !== prev1.outcome
  ) {
    return {
      active: true,
      reason: `Números iguais em cores opostas (${prev1.winningTotal} ${sideNamePt(prev1.outcome)} -> ${last.winningTotal} ${sideNamePt(last.outcome)}): alerta de Empate`,
      boost: 0.28,
    };
  }

  return { active: false, reason: null, boost: 0 };
}

export function computeTiePressure(rounds: BacBoRoundRecord[]): {
  pressure: number; // 0..1
  tiesLast10: number;
  tiesLast15: number;
  roundsSinceLastTie: number;
  reason: string | null;
} {
  if (rounds.length === 0) {
    return {
      pressure: 0,
      tiesLast10: 0,
      tiesLast15: 0,
      roundsSinceLastTie: 0,
      reason: null,
    };
  }
  const n = rounds.length;
  const last10 = rounds.slice(-10);
  const last15 = rounds.slice(-15);
  const tiesLast10 = last10.filter((r) => r.outcome === 'T').length;
  const tiesLast15 = last15.filter((r) => r.outcome === 'T').length;
  const totalTies = rounds.filter((r) => r.outcome === 'T').length;
  const obsTieRate = totalTies / n;

  let roundsSinceLastTie = n;
  for (let i = n - 1; i >= 0; i--) {
    if (rounds[i].outcome === 'T') {
      roundsSinceLastTie = n - 1 - i;
      break;
    }
  }

  let pressure = 0;
  const reasons: string[] = [];

  if (tiesLast10 >= 2) {
    pressure += 0.42;
    reasons.push(`${tiesLast10} empates nas últimas 10 jogadas`);
  } else if (tiesLast15 >= 3) {
    pressure += 0.3;
    reasons.push(`${tiesLast15} empates nas últimas 15 jogadas`);
  }

  if (roundsSinceLastTie >= 16 && n >= 16) {
    pressure += 0.42;
    reasons.push(`${roundsSinceLastTie} jogadas sem Amarelo (Empate)`);
  } else if (roundsSinceLastTie >= 10 && n >= 12) {
    pressure += 0.28;
    reasons.push(`${roundsSinceLastTie} jogadas desde o último Amarelo`);
  }

  if (rounds[n - 1].outcome === 'T' && obsTieRate >= 0.11) {
    pressure += 0.18;
    reasons.push('Empate acabou de sair (risco de transição)');
  }

  const geo = detectTieGeometry(rounds);
  if (geo.active && geo.reason) {
    pressure += geo.boost;
    reasons.push(geo.reason);
  }

  if (n >= 20 && obsTieRate >= 0.14) {
    pressure += 0.14;
  }

  return {
    pressure: clamp(pressure, 0, 1),
    tiesLast10,
    tiesLast15,
    roundsSinceLastTie,
    reason: reasons.length > 0 ? reasons.join(' · ') : null,
  };
}

export const BACBO_STRATEGIES: StrategyDefinition[] = [
  {
    id: 'sniper_2x2x2',
    name: 'Método Sniper (2x2x2)',
    description:
      'Deteta 3 casais consecutivos alternados (ex: 2 Vermelhos → 2 Azuis → 2 Vermelhos) para entrar em Tiro Seco (G0 / máx G1).',
    activationConditions: 'Formação 2-2-1 ou 2-2-2 sem Empates na janela recente.',
    evaluate: (rounds) => {
      const id = 'sniper_2x2x2';
      const name = 'Método Sniper (2x2x2)';
      if (rounds.length < 5) {
        return makeInactive(id, name, 'Mínimo 5 rodadas para leitura Sniper 2x2x2', 'Sniper 2x2x2');
      }

      // Caso 1: 5 rodadas formando A-A-B-B-A (busca a 2ª casa do 3º casal para fechar 2x2x2)
      const tail5 = rounds.slice(-5).map((r) => r.outcome);
      if (!tail5.includes('T')) {
        if (
          tail5[0] === tail5[1] &&
          tail5[2] === tail5[3] &&
          tail5[0] !== tail5[2] &&
          tail5[4] === tail5[0]
        ) {
          const target = tail5[4];
          return {
            strategyId: id,
            strategyName: name,
            active: true,
            suggestion: target,
            reason: `Sniper 2x2x2 em formação (${tail5.join('-')}): entrar em ${sideNamePt(target)} para completar o 3º casal (G0 / máx G1)`,
            patternTag: 'Sniper 2x2x2',
            confidenceScore: 0.84,
          };
        }
      }

      // Caso 2: 6 rodadas completas A-A-B-B-A-A (3 casais consecutivos alternados fechados)
      if (rounds.length >= 6) {
        const tail6 = rounds.slice(-6).map((r) => r.outcome);
        if (!tail6.includes('T')) {
          if (
            tail6[0] === tail6[1] &&
            tail6[2] === tail6[3] &&
            tail6[4] === tail6[5] &&
            tail6[0] !== tail6[2] &&
            tail6[2] !== tail6[4]
          ) {
            const lastSide = tail6[5];
            return {
              strategyId: id,
              strategyName: name,
              active: true,
              suggestion: lastSide,
              reason: `Sniper 2x2x2 completo (${tail6.join('-')}): continuidade na 3ª casa de ${sideNamePt(lastSide)} (G0 / máx G1)`,
              patternTag: 'Sniper 2x2x2',
              confidenceScore: 0.78,
            };
          }
        }
      }

      return makeInactive(id, name, 'Sem formação 2x2x2 ativa', 'Sniper 2x2x2');
    },
  },
  {
    id: 'escadinha_3_2_1',
    name: 'Padrão Escadinha (3-2-1)',
    description:
      'Sequência decrescente (3 de uma cor → 2 da oposta → 1 da inicial) indicando quebra imediata do menor degrau. Anulado se houver Empate.',
    activationConditions: 'Sequência exata 3-2-1 sem Empates nas últimas 6 jogadas.',
    evaluate: (rounds) => {
      const id = 'escadinha_3_2_1';
      const name = 'Padrão Escadinha (3-2-1)';
      if (rounds.length < 6) {
        return makeInactive(id, name, 'Mínimo 6 rodadas para Escadinha 3-2-1', 'Escadinha');
      }
      const tail6 = rounds.slice(-6).map((r) => r.outcome);
      if (tail6.includes('T')) {
        return makeInactive(id, name, 'Empate invalidou a formação da Escadinha', 'Escadinha');
      }
      // 3 iguais -> 2 opostas -> 1 volta para a primeira (e sem 4ª igual antes se houver 7ª)
      const is321 =
        tail6[0] === tail6[1] &&
        tail6[1] === tail6[2] &&
        tail6[3] === tail6[4] &&
        tail6[2] !== tail6[3] &&
        tail6[5] === tail6[0];
      const preCheck = rounds.length >= 7 ? rounds[rounds.length - 7].outcome !== tail6[0] : true;

      if (is321 && preCheck) {
        const opp: BacBoOutcome = tail6[5] === 'P' ? 'B' : 'P';
        return {
          strategyId: id,
          strategyName: name,
          active: true,
          suggestion: opp,
          reason: `Escadinha 3-2-1 (${tail6.join('-')}): quebra imediata do degrau 1 para ${sideNamePt(opp)}`,
          patternTag: 'Escadinha 3-2-1',
          confidenceScore: 0.78,
        };
      }

      return makeInactive(id, name, 'Sem formação decrescente 3-2-1', 'Escadinha');
    },
  },
  {
    id: 'surf_mesma_cor',
    name: 'Surf (3ª–4ª Casa + Regra Empate)',
    description:
      'Segue fluxo ativo da mesma cor na 3ª e 4ª casas apenas com estradas derivadas estáveis; pausa após Empate e bloqueia a partir da 6ª casa.',
    activationConditions: 'Sequência ativa 3x–4x (ou 2x apenas com Estradas Derivadas 100% Estáveis).',
    evaluate: (rounds, context) => {
      const id = 'surf_mesma_cor';
      const name = 'Surf (3ª–4ª Casa + Regra Empate)';
      if (rounds.length < 3) {
        return makeInactive(id, name, 'Mínimo 3 rodadas necessárias', 'Surf');
      }
      const streaks = analyzeStreaks(rounds);
      const surf = streaks.surf;
      if (surf.blockedBySixRule || surf.tiePaused) {
        return makeInactive(id, name, surf.summary, 'Surf');
      }
      const derived = context?.derivedRoads ?? analyzeDerivedRoads(rounds);
      if (derived.justBrokeLongStreak || derived.choppyIndex >= 0.72) {
        return makeInactive(
          id,
          name,
          `Surf suspenso: mesa com caos ${(derived.choppyIndex * 100).toFixed(0)}% ou pós-disrupção`,
          'Surf'
        );
      }
      if (!surf.side || (surf.status !== 'SURF_ATIVO' && surf.status !== 'INICIO_SURF')) {
        return makeInactive(id, name, surf.summary, 'Surf');
      }
      if (surf.status === 'INICIO_SURF') {
        if (derived.alignment !== 'TODOS_ESTAVEIS' || surf.continuationProbPct < 52) {
          return makeInactive(
            id,
            name,
            '2x seguidas aguardando confirmação (3ª casa ou Estradas Derivadas 100% estáveis)',
            'Surf'
          );
        }
      }
      const sideLabel = sideNamePt(surf.side);
      const conf =
        surf.status === 'SURF_ATIVO'
          ? clamp(0.68 + (surf.continuationProbPct - 50) * 0.005, 0.66, 0.85)
          : clamp(0.62 + (surf.continuationProbPct - 52) * 0.004, 0.61, 0.72);
      return {
        strategyId: id,
        strategyName: name,
        active: true,
        suggestion: surf.side,
        reason:
          surf.status === 'SURF_ATIVO'
            ? `Surf de ${sideLabel} na ${surf.length}ª casa (janela 3ª–4ª · cont. ${surf.continuationProbPct.toFixed(0)}%)`
            : `Início de Surf confirmado em ${sideLabel} (2x + Estradas Derivadas 100% Estáveis)`,
        patternTag: 'Surf',
        confidenceScore: conf,
      };
    },
  },
  {
    id: 'surf_breaker',
    name: 'Quebra de Surf / Exaustão (5ª Casa)',
    description:
      'Sinaliza troca na 5ª casa antes do bloqueio da 6ª casa quando a mesa historicamente quebra nesse comprimento.',
    activationConditions: 'Corrida na 5ª casa ou exaustão clara sem atingir bloqueio 6+.',
    evaluate: (rounds) => {
      const id = 'surf_breaker';
      const name = 'Quebra de Surf / Exaustão (5ª Casa)';
      if (rounds.length < 6) {
        return makeInactive(id, name, 'Mínimo 6 rodadas necessárias', 'Quebra de Surf');
      }
      const streaks = analyzeStreaks(rounds);
      const surf = streaks.surf;
      if (surf.blockedBySixRule || surf.tiePaused) {
        return makeInactive(id, name, surf.summary, 'Quebra de Surf');
      }
      if (!surf.side || surf.recommendation !== 'QUEBRAR' || (surf.sampleCount < 2 && surf.length < 5)) {
        return makeInactive(id, name, 'Sem sinal empírico de quebra de sequência', 'Quebra de Surf');
      }
      const opp: BacBoOutcome = surf.side === 'P' ? 'B' : 'P';
      return {
        strategyId: id,
        strategyName: name,
        active: true,
        suggestion: opp,
        reason: `Sequência ${surf.length}x ${sideNamePt(surf.side)} em zona de exaustão (${surf.breakProbPct.toFixed(0)}% quebras para ${sideNamePt(opp)})`,
        patternTag: 'Quebra de Surf',
        confidenceScore: clamp(Math.max(0.6, surf.breakProbPct / 100), 0.58, 0.8),
      };
    },
  },
  {
    id: 'vertical_equal_numbers',
    name: 'Números Iguais na Vertical (Mesma Cor)',
    description:
      'Pontuação idêntica (2–12) alinhada na vertical ou coluna anterior na mesma cor → entrada no retorno dessa cor (G0 / G1).',
    activationConditions: 'Última jogada com número (2–12) igual à célula acima ou coluna anterior da mesma cor.',
    evaluate: (rounds) => {
      const id = 'vertical_equal_numbers';
      const name = 'Números Iguais na Vertical (Mesma Cor)';
      if (rounds.length < 2) {
        return makeInactive(id, name, 'Mínimo 2 rodadas com número para comparar', 'Números Verticais');
      }
      const last = rounds[rounds.length - 1];
      if (last.winningTotal === null || last.outcome === 'T') {
        return makeInactive(id, name, 'Última jogada sem número 2–12 em Azul/Vermelho', 'Números Verticais');
      }

      const prevAbove = rounds[rounds.length - 2];
      const prevRowCol = rounds.length >= 7 ? rounds[rounds.length - 7] : null;

      if (
        prevAbove &&
        prevAbove.winningTotal === last.winningTotal &&
        prevAbove.outcome === last.outcome
      ) {
        return {
          strategyId: id,
          strategyName: name,
          active: true,
          suggestion: last.outcome,
          reason: `Número ${last.winningTotal} ${sideNamePt(last.outcome)} repetido na vertical da coluna → retorno de ${sideNamePt(last.outcome)} (G0 / G1)`,
          patternTag: 'Números Iguais',
          confidenceScore: 0.8,
        };
      }

      if (
        prevRowCol &&
        prevRowCol.winningTotal === last.winningTotal &&
        prevRowCol.outcome === last.outcome
      ) {
        return {
          strategyId: id,
          strategyName: name,
          active: true,
          suggestion: last.outcome,
          reason: `Número ${last.winningTotal} ${sideNamePt(last.outcome)} alinhado na mesma linha entre colunas → retorno de ${sideNamePt(last.outcome)}`,
          patternTag: 'Números Iguais',
          confidenceScore: 0.77,
        };
      }

      return makeInactive(id, name, 'Sem números iguais alinhados na mesma cor', 'Números Verticais');
    },
  },
  {
    id: 'opposite_color_equal_numbers',
    name: 'Números Iguais (Cores Diferentes)',
    description:
      'Mesma soma (2–12) em cores opostas (ex: 9 Vermelho e 9 Azul) → retorno da 1ª cor + alerta de Empate.',
    activationConditions: 'Número igual entre última jogada e célula anterior/adjacente de cor oposta.',
    evaluate: (rounds) => {
      const id = 'opposite_color_equal_numbers';
      const name = 'Números Iguais (Cores Diferentes)';
      if (rounds.length < 2) {
        return makeInactive(id, name, 'Mínimo 2 rodadas com número', 'Números Opostos');
      }
      const last = rounds[rounds.length - 1];
      if (last.winningTotal === null || last.outcome === 'T') {
        return makeInactive(id, name, 'Última jogada sem número válido em Azul/Vermelho', 'Números Opostos');
      }

      const candidates = [
        rounds[rounds.length - 2],
        rounds.length >= 7 ? rounds[rounds.length - 7] : null,
      ].filter((r): r is BacBoRoundRecord => Boolean(r));

      for (const prev of candidates) {
        if (
          prev.winningTotal === last.winningTotal &&
          prev.outcome !== 'T' &&
          prev.outcome !== last.outcome
        ) {
          return {
            strategyId: id,
            strategyName: name,
            active: true,
            suggestion: prev.outcome,
            reason: `Mesmo número ${last.winningTotal} em cores opostas (${sideNamePt(prev.outcome)} → ${sideNamePt(last.outcome)}): retorno para ${sideNamePt(prev.outcome)} + alerta de Empate`,
            patternTag: 'Números Opostos',
            confidenceScore: 0.72,
          };
        }
      }

      return makeInactive(id, name, 'Sem números iguais entre cores opostas', 'Números Opostos');
    },
  },
  {
    id: 'alternation_pingpong',
    name: 'Alternância (Azul ↔ Vermelho)',
    description:
      'Troca frequente entre Azul e Vermelho sem sequências longas; ignora/pausa 1 rodada quando surge Empate.',
    activationConditions: 'Alternância limpa de 3+ lados (ou retomada pós-pausa de 1 Empate).',
    evaluate: (rounds) => {
      const id = 'alternation_pingpong';
      const name = 'Alternância (Azul ↔ Vermelho)';
      if (rounds.length < 3) {
        return makeInactive(id, name, 'Mínimo 3 rodadas necessárias', 'Ping-Pong');
      }
      const last = rounds[rounds.length - 1].outcome;
      if (last === 'T') {
        return makeInactive(id, name, 'Empate recente: aguardar 1 jogada para confirmar se alternância continua', 'Ping-Pong');
      }

      const tail3 = rounds.slice(-3).map((r) => r.outcome);
      let isAlt = !tail3.includes('T') && tail3[0] !== tail3[1] && tail3[1] !== tail3[2];

      // Regra do Empate na alternância: se houve T exatamente antes da última jogada (ex: P-B-T-P), ignora o T na contagem
      if (!isAlt && rounds.length >= 4 && rounds[rounds.length - 2].outcome === 'T') {
        const a = rounds[rounds.length - 4].outcome;
        const b = rounds[rounds.length - 3].outcome;
        const c = rounds[rounds.length - 1].outcome;
        if (a !== 'T' && b !== 'T' && a !== b && b !== c) {
          isAlt = true;
        }
      }

      if (!isAlt) {
        return makeInactive(id, name, 'Sem alternância ativa nas últimas rodadas', 'Ping-Pong');
      }

      let altCont = 0;
      let altBreak = 0;
      for (let i = 3; i < rounds.length; i++) {
        const a = rounds[i - 3].outcome;
        const b = rounds[i - 2].outcome;
        const c = rounds[i - 1].outcome;
        const d = rounds[i].outcome;
        if (a !== 'T' && b !== 'T' && c !== 'T' && a !== b && b !== c) {
          const expected = c === 'P' ? 'B' : 'P';
          if (d === expected) altCont++;
          else if (d === c) altBreak++;
        }
      }
      const expectedFlip: BacBoOutcome = last === 'P' ? 'B' : 'P';
      if (altCont + altBreak >= 4 && altBreak > altCont + 1) {
        return makeInactive(
          id,
          name,
          `Alternância tem quebrado nesta mesa (${altCont}/${altCont + altBreak})`,
          'Ping-Pong'
        );
      }
      const conf =
        altCont + altBreak >= 3
          ? clamp(altCont / (altCont + altBreak), 0.58, 0.79)
          : 0.64;
      return {
        strategyId: id,
        strategyName: name,
        active: true,
        suggestion: expectedFlip,
        reason: `Alternância ativa aponta troca para ${sideNamePt(expectedFlip)}`,
        patternTag: 'Ping-Pong',
        confidenceScore: conf,
      };
    },
  },
  {
    id: 'xadrez_posicional',
    name: 'Xadrez Posicional & Memória (Linha/Zona)',
    description:
      'Analisa posição/zona na grelha Bead Plate (Linha/Paridade com amostra sólida) e transições históricas (Número + Cor).',
    activationConditions: 'Viés posicional forte (>=6 amostras na linha/zona) ou transição [Núm, Cor] >= 60%.',
    evaluate: (rounds, context) => {
      const id = 'xadrez_posicional';
      const name = 'Xadrez Posicional & Memória (Linha/Zona)';
      if (rounds.length < 8) {
        return makeInactive(id, name, 'Mínimo 8 rodadas para leitura posicional Xadrez', 'Xadrez');
      }

      const nextIdx = rounds.length;
      const nextRow = nextIdx % BEAD_PLATE_ROWS;
      const nextCol = Math.floor(nextIdx / BEAD_PLATE_ROWS);
      const nextParity = (nextRow + nextCol) % 2;

      // 1. Verifica transição (Número, Cor) na memória contínua + sessão atual
      const last = rounds[rounds.length - 1];
      if (last.winningTotal !== null) {
        let pC = 0;
        let bC = 0;
        for (let i = 0; i < rounds.length - 1; i++) {
          if (
            rounds[i].winningTotal === last.winningTotal &&
            rounds[i].outcome === last.outcome
          ) {
            if (rounds[i + 1].outcome === 'P') pC++;
            else if (rounds[i + 1].outcome === 'B') bC++;
          }
        }
        const memTrans =
          context?.persistentMemory?.numberColorTransitions?.[
            makeNumberColorKey(last.winningTotal, last.outcome)
          ];
        if (memTrans) {
          pC += memTrans.P ?? 0;
          bC += memTrans.B ?? 0;
        }
        const tot = pC + bC;
        if (tot >= 5 && Math.abs(pC - bC) >= 2) {
          const pB = (pC + 2) / (tot + 4);
          const bB = (bC + 2) / (tot + 4);
          const best = Math.max(pB, bB);
          if (best >= 0.6) {
            const pick: BacBoOutcome = pB > bB ? 'P' : 'B';
            return {
              strategyId: id,
              strategyName: name,
              active: true,
              suggestion: pick,
              reason: `Memória [${last.winningTotal} ${sideNamePt(last.outcome)}] aponta ${sideNamePt(pick)} (${Math.max(pC, bC)}/${tot} · ${Math.round(best * 100)}%)`,
              patternTag: 'Xadrez',
              confidenceScore: clamp(best, 0.6, 0.84),
            };
          }
        }
      }

      // 2. Xadrez posicional por Linha (amostra mínima rigorosa rTot >= 6)
      if (rounds.length >= 14) {
        const rowHistory = rounds.filter((_, idx) => idx % BEAD_PLATE_ROWS === nextRow);
        const rP = rowHistory.filter((r) => r.outcome === 'P').length;
        const rB = rowHistory.filter((r) => r.outcome === 'B').length;
        const rTot = rP + rB;
        if (rTot >= 6 && Math.abs(rP - rB) >= 3) {
          const pick: BacBoOutcome = rP > rB ? 'P' : 'B';
          const score = (Math.max(rP, rB) + 1.5) / (rTot + 3);
          if (score >= 0.6) {
            return {
              strategyId: id,
              strategyName: name,
              active: true,
              suggestion: pick,
              reason: `Xadrez Linha ${nextRow + 1} favorece ${sideNamePt(pick)} (${Math.max(rP, rB)}/${rTot})`,
              patternTag: 'Xadrez',
              confidenceScore: clamp(score, 0.6, 0.8),
            };
          }
        }

        const parityHist = rounds.filter(
          (_, idx) => ((idx % BEAD_PLATE_ROWS) + Math.floor(idx / BEAD_PLATE_ROWS)) % 2 === nextParity
        );
        const xP = parityHist.filter((r) => r.outcome === 'P').length;
        const xB = parityHist.filter((r) => r.outcome === 'B').length;
        const xTot = xP + xB;
        if (xTot >= 10 && Math.abs(xP - xB) >= 4) {
          const pick: BacBoOutcome = xP > xB ? 'P' : 'B';
          const score = (Math.max(xP, xB) + 2) / (xTot + 4);
          if (score >= 0.6) {
            return {
              strategyId: id,
              strategyName: name,
              active: true,
              suggestion: pick,
              reason: `Casa diagonal Xadrez (${nextParity === 0 ? 'Par' : 'Ímpar'}) favorece ${sideNamePt(pick)} (${Math.max(xP, xB)}/${xTot})`,
              patternTag: 'Xadrez',
              confidenceScore: clamp(score, 0.6, 0.78),
            };
          }
        }
      }

      return makeInactive(id, name, 'Sem viés posicional Xadrez dominante', 'Xadrez');
    },
  },
  {
    id: 'number_color_sequences',
    name: 'Sequências [Número, Cor] 2–12',
    description:
      'Analisa transições exatas como "8 Azul → 7 Vermelho", força numérica recente e faixas (Alta 9–12 / Baixa 2–5).',
    activationConditions: 'Transição [Número, Cor] com suporte histórico >= 3 ou desvio numérico >= 56%.',
    evaluate: (rounds, context) => {
      const id = 'number_color_sequences';
      const name = 'Sequências [Número, Cor] 2–12';
      if (rounds.length < 4) {
        return makeInactive(id, name, 'Mínimo 4 rodadas para sequências numéricas', 'Sequências 2–12');
      }
      const last = rounds[rounds.length - 1];
      if (last.winningTotal === null) {
        return makeInactive(id, name, 'Última rodada sem número 2–12 registado', 'Sequências 2–12');
      }

      let pC = 0;
      let bC = 0;
      let tC = 0;
      for (let i = 0; i < rounds.length - 1; i++) {
        if (rounds[i].winningTotal === last.winningTotal && rounds[i].outcome === last.outcome) {
          const nxt = rounds[i + 1].outcome;
          if (nxt === 'P') pC++;
          else if (nxt === 'B') bC++;
          else tC++;
        }
      }
      const memTrans =
        context?.persistentMemory?.numberColorTransitions?.[
          makeNumberColorKey(last.winningTotal, last.outcome)
        ];
      if (memTrans) {
        pC += memTrans.P ?? 0;
        bC += memTrans.B ?? 0;
        tC += memTrans.T ?? 0;
      }

      const pbTot = pC + bC;
      if (pbTot >= 3) {
        const pRate = (pC + 2) / (pbTot + 4);
        const bRate = (bC + 2) / (pbTot + 4);
        const best = Math.max(pRate, bRate);
        if (best >= 0.56) {
          const pick: BacBoOutcome = pRate > bRate ? 'P' : 'B';
          return {
            strategyId: id,
            strategyName: name,
            active: true,
            suggestion: pick,
            reason: `Sequência [${last.winningTotal} ${sideNamePt(last.outcome)}] seguiu ${sideNamePt(pick)} em ${Math.max(pC, bC)}/${pbTot}${tC > 0 ? ` (+${tC} empates)` : ''}`,
            patternTag: 'Sequências 2–12',
            confidenceScore: clamp(best, 0.56, 0.72),
          };
        }
      }

      // Tendência entre números baixos/altos nos últimos 6 resultados com número
      const withNums = rounds.filter((r) => r.winningTotal !== null).slice(-6);
      if (withNums.length >= 4 && last.outcome !== 'T') {
        const prev = rounds[rounds.length - 2];
        if (prev?.winningTotal !== null && prev.outcome !== 'T' && prev.outcome !== last.outcome) {
          const avgNum = withNums.reduce((acc, r) => acc + (r.winningTotal ?? 7), 0) / withNums.length;
          if (last.winningTotal <= 5 && prev.winningTotal >= 8) {
            return {
              strategyId: id,
              strategyName: name,
              active: true,
              suggestion: last.outcome,
              reason: `Queda numérica (${prev.winningTotal} ${sideNamePt(prev.outcome)} → ${last.winningTotal} ${sideNamePt(last.outcome)}, média ${avgNum.toFixed(1)}) favorece ${sideNamePt(last.outcome)}`,
              patternTag: 'Sequências 2–12',
              confidenceScore: 0.57,
            };
          }
        }
      }

      return makeInactive(id, name, 'Sem transição [Número, Cor] dominante', 'Sequências 2–12');
    },
  },
  {
    id: 'repetition_2_1',
    name: 'Padrões de Repetição (2-1 e 2-2)',
    description:
      'Identifica ciclos completos de repetição 2-1 (P-P-B-P-P) e blocos duplos 2-2 (P-P-B-B-P-P).',
    activationConditions: 'Formação estrutural completa de 4 ou 5 jogadas em ciclo 2-1 / 2-2.',
    evaluate: (rounds) => {
      const id = 'repetition_2_1';
      const name = 'Padrões de Repetição (2-1 e 2-2)';
      if (rounds.length < 4) {
        return makeInactive(id, name, 'Mínimo 4 rodadas necessárias para ciclo 2-1/2-2', 'Padrão 2-1');
      }
      if (rounds.length >= 5) {
        const tail5 = rounds.slice(-5).map((r) => r.outcome).join('-');
        if (tail5 === 'B-B-P-B-B') {
          return {
            strategyId: id,
            strategyName: name,
            active: true,
            suggestion: 'P',
            reason: 'Ciclo 2-1 (B-B-P-B-B -> fecha com Azul)',
            patternTag: 'Padrão 2-1',
            confidenceScore: 0.7,
          };
        }
        if (tail5 === 'P-P-B-P-P') {
          return {
            strategyId: id,
            strategyName: name,
            active: true,
            suggestion: 'B',
            reason: 'Ciclo 2-1 (P-P-B-P-P -> fecha com Vermelho)',
            patternTag: 'Padrão 2-1',
            confidenceScore: 0.7,
          };
        }
        if (tail5 === 'P-P-B-B-P') {
          return {
            strategyId: id,
            strategyName: name,
            active: true,
            suggestion: 'P',
            reason: 'Ciclo duplo 2-2 (P-P-B-B-P -> fecha par Azul)',
            patternTag: 'Padrão 2-1',
            confidenceScore: 0.68,
          };
        }
        if (tail5 === 'B-B-P-P-B') {
          return {
            strategyId: id,
            strategyName: name,
            active: true,
            suggestion: 'B',
            reason: 'Ciclo duplo 2-2 (B-B-P-P-B -> fecha par Vermelho)',
            patternTag: 'Padrão 2-1',
            confidenceScore: 0.68,
          };
        }
      }
      const tail4 = rounds.slice(-4).map((r) => r.outcome).join('-');
      if (tail4 === 'P-P-B-B') {
        return {
          strategyId: id,
          strategyName: name,
          active: true,
          suggestion: 'P',
          reason: 'Bloco 2-2 (P-P-B-B -> retorno para Azul)',
          patternTag: 'Padrão 2-1',
          confidenceScore: 0.62,
        };
      }
      if (tail4 === 'B-B-P-P') {
        return {
          strategyId: id,
          strategyName: name,
          active: true,
          suggestion: 'B',
          reason: 'Bloco 2-2 (B-B-P-P -> retorno para Vermelho)',
          patternTag: 'Padrão 2-1',
          confidenceScore: 0.62,
        };
      }
      return makeInactive(id, name, 'Sem ciclo estrutural 2-1 ou 2-2 completo na cauda', 'Padrão 2-1');
    },
  },
  {
    id: 'blocks_ngram',
    name: 'Blocos Históricos Repetidos',
    description:
      'Consulta blocos de 2 a 4 resultados já ocorridos na mesa atual e extrai a continuação dominante.',
    activationConditions: 'Bloco da cauda repetido >= 3x no histórico com maioria >= 56%.',
    evaluate: (rounds) => {
      const id = 'blocks_ngram';
      const name = 'Blocos Históricos Repetidos';
      if (rounds.length < 10) {
        return makeInactive(id, name, 'Mínimo 10 rodadas para validar blocos históricos', 'Blocos');
      }
      const seq = rounds.map((r) => r.outcome);
      for (const len of [4, 3, 2]) {
        const tail = seq.slice(-len).join('-');
        const counts: Record<BacBoOutcome, number> = { P: 0, B: 0, T: 0 };
        let matches = 0;
        for (let i = 0; i <= seq.length - len - 1; i++) {
          if (seq.slice(i, i + len).join('-') === tail) {
            matches++;
            counts[seq[i + len]]++;
          }
        }
        if (matches >= 3) {
          const top: BacBoOutcome | null =
            counts.P > counts.B && counts.P >= counts.T
              ? 'P'
              : counts.B > counts.P && counts.B >= counts.T
              ? 'B'
              : null;
          if (top) {
            const conf = counts[top] / matches;
            if (conf >= 0.56) {
              return {
                strategyId: id,
                strategyName: name,
                active: true,
                suggestion: top,
                reason: `Bloco ${tail} repetido ${matches}x (seguiu ${sideNamePt(top)} em ${counts[top]}/${matches})`,
                patternTag: 'Repetição',
                confidenceScore: conf,
              };
            }
          }
        }
      }
      return makeInactive(id, name, 'Nenhum bloco recente com predominância clara', 'Blocos');
    },
  },
  {
    id: 'markov_transition',
    name: 'Matriz de Transição (Ordem 1 & 2)',
    description:
      'Calcula probabilidades condicionais rigorosas após os últimos 1–2 resultados com suporte mínimo estatístico.',
    activationConditions: 'Vantagem condicional >= 18 p.p. (Ordem 1 n>=8) ou >= 22 p.p. (Ordem 2 n>=6).',
    evaluate: (rounds) => {
      const id = 'markov_transition';
      const name = 'Matriz de Transição (Ordem 1 & 2)';
      if (rounds.length < 8) {
        return makeInactive(id, name, 'Mínimo 8 rodadas para transição Markov', 'Alternância');
      }

      if (rounds.length >= 14) {
        const p2 = rounds[rounds.length - 2].outcome;
        const p1 = rounds[rounds.length - 1].outcome;
        const c2: Record<BacBoOutcome, number> = { P: 0, B: 0, T: 0 };
        for (let i = 0; i < rounds.length - 2; i++) {
          if (rounds[i].outcome === p2 && rounds[i + 1].outcome === p1) {
            c2[rounds[i + 2].outcome]++;
          }
        }
        const pb2 = c2.P + c2.B;
        if (pb2 >= 6) {
          const pShare2 = c2.P / pb2;
          const bShare2 = c2.B / pb2;
          if (Math.abs(pShare2 - bShare2) >= 0.22) {
            const winner: BacBoOutcome = pShare2 > bShare2 ? 'P' : 'B';
            return {
              strategyId: id,
              strategyName: name,
              active: true,
              suggestion: winner,
              reason: `Transição Ordem-2 após ${p2}-${p1}: ${sideNamePt(winner)} venceu ${Math.max(c2.P, c2.B)}/${pb2}`,
              patternTag: 'Alternância',
              confidenceScore: clamp(Math.max(pShare2, bShare2), 0.61, 0.84),
            };
          }
        }
      }

      const last = rounds[rounds.length - 1].outcome;
      const counts: Record<BacBoOutcome, number> = { P: 0, B: 0, T: 0 };
      for (let i = 0; i < rounds.length - 1; i++) {
        if (rounds[i].outcome === last) {
          counts[rounds[i + 1].outcome]++;
        }
      }
      const pbTotal = counts.P + counts.B;
      if (pbTotal < 8) {
        return makeInactive(id, name, `Amostra de transição insuficiente (${pbTotal}/8 mín.)`, 'Alternância');
      }
      const pShare = counts.P / pbTotal;
      const bShare = counts.B / pbTotal;
      if (Math.abs(pShare - bShare) < 0.18) {
        return makeInactive(id, name, 'Transição Azul/Vermelho equilibrada após último resultado', 'Alternância');
      }
      const winner: BacBoOutcome = pShare > bShare ? 'P' : 'B';
      return {
        strategyId: id,
        strategyName: name,
        active: true,
        suggestion: winner,
        reason: `Após ${last}: ${sideNamePt(winner)} ocorreu ${Math.max(counts.P, counts.B)}/${pbTotal} vezes`,
        patternTag: 'Alternância',
        confidenceScore: clamp(Math.max(pShare, bShare), 0.6, 0.8),
      };
    },
  },
  {
    id: 'adaptive_learned_patterns',
    name: 'Aprendizagem Dinâmica por Jogada',
    description:
      'Descobre e valida em tempo real as micro-regras de 2 e 3 passos com maior taxa Bayesiana de acerto.',
    activationConditions: 'Micro-padrão com >= 4 ocorrências e taxa suavizada >= 56%.',
    evaluate: (rounds) => {
      const id = 'adaptive_learned_patterns';
      const name = 'Aprendizagem Dinâmica por Jogada';
      if (rounds.length < 12) {
        return makeInactive(id, name, 'Mínimo 12 rodadas para aprendizagem dinâmica', 'Aprendizagem');
      }
      const seq = rounds.map((r) => r.outcome);
      let bestPick: BacBoOutcome | null = null;
      let bestScore = 0;
      let bestDesc = '';

      for (const len of [3, 2]) {
        const tail = seq.slice(-len).join('-');
        let pCount = 0;
        let bCount = 0;
        for (let i = 0; i <= seq.length - len - 1; i++) {
          if (seq.slice(i, i + len).join('-') === tail) {
            const nxt = seq[i + len];
            if (nxt === 'P') pCount++;
            else if (nxt === 'B') bCount++;
          }
        }
        const totalPB = pCount + bCount;
        if (totalPB >= 4) {
          const pBayes = (pCount + 2) / (totalPB + 4);
          const bBayes = (bCount + 2) / (totalPB + 4);
          const maxB = Math.max(pBayes, bBayes);
          if (maxB >= 0.56 && maxB > bestScore) {
            bestScore = maxB;
            bestPick = pBayes > bBayes ? 'P' : 'B';
            bestDesc = `Regra aprendida [${tail}] → ${sideNamePt(bestPick)} (${Math.max(pCount, bCount)}/${totalPB} · ${Math.round(maxB * 100)}%)`;
          }
        }
      }

      if (!bestPick) {
        return makeInactive(id, name, 'Nenhuma micro-regra aprendida com vantagem >= 56%', 'Aprendizagem');
      }
      return {
        strategyId: id,
        strategyName: name,
        active: true,
        suggestion: bestPick,
        reason: bestDesc,
        patternTag: 'Aprendizagem',
        confidenceScore: clamp(bestScore, 0.56, 0.85),
      };
    },
  },
  {
    id: 'tie_observer',
    name: 'Arcos & Proteção de Empate (Amarelo)',
    description:
      'Deteta arcos, diagonais, clusters de Empate ou números iguais em cores opostas para ativar proteção de 10% no Empate ou entrada direta.',
    activationConditions: 'Geometria de arco/diagonal, cluster recente de Amarelo ou números iguais opostos.',
    evaluate: (rounds) => {
      const id = 'tie_observer';
      const name = 'Arcos & Proteção de Empate (Amarelo)';
      if (rounds.length < 4) {
        return makeInactive(id, name, 'Amostra mínima de 4 rodadas para geometria de Empate', 'Empates');
      }
      const geo = detectTieGeometry(rounds);
      if (geo.active && geo.reason) {
        return {
          strategyId: id,
          strategyName: name,
          active: true,
          suggestion: 'T',
          reason: geo.reason,
          patternTag: 'Empates',
          confidenceScore: 0.6,
        };
      }
      if (rounds.length >= 10) {
        const recent15 = rounds.slice(-15);
        const recent8 = rounds.slice(-8);
        const ties15 = recent15.filter((r) => r.outcome === 'T').length;
        const ties8 = recent8.filter((r) => r.outcome === 'T').length;
        if (ties15 >= 4 || (ties8 >= 2 && ties15 >= 3)) {
          return {
            strategyId: id,
            strategyName: name,
            active: true,
            suggestion: 'T',
            reason: `Cluster de Amarelo ativo (${ties8}/8 e ${ties15}/15 empates recentes)`,
            patternTag: 'Empates',
            confidenceScore: 0.58,
          };
        }
      }
      return makeInactive(id, name, 'Frequência e geometria de Amarelo dentro do padrão', 'Empates');
    },
  },
  {
    id: 'derived_roads_consensus',
    name: 'Estradas Derivadas (Olho Grande / Pequena / Barata)',
    description:
      'Leitura profissional multi-estradas da Big Road: verifica alinhamento entre Big Eye Boy (1), Small Road (2) e Cockroach Pig (3) para filtrar ruído e confirmar ritmo.',
    activationConditions: 'Alinhamento 100% Estável ou Contra-Ritmo 1-1 limpo com índice de caos < 72%.',
    evaluate: (rounds, context) => {
      const id = 'derived_roads_consensus';
      const name = 'Estradas Derivadas (Olho Grande / Pequena / Barata)';
      if (rounds.length < 6) {
        return makeInactive(id, name, 'Mínimo 6 rodadas para formar Big Road e Estradas Derivadas', 'Estradas Derivadas');
      }
      const derived = context?.derivedRoads ?? analyzeDerivedRoads(rounds);
      if (derived.bigRoadColumns.length < 3 || derived.alignment === 'INCOMPLETO') {
        return makeInactive(id, name, 'Big Road ainda sem colunas suficientes para estradas derivadas', 'Estradas Derivadas');
      }
      if (derived.justBrokeLongStreak || derived.choppyIndex >= 0.72) {
        return makeInactive(
          id,
          name,
          `Filtro anti-caos ativo (caos ${(derived.choppyIndex * 100).toFixed(0)}%) — aguardar estabilização`,
          'Estradas Derivadas'
        );
      }
      if (derived.alignment === 'DIVIDIDO') {
        return makeInactive(
          id,
          name,
          'Estradas Derivadas divididas (Olho Grande / Pequena / Barata em conflito)',
          'Estradas Derivadas'
        );
      }
      const cols = derived.bigRoadColumns;
      const lastCol = cols[cols.length - 1];
      if (derived.alignment === 'TODOS_ESTAVEIS') {
        if (lastCol.length >= 2 && lastCol.length <= 4) {
          return {
            strategyId: id,
            strategyName: name,
            active: true,
            suggestion: lastCol.side,
            reason: `Estradas Derivadas 100% Estáveis (${derived.stabilityPct.toFixed(0)}%) confirmam continuidade na coluna ${sideNamePt(lastCol.side)} (${lastCol.length}x)`,
            patternTag: 'Estradas Derivadas',
            confidenceScore: clamp(0.68 + (derived.stabilityPct - 50) * 0.003, 0.66, 0.8),
          };
        }
        if (
          lastCol.length === 1 &&
          cols.length >= 4 &&
          cols[cols.length - 2].length >= 2 &&
          cols[cols.length - 3].length >= 2
        ) {
          return {
            strategyId: id,
            strategyName: name,
            active: true,
            suggestion: lastCol.side,
            reason: `Estradas Derivadas Estáveis após blocos 2+: continuação em ${sideNamePt(lastCol.side)}`,
            patternTag: 'Estradas Derivadas',
            confidenceScore: 0.64,
          };
        }
      }

      if (derived.alignment === 'TODOS_CAOTICOS' && derived.choppyIndex < 0.68 && cols.length >= 3) {
        const last3Cols = cols.slice(-3);
        if (last3Cols.every((c) => c.length === 1)) {
          const opp: BacBoOutcome = lastCol.side === 'P' ? 'B' : 'P';
          return {
            strategyId: id,
            strategyName: name,
            active: true,
            suggestion: opp,
            reason: `Estradas em Contra-Ritmo alinhado (alternância 1-1 limpa): troca para ${sideNamePt(opp)}`,
            patternTag: 'Estradas Derivadas',
            confidenceScore: 0.68,
          };
        }
      }

      return makeInactive(id, name, 'Big Road sem padrão estrutural ativo nas estradas derivadas', 'Estradas Derivadas');
    },
  },
  {
    id: 'mirror_column_symmetry',
    name: 'Simetria em Espelho na Big Road',
    description:
      'Deteta colunas simétricas em espelho (ex: 3-1-3 ou 2-1-2-1-2) na Big Road para prever igualação ou inversão exata de coluna.',
    activationConditions: 'Formação de espelho simétrico de 3 ou 5 colunas sem índice de caos alto.',
    evaluate: (rounds, context) => {
      const id = 'mirror_column_symmetry';
      const name = 'Simetria em Espelho na Big Road';
      if (rounds.length < 5) {
        return makeInactive(id, name, 'Mínimo 5 rodadas para leitura em espelho', 'Espelho Big Road');
      }
      const derived = context?.derivedRoads ?? analyzeDerivedRoads(rounds);
      if (derived.bigRoadColumns.length < 3 || derived.choppyIndex >= 0.72) {
        return makeInactive(id, name, 'Sem simetria em espelho estável na Big Road', 'Espelho Big Road');
      }
      if (derived.mirrorAction && derived.mirrorSuggestedSide && derived.mirrorInsight) {
        return {
          strategyId: id,
          strategyName: name,
          active: true,
          suggestion: derived.mirrorSuggestedSide,
          reason: derived.mirrorInsight,
          patternTag: 'Espelho Big Road',
          confidenceScore: derived.mirrorAction === 'FLIP' ? 0.72 : 0.7,
        };
      }
      return makeInactive(id, name, 'Sem coluna espelho ativa no momento', 'Espelho Big Road');
    },
  },
];

export interface ConsensusOptions {
  corteMinimoPct?: number;
  maxGale?: 0 | 1 | 2;
  tieProtectionPct?: number;
  persistentMemory?: BacBoPersistentMemory | null;
  previousSuggestedSide?: BacBoSuggestion | null;
  calibrationDampingFactor?: number;
  validatedOosSample?: number;
  validatedOosHitRatePct?: number;
}

export interface ConsensusEvaluation {
  signals: StrategySignal[];
  entryDecision: EntryDecision;
  entryGateChecks: EntryGateCheck[];
  finalSuggestion: BacBoSuggestion;
  recommendedBet: BacBoBetOption;
  recommendedLabel: string;
  tieHedgeActive: boolean;
  stakeSplitLabel: string;
  confidencePct: number;
  realisticProbPct: number;
  uncertaintyPct: number;
  sampleSufficient: boolean;
  corteMinimoPct: number;
  blockedReason: string | null;
  flipHandAlert: string | null;
  galeAdvice: string;
  dualBetRisk: DualBetRiskSummary | null;
  chessScenarios: ChessScenarioBranch[];
  numberColorSequenceInsight: string | null;
  marketRegime: MarketRegime;
  marketRegimeLabel: string;
  reasons: string[];
  activeCount: number;
  agreeingCount: number;
  agreeingNames: string[];
  statusLabel: StrategyEngineReport['statusLabel'];
  rawConvergencePct?: number;
  candidateBet?: BacBoBetOption;
}

function buildNumberColorSequenceInsight(
  rounds: BacBoRoundRecord[],
  persistentMemory?: BacBoPersistentMemory | null
): string | null {
  const recentNums = rounds.filter((r) => r.winningTotal !== null).slice(-4);
  if (recentNums.length === 0) return null;

  const seqText = recentNums
    .map((r) => `${r.winningTotal} ${sideNamePt(r.outcome)}`)
    .join(' → ');
  const last = recentNums[recentNums.length - 1];

  let pNext = 0;
  let bNext = 0;
  let tNext = 0;
  for (let i = 0; i < rounds.length - 1; i++) {
    if (rounds[i].winningTotal === last.winningTotal && rounds[i].outcome === last.outcome) {
      if (rounds[i + 1].outcome === 'P') pNext++;
      else if (rounds[i + 1].outcome === 'B') bNext++;
      else tNext++;
    }
  }
  const mem =
    last.winningTotal !== null
      ? persistentMemory?.numberColorTransitions?.[
          makeNumberColorKey(last.winningTotal, last.outcome)
        ]
      : undefined;
  if (mem) {
    pNext += mem.P ?? 0;
    bNext += mem.B ?? 0;
    tNext += mem.T ?? 0;
  }

  const totalNext = pNext + bNext + tNext;
  const histNote =
    totalNext >= 3
      ? ` · Pós [${last.winningTotal} ${sideNamePt(last.outcome)}]: Az ${pNext} / Vm ${bNext} / Am ${tNext}`
      : '';
  return `Sequência [Núm, Cor]: ${seqText}${histNote}`;
}

function buildDualBetRiskSummary(
  side: 'P' | 'B',
  pSidePct: number,
  pTiePct: number,
  tieProtectionPct: number
): DualBetRiskSummary {
  const betOption: 'PT' | 'BT' = side === 'P' ? 'PT' : 'BT';
  const tiePct = clamp(tieProtectionPct > 0 ? tieProtectionPct : 10, 5, 30);
  const winProbPct = Number(clamp(pSidePct + pTiePct, 45, 78).toFixed(1));
  const lossProbPct = Number(Math.max(0, 100 - winProbPct).toFixed(1));

  // Base 100 unidades na cor principal + tiePct unidades no Empate
  const netOnColorWin = Number((100 - tiePct).toFixed(1));
  // Empate devolve 90% da cor (-10 unidades) + multiplica stake do Empate (4x a 88x)
  const netOnTieCoverMin = Number((-10 + tiePct * 4).toFixed(1));
  const netOnTieCoverMax = Number((-10 + tiePct * 88).toFixed(1));
  const netOnLoss = Number((-(100 + tiePct)).toFixed(1));

  // Média ponderada teórica do multiplicador do empate (~5.6x considerando frequência 2d6)
  const expectedTieReturn = -10 + tiePct * 5.6;
  const evUnits =
    (pSidePct / 100) * netOnColorWin +
    (pTiePct / 100) * expectedTieReturn +
    (lossProbPct / 100) * netOnLoss;
  const expectedValuePct = Number(((evUnits / (100 + tiePct)) * 100).toFixed(2));

  return {
    betOption,
    primaryLabel: side === 'P' ? 'Azul + Amarelo' : 'Vermelho + Amarelo',
    winProbPct,
    primaryColorProbPct: Number(pSidePct.toFixed(1)),
    tieCoverProbPct: Number(pTiePct.toFixed(1)),
    lossProbPct,
    netOnColorWin,
    netOnTieCoverMin,
    netOnTieCoverMax,
    netOnLoss,
    expectedValuePct,
    riskSummary: `Cobre ${winProbPct.toFixed(1)}% (${pSidePct.toFixed(1)}% cor + ${pTiePct.toFixed(1)}% empate). Se der Empate, devolve 90% da cor + ${tiePct}% × (4× a 88×) = +${netOnTieCoverMin.toFixed(0)}% a +${netOnTieCoverMax.toFixed(0)}% da stake.`,
  };
}

function evaluateChessScenarios(
  pSide: { P: number; B: number; T: number },
  surfLength: number,
  surfSide: 'P' | 'B' | null,
  blockedBySixRule: boolean,
  tiePaused: boolean,
  tiePressure: number,
  tieProtectionPct: number,
  scoreDiffPB: number,
  topPB: 'P' | 'B'
): ChessScenarioBranch[] {
  const pP = pSide.P / 100;
  const pB = pSide.B / 100;
  const pT = pSide.T / 100;
  const tieRatio = clamp(tieProtectionPct > 0 ? tieProtectionPct : 10, 5, 30) / 100;

  const branches: ChessScenarioBranch[] = [];

  if (!blockedBySixRule) {
    for (const side of ['P', 'B'] as const) {
      const pWin = side === 'P' ? pP : pB;
      const pLose = side === 'P' ? pB : pP;
      const evSingle = (pWin * 1.0 + pT * -0.1 + pLose * -1.0) * 100;
      const trapPenalty =
        surfSide === side && surfLength >= 5 ? -18 : surfSide && surfSide !== side && surfLength >= 3 ? -8 : 0;
      const edgeBonus = side === topPB ? Math.min(10, scoreDiffPB * 6) : -Math.min(8, scoreDiffPB * 5);
      const lookahead = Number(
        clamp(evSingle * 1.8 + (pWin - 0.4437) * 180 + trapPenalty + edgeBonus - (tiePaused ? 12 : 0), -40, 40).toFixed(1)
      );
      branches.push({
        action: side,
        actionLabel: formatBetOptionLabel(side),
        winCoverProbPct: Number((pWin * 100).toFixed(1)),
        expectedValuePct: Number(evSingle.toFixed(2)),
        worstCaseImpactPct: -100,
        lookaheadScore: lookahead,
        note: `Vitória ${sideNamePt(side)} (${(pWin * 100).toFixed(1)}%) · Risco Empate perde 10% · Cor oposta -100%`,
      });

      const dualAction: 'PT' | 'BT' = side === 'P' ? 'PT' : 'BT';
      const evDual =
        ((pWin * (1 - tieRatio) + pT * (-0.1 + tieRatio * 5.6) + pLose * -(1 + tieRatio)) / (1 + tieRatio)) * 100;
      const dualBonus =
        tiePressure >= 0.24 ? 10 : pT >= 0.115 ? 7 : 3;
      const dualLookahead = Number(
        clamp(
          evDual * 1.8 + ((pWin + pT) - 0.5563) * 150 + trapPenalty + edgeBonus + dualBonus - (tiePaused ? 10 : 0),
          -40,
          45
        ).toFixed(1)
      );
      branches.push({
        action: dualAction,
        actionLabel: formatBetOptionLabel(dualAction),
        winCoverProbPct: Number(((pWin + pT) * 100).toFixed(1)),
        expectedValuePct: Number(evDual.toFixed(2)),
        worstCaseImpactPct: Number((-(1 + tieRatio) * 100).toFixed(0)),
        lookaheadScore: dualLookahead,
        note: `Cobre ${sideNamePt(side)} + Empate (${((pWin + pT) * 100).toFixed(1)}%) · Escudo de empate 4×–88×`,
      });
    }
  }

  const evTie = (pT * 5.6 - (1 - pT) * 1.0) * 100;
  branches.push({
    action: 'T',
    actionLabel: formatBetOptionLabel('T'),
    winCoverProbPct: Number((pT * 100).toFixed(1)),
    expectedValuePct: Number(evTie.toFixed(2)),
    worstCaseImpactPct: -100,
    lookaheadScore: Number(clamp(evTie * 0.4 + (pT - 0.1127) * 260 - 6, -45, 25).toFixed(1)),
    note: `Empate Seco (${(pT * 100).toFixed(1)}% real): alta variância, paga 4× a 88×`,
  });

  branches.push({
    action: 'NONE',
    actionLabel: 'AGUARDAR (PROTEGER BANCA)',
    winCoverProbPct: 0,
    expectedValuePct: 0,
    worstCaseImpactPct: 0,
    lookaheadScore: blockedBySixRule ? 35 : tiePaused ? 16 : 0,
    note: blockedBySixRule
      ? 'Bloqueio Surf 6+ ativo: melhor jogada é não entrar.'
      : tiePaused
      ? 'Pausa pós-Empate: aguardar confirmação do fluxo.'
      : 'Risco zero — preserva banca até cenário com vantagem clara.',
  });

  return branches.sort((a, b) => b.lookaheadScore - a.lookaheadScore);
}

export function evaluateCurrentConsensus(
  rounds: BacBoRoundRecord[],
  strategyWeights?: Map<string, number>,
  options?: ConsensusOptions
): ConsensusEvaluation {
  const corteMinimoPct = options?.corteMinimoPct ?? 64;
  const maxGale = options?.maxGale ?? 0;
  const tieProtectionPct = options?.tieProtectionPct ?? 10;
  const damping = clamp(options?.calibrationDampingFactor ?? 1.0, 0.55, 1.0);
  const galeAdvice =
    maxGale === 0
      ? 'Aposta Recorrente Fixa (1× · Sem Martingale)'
      : 'Aposta Recorrente (1×)';

  const derivedRoads = analyzeDerivedRoads(rounds);
  const context: StrategyEvaluationContext = {
    persistentMemory: options?.persistentMemory ?? null,
    derivedRoads,
  };
  const signals = BACBO_STRATEGIES.map((s) => s.evaluate(rounds, context));
  const regimeInfo = detectMarketRegime(rounds);
  const tieInfo = computeTiePressure(rounds);
  const surf = analyzeStreaks(rounds).surf;
  const seqInsight = buildNumberColorSequenceInsight(rounds, options?.persistentMemory);

  const n = rounds.length;
  const sampleSufficient = n >= 12;
  const uncertaintyPct = Math.round(
    clamp(1.96 * Math.sqrt(0.25 / Math.max(4, n)) * 100, 3, 24)
  );

  // Probabilidades realistas ancoradas no baseline exato 2d6 vs 2d6 (44.37% / 44.37% / 11.27%)
  const priorK = 48;
  const pObsCount = rounds.filter((r) => r.outcome === 'P').length;
  const bObsCount = rounds.filter((r) => r.outcome === 'B').length;
  const tObsCount = rounds.filter((r) => r.outcome === 'T').length;

  let baseP =
    (((THEORETICAL_PLAYER_RATE_PCT / 100) * priorK + pObsCount) / (priorK + n)) * 100;
  let baseB =
    (((THEORETICAL_BANKER_RATE_PCT / 100) * priorK + bObsCount) / (priorK + n)) * 100;
  let baseT =
    (((THEORETICAL_TIE_RATE_PCT / 100) * priorK + tObsCount) / (priorK + n)) * 100;

  if (n < 5) {
    const emptyGates: EntryGateCheck[] = [
      {
        id: 'amostra_estradas',
        label: 'Amostra & Estradas (>=10 jogadas)',
        passed: false,
        detail: `${n}/10 jogadas registadas (mínimo 5 para formações Sniper/Escadinha)`,
      },
      {
        id: 'convergencia_estrategias',
        label: 'Convergência (>=2 estratégias)',
        passed: false,
        detail: 'Aguardar amostra inicial',
      },
      {
        id: 'estradas_derivadas',
        label: 'Estradas Derivadas sem Caos',
        passed: false,
        detail: 'Aguardar formação da Big Road',
      },
      {
        id: 'filtro_surf_empate',
        label: 'Sem Bloqueio Surf 6+ / Pós-Empate',
        passed: true,
        detail: 'Sem bloqueio ativo',
      },
      {
        id: 'corte_confianca',
        label: `Corte Mínimo >= ${corteMinimoPct}%`,
        passed: false,
        detail: `0% vs corte mínimo ${corteMinimoPct}%`,
      },
      {
        id: 'xadrez_valor',
        label: 'Cenário Xadrez supera Aguardar',
        passed: false,
        detail: 'Sem vantagem positiva',
      },
    ];
    return {
      signals,
      entryDecision: 'NAO_APOSTAR',
      entryGateChecks: emptyGates,
      finalSuggestion: 'NONE',
      recommendedBet: 'NONE',
      recommendedLabel: 'NÃO APOSTAR · AGUARDAR',
      tieHedgeActive: false,
      stakeSplitLabel: 'Aguardar cenário sólido',
      confidencePct: 0,
      realisticProbPct: 0,
      uncertaintyPct,
      sampleSufficient: false,
      corteMinimoPct,
      blockedReason: `Amostra insuficiente (${n}/5 jogadas mínimas · mínimo 10 para leitura multi-estradas).`,
      flipHandAlert: null,
      galeAdvice,
      dualBetRisk: null,
      chessScenarios: evaluateChessScenarios(
        { P: THEORETICAL_PLAYER_RATE_PCT, B: THEORETICAL_BANKER_RATE_PCT, T: THEORETICAL_TIE_RATE_PCT },
        0,
        null,
        false,
        false,
        0,
        tieProtectionPct,
        0,
        'P'
      ),
      numberColorSequenceInsight: seqInsight,
      marketRegime: regimeInfo.regime,
      marketRegimeLabel: regimeInfo.label,
      reasons: [`Não apostar: amostra inicial insuficiente (${n} jogadas).`],
      activeCount: 0,
      agreeingCount: 0,
      agreeingNames: [],
      statusLabel: 'DADOS INSUFICIENTES',
    };
  }

  const activeSignals = signals.filter((s) => s.active && s.suggestion !== 'NONE');
  const votes: Record<BacBoOutcome, StrategySignal[]> = { P: [], B: [], T: [] };
  const weightedScores: Record<BacBoOutcome, number> = { P: 0, B: 0, T: 0 };

  for (const sig of activeSignals) {
    if (sig.suggestion === 'NONE') continue;
    votes[sig.suggestion].push(sig);
    let w = strategyWeights?.get(sig.strategyId) ?? 1.0;

    if (regimeInfo.regime === 'SURF_TENDENCIA' && sig.strategyId === 'surf_mesma_cor') {
      w *= 1.3;
    } else if (regimeInfo.regime === 'ALTERNANCIA' && sig.strategyId === 'alternation_pingpong') {
      w *= 1.2;
    } else if (
      regimeInfo.regime === 'BLOCOS_REPETICAO' &&
      (sig.strategyId === 'sniper_2x2x2' || sig.strategyId === 'repetition_2_1')
    ) {
      w *= 1.2;
    }

    weightedScores[sig.suggestion] += sig.confidenceScore * w;
  }

  const rankedPB: ('P' | 'B')[] = (['P', 'B'] as ('P' | 'B')[]).sort(
    (a, b) =>
      weightedScores[b] - weightedScores[a] || votes[b].length - votes[a].length
  );
  const topPB = rankedPB[0];
  const otherPB = rankedPB[1];
  const scoreDiffPB = weightedScores[topPB] - weightedScores[otherPB];

  // Ajuste realista pequeno e limitado (nunca inflado artificialmente) com amortecimento por erro histórico
  const pbShift = clamp(scoreDiffPB * 2.2 * damping, 0, n >= 30 ? 7.5 : n >= 12 ? 4.5 : 2.0);
  if (topPB === 'P') {
    baseP += pbShift;
    baseB -= pbShift * 0.9;
    baseT -= pbShift * 0.1;
  } else if (scoreDiffPB > 0.1) {
    baseB += pbShift;
    baseP -= pbShift * 0.9;
    baseT -= pbShift * 0.1;
  }
  const tieShift = clamp((tieInfo.pressure - 0.25) * 7.5 * damping, -1.5, 5.5);
  baseT = clamp(baseT + tieShift, 7.5, 22.0);
  const pbNorm = 100 - baseT;
  const pbRawSum = baseP + baseB;
  baseP = (baseP / Math.max(1, pbRawSum)) * pbNorm;
  baseB = (baseB / Math.max(1, pbRawSum)) * pbNorm;

  const scenarios = evaluateChessScenarios(
    { P: baseP, B: baseB, T: baseT },
    surf.length,
    surf.side,
    surf.blockedBySixRule,
    surf.tiePaused,
    tieInfo.pressure,
    tieProtectionPct,
    scoreDiffPB,
    topPB
  );

  // Permite >= 70% apenas quando sustentado por amostra longa e validação fora da amostra >= 68%
  const strongValidatedOos =
    n >= 30 &&
    (options?.validatedOosSample ?? 0) >= 12 &&
    (options?.validatedOosHitRatePct ?? 0) >= 68;

  const computeHonestProbPct = (bet: BacBoBetOption): number => {
    if (bet === 'NONE') return 0;
    if (bet === 'T') return Number(clamp(baseT, 8, 22).toFixed(1));
    if (bet === 'P') {
      const cap = strongValidatedOos ? 72 : n >= 12 ? 59 : 48.5;
      return Number(clamp(baseP, 38, cap).toFixed(1));
    }
    if (bet === 'B') {
      const cap = strongValidatedOos ? 72 : n >= 12 ? 59 : 48.5;
      return Number(clamp(baseB, 38, cap).toFixed(1));
    }
    if (bet === 'PT') {
      const cap = strongValidatedOos ? 74 : n >= 12 ? 66 : 59.5;
      return Number(clamp(baseP + baseT, 48, cap).toFixed(1));
    }
    const cap = strongValidatedOos ? 74 : n >= 12 ? 66 : 59.5;
    return Number(clamp(baseB + baseT, 48, cap).toFixed(1));
  };

  // Escolha do candidato a validar pelos 6 critérios estritos (sem fallback artificial!)
  let candidateSide: BacBoSuggestion = 'NONE';
  let candidateWinners: StrategySignal[] = [];
  let rawConvergence = 0;

  if (votes.T.length >= 1 && tieInfo.pressure >= 0.72 && scoreDiffPB < 0.45) {
    candidateSide = 'T';
    candidateWinners = votes.T;
    rawConvergence = 58 + tieInfo.pressure * 18;
  } else if (votes[topPB].length > 0) {
    candidateSide = topPB;
    candidateWinners = votes[topPB];
    const avgSigConf =
      candidateWinners.reduce((acc, s) => acc + s.confidenceScore, 0) /
      Math.max(1, candidateWinners.length);
    rawConvergence =
      avgSigConf * 70 + Math.min(15, scoreDiffPB * 8.5) + Math.min(10, candidateWinners.length * 3.5);
  }

  const roundedConf = Math.round(clamp(rawConvergence, 0, 88));
  const hasExactFormation2Plus =
    candidateWinners.length >= 2 &&
    candidateWinners.some((w) => w.strategyId === 'sniper_2x2x2' || w.strategyId === 'escadinha_3_2_1');

  const noneBranch = scenarios.find((s) => s.action === 'NONE');
  const noneScore = noneBranch?.lookaheadScore ?? 0;

  let bestChessBranch: ChessScenarioBranch | undefined;
  if (candidateSide === 'T') {
    bestChessBranch = scenarios.find((s) => s.action === 'T');
  } else if (candidateSide === 'P' || candidateSide === 'B') {
    const dualCand: 'PT' | 'BT' = candidateSide === 'P' ? 'PT' : 'BT';
    const matching = scenarios.filter((s) => s.action === candidateSide || s.action === dualCand);
    bestChessBranch = matching.sort((a, b) => b.lookaheadScore - a.lookaheadScore)[0];
  }

  // 6 Critérios Rigorosos para aprovar "PODES APOSTAR"
  const gateSamplePassed =
    (n >= 10 && derivedRoads.bigRoadColumns.length >= 4) ||
    (n >= 5 && hasExactFormation2Plus);
  const gateConvergencePassed =
    candidateSide === 'T'
      ? votes.T.length >= 1 && tieInfo.pressure >= 0.72 && scoreDiffPB < 0.45
      : (candidateSide === 'P' || candidateSide === 'B') &&
        candidateWinners.length >= 2 &&
        scoreDiffPB >= 0.85 &&
        weightedScores[otherPB] <= weightedScores[topPB] * 0.45;
  const gateDerivedRoadsPassed =
    derivedRoads.choppyIndex < 0.72 &&
    !(derivedRoads.alignment === 'DIVIDIDO' && candidateWinners.length < 3);
  const gateSurfTiePassed =
    !surf.blockedBySixRule &&
    !(candidateSide !== 'T' && surf.tiePaused) &&
    !derivedRoads.justBrokeLongStreak;
  const gateCutPassed = candidateSide !== 'NONE' && roundedConf >= corteMinimoPct;
  const gateChessPassed = Boolean(
    bestChessBranch && bestChessBranch.lookaheadScore > 0 && bestChessBranch.lookaheadScore > noneScore
  );

  const entryGateChecks: EntryGateCheck[] = [
    {
      id: 'amostra_estradas',
      label: 'Amostra & Estradas (>=10 jogadas)',
      passed: gateSamplePassed,
      detail: `${n} jogadas · ${derivedRoads.bigRoadColumns.length} colunas Big Road`,
    },
    {
      id: 'convergencia_estrategias',
      label: 'Convergência (>=2 estratégias)',
      passed: gateConvergencePassed,
      detail:
        candidateSide === 'T'
          ? `Pressão Empate ${(tieInfo.pressure * 100).toFixed(0)}% (${votes.T.length} sinal)`
          : `${candidateWinners.length} a favor (${sideNamePt(topPB)}) vs ${votes[otherPB].length} contra · dif ${scoreDiffPB.toFixed(2)}`,
    },
    {
      id: 'estradas_derivadas',
      label: 'Estradas Derivadas sem Caos',
      passed: gateDerivedRoadsPassed,
      detail: `${derivedRoads.alignment.replace('_', ' ')} · caos ${(derivedRoads.choppyIndex * 100).toFixed(0)}%`,
    },
    {
      id: 'filtro_surf_empate',
      label: 'Sem Bloqueio Surf 6+ / Pós-Empate',
      passed: gateSurfTiePassed,
      detail: surf.blockedBySixRule
        ? surf.summary
        : surf.tiePaused
        ? 'Pausa obrigatória pós-Empate no Surf'
        : derivedRoads.justBrokeLongStreak
        ? 'Disrupção imediata pós-sequência longa (5+)'
        : 'Fluxo limpo sem bloqueios',
    },
    {
      id: 'corte_confianca',
      label: `Corte Mínimo >= ${corteMinimoPct}%`,
      passed: gateCutPassed,
      detail: `${roundedConf}% vs corte mínimo ${corteMinimoPct}%`,
    },
    {
      id: 'xadrez_valor',
      label: 'Cenário Xadrez supera Aguardar',
      passed: gateChessPassed,
      detail: bestChessBranch
        ? `${bestChessBranch.actionLabel}: ${bestChessBranch.lookaheadScore >= 0 ? '+' : ''}${bestChessBranch.lookaheadScore.toFixed(1)} vs Aguardar ${noneScore >= 0 ? '+' : ''}${noneScore.toFixed(1)}`
        : 'Sem cenário com vantagem sobre Aguardar',
    },
  ];

  const allGatesPassed = entryGateChecks.every((g) => g.passed) && candidateSide !== 'NONE';

  // Determina a aposta candidata (antes do bloqueio de corte) para simulação de sensibilidade 58%/64%/70%
  const hasOppositeColorNumberAlertPre = candidateWinners.some(
    (w) => w.strategyId === 'opposite_color_equal_numbers'
  );
  let candidateBetForSim: BacBoBetOption = 'NONE';
  if (candidateSide === 'T') {
    candidateBetForSim = 'T';
  } else if (candidateSide === 'P' || candidateSide === 'B') {
    const pSideSim = candidateSide === 'P' ? baseP : baseB;
    const dualCandSim: 'PT' | 'BT' = candidateSide === 'P' ? 'PT' : 'BT';
    const singleBranchSim = scenarios.find((b) => b.action === candidateSide);
    const dualBranchSim = scenarios.find((b) => b.action === dualCandSim);
    const chessPrefersDualSim = Boolean(
      dualBranchSim && singleBranchSim && dualBranchSim.lookaheadScore >= singleBranchSim.lookaheadScore
    );
    const shouldHedgeSim =
      tieInfo.pressure >= 0.24 ||
      tieInfo.roundsSinceLastTie >= 8 ||
      tieInfo.tiesLast10 >= 1 ||
      votes.T.length > 0 ||
      hasOppositeColorNumberAlertPre ||
      (chessPrefersDualSim && pSideSim < 51.5);
    candidateBetForSim = shouldHedgeSim ? dualCandSim : candidateSide;
  }

  if (!allGatesPassed) {
    const failedGates = entryGateChecks.filter((g) => !g.passed);
    let statusLabel: StrategyEngineReport['statusLabel'] = 'NÃO APOSTAR (AGUARDAR)';
    if (surf.blockedBySixRule) {
      statusLabel = 'BLOQUEADO (SURF 6+)';
    } else if (!gateSamplePassed) {
      statusLabel = 'DADOS INSUFICIENTES';
    } else if (votes.P.length >= 2 && votes.B.length >= 2 && scoreDiffPB < 0.85) {
      statusLabel = 'SINAIS CONTRADITÓRIOS';
    } else if (
      gateSamplePassed &&
      gateConvergencePassed &&
      gateDerivedRoadsPassed &&
      gateSurfTiePassed &&
      !gateCutPassed
    ) {
      statusLabel = 'CORTE ABAIXO DO MÍNIMO';
    }

    const blockSummary = failedGates.map((g) => `${g.label} (${g.detail})`).join(' · ');
    const waitReasons = [
      `NÃO APOSTAR: ${failedGates.length} critério(s) falharam — ${blockSummary}.`,
      derivedRoads.summary,
    ];

    return {
      signals,
      entryDecision: 'NAO_APOSTAR',
      entryGateChecks,
      finalSuggestion: 'NONE',
      recommendedBet: 'NONE',
      recommendedLabel:
        statusLabel === 'BLOQUEADO (SURF 6+)'
          ? 'BLOQUEADO (SURF 6+)'
          : 'NÃO APOSTAR · AGUARDAR',
      tieHedgeActive: false,
      stakeSplitLabel:
        statusLabel === 'CORTE ABAIXO DO MÍNIMO'
          ? `Abaixo do corte (${roundedConf}% < ${corteMinimoPct}%)`
          : 'Aguardar melhor cenário',
      confidencePct: Math.min(roundedConf, Math.max(0, corteMinimoPct - 1)),
      realisticProbPct: 0,
      uncertaintyPct,
      sampleSufficient,
      corteMinimoPct,
      blockedReason: blockSummary,
      flipHandAlert: null,
      galeAdvice,
      dualBetRisk: null,
      chessScenarios: scenarios,
      numberColorSequenceInsight: seqInsight,
      marketRegime: regimeInfo.regime,
      marketRegimeLabel: regimeInfo.label,
      reasons: waitReasons,
      activeCount: activeSignals.length,
      agreeingCount: 0,
      agreeingNames: [],
      statusLabel,
      rawConvergencePct: roundedConf,
      candidateBet: candidateBetForSim,
    };
  }

  // Todos os 6 critérios aprovados -> PODES APOSTAR
  let flipHandAlert: string | null = null;
  if (
    options?.previousSuggestedSide &&
    (options.previousSuggestedSide === 'P' || options.previousSuggestedSide === 'B') &&
    (candidateSide === 'P' || candidateSide === 'B') &&
    options.previousSuggestedSide !== candidateSide
  ) {
    flipHandAlert = `Virar a mão: leitura inverteu de ${sideNamePt(options.previousSuggestedSide)} para ${sideNamePt(candidateSide)} (convergência ${roundedConf}%)`;
  }

  if (candidateSide === 'T') {
    const honestTieProb = computeHonestProbPct('T');
    return {
      signals,
      entryDecision: 'PODES_APOSTAR',
      entryGateChecks,
      finalSuggestion: 'T',
      recommendedBet: 'T',
      recommendedLabel: formatBetOptionLabel('T'),
      tieHedgeActive: false,
      stakeSplitLabel: 'Entrada Seca no Amarelo (Empate)',
      confidencePct: Math.round(clamp(rawConvergence, corteMinimoPct, 78)),
      realisticProbPct: honestTieProb,
      uncertaintyPct,
      sampleSufficient,
      corteMinimoPct,
      blockedReason: null,
      flipHandAlert,
      galeAdvice,
      dualBetRisk: null,
      chessScenarios: scenarios,
      numberColorSequenceInsight: seqInsight,
      marketRegime: regimeInfo.regime,
      marketRegimeLabel: regimeInfo.label,
      reasons: [
        ...candidateWinners.map((w) => w.reason),
        `Probabilidade realista de Empate: ${honestTieProb.toFixed(1)}% ± ${uncertaintyPct}% (alta variância, multiplicador 4× a 88×).`,
      ],
      activeCount: activeSignals.length,
      agreeingCount: candidateWinners.length,
      agreeingNames: candidateWinners.map((w) => w.strategyName),
      statusLabel: 'PODES APOSTAR',
      rawConvergencePct: roundedConf,
      candidateBet: 'T',
    };
  }

  const primary = candidateSide as 'P' | 'B';
  const hasOppositeColorNumberAlert = candidateWinners.some(
    (w) => w.strategyId === 'opposite_color_equal_numbers'
  );
  const singleProb = primary === 'P' ? baseP : baseB;
  const dualBetCandidate: 'PT' | 'BT' = primary === 'P' ? 'PT' : 'BT';
  const singleBranch = scenarios.find((b) => b.action === primary);
  const dualBranch = scenarios.find((b) => b.action === dualBetCandidate);
  const chessPrefersDual = Boolean(
    dualBranch && singleBranch && dualBranch.lookaheadScore >= singleBranch.lookaheadScore
  );

  const shouldHedgeTie =
    tieInfo.pressure >= 0.24 ||
    tieInfo.roundsSinceLastTie >= 8 ||
    tieInfo.tiesLast10 >= 1 ||
    votes.T.length > 0 ||
    hasOppositeColorNumberAlert ||
    (chessPrefersDual && singleProb < 51.5);

  const recommendedBet: BacBoBetOption = shouldHedgeTie ? dualBetCandidate : primary;
  const realisticProbPct = computeHonestProbPct(recommendedBet);
  const dualBetRisk = shouldHedgeTie
    ? buildDualBetRiskSummary(
        primary,
        primary === 'P' ? baseP : baseB,
        baseT,
        tieProtectionPct
      )
    : null;

  const finalReasons = [
    ...candidateWinners.slice(0, 4).map((w) => w.reason),
    derivedRoads.summary,
  ];
  if (!sampleSufficient) {
    finalReasons.push(
      `Aviso estatístico: ${n} jogadas na mesa (mínimo 12 para leitura estável); probabilidade ancorada no padrão teórico dos dados.`
    );
  }
  if (shouldHedgeTie && dualBetRisk) {
    finalReasons.push(
      `Aposta Dupla recomendada (${dualBetRisk.primaryLabel}): probabilidade combinada realista ${realisticProbPct.toFixed(1)}% (±${uncertaintyPct}%). ${
        tieInfo.reason ? `Gatilho Empate: ${tieInfo.reason}.` : 'Protege 90% da cor + 4× a 88× em caso de Empate.'
      }`
    );
  }

  return {
    signals,
    entryDecision: 'PODES_APOSTAR',
    entryGateChecks,
    finalSuggestion: primary,
    recommendedBet,
    recommendedLabel: formatBetOptionLabel(recommendedBet),
    tieHedgeActive: shouldHedgeTie,
    stakeSplitLabel: shouldHedgeTie
      ? `Dupla: Cor ${sideNamePt(primary)} + ${tieProtectionPct}% Empate`
      : `Cor ${sideNamePt(primary)} (${realisticProbPct.toFixed(1)}% est.)`,
    confidencePct: roundedConf,
    realisticProbPct,
    uncertaintyPct,
    sampleSufficient,
    corteMinimoPct,
    blockedReason: null,
    flipHandAlert,
    galeAdvice,
    dualBetRisk,
    chessScenarios: scenarios,
    numberColorSequenceInsight: seqInsight,
    marketRegime: regimeInfo.regime,
    marketRegimeLabel: regimeInfo.label,
    reasons: finalReasons,
    activeCount: activeSignals.length,
    agreeingCount: candidateWinners.length,
    agreeingNames: candidateWinners.map((w) => w.strategyName),
    statusLabel: 'PODES APOSTAR',
    rawConvergencePct: roundedConf,
    candidateBet: recommendedBet,
  };
}

export interface StrategyEngineDetailedResult {
  report: StrategyEngineReport;
  roundEvaluations: (ConsensusEvaluation | undefined)[];
  calibrationDampingFactor: number;
}

export function runStrategyEngine(
  rounds: BacBoRoundRecord[],
  options?: ConsensusOptions
): StrategyEngineReport {
  return runStrategyEngineDetailed(rounds, options).report;
}

export function runStrategyEngineDetailed(
  rounds: BacBoRoundRecord[],
  options?: ConsensusOptions
): StrategyEngineDetailedResult {
  const perfMap = new Map<
    string,
    {
      hits: number;
      misses: number;
      priorHits: number;
      priorMisses: number;
      recent50Results: boolean[];
      recent25Results: boolean[];
      seqWinMap: Map<string, { wins: number; losses: number }>;
      adaptiveWeight: number;
    }
  >();

  for (const s of BACBO_STRATEGIES) {
    const memHist = options?.persistentMemory?.strategyHistory?.[s.id];
    const priorTotal = (memHist?.hits ?? 0) + (memHist?.misses ?? 0);
    const scale = priorTotal > 12 ? 12 / priorTotal : 1;
    const priorHits = (memHist?.hits ?? 0) * scale;
    const priorMisses = (memHist?.misses ?? 0) * scale;
    const initRate = (priorHits + 3 * 0.45) / (priorHits + priorMisses + 3);

    perfMap.set(s.id, {
      hits: 0,
      misses: 0,
      priorHits,
      priorMisses,
      recent50Results: [],
      recent25Results: [],
      seqWinMap: new Map(),
      adaptiveWeight: Number(clamp(0.35 + (initRate - 0.42) * 3.0, 0.4, 2.0).toFixed(2)),
    });
  }

  // Fator dinâmico de calibração aprendido dos erros reais anteriores (evita sobreconfiança)
  let predSum = 0;
  let actualHitSum = 0;
  let liveEvalCnt = 0;
  for (const r of rounds) {
    if (r.source !== 'import' && r.predictionBefore) {
      const b = r.predictionBefore.recommendedBet ?? r.predictionBefore.suggestion ?? 'NONE';
      if (b !== 'NONE') {
        const p =
          (r.predictionBefore.realisticProbPct ?? r.predictionBefore.confidencePct ?? 50) / 100;
        const hit = didBetOptionHit(b, r.outcome) ? 1 : 0;
        predSum += p;
        actualHitSum += hit;
        liveEvalCnt++;
      }
    }
  }
  let calibrationDampingFactor = 1.0;
  if (liveEvalCnt >= 5) {
    const gap = predSum / liveEvalCnt - actualHitSum / liveEvalCnt;
    if (gap > 0.04) {
      calibrationDampingFactor = Number(clamp(1.0 - gap * 1.4, 0.55, 1.0).toFixed(2));
    }
  }

  const currentWeights = () => {
    const map = new Map<string, number>();
    for (const [id, entry] of perfMap.entries()) {
      map.set(id, entry.adaptiveWeight);
    }
    return map;
  };

  // Otimização de velocidade O(N): limita o walk-forward às últimas 120 rodadas e prefixo limitado a 90 jogadas
  const n = rounds.length;
  const roundEvaluations: (ConsensusEvaluation | undefined)[] = new Array(n);
  const startIdx = Math.max(0, n - 120);
  let prevSuggested: BacBoSuggestion | null = null;

  for (let i = startIdx; i < n; i++) {
    const windowStart = Math.max(0, i - 90);
    const prefix = rounds.slice(windowStart, i);
    const weights = currentWeights();
    const consensus = evaluateCurrentConsensus(prefix, weights, {
      ...options,
      calibrationDampingFactor,
      previousSuggestedSide: prevSuggested,
    });
    roundEvaluations[i] = consensus;
    if (consensus.finalSuggestion === 'P' || consensus.finalSuggestion === 'B') {
      prevSuggested = consensus.finalSuggestion;
    }

    if (prefix.length < 3) continue;

    const actual = rounds[i].outcome;
    const seqKey = prefix
      .slice(-Math.min(3, prefix.length))
      .map((r) => r.outcome)
      .join('-');

    for (const sig of consensus.signals) {
      if (!sig.active || sig.suggestion === 'NONE') continue;
      const entry = perfMap.get(sig.strategyId)!;
      const isHit = sig.suggestion === actual;
      if (isHit) entry.hits++;
      else entry.misses++;

      entry.recent50Results.push(isHit);
      if (entry.recent50Results.length > 50) entry.recent50Results.shift();

      entry.recent25Results.push(isHit);
      if (entry.recent25Results.length > 25) entry.recent25Results.shift();

      const seqEntry = entry.seqWinMap.get(seqKey) ?? { wins: 0, losses: 0 };
      if (isHit) seqEntry.wins++;
      else seqEntry.losses++;
      entry.seqWinMap.set(seqKey, seqEntry);

      const totalEff = entry.hits + entry.misses + entry.priorHits + entry.priorMisses;
      const effHits = entry.hits + entry.priorHits;
      const bayesianRate = (effHits + 3 * 0.45) / (totalEff + 3);
      const r25Hits = entry.recent25Results.filter(Boolean).length;
      const recentRate =
        entry.recent25Results.length >= 4
          ? r25Hits / entry.recent25Results.length
          : bayesianRate;
      const blended = bayesianRate * 0.45 + recentRate * 0.55;
      entry.adaptiveWeight = Number(
        clamp(0.35 + (blended - 0.42) * 3.0, 0.25, 2.2).toFixed(2)
      );
    }
  }

  // Calcula validação OOS sobre a porção final do walk-forward para liberar >70% apenas se comprovado
  let oosSample = 0;
  let oosHits = 0;
  const oosStart = Math.max(startIdx, Math.floor(n * 0.7));
  for (let i = oosStart; i < n; i++) {
    const ev = roundEvaluations[i];
    if (ev && ev.recommendedBet !== 'NONE') {
      oosSample++;
      if (didBetOptionHit(ev.recommendedBet, rounds[i].outcome)) oosHits++;
    }
  }
  const oosRatePct = oosSample > 0 ? (oosHits / oosSample) * 100 : 0;

  const finalWeights = currentWeights();
  const current = evaluateCurrentConsensus(rounds.slice(Math.max(0, n - 180)), finalWeights, {
    ...options,
    calibrationDampingFactor,
    validatedOosSample: oosSample,
    validatedOosHitRatePct: oosRatePct,
    previousSuggestedSide: prevSuggested,
  });
  const currentSigMap = new Map(current.signals.map((s) => [s.strategyId, s]));

  const strategies: StrategyPerformance[] = BACBO_STRATEGIES.map((s) => {
    const entry = perfMap.get(s.id)!;
    const total = entry.hits + entry.misses;
    const rate = total > 0 ? (entry.hits / total) * 100 : 0;
    const last50Hits = entry.recent50Results.filter(Boolean).length;
    const last50Samples = entry.recent50Results.length;
    const last50Rate = last50Samples > 0 ? (last50Hits / last50Samples) * 100 : 0;

    const r25Hits = entry.recent25Results.filter(Boolean).length;
    const r25Samples = entry.recent25Results.length;
    const r25Rate = r25Samples > 0 ? (r25Hits / r25Samples) * 100 : 0;

    const seqEntries = Array.from(entry.seqWinMap.entries()).map(([seq, counts]) => ({
      seq,
      total: counts.wins + counts.losses,
      rate: counts.wins / Math.max(1, counts.wins + counts.losses),
      wins: counts.wins,
      losses: counts.losses,
    }));

    const bestSequences = seqEntries
      .filter((x) => x.total >= 2 && x.wins > x.losses)
      .sort((a, b) => b.rate - a.rate || b.total - a.total)
      .slice(0, 3)
      .map((x) => `${x.seq} (${x.wins}/${x.total})`);

    const worstSequences = seqEntries
      .filter((x) => x.total >= 2 && x.losses > x.wins)
      .sort((a, b) => a.rate - b.rate || b.total - a.total)
      .slice(0, 3)
      .map((x) => `${x.seq} (${x.wins}/${x.total})`);

    return {
      id: s.id,
      name: s.name,
      description: s.description,
      activationConditions: s.activationConditions,
      suggestionsCount: total,
      hits: entry.hits,
      misses: entry.misses,
      hitRatePct: rate,
      last50HitRatePct: last50Rate,
      last50Samples,
      recent25HitRatePct: r25Rate,
      recent25Samples: r25Samples,
      adaptiveWeight: entry.adaptiveWeight,
      bestSequences,
      worstSequences,
      currentSignal:
        currentSigMap.get(s.id) ?? makeInactive(s.id, s.name, 'Inativa'),
    };
  });

  const qualifiedBest = [...strategies]
    .filter((s) => s.suggestionsCount >= 4)
    .sort(
      (a, b) =>
        b.adaptiveWeight - a.adaptiveWeight ||
        b.hitRatePct - a.hitRatePct ||
        b.suggestionsCount - a.suggestionsCount
    )[0];

  return {
    report: {
      strategies,
      entryDecision: current.entryDecision,
      entryGateChecks: current.entryGateChecks,
      finalSuggestion: current.finalSuggestion,
      recommendedBet: current.recommendedBet,
      recommendedLabel: current.recommendedLabel,
      tieHedgeActive: current.tieHedgeActive,
      stakeSplitLabel: current.stakeSplitLabel,
      confidencePct: current.confidencePct,
      realisticProbPct: current.realisticProbPct,
      uncertaintyPct: current.uncertaintyPct,
      sampleSufficient: current.sampleSufficient,
      corteMinimoPct: current.corteMinimoPct,
      blockedReason: current.blockedReason,
      flipHandAlert: current.flipHandAlert,
      galeAdvice: current.galeAdvice,
      dualBetRisk: current.dualBetRisk,
      chessScenarios: current.chessScenarios,
      numberColorSequenceInsight: current.numberColorSequenceInsight,
      marketRegime: current.marketRegime,
      marketRegimeLabel: current.marketRegimeLabel,
      reasons: current.reasons,
      activeCount: current.activeCount,
      agreeingCount: current.agreeingCount,
      totalStrategies: BACBO_STRATEGIES.length,
      agreeingNames: current.agreeingNames,
      bestStrategyName: qualifiedBest ? qualifiedBest.name : null,
      statusLabel: current.statusLabel,
    },
    roundEvaluations,
    calibrationDampingFactor,
  };
}
