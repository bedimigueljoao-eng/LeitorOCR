import {
  didBetOptionHit,
  formatBetOptionShort,
  formatOutcomeShort,
} from './bacboHistory';
import { ConsensusEvaluation, evaluateCurrentConsensus } from './strategyEngine';
import {
  BacBoBetOption,
  BacBoOutcome,
  BacBoRoundRecord,
  BreakdownStat,
  LastRoundEvaluation,
  StatisticsReport,
  StrategyPerformance,
  SurfStatus,
} from './types';

function makeStat(label: string): BreakdownStat {
  return {
    label,
    suggestions: 0,
    hits: 0,
    misses: 0,
    hitRatePct: 0,
    errorRatePct: 0,
  };
}

function addOutcome(stat: BreakdownStat, hit: boolean): void {
  stat.suggestions++;
  if (hit) stat.hits++;
  else stat.misses++;
  stat.hitRatePct = stat.suggestions > 0 ? (stat.hits / stat.suggestions) * 100 : 0;
  stat.errorRatePct = stat.suggestions > 0 ? (stat.misses / stat.suggestions) * 100 : 0;
}

export function computeBacBoStatistics(
  rounds: BacBoRoundRecord[],
  strategiesPerf: StrategyPerformance[],
  roundEvaluations?: ConsensusEvaluation[]
): StatisticsReport {
  const overall = makeStat('Desempenho Geral');
  const last50 = makeStat('Últimas 50 Sugestões');
  const last100 = makeStat('Últimas 100 Sugestões');

  const byOption: Record<BacBoOutcome, BreakdownStat> = {
    P: makeStat('Azul (Jogador)'),
    B: makeStat('Vermelho (Banca)'),
    T: makeStat('Amarelo (Empate)'),
  };

  const byBetOption: Record<BacBoBetOption, BreakdownStat> = {
    P: makeStat('Azul (Jogador)'),
    B: makeStat('Vermelho (Banca)'),
    T: makeStat('Amarelo (Empate)'),
    PT: makeStat('Dupla: Azul + Amarelo'),
    BT: makeStat('Dupla: Vermelho + Amarelo'),
    NONE: makeStat('Aguardar'),
  };

  const duringBankerRun = makeStat('Durante Corridas Vermelho');
  const duringPlayerRun = makeStat('Durante Corridas Azul');

  const len2 = makeStat('Corridas 2x');
  const len3 = makeStat('Corridas 3x');
  const len4 = makeStat('Corridas 4x');
  const len5Plus = makeStat('Corridas 5x+');

  const patternCategories = [
    'Sniper 2x2x2',
    'Escadinha 3-2-1',
    'Surf',
    'Quebra de Surf',
    'Números Iguais',
    'Números Opostos',
    'Xadrez',
    'Ping-Pong',
    'Padrão 2-1',
    'Repetição',
    'Alternância',
    'Aprendizagem',
  ];
  const byPatternMap = new Map<string, BreakdownStat>();
  for (const cat of patternCategories) byPatternMap.set(cat, makeStat(cat));

  const evaluatedEvents: { bet: BacBoBetOption; hit: boolean }[] = [];
  const evalHistory: LastRoundEvaluation[] = [];

  for (let i = 0; i < rounds.length; i++) {
    const r = rounds[i];
    const prefix = rounds.slice(0, i);

    let betOption: BacBoBetOption = 'NONE';
    let patternTags: string[] = [];
    let surfStatus: SurfStatus = 'SEM_SURF';

    if (r.predictionBefore) {
      betOption =
        r.predictionBefore.recommendedBet ?? r.predictionBefore.suggestion ?? 'NONE';
      patternTags = r.predictionBefore.detectedPatterns ?? [];
      surfStatus = r.predictionBefore.surfStatus ?? 'SEM_SURF';
    } else if (i >= 8) {
      const evalPrev = roundEvaluations?.[i] ?? evaluateCurrentConsensus(prefix);
      betOption = evalPrev.recommendedBet;
      patternTags = evalPrev.signals
        .filter((s) => s.active && s.suggestion === evalPrev.finalSuggestion)
        .map((s) => s.patternTag);
    }

    // Regra: se não houver sugestão (AGUARDAR), NÃO contabilizar como erro
    if (betOption === 'NONE') continue;

    const isHit = didBetOptionHit(betOption, r.outcome);
    addOutcome(overall, isHit);
    addOutcome(byBetOption[betOption], isHit);

    // Atualiza estatísticas por cor (Azul, Vermelho, Amarelo)
    if (betOption === 'P') {
      addOutcome(byOption.P, r.outcome === 'P');
    } else if (betOption === 'B') {
      addOutcome(byOption.B, r.outcome === 'B');
    } else if (betOption === 'T') {
      addOutcome(byOption.T, r.outcome === 'T');
    } else if (betOption === 'PT') {
      // Na dupla Azul + Amarelo: avalia Azul como lado principal e Amarelo quando protegido/coberto
      addOutcome(byOption.P, r.outcome === 'P' || r.outcome === 'T');
      addOutcome(byOption.T, r.outcome === 'T');
    } else if (betOption === 'BT') {
      addOutcome(byOption.B, r.outcome === 'B' || r.outcome === 'T');
      addOutcome(byOption.T, r.outcome === 'T');
    }

    evaluatedEvents.push({ bet: betOption, hit: isHit });
    evalHistory.push({
      roundNumber: r.roundNumber,
      predictedBet: betOption,
      predictedLabel: formatBetOptionShort(betOption),
      actualOutcome: r.outcome,
      actualLabel: formatOutcomeShort(r.outcome),
      hit: isHit,
      tieCovered: (betOption === 'PT' || betOption === 'BT') && r.outcome === 'T',
      surfStatus,
    });

    if (prefix.length > 0) {
      const prevOutcome = prefix[prefix.length - 1].outcome;
      let runLen = 0;
      for (let k = prefix.length - 1; k >= 0 && prefix[k].outcome === prevOutcome; k--) {
        runLen++;
      }
      if (runLen >= 2) {
        if (prevOutcome === 'B') addOutcome(duringBankerRun, isHit);
        if (prevOutcome === 'P') addOutcome(duringPlayerRun, isHit);
        if (runLen === 2) addOutcome(len2, isHit);
        else if (runLen === 3) addOutcome(len3, isHit);
        else if (runLen === 4) addOutcome(len4, isHit);
        else if (runLen >= 5) addOutcome(len5Plus, isHit);
      }
    }

    const uniqueTags = new Set(patternTags);
    for (const tag of uniqueTags) {
      const pStat = byPatternMap.get(tag);
      if (pStat) addOutcome(pStat, isHit);
    }
  }

  for (const ev of evaluatedEvents.slice(-50)) {
    addOutcome(last50, ev.hit);
  }
  for (const ev of evaluatedEvents.slice(-100)) {
    addOutcome(last100, ev.hit);
  }

  const byStrategy: BreakdownStat[] = strategiesPerf.map((s) => ({
    label: s.name,
    suggestions: s.suggestionsCount,
    hits: s.hits,
    misses: s.misses,
    hitRatePct: s.hitRatePct,
    errorRatePct: s.suggestionsCount > 0 ? (s.misses / s.suggestionsCount) * 100 : 0,
  }));

  return {
    overall,
    last50,
    last100,
    byOption,
    byBetOption,
    last5Evaluations: evalHistory.slice(-5),
    byStrategy,
    byStreakSide: {
      duringBankerRun,
      duringPlayerRun,
    },
    byStreakLength: {
      len2,
      len3,
      len4,
      len5Plus,
    },
    byPattern: Array.from(byPatternMap.values()),
  };
}
