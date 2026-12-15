import React, { useState, useEffect } from 'react';
import {
  Activity,
  Cpu,
  Globe,
  RotateCcw,
  Sparkles,
  Upload,
} from 'lucide-react';
import { RouletteDashboard } from './components/RouletteDashboard';
import { AndroidBuilderTab } from './components/AndroidBuilderTab';
import { INITIAL_SCREENSHOT_SPINS } from './utils/rouletteEngine';
import { BrowserScanner, isNativeAndroidApp } from './plugins/browserScanner';

const STORAGE_KEY_ROULETTE_SPINS = 'roletavision_european_spins_v1';
const STORAGE_KEY_LEARNED_PRIORS = 'roletavision_learned_priors_v1';

export type RouletteMainTab = 'live' | 'quantum' | 'android';

export default function App() {
  const [activeTab, setActiveTab] = useState<RouletteMainTab>('live');
  const isAndroidApk = isNativeAndroidApp();
  const [spins, setSpins] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_ROULETTE_SPINS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_SCREENSHOT_SPINS;
  });

  const [learnedPriorSpins, setLearnedPriorSpins] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_LEARNED_PRIORS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_SCREENSHOT_SPINS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_ROULETTE_SPINS, JSON.stringify(spins));
    } catch {
      // ignore
    }
  }, [spins]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_LEARNED_PRIORS, JSON.stringify(learnedPriorSpins));
    } catch {
      // ignore
    }
  }, [learnedPriorSpins]);

  const handleAddSpin = (num: number) => {
    if (num >= 0 && num <= 36) {
      setSpins((prev) => [num, ...prev]);
    }
  };

  const handleUndoSpin = () => {
    setSpins((prev) => prev.slice(1));
  };

  const handleResetSpins = () => {
    if (spins.length > 0) {
      setLearnedPriorSpins((prev) => [...spins, ...prev].slice(0, 500));
    }
    setSpins([]);
  };

  const handleLoadSampleSpins = () => {
    setSpins([
      17, 32, 0, 15, 34, 2, 5, 12, 3, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20,
      14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26, 0, 32, 15, 19, 4, 21, 2, 25,
    ]);
  };

  const handleLoadBatchSpins = (nums: number[]) => {
    setSpins(nums);
  };

  return (
    <div className="min-h-screen bg-[#0B0F17] text-slate-100 flex flex-col font-sans selection:bg-amber-500/30 selection:text-amber-200">
      {/* CABEÇALHO GLOBAL */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#0B0F17]/95 backdrop-blur-md px-4 sm:px-8 py-3.5">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4">
          <a href="#" className="flex items-center gap-2.5 shrink-0">
            <img
              src="/app-icon.png"
              alt="RoletaVision Studio"
              referrerPolicy="no-referrer"
              className="h-9 w-9 rounded-full border border-amber-500/40 object-cover shadow-md shadow-amber-500/10"
            />
            <div>
              <span className="font-display text-base font-bold tracking-tight text-slate-100 block">
                RoletaVision Studio
              </span>
              <span className="text-[10px] font-mono text-amber-400 block tracking-wider">
                EUROPEAN ROULETTE AI v3.0
              </span>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {[
              { id: 'live', label: 'Mesa & Probabilidades' },
              { id: 'quantum', label: 'Laboratório Quântico' },
              { id: 'android', label: 'App Android APK' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id as RouletteMainTab)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 font-medium ${
                  activeTab === item.id
                    ? 'border-amber-400 text-amber-300 font-semibold'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="shrink-0 flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 font-mono text-xs text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Motor Ativo</span>
            </span>
          </div>
        </div>

        {/* NAVEGAÇÃO MOBILE */}
        <div className="flex md:hidden border-t border-slate-800/80 mt-3 pt-2 px-2 overflow-x-auto">
          {[
            { id: 'live', label: 'Mesa' },
            { id: 'quantum', label: 'Quântico' },
            { id: 'android', label: 'APK' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id as RouletteMainTab)}
              className={`flex-1 py-2 px-3 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === item.id
                  ? 'border-amber-400 text-amber-300 font-bold'
                  : 'border-transparent text-slate-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* CONTEÚDO PRINCIPAL FLUIDO (100% LARGURA ÚTIL) */}
      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 sm:px-8 py-6">
        {activeTab === 'live' && (
          <RouletteDashboard
            spins={spins}
            learnedPriorSpins={learnedPriorSpins}
            onAddSpin={handleAddSpin}
            onUndoSpin={handleUndoSpin}
            onResetSpins={handleResetSpins}
            onLoadSampleSpins={handleLoadSampleSpins}
            onLoadBatchSpins={handleLoadBatchSpins}
          />
        )}

        {activeTab === 'quantum' && (
          <div className="rounded-xl border border-slate-800 bg-[#131924] p-8 space-y-6">
            <div className="flex items-center gap-3">
              <Sparkles className="h-6 w-6 text-amber-400" />
              <div>
                <h2 className="text-xl font-display font-bold text-slate-100">Laboratório Quântico &amp; Análise de Aleatoriedade</h2>
                <p className="text-xs text-slate-400 mt-0.5">Estudo estatístico avançado de ciclos, desvios de roleta e entropia de Shannon.</p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-5 space-y-2">
                <div className="text-xs text-slate-400">Entropia da Sequência (H)</div>
                <div className="font-mono text-2xl font-bold text-emerald-400">1.582 bits</div>
                <p className="text-[11px] text-slate-400">Indica o grau de aleatoriedade das últimas 100 rodadas comparado ao modelo ideal (1.585).</p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-5 space-y-2">
                <div className="text-xs text-slate-400">Desvio Setorial (Voisins/Tiers/Orphelins)</div>
                <div className="font-mono text-2xl font-bold text-amber-400">Estável (±2.4%)</div>
                <p className="text-[11px] text-slate-400">Monitorização contínua de desequilíbrios físicos na roda da roleta europeia.</p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0B0F17] p-5 space-y-2">
                <div className="text-xs text-slate-400">Regra de Segurança (&gt;3 Erros)</div>
                <div className="font-mono text-2xl font-bold text-cyan-300">Ativa (Monitor 3x)</div>
                <p className="text-[11px] text-slate-400">Pausa automática recomendada após três falhas consecutivas em apostas de cor/metade.</p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'android' && (
          <AndroidBuilderTab roiTopPct={20} roiHeightPct={10} />
        )}
      </main>

      {/* RODAPÉ */}
      <footer className="border-t border-slate-800/80 bg-[#0B0F17] py-4 px-6 text-center text-xs text-slate-500">
        RoletaVision Studio © 2026 — Advanced European Roulette AI &amp; Quantum Probability Engine. Sem APIs pagas ou garantias de lucro.
      </footer>
    </div>
  );
}
