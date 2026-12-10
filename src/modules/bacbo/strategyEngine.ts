import { BEAD_PLATE_ROWS, formatBetOptionLabel } from './bacboHistory';
import { analyzeStreaks } from './streakEngine';
import {
  BacBoBetOption,
  BacBoOutcome,
  BacBoRoundRecord,
  BacBoSuggestion,
  MarketRegime,
  StrategyEngineReport,
  StrategyPerformance,
  StrategySignal,
} from './types';

export interface StrategyDefinition {
  id: string;
  name: string;
  description: string;
  activationConditions: string;
  evaluate: (rounds: BacBoRoundRecord[]) => StrategySignal;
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
      label: 'Mesa em Blocos 2x / Repetição',
    };
  }
  return { regime: 'EQUILIBRADO', label: 'Mesa Mista / Equilibrada' };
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
    reasons.push('Empate acabou de sair (risco de repetição ou transição)');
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
    id: 'surf_mesma_cor',
    name: 'Detector de Surf (Mesma Cor)',
    description:
      'Identifica quando uma cor (Azul ou Vermelho) inicia ou mantém um Surf (sequência seguida) e valida se a mesa costuma continuar.',
    activationConditions: 'Sequência ativa >= 2x da mesma cor com perfil de Surf nesta mesa.',
    evaluate: (rounds) => {
      const id = 'surf_mesma_cor';
      const name = 'Detector de Surf (Mesma Cor)';
      if (rounds.length < 3) {
        return makeInactive(id, name, 'Mínimo 3 rodadas necessárias', 'Surf');
      }
      const streaks = analyzeStreaks(rounds);
      const surf = streaks.surf;
      if (!surf.side || (surf.status !== 'SURF_ATIVO' && surf.status !== 'INICIO_SURF')) {
        return makeInactive(id, name, surf.summary, 'Surf');
      }
      const sideLabel = surf.side === 'P' ? 'Azul' : 'Vermelho';
      const conf =
        surf.status === 'SURF_ATIVO'
          ? clamp(0.62 + (surf.continuationProbPct - 50) * 0.006, 0.58, 0.84)
          : clamp(0.55 + (surf.continuationProbPct - 48) * 0.005, 0.54, 0.72);
      return {
        strategyId: id,
        strategyName: name,
        active: true,
        suggestion: surf.side,
        reason:
          surf.status === 'SURF_ATIVO'
            ? `Surf de ${sideLabel} ativo (${surf.length}x seguidas · cont. ${surf.continuationProbPct.toFixed(0)}%)`
            : `Início de Surf em ${sideLabel} (2x seguidas · histórico vira 3x+ em ${surf.continuationProbPct.toFixed(0)}%)`,
        patternTag: 'Surf',
        confidenceScore: conf,
      };
    },
  },
  {
    id: 'surf_breaker',
    name: 'Quebra de Surf / Reversão',
    description:
      'Sinaliza troca para a cor oposta quando uma sequência atinge exaustão ou quando a mesa historicamente quebra nesse tamanho.',
    activationConditions: 'Corrida P/B >= 2x com histórico claro de quebra na mesa.',
    evaluate: (rounds) => {
      const id = 'surf_breaker';
      const name = 'Quebra de Surf / Reversão';
      if (rounds.length < 6) {
        return makeInactive(id, name, 'Mínimo 6 rodadas necessárias', 'Quebra de Surf');
      }
      const streaks = analyzeStreaks(rounds);
      const surf = streaks.surf;
      if (!surf.side || surf.recommendation !== 'QUEBRAR' || surf.sampleCount < 2) {
        return makeInactive(id, name, 'Sem sinal empírico de quebra de sequência', 'Quebra de Surf');
      }
      const opp: BacBoOutcome = surf.side === 'P' ? 'B' : 'P';
      const sideLabel = surf.side === 'P' ? 'Azul' : 'Vermelho';
      const oppLabel = opp === 'P' ? 'Azul' : 'Vermelho';
      return {
        strategyId: id,
        strategyName: name,
        active: true,
        suggestion: opp,
        reason: `Sequência ${surf.length}x ${sideLabel} tende a quebrar nesta mesa (${surf.breakProbPct.toFixed(0)}% para ${oppLabel})`,
        patternTag: 'Quebra de Surf',
        confidenceScore: clamp(surf.breakProbPct / 100, 0.54, 0.8),
      };
    },
  },
  {
    id: 'alternation_pingpong',
    name: 'Estratégia de Alternância (Ping-Pong)',
    description:
      'Deteta sequências alternadas (Azul-Vermelho-Azul) e confirma se a alternância se sustenta na mesa.',
    activationConditions: 'Últimas 3 rodadas alternadas entre Azul e Vermelho sem Empate.',
    evaluate: (rounds) => {
      const id = 'alternation_pingpong';
      const name = 'Estratégia de Alternância (Ping-Pong)';
      if (rounds.length < 3) {
        return makeInactive(id, name, 'Mínimo 3 rodadas necessárias', 'Ping-Pong');
      }
      const tail3 = rounds.slice(-3).map((r) => r.outcome);
      if (tail3.includes('T')) {
        return makeInactive(id, name, 'Empate recente interrompeu alternância pura', 'Ping-Pong');
      }
      const isAlt = tail3[0] !== tail3[1] && tail3[1] !== tail3[2];
      if (!isAlt) {
        return makeInactive(id, name, 'Sem sequência alternada nas últimas 3 rodadas', 'Ping-Pong');
      }
      // Mede quantas vezes alternância 3x continuou para 4x nesta mesa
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
      const expectedFlip: BacBoOutcome = tail3[2] === 'P' ? 'B' : 'P';
      if (altCont + altBreak >= 4 && altBreak > altCont + 1) {
        return makeInactive(
          id,
          name,
          `Ping-Pong tem falhado nesta mesa (${altCont}/${altCont + altBreak})`,
          'Ping-Pong'
        );
      }
      const conf =
        altCont + altBreak >= 3
          ? clamp(altCont / (altCont + altBreak), 0.56, 0.78)
          : 0.62;
      return {
        strategyId: id,
        strategyName: name,
        active: true,
        suggestion: expectedFlip,
        reason: `Ping-Pong ativo (${tail3.join('-')}) aponta para ${expectedFlip === 'P' ? 'Azul' : 'Vermelho'}`,
        patternTag: 'Ping-Pong',
        confidenceScore: conf,
      };
    },
  },
  {
    id: 'repetition_2_1',
    name: 'Padrões de Repetição (2-1 e 2-2)',
    description:
      'Identifica ciclos de repetição 2-1 (P-P-B-P-P) e blocos duplos 2-2 (P-P-B-B-P-P).',
    activationConditions: 'Formação 2-1 ou bloco duplo 2-2 reconhecido na cauda.',
    evaluate: (rounds) => {
      const id = 'repetition_2_1';
      const name = 'Padrões de Repetição (2-1 e 2-2)';
      if (rounds.length < 3) {
        return makeInactive(id, name, 'Mínimo 3 rodadas necessárias', 'Padrão 2-1');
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
            confidenceScore: 0.68,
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
            confidenceScore: 0.68,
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
            confidenceScore: 0.65,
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
            confidenceScore: 0.65,
          };
        }
      }
      if (rounds.length >= 4) {
        const tail4 = rounds.slice(-4).map((r) => r.outcome).join('-');
        if (tail4 === 'P-P-B-B') {
          return {
            strategyId: id,
            strategyName: name,
            active: true,
            suggestion: 'P',
            reason: 'Bloco 2-2 (P-P-B-B -> retorno para Azul)',
            patternTag: 'Padrão 2-1',
            confidenceScore: 0.6,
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
            confidenceScore: 0.6,
          };
        }
      }
      const tail3 = rounds.slice(-3).map((r) => r.outcome).join('-');
      if (tail3 === 'B-B-P') {
        return {
          strategyId: id,
          strategyName: name,
          active: true,
          suggestion: 'B',
          reason: 'Bloco 2-1 iniciado (B-B-P -> retorno para Vermelho)',
          patternTag: 'Padrão 2-1',
          confidenceScore: 0.56,
        };
      }
      if (tail3 === 'P-P-B') {
        return {
          strategyId: id,
          strategyName: name,
          active: true,
          suggestion: 'P',
          reason: 'Bloco 2-1 iniciado (P-P-B -> retorno para Azul)',
          patternTag: 'Padrão 2-1',
          confidenceScore: 0.56,
        };
      }
      return makeInactive(id, name, 'Sem ciclo 2-1 ou 2-2 na cauda', 'Padrão 2-1');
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
            if (conf >= 0.55) {
              return {
                strategyId: id,
                strategyName: name,
                active: true,
                suggestion: top,
                reason: `Bloco ${tail} repetido ${matches}x (seguiu ${top === 'P' ? 'Azul' : 'Vermelho'} em ${counts[top]}/${matches})`,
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
      'Calcula probabilidades condicionais após os últimos 1–2 resultados da mesa atual.',
    activationConditions: 'Vantagem condicional >= 12 p.p. entre Azul e Vermelho.',
    evaluate: (rounds) => {
      const id = 'markov_transition';
      const name = 'Matriz de Transição (Ordem 1 & 2)';
      if (rounds.length < 6) {
        return makeInactive(id, name, 'Mínimo 6 rodadas para transição', 'Alternância');
      }

      // Tenta ordem 2 primeiro se tiver >= 4 amostras
      if (rounds.length >= 12) {
        const p2 = rounds[rounds.length - 2].outcome;
        const p1 = rounds[rounds.length - 1].outcome;
        const c2: Record<BacBoOutcome, number> = { P: 0, B: 0, T: 0 };
        for (let i = 0; i < rounds.length - 2; i++) {
          if (rounds[i].outcome === p2 && rounds[i + 1].outcome === p1) {
            c2[rounds[i + 2].outcome]++;
          }
        }
        const pb2 = c2.P + c2.B;
        if (pb2 >= 4) {
          const pShare2 = c2.P / pb2;
          const bShare2 = c2.B / pb2;
          if (Math.abs(pShare2 - bShare2) >= 0.18) {
            const winner: BacBoOutcome = pShare2 > bShare2 ? 'P' : 'B';
            return {
              strategyId: id,
              strategyName: name,
              active: true,
              suggestion: winner,
              reason: `Após ${p2}-${p1}: ${winner === 'P' ? 'Azul' : 'Vermelho'} venceu ${Math.max(c2.P, c2.B)}/${pb2}`,
              patternTag: 'Alternância',
              confidenceScore: Math.max(pShare2, bShare2),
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
      if (pbTotal < 3) {
        return makeInactive(id, name, 'Amostra de transição insuficiente', 'Alternância');
      }
      const pShare = counts.P / pbTotal;
      const bShare = counts.B / pbTotal;
      if (Math.abs(pShare - bShare) < 0.12) {
        return makeInactive(id, name, 'Transição Azul/Vermelho equilibrada após último resultado', 'Alternância');
      }
      const winner: BacBoOutcome = pShare > bShare ? 'P' : 'B';
      return {
        strategyId: id,
        strategyName: name,
        active: true,
        suggestion: winner,
        reason: `Após ${last}: ${winner === 'P' ? 'Azul' : 'Vermelho'} ocorreu ${Math.max(counts.P, counts.B)}/${pbTotal} vezes`,
        patternTag: 'Alternância',
        confidenceScore: Math.max(pShare, bShare),
      };
    },
  },
  {
    id: 'adaptive_learned_patterns',
    name: 'Aprendizagem Dinâmica por Jogada',
    description:
      'Descobre e valida em tempo real as micro-regras de 2 e 3 passos com maior taxa Bayesiana de acerto nesta mesa.',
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
          // Suavização Bayesiana Beta(2, 2) evita sobreajuste em amostras pequenas
          const pBayes = (pCount + 2) / (totalPB + 4);
          const bBayes = (bCount + 2) / (totalPB + 4);
          const maxB = Math.max(pBayes, bBayes);
          if (maxB >= 0.56 && maxB > bestScore) {
            bestScore = maxB;
            bestPick = pBayes > bBayes ? 'P' : 'B';
            bestDesc = `Regra aprendida [${tail}] → ${bestPick === 'P' ? 'Azul' : 'Vermelho'} (${Math.max(pCount, bCount)}/${totalPB} · ${Math.round(maxB * 100)}%)`;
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
    id: 'bead_plate_row_col',
    name: 'Padrões de Linha (Grelha 6×N)',
    description: 'Analisa a tendência da mesma linha (1..6) na grelha Bead Plate.',
    activationConditions: 'Pelo menos 3 ocorrências anteriores na mesma linha com viés claro.',
    evaluate: (rounds) => {
      const id = 'bead_plate_row_col';
      const name = 'Padrões de Linha (Grelha 6×N)';
      if (rounds.length < 18) {
        return makeInactive(id, name, 'Mínimo 18 rodadas (3 colunas) para padrões de linha', 'Padrões de Linha');
      }
      const nextRow = rounds.length % BEAD_PLATE_ROWS;
      const rowHistory = rounds.filter((_, idx) => idx % BEAD_PLATE_ROWS === nextRow);
      const p = rowHistory.filter((r) => r.outcome === 'P').length;
      const b = rowHistory.filter((r) => r.outcome === 'B').length;
      const totalPB = p + b;
      if (totalPB < 3 || Math.abs(p - b) < 2) {
        return makeInactive(id, name, `Linha ${nextRow + 1} sem predominância estatística`, 'Padrões de Linha');
      }
      const pick: BacBoOutcome = p > b ? 'P' : 'B';
      return {
        strategyId: id,
        strategyName: name,
        active: true,
        suggestion: pick,
        reason: `Linha ${nextRow + 1} favorece ${pick === 'P' ? 'Azul' : 'Vermelho'} (${Math.max(p, b)}/${totalPB})`,
        patternTag: 'Padrões de Linha',
        confidenceScore: Math.max(p, b) / totalPB,
      };
    },
  },
  {
    id: 'totals_momentum',
    name: 'Momentum de Totais (2–12)',
    description: 'Avalia força recente dos totais Azul vs Vermelho quando os números são fornecidos.',
    activationConditions: 'Pelo menos 3 rodadas recentes com totais P e B registados.',
    evaluate: (rounds) => {
      const id = 'totals_momentum';
      const name = 'Momentum de Totais (2–12)';
      const withTotals = rounds.filter(
        (r) => r.playerTotal !== null && r.bankerTotal !== null
      );
      if (withTotals.length < 3) {
        return makeInactive(id, name, 'Totais individuais opcionais não preenchidos', 'Padrões de Totais');
      }
      const recent = withTotals.slice(-8);
      let sumP = 0;
      let sumB = 0;
      for (const r of recent) {
        sumP += r.playerTotal!;
        sumB += r.bankerTotal!;
      }
      const avgP = sumP / recent.length;
      const avgB = sumB / recent.length;
      if (Math.abs(avgP - avgB) < 0.7) {
        return makeInactive(
          id,
          name,
          `Médias equilibradas (Azul ${avgP.toFixed(1)} vs Vermelho ${avgB.toFixed(1)})`,
          'Padrões de Totais'
        );
      }
      const pick: BacBoOutcome = avgP > avgB ? 'P' : 'B';
      return {
        strategyId: id,
        strategyName: name,
        active: true,
        suggestion: pick,
        reason: `Média de dados favorece ${pick === 'P' ? 'Azul' : 'Vermelho'} (${avgP.toFixed(1)} vs ${avgB.toFixed(1)})`,
        patternTag: 'Padrões de Totais',
        confidenceScore: Math.min(0.75, 0.5 + Math.abs(avgP - avgB) / 10),
      };
    },
  },
  {
    id: 'tie_observer',
    name: 'Cluster & Proteção de Empate (Amarelo)',
    description:
      'Deteta agrupamentos de Empates para sugerir Amarelo direto ou proteção Dupla (Azul+Amarelo / Vermelho+Amarelo).',
    activationConditions: 'Cluster recente (>= 2 em 8 ou >= 3 em 15) de Amarelo.',
    evaluate: (rounds) => {
      const id = 'tie_observer';
      const name = 'Cluster & Proteção de Empate (Amarelo)';
      if (rounds.length < 10) {
        return makeInactive(id, name, 'Amostra mínima de 10 rodadas para análise de Empate', 'Empates');
      }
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
          confidenceScore: 0.56,
        };
      }
      return makeInactive(id, name, 'Frequência de Amarelo dentro da faixa padrão', 'Empates');
    },
  },
];

export interface ConsensusEvaluation {
  signals: StrategySignal[];
  finalSuggestion: BacBoSuggestion;
  recommendedBet: BacBoBetOption;
  recommendedLabel: string;
  tieHedgeActive: boolean;
  stakeSplitLabel: string;
  confidencePct: number;
  marketRegime: MarketRegime;
  marketRegimeLabel: string;
  reasons: string[];
  activeCount: number;
  agreeingCount: number;
  agreeingNames: string[];
  statusLabel: StrategyEngineReport['statusLabel'];
}

export function evaluateCurrentConsensus(
  rounds: BacBoRoundRecord[],
  strategyWeights?: Map<string, number>
): ConsensusEvaluation {
  const signals = BACBO_STRATEGIES.map((s) => s.evaluate(rounds));
  const regimeInfo = detectMarketRegime(rounds);
  const tieInfo = computeTiePressure(rounds);

  if (rounds.length < 3) {
    return {
      signals,
      finalSuggestion: 'NONE',
      recommendedBet: 'NONE',
      recommendedLabel: 'AGUARDAR',
      tieHedgeActive: false,
      stakeSplitLabel: 'Aguardar',
      confidencePct: 0,
      marketRegime: regimeInfo.regime,
      marketRegimeLabel: regimeInfo.label,
      reasons: [`Amostra inicial (${rounds.length}/3 jogadas mínimas para leitura).`],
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

    // Alinha peso ao regime atual da mesa
    if (regimeInfo.regime === 'SURF_TENDENCIA' && sig.strategyId === 'surf_mesma_cor') {
      w *= 1.35;
    } else if (regimeInfo.regime === 'ALTERNANCIA' && sig.strategyId === 'alternation_pingpong') {
      w *= 1.25;
    } else if (regimeInfo.regime === 'BLOCOS_REPETICAO' && sig.strategyId === 'repetition_2_1') {
      w *= 1.25;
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
  const earlyLabel: StrategyEngineReport['statusLabel'] =
    rounds.length < 8 ? 'DADOS INSUFICIENTES' : 'PADRÃO IDENTIFICADO';

  const finalizeRecommendation = (
    primary: BacBoSuggestion,
    reasons: string[],
    winners: StrategySignal[],
    rawConf: number,
    statusLabel: StrategyEngineReport['statusLabel']
  ): ConsensusEvaluation => {
    if (primary === 'NONE') {
      return {
        signals,
        finalSuggestion: 'NONE',
        recommendedBet: 'NONE',
        recommendedLabel: formatBetOptionLabel('NONE'),
        tieHedgeActive: false,
        stakeSplitLabel: 'Aguardar melhor leitura',
        confidencePct: Math.round(clamp(rawConf, 0, 48)),
        marketRegime: regimeInfo.regime,
        marketRegimeLabel: regimeInfo.label,
        reasons,
        activeCount: activeSignals.length,
        agreeingCount: 0,
        agreeingNames: [],
        statusLabel,
      };
    }

    if (primary === 'T') {
      return {
        signals,
        finalSuggestion: 'T',
        recommendedBet: 'T',
        recommendedLabel: formatBetOptionLabel('T'),
        tieHedgeActive: false,
        stakeSplitLabel: '100% Amarelo (Empate)',
        confidencePct: Math.round(clamp(rawConf, 45, 78)),
        marketRegime: regimeInfo.regime,
        marketRegimeLabel: regimeInfo.label,
        reasons,
        activeCount: activeSignals.length,
        agreeingCount: winners.length,
        agreeingNames: winners.map((w) => w.strategyName),
        statusLabel,
      };
    }

    // Decisão de Aposta Dupla (Azul + Amarelo ou Vermelho + Amarelo) quando pressão de Empate é relevante
    const shouldHedgeTie = tieInfo.pressure >= 0.46 || votes.T.length > 0;
    const recommendedBet: BacBoBetOption = shouldHedgeTie
      ? primary === 'P'
        ? 'PT'
        : 'BT'
      : primary;

    const finalReasons =
      shouldHedgeTie && tieInfo.reason
        ? [...reasons, `Cobertura dupla no Amarelo sugerida: ${tieInfo.reason}`]
        : reasons;

    return {
      signals,
      finalSuggestion: primary,
      recommendedBet,
      recommendedLabel: formatBetOptionLabel(recommendedBet),
      tieHedgeActive: shouldHedgeTie,
      stakeSplitLabel: shouldHedgeTie
        ? `80% ${primary === 'P' ? 'Azul' : 'Vermelho'} · 20% Amarelo`
        : `100% ${primary === 'P' ? 'Azul' : 'Vermelho'}`,
      confidencePct: Math.round(clamp(rawConf, 50, 92)),
      marketRegime: regimeInfo.regime,
      marketRegimeLabel: regimeInfo.label,
      reasons: finalReasons,
      activeCount: activeSignals.length,
      agreeingCount: winners.length,
      agreeingNames: winners.map((w) => w.strategyName),
      statusLabel,
    };
  };

  // 1. Se cluster extremo de Amarelo (Empate) sem vantagem forte de P/B
  if (votes.T.length >= 1 && tieInfo.pressure >= 0.68 && scoreDiffPB < 0.55) {
    return finalizeRecommendation(
      'T',
      votes.T.map((w) => w.reason),
      votes.T,
      58 + tieInfo.pressure * 18,
      earlyLabel
    );
  }

  // 2. Vantagem clara ponderada por aprendizagem online entre Azul (P) e Vermelho (B)
  if (votes[topPB].length >= 1 && scoreDiffPB >= 0.35) {
    const winners = votes[topPB];
    const avgSigConf =
      winners.reduce((acc, s) => acc + s.confidenceScore, 0) / Math.max(1, winners.length);
    const confPct =
      avgSigConf * 75 + Math.min(18, scoreDiffPB * 12) + Math.min(8, winners.length * 2);
    return finalizeRecommendation(
      topPB,
      winners.slice(0, 4).map((w) => w.reason),
      winners,
      confPct,
      earlyLabel
    );
  }

  // 3. Conflito real quando há estratégias fortes em ambos os lados
  if (votes.P.length >= 2 && votes.B.length >= 2 && scoreDiffPB < 0.35) {
    return finalizeRecommendation(
      'NONE',
      [
        `Sinais divididos (${votes.P.length} Azul vs ${votes.B.length} Vermelho · diferença ${scoreDiffPB.toFixed(2)}). Aguardar definição.`,
      ],
      [],
      36,
      'SINAIS CONTRADITÓRIOS'
    );
  }

  // 4. Janela recente empírica se não houve conflito 2v2
  const recent = rounds.slice(-12);
  const pCount = recent.filter((r) => r.outcome === 'P').length;
  const bCount = recent.filter((r) => r.outcome === 'B').length;
  const pbSum = pCount + bCount;
  const minEdge = pbSum <= 5 ? 1 : 2;

  if (Math.abs(pCount - bCount) >= minEdge) {
    const pick: 'P' | 'B' = pCount > bCount ? 'P' : 'B';
    const baseSignal =
      votes[pick].length > 0
        ? votes[pick]
        : [
            {
              strategyId: 'recent_balance',
              strategyName: 'Tendência Empírica Recente',
              active: true,
              suggestion: pick,
              reason: `Tendência recente: ${pick === 'P' ? 'Azul' : 'Vermelho'} venceu ${Math.max(pCount, bCount)} de ${pbSum} decisões`,
              patternTag: 'Tendência',
              confidenceScore: 0.54,
            },
          ];
    return finalizeRecommendation(
      pick,
      baseSignal.map((w) => w.reason),
      baseSignal,
      54 + Math.abs(pCount - bCount) * 3,
      earlyLabel
    );
  }

  return finalizeRecommendation(
    'NONE',
    [`Equilíbrio entre Azul (${pCount}) e Vermelho (${bCount}) nas últimas ${recent.length} jogadas.`],
    [],
    32,
    activeSignals.length >= 2 ? 'SINAIS CONTRADITÓRIOS' : 'DADOS INSUFICIENTES'
  );
}

export interface StrategyEngineDetailedResult {
  report: StrategyEngineReport;
  roundEvaluations: ConsensusEvaluation[];
}

export function runStrategyEngine(rounds: BacBoRoundRecord[]): StrategyEngineReport {
  return runStrategyEngineDetailed(rounds).report;
}

export function runStrategyEngineDetailed(
  rounds: BacBoRoundRecord[]
): StrategyEngineDetailedResult {
  const perfMap = new Map<
    string,
    {
      hits: number;
      misses: number;
      recent50Results: boolean[];
      recent25Results: boolean[];
      seqWinMap: Map<string, { wins: number; losses: number }>;
      adaptiveWeight: number;
    }
  >();

  for (const s of BACBO_STRATEGIES) {
    perfMap.set(s.id, {
      hits: 0,
      misses: 0,
      recent50Results: [],
      recent25Results: [],
      seqWinMap: new Map(),
      adaptiveWeight: 1.0,
    });
  }

  const currentWeights = () => {
    const map = new Map<string, number>();
    for (const [id, entry] of perfMap.entries()) {
      map.set(id, entry.adaptiveWeight);
    }
    return map;
  };

  const roundEvaluations: ConsensusEvaluation[] = [];

  // Aprendizagem online passo-a-passo (walk-forward estrito sem vazamento de futuro)
  for (let i = 0; i < rounds.length; i++) {
    const prefix = rounds.slice(0, i);
    const weights = currentWeights();
    const consensus = evaluateCurrentConsensus(prefix, weights);
    roundEvaluations.push(consensus);

    if (i < 3) continue;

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

      // Atualiza peso adaptativo da estratégia a cada jogada
      const total = entry.hits + entry.misses;
      const bayesianRate = (entry.hits + 3 * 0.45) / (total + 3);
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

  const finalWeights = currentWeights();
  const current = evaluateCurrentConsensus(rounds, finalWeights);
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
      finalSuggestion: current.finalSuggestion,
      recommendedBet: current.recommendedBet,
      recommendedLabel: current.recommendedLabel,
      tieHedgeActive: current.tieHedgeActive,
      stakeSplitLabel: current.stakeSplitLabel,
      confidencePct: current.confidencePct,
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
  };
}
