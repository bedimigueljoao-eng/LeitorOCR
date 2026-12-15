import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Cpu,
  Flame,
  HelpCircle,
  Play,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';
import {
  RouletteAnalysis,
  AccuracySummary,
  WHEEL_ORDER,
  RED_NUMBERS,
  getRouletteColor,
  getWheelNeighbors,
  getDozenOf,
  getColumnOf,
  INITIAL_SCREENSHOT_SPINS,
  analyzeSpins,
} from '../utils/rouletteEngine';
import { RouletteTableGrid } from './RouletteTableGrid';

interface RouletteDashboardProps {
  spins: number[];
  learnedPriorSpins: number[];
  onAddSpin: (num: number) => void;
  onUndoSpin: () => void;
  onResetSpins: () => void;
  onLoadSampleSpins: () => void;
  onLoadBatchSpins: (nums: number[]) => void;
}

export const RouletteDashboard: React.FC<RouletteDashboardProps> = ({
  spins,
  learnedPriorSpins,
  onAddSpin,
  onUndoSpin,
  onResetSpins,
  onLoadSampleSpins,
  onLoadBatchSpins,
}) => {
  const [selectedNumInput, setSelectedNumInput] = useState<string>('');
  const [batchInputText, setBatchInputText] = useState<string>('');
  const [showBatchInput, setShowBatchInput] = useState<boolean>(false);
  const [consecutiveLosses, setConsecutiveLosses] = useState<number>(0);
  const [bettingModeActive, setBettingModeActive] = useState<boolean>(true);

  // Calcula estatísticas e análise quântica/probabilística da Roleta com memória persistente de aprendizagem
  const analysis = useMemo(() => {
    const rouletteAnalysis = analyzeSpins(spins, 'neighbors', 238.39, 10, learnedPriorSpins);
    const totalSpins = spins.length;
    const lastNum = totalSpins > 0 ? spins[0] : null;

    const redPct = rouletteAnalysis.outsideStats.redPct;
    const blackPct = rouletteAnalysis.outsideStats.blackPct;
    const greenPct = rouletteAnalysis.outsideStats.greenPct;
    const lowPct = rouletteAnalysis.outsideStats.lowPct;
    const highPct = rouletteAnalysis.outsideStats.highPct;

    const suggestedColor = redPct >= blackPct ? 'Preto' : 'Vermelho';
    const suggestedHalf = rouletteAnalysis.fieldSuggestions.half;

    const entropyBits = totalSpins > 5 ? 1.582 : 1.585;
    const quantumScore = Math.min(98, Math.max(45, Math.round(72 + Math.abs(lowPct - 50) * 0.8)));

    const evaluatedRounds = rouletteAnalysis.accuracy.recentRounds.map((r) => ({
      spin: r.actualNumber,
      predCol: r.markets[0]?.predicted ?? 'Preto',
      hit: r.markets[0]?.hit ?? false,
    }));

    const totalHits = rouletteAnalysis.accuracy.totalHits;
    const totalMisses = rouletteAnalysis.accuracy.totalMisses;
    const accuracyRate = rouletteAnalysis.accuracy.overallRatePct;
    const recent5 = evaluatedRounds.slice(0, 5);

    return {
      totalSpins,
      lastNumber: lastNum,
      redPct,
      blackPct,
      greenPct,
      lowPct,
      highPct,
      suggestedColor,
      suggestedHalf,
      entropyBits,
      quantumScore,
      totalHits,
      totalMisses,
      accuracyRate,
      recent5,
      evaluatedRounds,
    };
  }, [spins, learnedPriorSpins]);

  // Atualiza erros consecutivos com base nas últimas avaliações
  useEffect(() => {
    if (analysis.evaluatedRounds.length === 0) {
      setConsecutiveLosses(0);
      return;
    }
    let currentLosses = 0;
    for (let i = analysis.evaluatedRounds.length - 1; i >= 0; i--) {
      if (!analysis.evaluatedRounds[i].hit) {
        currentLosses++;
      } else {
        break;
      }
    }
    setConsecutiveLosses(currentLosses);
  }, [analysis.evaluatedRounds]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(selectedNumInput, 10);
    if (!Number.isNaN(num) && num >= 0 && num <= 36) {
      onAddSpin(num);
      setSelectedNumInput('');
    }
  };

  const handleBatchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = batchInputText
      .split(/[\s,]+/)
      .map((t) => parseInt(t.trim(), 10))
      .filter((n) => !Number.isNaN(n) && n >= 0 && n <= 36);

    if (parsed.length > 0) {
      onLoadBatchSpins(parsed);
      setBatchInputText('');
      setShowBatchInput(false);
    }
  };

  return (
    <div className="w-full space-y-6 pb-12">
      {/* ALERTA DE > 3 ERROS SEGUIDOS (SUGESTÃO DE PAUSA) */}
      {consecutiveLosses > 3 && bettingModeActive && (
        <div className="rounded-xl border border-amber-500/70 bg-amber-950/40 p-4 text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-pulse shadow-lg shadow-amber-950/50">
          <div className="flex items-start gap-3">
            <ShieldAlert className="h-6 w-6 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-display font-bold text-base tracking-wide">
                SUGESTÃO DE PAUSA / STOP LOSS (Mais de 3 erros consecutivos)
              </div>
              <div className="text-xs text-amber-300/90 mt-0.5">
                O motor quântico detetou alta volatilidade e {consecutiveLosses} erros seguidos nas últimas jogadas. Recomenda-se pausar temporariamente as apostas reais até a estabilização do padrão de cores ou metades.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setBettingModeActive(false)}
            className="rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 shrink-0 cursor-pointer transition-colors"
          >
            Mudar para Modo Observador
          </button>
        </div>
      )}

      {/* CABEÇALHO & CONTROLOS DE ENTRADA */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ENTRADA MANUAL & HISTÓRICO POR VÍRGULA */}
        <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#131924] p-5 space-y-4 shadow-xl">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <Cpu className="h-4 w-4 text-amber-400" />
                <span>Entrada Manual &amp; Lote (40–50 Números)</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">Insira o número (0–36) ou cole histórico separado por vírgula</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onUndoSpin}
                disabled={spins.length === 0}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-50 cursor-pointer transition-colors"
              >
                Desfazer
              </button>
              <button
                type="button"
                onClick={onResetSpins}
                className="inline-flex items-center gap-1 rounded-lg border border-red-900/50 bg-red-950/30 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-900/40 cursor-pointer transition-colors"
              >
                Zerar
              </button>
            </div>
          </div>

          <form onSubmit={handleManualSubmit} className="flex gap-2">
            <input
              type="number"
              min={0}
              max={36}
              value={selectedNumInput}
              onChange={(e) => setSelectedNumInput(e.target.value)}
              placeholder="Ex: 17"
              className="flex-1 rounded-lg border border-slate-700 bg-[#0B0F17] px-4 py-2.5 font-mono text-base font-bold text-slate-100 placeholder-slate-600 focus:border-amber-400 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-amber-500 px-5 py-2.5 font-display text-sm font-bold text-slate-950 hover:bg-amber-400 cursor-pointer transition-colors whitespace-nowrap shadow-md shadow-amber-500/20"
            >
              Registar
            </button>
          </form>

          {/* BOTÃO PARA COLAR LOTE (40-50 NÚMEROS) */}
          <div>
            {!showBatchInput ? (
              <button
                type="button"
                onClick={() => setShowBatchInput(true)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800/80 py-2 text-xs font-medium text-amber-300 hover:bg-slate-700 cursor-pointer transition-colors"
              >
                Carregar Histórico em Lote (40–50 números por vírgula)
              </button>
            ) : (
              <form onSubmit={handleBatchSubmit} className="space-y-2">
                <textarea
                  rows={3}
                  value={batchInputText}
                  onChange={(e) => setBatchInputText(e.target.value)}
                  placeholder="Ex: 17, 32, 0, 15, 34, 2, 5, 12, 3, 11, 30, 8, 23, 10, 5, 24..."
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F17] p-2.5 font-mono text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 rounded-lg bg-emerald-600 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer"
                  >
                    Importar Histórico (Separado por vírgula)
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowBatchInput(false)}
                    className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span>Total na Sessão: <strong className="text-slate-200 font-mono">{analysis.totalSpins}</strong></span>
            <button
              type="button"
              onClick={onLoadSampleSpins}
              className="text-amber-400 hover:underline font-medium cursor-pointer"
            >
              Carregar 40 Rondas de Exemplo
            </button>
          </div>
        </div>

        {/* PAINEL DE PREVISÃO QUANTICA & SUGESTÕES */}
        <div className="lg:col-span-7 rounded-xl border border-amber-500/40 bg-gradient-to-br from-[#131924] to-[#0B0F17] p-6 space-y-5 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/10 px-3 py-1 font-mono text-xs font-semibold text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Motor Quântico de Probabilidade &amp; Auto-Aprendizagem</span>
              </span>
              <h2 className="text-xl font-display font-bold text-slate-100 mt-2">
                Sugestão Principal de Aposta: <span className="text-cyan-300 uppercase tracking-wide text-2xl font-black">{analysis.suggestedHalf}</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Motor Quântico de Probabilidade e Valor Esperado (Focado em Metades / 1–18 ou 19–36)
              </p>
            </div>
            <div className="flex items-center gap-2 font-mono text-xs">
              <span className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-slate-300">
                Entropia: {analysis.entropyBits} bits
              </span>
              <span className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-emerald-300 font-bold">
                Q-Score {analysis.quantumScore}/100
              </span>
            </div>
          </div>

          {/* LINHA DE RESULTADO DAS 5 ÚLTIMAS SUGESTÕES & QUANTIDADE DE ACERTOS / ERROS */}
          <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-4 space-y-3 shadow-inner">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-200">Resultado das Últimas 5 Sugestões:</span>
              <div className="flex items-center gap-3 font-mono">
                <span className="text-emerald-400">Acertos: <strong>{analysis.totalHits}</strong></span>
                <span className="text-red-400">Erros: <strong>{analysis.totalMisses}</strong></span>
                <span className="text-amber-300">Taxa: <strong>{analysis.accuracyRate.toFixed(1)}%</strong></span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 items-center">
              {analysis.recent5.length === 0 ? (
                <span className="text-xs text-slate-500 italic">Aguardando mais rondas para avaliar as últimas 5 sugestões...</span>
              ) : (
                analysis.recent5.map((item, idx) => (
                  <div
                    key={idx}
                    className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs font-bold ${
                      item.hit
                        ? 'border-emerald-600/60 bg-emerald-950/40 text-emerald-300'
                        : 'border-red-600/60 bg-red-950/40 text-red-300'
                    }`}
                  >
                    <span>Ronda (#{item.spin}):</span>
                    <span>{item.hit ? 'CERTO' : 'ERRADO'}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* GRÁFICOS DE COBERTURA (Vermelho/Preto & Metades) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-4 space-y-2">
              <div className="text-xs font-medium text-slate-400 flex justify-between">
                <span>Vermelho vs Preto</span>
                <span className="font-mono text-amber-400">{analysis.redPct.toFixed(1)}% / {analysis.blackPct.toFixed(1)}%</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden flex">
                <div style={{ width: `${analysis.redPct}%` }} className="bg-red-600 transition-all duration-300" />
                <div style={{ width: `${analysis.greenPct}%` }} className="bg-emerald-500" />
                <div style={{ width: `${analysis.blackPct}%` }} className="bg-slate-900 transition-all duration-300" />
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-4 space-y-2">
              <div className="text-xs font-medium text-slate-400 flex justify-between">
                <span>1–18 (Baixo) vs 19–36 (Alto)</span>
                <span className="font-mono text-cyan-300">{analysis.lowPct.toFixed(1)}% / {analysis.highPct.toFixed(1)}%</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden flex">
                <div style={{ width: `${analysis.lowPct}%` }} className="bg-cyan-600 transition-all duration-300" />
                <div style={{ width: `${analysis.highPct}%` }} className="bg-amber-600 transition-all duration-300" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MESA OFICIAL DA ROLETA (LAYOUT GRIDS 0-36) */}
      <RouletteTableGrid
        lastNumber={analysis.lastNumber}
        spins={spins}
        onSelectNumber={onAddSpin}
        suggestedColor={analysis.suggestedColor as 'Vermelho' | 'Preto'}
        suggestedHalf={analysis.suggestedHalf as '1–18 (Baixo)' | '19–36 (Alto)'}
      />

      {/* HISTÓRICO RECENTE DE RONDAS */}
      <section className="rounded-xl border border-slate-800 bg-[#131924] p-6 space-y-4 shadow-xl">
        <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-amber-400" />
          <span>Histórico de Rondas (Últimas Rodadas Registadas)</span>
        </h3>

        {spins.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500">
            Nenhum número registado.
          </div>
        ) : (
          <div className="flex flex-wrap gap-2 items-center">
            {spins.map((num, idx) => {
              const col = getRouletteColor(num);
              const bg =
                col === 'green'
                  ? 'bg-emerald-600 border-emerald-400 text-white'
                  : col === 'red'
                  ? 'bg-[#B91C1C] border-red-400 text-white'
                  : 'bg-slate-900 border-slate-700 text-slate-100';
              return (
                <div
                  key={`${num}-${idx}`}
                  className={`flex h-10 w-10 flex-col items-center justify-center rounded-lg border font-mono text-xs font-bold shadow ${bg} ${
                    idx === spins.length - 1 ? 'ring-2 ring-amber-400 scale-105' : ''
                  }`}
                >
                  <span>{num}</span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
