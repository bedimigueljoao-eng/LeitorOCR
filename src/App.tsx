import React, { useEffect, useMemo, useState } from 'react';
import {
  RotateCcw,
  Plus,
  CheckCircle2,
  XCircle,
  Globe,
  Play,
  Undo2,
  ArrowUpDown,
  Crosshair,
} from 'lucide-react';
import {
  analyzeSpins,
  getRouletteColor,
  INITIAL_SCREENSHOT_SPINS,
  RouletteAnalysis,
  StrategyProfile,
} from './utils/rouletteEngine';
import { reconcileScannerSpins } from './utils/rouletteReconciler';
import { EuropeanWheel } from './components/EuropeanWheel';
import { CreedroomzBoard } from './components/CreedroomzBoard';
import { ScreenshotScannerTab } from './components/ScreenshotScannerTab';
import { AndroidBuilderTab } from './components/AndroidBuilderTab';
import { StartBetModal } from './components/StartBetModal';
import { BrowserScanner, isNativeAndroidApp } from './plugins/browserScanner';
import {
  BankrollPolicyConfig,
  computeMasterBet,
  evaluateRouletteMasterBetAccuracy,
  evaluateStrategySignals,
} from './modules/strategy/masterBetEngine';

type ActiveTab = 'analyzer' | 'scanner' | 'board' | 'android';
type SplitSubView = 'board' | 'options';

const STORAGE_KEY_SESSION_SPINS = 'roletavision_session_spins_v3';
const STORAGE_KEY_LEARNED_BACKUP = 'roletavision_learned_backup_v3';
const STORAGE_KEY_BANKROLL = 'roletavision_bankroll_v1';
const STORAGE_KEY_UNIFIED_POLICY = 'roletavision_unified_policy_v1';
const SPLIT_PRESETS = [0.56, 0.45, 0.66] as const;

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('analyzer');
  const [splitSubView, setSplitSubView] = useState<SplitSubView>('board');
  const isAndroidApk = isNativeAndroidApp();
  const [nativeBrowserOpen, setNativeBrowserOpen] = useState(false);
  const [splitPresetIdx, setSplitPresetIdx] = useState(0);
  const [browserUrlInput, setBrowserUrlInput] = useState('https://www.kwanzabet.ao');
  const [browserNotice, setBrowserNotice] = useState<string | null>(null);
  const [startModalOpen, setStartModalOpen] = useState(false);

  const [spinMemory, setSpinMemory] = useState<{ session: number[]; backup: number[] }>(() => {
    let session: number[] = [];
    let backup: number[] = [];
    try {
      const savedSess = localStorage.getItem(STORAGE_KEY_SESSION_SPINS);
      if (savedSess) {
        const parsed = JSON.parse(savedSess);
        if (Array.isArray(parsed)) session = parsed;
      }
      const savedBack = localStorage.getItem(STORAGE_KEY_LEARNED_BACKUP);
      if (savedBack) {
        const parsed = JSON.parse(savedBack);
        if (Array.isArray(parsed)) backup = parsed;
      }
    } catch {
      // ignore storage errors
    }
    return { session, backup };
  });

  const sessionSpins = spinMemory.session;
  const learnedBackupSpins = spinMemory.backup;

  const [bankrollAoa, setBankrollAoa] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_BANKROLL);
      if (saved) {
        const val = Number(saved);
        if (!Number.isNaN(val) && val > 0) return val;
      }
    } catch {
      // ignore storage errors
    }
    return 1000;
  });

  const [unitStakeAoa, setUnitStakeAoa] = useState<number>(10);
  const [profile, setProfile] = useState<StrategyProfile>('neighbors');
  const [manualInput, setManualInput] = useState<string>('');
  const [roiTopPct, setRoiTopPct] = useState<number>(4);
  const [roiHeightPct, setRoiHeightPct] = useState<number>(7);

  const [bankrollPolicy, setBankrollPolicy] = useState<BankrollPolicyConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_UNIFIED_POLICY);
      if (saved) return JSON.parse(saved) as BankrollPolicyConfig;
    } catch {
      // ignore storage errors
    }
    return {
      initialBalanceAoa: 1000,
      currentBalanceAoa: 1000,
      unitPct: 2,
      dailyStopLossPct: 15,
      dailyStopWinPct: 25,
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SESSION_SPINS, JSON.stringify(spinMemory.session));
      localStorage.setItem(STORAGE_KEY_LEARNED_BACKUP, JSON.stringify(spinMemory.backup));
    } catch {
      // ignore storage errors
    }
  }, [spinMemory]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_BANKROLL, String(bankrollAoa));
    } catch {
      // ignore storage errors
    }
    setBankrollPolicy((prev) => {
      const next = { ...prev, currentBalanceAoa: bankrollAoa };
      try {
        localStorage.setItem(STORAGE_KEY_UNIFIED_POLICY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, [bankrollAoa]);

  // Garante que o APK nativo opere focado exclusivamente em Roleta
  useEffect(() => {
    if (!isAndroidApk) return;
    void BrowserScanner.setGameMode({ mode: 'roulette' });

    let mounted = true;
    const setupListeners = async () => {
      const spinSub = await BrowserScanner.addListener('spinsDetected', (event) => {
        if (!mounted || !Array.isArray(event.numbersNewestFirst)) return;
        const incoming = event.numbersNewestFirst.filter(
          (n) => typeof n === 'number' && n >= 0 && n <= 36
        );
        if (incoming.length === 0) return;
        setSpinMemory((prev) => {
          const res = reconcileScannerSpins(
            prev.session,
            prev.backup,
            incoming,
            Boolean(event.isFullStrip)
          );
          return { session: res.nextSession, backup: res.nextBackup };
        });
      });

      const visSub = await BrowserScanner.addListener('browserVisibilityChanged', (event) => {
        if (mounted) {
          setNativeBrowserOpen(Boolean(event.visible));
        }
      });

      return () => {
        void spinSub.remove();
        void visSub.remove();
      };
    };

    const cleanupPromise = setupListeners();
    return () => {
      mounted = false;
      void cleanupPromise.then((fn) => fn && fn());
    };
  }, [isAndroidApk]);

  const combinedSpins = useMemo(
    () => [...sessionSpins, ...learnedBackupSpins].slice(0, 2000),
    [sessionSpins, learnedBackupSpins]
  );

  const [analysis, setAnalysis] = useState<RouletteAnalysis>(() =>
    analyzeSpins(spinMemory.session, profile, bankrollAoa, unitStakeAoa, spinMemory.backup)
  );

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      const next = analyzeSpins(
        spinMemory.session,
        profile,
        bankrollAoa,
        unitStakeAoa,
        spinMemory.backup
      );
      setAnalysis(next);
    }, 0);
    return () => window.clearTimeout(timerId);
  }, [spinMemory, profile, bankrollAoa, unitStakeAoa]);

  const activeMasterBet = useMemo(() => {
    const signals = evaluateStrategySignals({
      game: 'roulette',
      rouletteNewestFirst: combinedSpins,
      bacboRounds: [],
      aviatorRounds: [],
      ocrConfidencePct: 95,
    });
    return computeMasterBet({
      game: 'roulette',
      signals,
      bankroll: bankrollPolicy,
      ocrConfidencePct: 95,
    });
  }, [combinedSpins, bankrollPolicy]);

  const masterAccuracy = useMemo(
    () =>
      evaluateRouletteMasterBetAccuracy(
        sessionSpins,
        learnedBackupSpins,
        bankrollPolicy
      ),
    [sessionSpins, learnedBackupSpins, bankrollPolicy]
  );

  const { fieldSuggestions, accuracy } = analysis;

  const fieldMetaMap = useMemo(() => {
    const map = new Map<
      string,
      NonNullable<typeof fieldSuggestions.fieldMeta>[number]
    >();
    for (const item of fieldSuggestions.fieldMeta ?? []) {
      map.set(item.marketKey, item);
    }
    return map;
  }, [fieldSuggestions.fieldMeta]);

  const topMarketSignals = useMemo(() => {
    return [...(fieldSuggestions.fieldMeta ?? [])]
      .sort((a, b) => b.confidenceScore - a.confidenceScore)
      .slice(0, 3);
  }, [fieldSuggestions.fieldMeta]);

  const lastRoundMap = useMemo(() => {
    const map = new Map<string, { predicted: string; actual: string; hit: boolean }>();
    if (accuracy.lastRound) {
      for (const m of accuracy.lastRound.markets) {
        map.set(m.market, m);
      }
    }
    return map;
  }, [accuracy.lastRound]);

  const marketRateMap = useMemo(() => {
    const map = new Map<string, (typeof accuracy.byMarket)[number]>();
    for (const m of accuracy.byMarket) {
      map.set(m.market, m);
    }
    return map;
  }, [accuracy.byMarket]);

  const handleOpenIntegratedBrowser = async () => {
    setBrowserNotice(null);
    if (!isAndroidApk) {
      setBrowserNotice(
        'O navegador integrado em ecrã dividido abre no APK Android (RoletaVision.apk). Aqui na versão Web, use "Iniciar Aposta" para carregar o print da mesa e marque cada novo número diretamente na grelha.'
      );
      return;
    }
    if (nativeBrowserOpen) {
      await BrowserScanner.closeBrowser();
    } else {
      await BrowserScanner.openBrowser({ url: browserUrlInput });
    }
  };

  const handleCycleSplitRatio = async () => {
    if (!isAndroidApk) return;
    const nextIdx = (splitPresetIdx + 1) % SPLIT_PRESETS.length;
    setSplitPresetIdx(nextIdx);
    await BrowserScanner.setSplitRatio({ browserWeight: SPLIT_PRESETS[nextIdx] });
  };

  const handleToggleAndroidCalibration = async () => {
    if (!isAndroidApk) return;
    await BrowserScanner.toggleCalibration();
  };

  const handleRegisterSpin = (num: number) => {
    if (num < 0 || num > 36 || !Number.isInteger(num)) return;
    setSpinMemory((prev) => ({
      session: [num, ...prev.session].slice(0, 500),
      backup: prev.backup,
    }));
  };

  const handleUndoLastSpin = () => {
    setSpinMemory((prev) => {
      if (prev.session.length === 0) return prev;
      return {
        session: prev.session.slice(1),
        backup: prev.backup,
      };
    });
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(manualInput.trim());
    if (!Number.isNaN(num) && Number.isInteger(num) && num >= 0 && num <= 36) {
      handleRegisterSpin(num);
      setManualInput('');
    }
  };

  const handleConfirmStartSession = (
    numbersNewestFirst: number[],
    detectedBalanceAoa: number | null
  ) => {
    setSpinMemory({
      session: [],
      backup: numbersNewestFirst.slice(0, 500),
    });
    if (detectedBalanceAoa !== null && detectedBalanceAoa > 0) {
      setBankrollAoa(detectedBalanceAoa);
      setBankrollPolicy((prev) => ({
        ...prev,
        initialBalanceAoa: detectedBalanceAoa,
        currentBalanceAoa: detectedBalanceAoa,
      }));
    }
    setActiveTab('analyzer');
    if (nativeBrowserOpen) {
      setSplitSubView('board');
    }
  };

  const handleApplyScannedResults = (
    numbersNewestFirst: number[],
    detectedBalance: number | null
  ) => {
    if (numbersNewestFirst.length > 0) {
      setSpinMemory((prev) => {
        const res = reconcileScannerSpins(prev.session, prev.backup, numbersNewestFirst, true);
        return { session: res.nextSession, backup: res.nextBackup };
      });
    }
    if (detectedBalance !== null && detectedBalance > 0) {
      setBankrollAoa(detectedBalance);
    }
  };

  const handleLoadSample = () => {
    setSpinMemory({ session: [], backup: INITIAL_SCREENSHOT_SPINS });
  };

  const handleResetMomentKeepBackup = () => {
    setSpinMemory((prev) => {
      if (prev.session.length === 0) return prev;
      return {
        session: [],
        backup: [...prev.session, ...prev.backup].slice(0, 2000),
      };
    });
  };

  const handleResetAllVirgin = () => {
    setSpinMemory({ session: [], backup: [] });
  };

  const renderMasterBetCard = (compact: boolean) => {
    const isBet = activeMasterBet.action === 'APOSTAR';
    if (compact) {
      return (
        <div
          className={`rounded-md border p-2 ${
            isBet
              ? 'border-emerald-500/50 bg-emerald-950/25'
              : 'border-amber-500/35 bg-[#131924]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-[9px] font-bold uppercase tracking-wider text-amber-300 shrink-0">
                Aposta Mestra
              </span>
              <span
                className={`text-[11px] font-bold truncate ${
                  isBet ? 'text-emerald-300' : 'text-amber-200'
                }`}
              >
                {activeMasterBet.action}: {activeMasterBet.direction}
              </span>
            </div>
            <span className="font-mono text-[10px] font-bold text-slate-100 tabular-nums shrink-0">
              {activeMasterBet.score}/100 · {activeMasterBet.suggestedStakeAoa.toFixed(0)} AOA
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[9px] font-mono tabular-nums text-slate-300">
            <span className="truncate">{activeMasterBet.market}</span>
            <span>
              Mestra:{' '}
              <strong className="text-emerald-400">
                {masterAccuracy.hitRatePct.toFixed(1)}% ({masterAccuracy.hits})
              </strong>{' '}
              ·{' '}
              <strong className="text-red-400">
                {masterAccuracy.errorRatePct.toFixed(1)}% ({masterAccuracy.misses})
              </strong>
            </span>
          </div>
        </div>
      );
    }

    return (
      <section
        className={`rounded-xl border p-4 sm:p-5 ${
          isBet
            ? 'border-emerald-500/45 bg-emerald-950/15'
            : 'border-slate-800 bg-[#131924]'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                Aposta Mestra
              </span>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className={isBet ? 'font-bold text-emerald-400' : 'font-semibold text-amber-200'}>
                {activeMasterBet.action}
              </span>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="text-slate-400">
                Score {activeMasterBet.score}/100 ({activeMasterBet.confidenceTier}) · Base n=
                {activeMasterBet.sampleSize}
              </span>
            </div>
            <div
              className={`text-base sm:text-lg font-bold ${
                isBet ? 'text-emerald-300' : 'text-slate-100'
              }`}
            >
              {activeMasterBet.market} — {activeMasterBet.direction}
            </div>
            <p className="text-xs text-slate-400">
              {activeMasterBet.bankrollBlockedReason || activeMasterBet.rationale}
            </p>
            {topMarketSignals.length > 0 && activeMasterBet.sampleSize >= 4 && (
              <div className="pt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-slate-400">Melhores agora:</span>
                {topMarketSignals.map((sig) => (
                  <span
                    key={sig.marketKey}
                    className={`rounded border px-2 py-0.5 font-mono ${
                      sig.confidenceTier === 'Alta'
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                        : sig.confidenceTier === 'Média'
                        ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                        : 'border-slate-700 bg-slate-800/70 text-slate-300'
                    }`}
                  >
                    {sig.strategyLabel} ({sig.confidenceScore}/100)
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 font-mono tabular-nums">
            <div className="text-right">
              <div className="text-[10px] uppercase text-slate-400">Stake Sugerida</div>
              <div className="text-base font-bold text-emerald-300">
                {activeMasterBet.suggestedStakeAoa.toFixed(2)} AOA
              </div>
            </div>
            <div className="text-xs text-slate-300">
              Acerto{' '}
              <strong className="text-emerald-400">
                {masterAccuracy.hitRatePct.toFixed(1)}% ({masterAccuracy.hits})
              </strong>{' '}
              · Erro{' '}
              <strong className="text-red-400">
                {masterAccuracy.errorRatePct.toFixed(1)}% ({masterAccuracy.misses})
              </strong>
            </div>
          </div>
        </div>
        <div className="mt-2 pt-2 border-t border-slate-800/70 text-[11px] text-slate-400">
          {activeMasterBet.disclaimer}
        </div>
      </section>
    );
  };

  // ============================================================================
  // MODO INTEGRADO SPLIT-SCREEN (Navegador Kwanzabet em cima no APK Android)
  // ============================================================================
  if (nativeBrowserOpen) {
    const splitLabel =
      splitPresetIdx === 0 ? 'Tela 56%' : splitPresetIdx === 1 ? 'Tela 45%' : 'Tela 66%';
    const hasTableData = combinedSpins.length > 0;

    const compactOptions = [
      {
        marketKey: 'Vermelho / Preto',
        shortTitle: 'Cor (Vermelho / Preto)',
        suggestion: hasTableData ? `APOSTAR: ${fieldSuggestions.color}` : 'Carregue a mesa...',
        accent: !hasTableData
          ? 'text-slate-500'
          : fieldSuggestions.color === 'Vermelho'
          ? 'text-red-300'
          : 'text-slate-100',
      },
      {
        marketKey: 'Par / Ímpar',
        shortTitle: 'Paridade (Par / Ímpar)',
        suggestion: hasTableData ? `APOSTAR: ${fieldSuggestions.parity}` : 'Carregue a mesa...',
        accent: hasTableData ? 'text-slate-100' : 'text-slate-500',
      },
      {
        marketKey: '1–18 / 19–36',
        shortTitle: 'Força (1–18 / 19–36)',
        suggestion: hasTableData ? `APOSTAR: ${fieldSuggestions.half}` : 'Carregue a mesa...',
        accent: hasTableData ? 'text-slate-100' : 'text-slate-500',
      },
      {
        marketKey: 'Dúzias (Blocos)',
        shortTitle: 'Bloco / Dúzia',
        suggestion: hasTableData ? `APOSTAR: ${fieldSuggestions.dozenLabel}` : 'Carregue a mesa...',
        accent: hasTableData ? 'text-amber-300' : 'text-slate-500',
      },
      {
        marketKey: 'Colunas (2to1)',
        shortTitle: 'Coluna (2to1)',
        suggestion: hasTableData ? `APOSTAR: ${fieldSuggestions.columnLabel}` : 'Carregue a mesa...',
        accent: hasTableData ? 'text-amber-300' : 'text-slate-500',
      },
      {
        marketKey: 'Setor da Roda',
        shortTitle: 'Setor da Roda',
        suggestion: hasTableData ? `APOSTAR: ${analysis.recommendedSector.name}` : 'Carregue a mesa...',
        accent: hasTableData ? 'text-emerald-300' : 'text-slate-500',
      },
      {
        marketKey: 'Vizinhos (±2)',
        shortTitle: hasTableData
          ? `Vizinhos (±2 · Âncora ${fieldSuggestions.anchorNumber})`
          : 'Vizinhos (±2)',
        suggestion: hasTableData
          ? `APOSTAR: ${fieldSuggestions.neighbors.join(' · ')}`
          : 'Carregue a mesa...',
        accent: hasTableData ? 'text-emerald-400 font-mono' : 'text-slate-500',
      },
    ];

    return (
      <div className="h-screen overflow-y-auto bg-[#0B0F17] text-slate-100 p-2 space-y-1.5">
        <StartBetModal
          open={startModalOpen}
          onClose={() => setStartModalOpen(false)}
          currentBankrollAoa={bankrollAoa}
          existingBaseCount={learnedBackupSpins.length}
          onConfirmSession={handleConfirmStartSession}
        />

        {/* Cabeçalho compacto Split-Screen apenas Roleta */}
        <div className="flex flex-wrap items-center justify-between gap-1 border-b border-slate-800 pb-1.5">
          <div className="flex items-center gap-1.5 min-w-0 font-mono tabular-nums">
            {sessionSpins.length > 0 && (
              <span
                className={`inline-flex h-5 min-w-[24px] px-1 items-center justify-center rounded border text-[11px] font-bold text-white ${
                  getRouletteColor(sessionSpins[0]) === 'green'
                    ? 'bg-emerald-700 border-emerald-500'
                    : getRouletteColor(sessionSpins[0]) === 'red'
                    ? 'bg-[#B91C1C] border-red-700'
                    : 'bg-[#181C24] border-slate-600'
                }`}
              >
                {sessionSpins[0]}
              </span>
            )}
            <div className="text-[10px] leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="text-emerald-400 font-semibold">
                  Acerto: {accuracy.overallRatePct.toFixed(1)}% ({accuracy.totalHits})
                </span>
                <span className="text-red-400 font-semibold">
                  Erro: {accuracy.overallErrorRatePct.toFixed(1)}% ({accuracy.totalMisses})
                </span>
              </div>
              <div className="text-[9px] text-slate-400">
                Base: {learnedBackupSpins.length} · Sessão: {sessionSpins.length} jogadas
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setStartModalOpen(true)}
              className="inline-flex items-center gap-1 rounded bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-slate-950"
            >
              <Play className="h-2.5 w-2.5" />
              <span>Iniciar Aposta</span>
            </button>
            <button
              type="button"
              onClick={handleUndoLastSpin}
              disabled={sessionSpins.length === 0}
              className="inline-flex items-center gap-0.5 rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-200 disabled:opacity-40"
            >
              <Undo2 className="h-2.5 w-2.5" />
              <span>Desfazer</span>
            </button>
            <button
              type="button"
              onClick={handleResetMomentKeepBackup}
              className="rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-200"
            >
              Zerar 0%
            </button>
            <button
              type="button"
              onClick={handleCycleSplitRatio}
              className="inline-flex items-center gap-0.5 rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-200"
            >
              <ArrowUpDown className="h-2.5 w-2.5" />
              <span>{splitLabel}</span>
            </button>
            <button
              type="button"
              onClick={handleToggleAndroidCalibration}
              className="inline-flex items-center gap-0.5 rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-200"
            >
              <Crosshair className="h-2.5 w-2.5" />
              <span>Mira</span>
            </button>
            <button
              type="button"
              onClick={handleOpenIntegratedBrowser}
              className="rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-semibold text-slate-950"
            >
              Painel
            </button>
          </div>
        </div>

        {/* Faixa de histórico */}
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          {combinedSpins.length === 0 ? (
            <span className="text-[10px] text-amber-300">
              Toque em &quot;Iniciar Aposta&quot; para carregar o print das 100–200 jogadas da mesa ou toque na mesa abaixo.
            </span>
          ) : (
            combinedSpins.slice(0, 16).map((num, idx) => {
              const col = getRouletteColor(num);
              const bg =
                col === 'green'
                  ? 'bg-emerald-700 border-emerald-500'
                  : col === 'red'
                  ? 'bg-[#A61B26] border-red-800'
                  : 'bg-[#181C24] border-slate-700';
              return (
                <span
                  key={`${num}-${idx}`}
                  className={`inline-flex h-5 min-w-[22px] px-1 items-center justify-center rounded border font-mono text-[10px] font-bold text-white tabular-nums shrink-0 ${bg} ${
                    idx === 0 ? 'ring-1 ring-amber-400' : ''
                  }`}
                >
                  {num}
                </span>
              );
            })
          )}
        </div>

        {renderMasterBetCard(true)}

        {/* Alternador rápido Split-Screen: Mesa para Marcar vs Todas Opções */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSplitSubView('board')}
            className={`flex-1 rounded py-1 text-[10px] font-bold border ${
              splitSubView === 'board'
                ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                : 'border-slate-800 bg-[#131924] text-slate-400'
            }`}
          >
            Marcar Resultado na Mesa (0–36)
          </button>
          <button
            type="button"
            onClick={() => setSplitSubView('options')}
            className={`flex-1 rounded py-1 text-[10px] font-bold border ${
              splitSubView === 'options'
                ? 'border-amber-400 bg-amber-400/15 text-amber-300'
                : 'border-slate-800 bg-[#131924] text-slate-400'
            }`}
          >
            Opções de Aposta &amp; % ({accuracy.overallRatePct.toFixed(0)}% / {accuracy.overallErrorRatePct.toFixed(0)}%)
          </button>
        </div>

        {splitSubView === 'board' ? (
          <div className="space-y-1.5">
            {hasTableData && (
              <div className="grid grid-cols-3 gap-1 text-[10px]">
                <div className="rounded border border-slate-800 bg-[#131924] px-1.5 py-1 truncate">
                  <span className="text-slate-400">Cor: </span>
                  <strong className="text-slate-100">{fieldSuggestions.color}</strong>
                </div>
                <div className="rounded border border-slate-800 bg-[#131924] px-1.5 py-1 truncate">
                  <span className="text-slate-400">Dúzia: </span>
                  <strong className="text-amber-300">{fieldSuggestions.dozenIndex}ª</strong>
                </div>
                <div className="rounded border border-slate-800 bg-[#131924] px-1.5 py-1 truncate font-mono tabular-nums">
                  <span className="text-slate-400">Viz: </span>
                  <strong className="text-emerald-400">
                    {fieldSuggestions.neighbors.slice(0, 3).join(',')}
                  </strong>
                </div>
              </div>
            )}
            <div className="rounded-md border border-slate-800 bg-[#131924] p-2">
              <CreedroomzBoard
                compact
                lastNumber={analysis.lastNumber}
                suggestedChips={analysis.suggestedChips}
                fieldSuggestions={fieldSuggestions}
                onRegisterSpin={handleRegisterSpin}
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-1">
            {compactOptions.map((opt, idx) => {
              const lastEval = lastRoundMap.get(opt.marketKey);
              const rateStat = marketRateMap.get(opt.marketKey);
              const hasAttempts = Boolean(rateStat && rateStat.attempts > 0);
              const isFullWidth = idx === compactOptions.length - 1;

              return (
                <div
                  key={opt.marketKey}
                  className={`rounded-md border border-slate-800 bg-[#131924] p-1.5 ${
                    isFullWidth ? 'col-span-2' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[9px] font-medium text-slate-400 truncate">
                      {opt.shortTitle}
                    </span>
                    <div className="flex items-center gap-1 shrink-0 font-mono text-[9px] tabular-nums">
                      {lastEval && (
                        <span
                          className={`rounded px-1 py-0 font-bold ${
                            lastEval.hit
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : 'bg-red-500/20 text-red-400'
                          }`}
                        >
                          {lastEval.hit ? 'OK' : 'ERRO'}
                        </span>
                      )}
                      <span className={hasAttempts ? 'text-emerald-400 font-bold' : 'text-slate-500'}>
                        {hasAttempts ? `${rateStat!.ratePct.toFixed(0)}%` : '0%'}
                      </span>
                      <span className="text-slate-600">/</span>
                      <span className={hasAttempts ? 'text-red-400 font-bold' : 'text-slate-500'}>
                        {hasAttempts ? `${rateStat!.errorRatePct.toFixed(0)}%` : '0%'}
                      </span>
                    </div>
                  </div>
                  <div className={`mt-0.5 text-[11px] font-bold leading-tight ${opt.accent}`}>
                    {opt.suggestion}
                  </div>
                  {lastEval && rateStat && (
                    <div className="mt-0.5 text-[9px] text-slate-400 leading-tight truncate font-mono tabular-nums">
                      OK:{rateStat.hits} · Erro:{rateStat.misses} · Saiu: {lastEval.actual}
                    </div>
                  )}
                </div>
              );
            })}

            <div className="col-span-2 rounded-md border border-slate-800 bg-[#131924] p-1.5">
              <div className="flex items-center justify-between gap-2 mb-0.5">
                <span className="text-[9px] font-medium text-slate-400">
                  Números Diretos Sugeridos
                </span>
                <span className="font-mono text-[9px] font-semibold text-emerald-400 tabular-nums">
                  {analysis.suggestedChips.length > 0
                    ? `${analysis.totalRoundStakeAoa.toFixed(0)} AOA (${analysis.suggestedChips.length}×${analysis.stakePerUnitAoa})`
                    : '0 AOA'}
                </span>
              </div>
              {analysis.suggestedChips.length === 0 ? (
                <div className="text-[10px] text-slate-500">
                  Carregue o print da mesa ou marque o 1º número.
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-1">
                  {analysis.suggestedChips.map((chip) => {
                    const col = getRouletteColor(chip);
                    const chipBg =
                      col === 'green'
                        ? 'bg-emerald-700 border-emerald-500'
                        : col === 'red'
                        ? 'bg-[#B91C1C] border-red-700'
                        : 'bg-[#181C24] border-slate-600';
                    return (
                      <span
                        key={chip}
                        className={`inline-flex h-5 min-w-[22px] px-1 items-center justify-center rounded border font-mono text-[10px] font-bold text-white tabular-nums ${chipBg}`}
                      >
                        {chip}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // LAYOUT DESKTOP / WEB PRINCIPAL (100% FOCADO EM ROLETA EUROPEIA)
  // ============================================================================
  return (
    <div className="min-h-screen bg-[#0B0F17] text-slate-100 flex flex-col">
      <StartBetModal
        open={startModalOpen}
        onClose={() => setStartModalOpen(false)}
        currentBankrollAoa={bankrollAoa}
        existingBaseCount={learnedBackupSpins.length}
        onConfirmSession={handleConfirmStartSession}
      />

      {/* Top Bar de 3 Zonas: Wordmark | Navegação Roleta | CTA */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#0B0F17]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 h-16">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('analyzer');
            }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <img
              src="/app-icon.png"
              alt="RoletaVision"
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-full border border-amber-500/40 object-cover shrink-0"
            />
            <span className="font-display text-lg font-bold tracking-tight text-slate-100">
              RoletaVision
            </span>
            <span className="text-xs font-medium text-amber-300 hidden sm:inline">
              Roleta Europeia
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {[
              { id: 'analyzer', label: 'Mesa e Previsões' },
              { id: 'scanner', label: 'Leitor de Print' },
              { id: 'board', label: 'Roda Europeia' },
              { id: 'android', label: 'App Android' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id as ActiveTab)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                  activeTab === item.id
                    ? 'border-amber-400 text-slate-100'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleOpenIntegratedBrowser}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 sm:px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Abrir Navegador</span>
              <span className="sm:hidden">Navegador</span>
            </button>
          </div>
        </div>

        <div className="flex md:hidden border-t border-slate-800/80 px-2 overflow-x-auto">
          {[
            { id: 'analyzer', label: 'Mesa' },
            { id: 'scanner', label: 'Print' },
            { id: 'board', label: 'Roda' },
            { id: 'android', label: 'APK' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id as ActiveTab)}
              className={`flex-1 py-2.5 px-3 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 ${
                activeTab === item.id
                  ? 'border-amber-400 text-slate-100'
                  : 'border-transparent text-slate-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 py-6 space-y-6">
        {browserNotice && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span>{browserNotice}</span>
            <button
              type="button"
              onClick={() => setBrowserNotice(null)}
              className="text-amber-300 underline shrink-0 self-start sm:self-center cursor-pointer"
            >
              Fechar
            </button>
          </div>
        )}

        {/* Faixa Focal: Iniciar Aposta (Print 100-200) + Navegador Integrado + Placar Acerto/Erro */}
        <section className="rounded-xl border border-slate-800 bg-[#131924] p-4 sm:p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-slate-400">
                <span>
                  Base da Mesa:{' '}
                  <strong className="text-slate-100">{learnedBackupSpins.length}</strong> giros
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Sessão: <strong className="text-slate-100">{sessionSpins.length}</strong> jogadas
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-400 font-semibold">
                  Acerto: {accuracy.overallRatePct.toFixed(1)}% ({accuracy.totalHits}/{accuracy.totalAttempts})
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-red-400 font-semibold">
                  Erro: {accuracy.overallErrorRatePct.toFixed(1)}% ({accuracy.totalMisses})
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-slate-200">Banca {bankrollAoa.toFixed(2)} AOA</span>
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-semibold text-slate-100">
                Roleta Europeia — Previsões e Marcação ao Vivo
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setStartModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Iniciar Aposta (Print 100–200)</span>
              </button>

              <button
                type="button"
                onClick={handleUndoLastSpin}
                disabled={sessionSpins.length === 0}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0B0F17] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Undo2 className="h-3.5 w-3.5" />
                <span>Desfazer</span>
              </button>

              <button
                type="button"
                onClick={handleResetMomentKeepBackup}
                title="Zera o placar da sessão mantendo a base da mesa carregada"
                className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-200 hover:bg-amber-500/20 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Zerar Sessão (0%)</span>
              </button>

              <button
                type="button"
                onClick={handleResetAllVirgin}
                className="rounded-lg border border-slate-800 px-3 py-2 text-xs font-medium text-slate-400 hover:text-red-300 hover:border-red-900/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Limpar Tudo
              </button>
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-t border-slate-800/80 pt-3">
            <form onSubmit={handleManualSubmit} className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                max={36}
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder="Digitar 0–36"
                aria-label="Registrar número manualmente"
                className="w-28 rounded-lg border border-slate-700 bg-[#0B0F17] px-3 py-1.5 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Marcar Nº</span>
              </button>
              <button
                type="button"
                onClick={handleLoadSample}
                className="rounded-lg border border-slate-700 bg-[#0B0F17] px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Exemplo Rápido
              </button>
            </form>

            <div className="flex items-center gap-2">
              <input
                type="url"
                value={browserUrlInput}
                onChange={(e) => setBrowserUrlInput(e.target.value)}
                aria-label="Endereço do site do jogo"
                className="w-full sm:w-64 rounded-lg border border-slate-700 bg-[#0B0F17] px-3 py-1.5 font-mono text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleOpenIntegratedBrowser}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Globe className="h-3.5 w-3.5" />
                <span>Entrar</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {combinedSpins.length === 0 ? (
              <span className="text-xs text-slate-400 py-1">
                Mesa vazia (0% de acerto / 0% de erro). Clique em &quot;Iniciar Aposta (Print 100–200)&quot; para carregar o histórico da mesa ou toque nos números da mesa abaixo.
              </span>
            ) : (
              combinedSpins.slice(0, 28).map((num, idx) => {
                const col = getRouletteColor(num);
                const bg =
                  col === 'green'
                    ? 'bg-emerald-700 border-emerald-500'
                    : col === 'red'
                    ? 'bg-[#A61B26] border-red-800/80'
                    : 'bg-[#181C24] border-slate-700';
                return (
                  <span
                    key={`${num}-${idx}`}
                    className={`inline-flex h-8 min-w-[32px] px-1.5 items-center justify-center rounded border font-mono text-xs font-bold text-white tabular-nums shrink-0 ${bg} ${
                      idx === 0 ? 'ring-2 ring-amber-400' : ''
                    }`}
                  >
                    {num}
                  </span>
                );
              })
            )}
          </div>
        </section>

        {renderMasterBetCard(false)}

        {activeTab === 'analyzer' && (
          <div className="space-y-6">
            {/* Mesa Horizontal para Marcar Resultados (Largura Total) */}
            <section className="rounded-xl border border-slate-800 bg-[#131924] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-slate-100">
                    Marcar Resultado na Mesa
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Toque no número que acabou de sair na mesa para atualizar previsões, acertos e erros
                  </p>
                </div>
                {sessionSpins.length > 0 && (
                  <button
                    type="button"
                    onClick={handleUndoLastSpin}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0B0F17] px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-800 cursor-pointer shrink-0"
                  >
                    <Undo2 className="h-3 w-3" />
                    <span>Desfazer</span>
                  </button>
                )}
              </div>

              <CreedroomzBoard
                lastNumber={analysis.lastNumber}
                suggestedChips={analysis.suggestedChips}
                fieldSuggestions={fieldSuggestions}
                onRegisterSpin={handleRegisterSpin}
              />
            </section>

            {/* Opções de Aposta na Mesa */}
            <section className="rounded-xl border border-slate-800 bg-[#131924] p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-slate-100">
                    Opções de Aposta na Mesa
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {combinedSpins.length === 0
                      ? 'Carregue o print da mesa ou marque o primeiro número para ativar todas as opções.'
                      : accuracy.evaluatedRounds === 0 && accuracy.tableHistoryRounds >= 2
                      ? `Base carregada (${combinedSpins.length} jogadas). Marque o próximo número na mesa para iniciar a contagem da sessão.`
                      : 'Sugestão atual por mercado com percentagem real de acerto e erro nesta sessão.'}
                  </p>
                </div>
                <div className="font-mono text-xs text-emerald-400 tabular-nums">
                  {analysis.suggestedChips.length > 0
                    ? `${analysis.totalRoundStakeAoa.toFixed(0)} AOA (${analysis.suggestedChips.length} fichas × ${analysis.stakePerUnitAoa} AOA)`
                    : '0 AOA'}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    {
                      marketKey: 'Vermelho / Preto',
                      title: 'Cor (Vermelho / Preto)',
                      value:
                        combinedSpins.length > 0
                          ? `APOSTAR: ${fieldSuggestions.color}`
                          : 'Aguardando mesa...',
                      reason:
                        combinedSpins.length > 0
                          ? fieldSuggestions.colorReason
                          : 'Sem giros na base',
                      swatch:
                        combinedSpins.length === 0
                          ? undefined
                          : fieldSuggestions.color === 'Vermelho'
                          ? 'bg-[#B91C1C]'
                          : 'bg-slate-900 border border-slate-600',
                      valueClass:
                        combinedSpins.length > 0
                          ? 'text-base font-bold text-slate-100'
                          : 'text-sm text-slate-500',
                    },
                    {
                      marketKey: 'Par / Ímpar',
                      title: 'Paridade (Par / Ímpar)',
                      value:
                        combinedSpins.length > 0
                          ? `APOSTAR: ${fieldSuggestions.parity}`
                          : 'Aguardando mesa...',
                      reason:
                        combinedSpins.length > 0
                          ? fieldSuggestions.parityReason
                          : 'Sem giros na base',
                      valueClass:
                        combinedSpins.length > 0
                          ? 'text-base font-bold text-slate-100'
                          : 'text-sm text-slate-500',
                    },
                    {
                      marketKey: '1–18 / 19–36',
                      title: 'Força (1–18 / 19–36)',
                      value:
                        combinedSpins.length > 0
                          ? `APOSTAR: ${fieldSuggestions.half}`
                          : 'Aguardando mesa...',
                      reason:
                        combinedSpins.length > 0
                          ? fieldSuggestions.halfReason
                          : 'Sem giros na base',
                      valueClass:
                        combinedSpins.length > 0
                          ? 'text-base font-bold text-slate-100'
                          : 'text-sm text-slate-500',
                    },
                    {
                      marketKey: 'Dúzias (Blocos)',
                      title: 'Bloco / Dúzia',
                      value:
                        combinedSpins.length > 0
                          ? `APOSTAR: ${fieldSuggestions.dozenLabel}`
                          : 'Aguardando mesa...',
                      reason:
                        combinedSpins.length > 0
                          ? `${fieldSuggestions.dozenReason}${
                              fieldSuggestions.dualDozenLabel
                                ? ` · Segura: ${fieldSuggestions.dualDozenLabel}`
                                : ''
                            }`
                          : 'Sem giros na base',
                      valueClass:
                        combinedSpins.length > 0
                          ? 'text-base font-bold text-amber-300'
                          : 'text-sm text-slate-500',
                    },
                    {
                      marketKey: 'Colunas (2to1)',
                      title: 'Coluna (2to1)',
                      value:
                        combinedSpins.length > 0
                          ? `APOSTAR: ${fieldSuggestions.columnLabel}`
                          : 'Aguardando mesa...',
                      reason:
                        combinedSpins.length > 0
                          ? `${fieldSuggestions.columnReason}${
                              fieldSuggestions.dualColumnLabel
                                ? ` · Segura: ${fieldSuggestions.dualColumnLabel}`
                                : ''
                            }`
                          : 'Sem giros na base',
                      valueClass:
                        combinedSpins.length > 0
                          ? 'text-base font-bold text-amber-300'
                          : 'text-sm text-slate-500',
                    },
                    {
                      marketKey: 'Setor da Roda',
                      title: 'Setor Físico da Roda',
                      value:
                        combinedSpins.length > 0
                          ? `APOSTAR: ${analysis.recommendedSector.name}`
                          : 'Aguardando mesa...',
                      reason:
                        combinedSpins.length > 0
                          ? `${analysis.recommendedSector.hitRatePct.toFixed(0)}% nos últimos 24 giros`
                          : 'Sem giros na base',
                      valueClass:
                        combinedSpins.length > 0
                          ? 'text-base font-bold text-emerald-300'
                          : 'text-sm text-slate-500',
                    },
                    {
                      marketKey: 'Vizinhos (±2)',
                      title:
                        combinedSpins.length > 0
                          ? `Vizinhos (±2) · Âncora ${fieldSuggestions.anchorNumber}`
                          : 'Vizinhos (±2)',
                      value:
                        combinedSpins.length > 0
                          ? `APOSTAR: ${fieldSuggestions.neighbors.join(' · ')}`
                          : 'Aguardando mesa...',
                      reason:
                        combinedSpins.length > 0
                          ? `Setor: ${fieldSuggestions.sectorName}${
                              typeof fieldSuggestions.dominantWheelJump === 'number'
                                ? ` · Salto +${fieldSuggestions.dominantWheelJump}`
                                : ''
                            }`
                          : 'Sem giros na base',
                      valueClass:
                        combinedSpins.length > 0
                          ? 'font-mono text-base font-bold text-emerald-400 tabular-nums'
                          : 'text-sm text-slate-500',
                    },
                  ].map((card) => {
                    const lastEval = lastRoundMap.get(card.marketKey);
                    const rateStat = marketRateMap.get(card.marketKey);
                    const meta = fieldMetaMap.get(card.marketKey);
                    const hasAttempts = Boolean(rateStat && rateStat.attempts > 0);
                    return (
                      <div
                        key={card.marketKey}
                        className="rounded-lg border border-slate-800 bg-[#0B0F17] p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-xs text-slate-400 truncate">{card.title}</div>
                          <div className="flex items-center gap-1.5 shrink-0 font-mono text-[11px] tabular-nums">
                            {combinedSpins.length >= 4 && meta && (
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                  meta.confidenceTier === 'Alta'
                                    ? 'bg-emerald-500/15 text-emerald-300'
                                    : meta.confidenceTier === 'Média'
                                    ? 'bg-amber-500/15 text-amber-300'
                                    : 'bg-slate-800 text-slate-400'
                                }`}
                              >
                                {meta.confidenceTier}
                              </span>
                            )}
                            {lastEval && (
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                  lastEval.hit
                                    ? 'bg-emerald-500/20 text-emerald-400'
                                    : 'bg-red-500/20 text-red-400'
                                }`}
                              >
                                {lastEval.hit ? 'OK' : 'ERRO'}
                              </span>
                            )}
                            {rateStat && (
                              <span>
                                <strong className={hasAttempts ? 'text-emerald-400' : 'text-slate-500'}>
                                  {rateStat.ratePct.toFixed(0)}%
                                </strong>
                                <span className="text-slate-600"> / </span>
                                <strong className={hasAttempts ? 'text-red-400' : 'text-slate-500'}>
                                  {rateStat.errorRatePct.toFixed(0)}%
                                </strong>
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="mt-1.5 flex items-center gap-2">
                          {card.swatch && (
                            <span className={`inline-block h-3 w-3 rounded-sm ${card.swatch}`} />
                          )}
                          <span className={card.valueClass}>{card.value}</span>
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-2 text-xs text-slate-400">
                          <span className="truncate" title={card.reason}>
                            {card.reason}
                          </span>
                          {hasAttempts && rateStat && (
                            <span className="font-mono text-[11px] tabular-nums shrink-0 text-slate-300">
                              {rateStat.hits}✓ / {rateStat.misses}✕
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  <div className="rounded-lg border border-slate-800 bg-[#0B0F17] p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-slate-400">
                        Números Diretos Sugeridos (Fichas)
                      </span>
                      <span className="font-mono text-xs text-emerald-400 tabular-nums">
                        {analysis.coveragePct.toFixed(1)}% da roda
                      </span>
                    </div>
                    {analysis.suggestedChips.length === 0 ? (
                      <div className="mt-2 text-xs text-slate-500">
                        Aguardando histórico da mesa para sugerir fichas diretas.
                      </div>
                    ) : (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {analysis.suggestedChips.map((chip) => {
                          const col = getRouletteColor(chip);
                          const chipBg =
                            col === 'green'
                              ? 'bg-emerald-700 border-emerald-500'
                              : col === 'red'
                              ? 'bg-[#B91C1C] border-red-700'
                              : 'bg-[#181C24] border-slate-600';
                          return (
                            <span
                              key={chip}
                              className={`inline-flex h-7 min-w-[30px] px-1.5 items-center justify-center rounded border font-mono text-xs font-bold text-white tabular-nums ${chipBg}`}
                            >
                              {chip}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
              </div>
            </section>

            {/* Tabela de Acertos & Erros + Última Rodada Verificada */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#131924] p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-slate-100">
                      Percentuais de Acerto e Erro na Sessão
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {accuracy.levelLabel} · {accuracy.evaluatedRounds} jogadas marcadas
                    </p>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <div className="text-lg font-bold">
                      <span className="text-emerald-400">
                        {accuracy.overallRatePct.toFixed(1)}% Acerto
                      </span>
                      <span className="text-slate-600"> · </span>
                      <span className="text-red-400">
                        {accuracy.overallErrorRatePct.toFixed(1)}% Erro
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {accuracy.totalHits} acertos · {accuracy.totalMisses} erros ({accuracy.totalAttempts} avaliações)
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400">
                        <th className="py-2 pr-3 font-medium">Campo de Aposta</th>
                        <th className="py-2 px-2 font-medium text-right">Acertos</th>
                        <th className="py-2 px-2 font-medium text-right">Erros</th>
                        <th className="py-2 px-2 font-medium text-right">% Acerto</th>
                        <th className="py-2 px-2 font-medium text-right">% Erro</th>
                        <th className="py-2 pl-2 font-medium text-right">Base Roleta</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {accuracy.byMarket.map((m) => (
                        <tr key={m.market} className="hover:bg-slate-800/30">
                          <td className="py-2.5 pr-3 font-medium text-slate-200">{m.market}</td>
                          <td className="py-2.5 px-2 text-right font-mono tabular-nums text-emerald-400">
                            {m.hits}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono tabular-nums text-red-400">
                            {m.misses}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono font-semibold tabular-nums text-emerald-400">
                            {m.ratePct.toFixed(1)}%
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono font-semibold tabular-nums text-red-400">
                            {m.errorRatePct.toFixed(1)}%
                          </td>
                          <td className="py-2.5 pl-2 text-right font-mono tabular-nums text-slate-500">
                            {m.expectedRandomPct.toFixed(1)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#131924] p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-slate-100">
                      Última Rodada Marcada
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Comparação automática previsão vs número que saiu
                    </p>
                  </div>
                  {accuracy.lastRound && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-400">Saiu:</span>
                      <span
                        className={`inline-flex h-8 w-8 items-center justify-center rounded border font-mono text-sm font-bold text-white tabular-nums ${
                          accuracy.lastRound.actualColor === 'green'
                            ? 'bg-emerald-700 border-emerald-500'
                            : accuracy.lastRound.actualColor === 'red'
                            ? 'bg-[#B91C1C] border-red-700'
                            : 'bg-[#181C24] border-slate-600'
                        }`}
                      >
                        {accuracy.lastRound.actualNumber}
                      </span>
                    </div>
                  )}
                </div>

                {!accuracy.lastRound ? (
                  <p className="text-xs text-slate-500 py-6">
                    Carregue o print da mesa ou marque pelo menos 2 números para ver a comparação por mercado.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-800/70">
                    {accuracy.lastRound.markets.map((ev) => (
                      <div
                        key={ev.market}
                        className="py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-medium text-slate-200">{ev.market}</div>
                          <div className="text-slate-400 truncate">
                            Sugestão: <span className="text-slate-200">{ev.predicted}</span> · Saiu:{' '}
                            <span className="text-slate-200">{ev.actual}</span>
                          </div>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 font-medium shrink-0 ${
                            ev.hit ? 'text-emerald-400' : 'text-red-400'
                          }`}
                        >
                          {ev.hit ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5" />
                          )}
                          <span>{ev.hit ? 'Acerto' : 'Erro'}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Roda Europeia + Parâmetros em AOA */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#131924] p-5 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h2 className="text-base font-semibold text-slate-100">
                    Roda Europeia e Vizinhos
                  </h2>
                  <div className="flex items-center gap-1 p-1 bg-[#0B0F17] rounded-lg border border-slate-800">
                    {[
                      { id: 'neighbors', label: 'Vizinhos' },
                      { id: 'sectors', label: 'Setores' },
                      { id: 'balanced', label: 'Misto' },
                    ].map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setProfile(p.id as StrategyProfile)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          profile === p.id
                            ? 'bg-slate-800 text-amber-300'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <EuropeanWheel
                  lastNumber={analysis.lastNumber}
                  suggestedNumbers={analysis.suggestedChips}
                  hotNumbers={analysis.hotNumbers.map((x) => x.number)}
                  onSelectNumber={handleRegisterSpin}
                />
              </div>

              <div className="lg:col-span-5 space-y-5">
                <div className="rounded-xl border border-slate-800 bg-[#131924] p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-semibold text-slate-100">
                      Gestão de Banca (AOA)
                    </h2>
                    <span className="font-mono text-xs text-slate-400 tabular-nums">
                      Unidade: {((bankrollAoa * bankrollPolicy.unitPct) / 100).toFixed(1)} AOA ({bankrollPolicy.unitPct}%)
                    </span>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">
                      Banca atual (AOA)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min={1}
                      value={bankrollAoa}
                      onChange={(e) => setBankrollAoa(Math.max(1, Number(e.target.value)))}
                      className="w-full rounded-lg border border-slate-700 bg-[#0B0F17] px-3 py-2 font-mono text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">
                      Valor base por ficha (AOA)
                    </label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[5, 10, 25, 50].map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setUnitStakeAoa(v)}
                          className={`rounded-lg border py-1.5 font-mono text-xs font-medium cursor-pointer transition-colors ${
                            unitStakeAoa === v
                              ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                              : 'border-slate-800 bg-[#0B0F17] text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        Unidade %
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min={0.5}
                        max={10}
                        value={bankrollPolicy.unitPct}
                        onChange={(e) => {
                          const val = Math.max(0.5, Math.min(10, Number(e.target.value) || 2));
                          setBankrollPolicy((prev) => {
                            const next = { ...prev, unitPct: val };
                            try {
                              localStorage.setItem(STORAGE_KEY_UNIFIED_POLICY, JSON.stringify(next));
                            } catch {
                              // ignore
                            }
                            return next;
                          });
                        }}
                        className="w-full rounded-lg border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 font-mono text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        Stop-Loss %
                      </label>
                      <input
                        type="number"
                        step="1"
                        min={5}
                        max={60}
                        value={bankrollPolicy.dailyStopLossPct}
                        onChange={(e) => {
                          const val = Math.max(5, Math.min(60, Number(e.target.value) || 15));
                          setBankrollPolicy((prev) => {
                            const next = { ...prev, dailyStopLossPct: val };
                            try {
                              localStorage.setItem(STORAGE_KEY_UNIFIED_POLICY, JSON.stringify(next));
                            } catch {
                              // ignore
                            }
                            return next;
                          });
                        }}
                        className="w-full rounded-lg border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 font-mono text-xs text-red-300 focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        Stop-Win %
                      </label>
                      <input
                        type="number"
                        step="1"
                        min={5}
                        max={100}
                        value={bankrollPolicy.dailyStopWinPct}
                        onChange={(e) => {
                          const val = Math.max(5, Math.min(100, Number(e.target.value) || 25));
                          setBankrollPolicy((prev) => {
                            const next = { ...prev, dailyStopWinPct: val };
                            try {
                              localStorage.setItem(STORAGE_KEY_UNIFIED_POLICY, JSON.stringify(next));
                            } catch {
                              // ignore
                            }
                            return next;
                          });
                        }}
                        className="w-full rounded-lg border border-slate-700 bg-[#0B0F17] px-2.5 py-1.5 font-mono text-xs text-emerald-300 focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#131924] p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-slate-100">
                    Últimas Jogadas da Sessão
                  </h3>
                  {accuracy.recentRounds.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Marque os próximos resultados na mesa para ver a sequência de acertos e erros.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-800/70 text-xs">
                      {accuracy.recentRounds.slice(0, 6).map((r) => (
                        <div
                          key={r.spinIndex}
                          className="py-2 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex h-6 w-6 items-center justify-center rounded font-mono text-[11px] font-bold text-white ${
                                r.actualColor === 'green'
                                  ? 'bg-emerald-700'
                                  : r.actualColor === 'red'
                                  ? 'bg-[#B91C1C]'
                                  : 'bg-[#181C24] border border-slate-700'
                              }`}
                            >
                              {r.actualNumber}
                            </span>
                            <span className="text-slate-300">
                              {r.markets[0]?.hit ? 'Cor OK' : 'Cor Erro'} ·{' '}
                              {r.markets[1]?.hit ? 'Par/Ímp OK' : 'Par/Ímp Erro'}
                            </span>
                          </div>
                          <span className="font-mono tabular-nums text-emerald-400">
                            {r.hitsCount}/{r.totalMarkets}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'scanner' && (
          <ScreenshotScannerTab
            roiTopPct={roiTopPct}
            roiHeightPct={roiHeightPct}
            onChangeRoiTop={setRoiTopPct}
            onChangeRoiHeight={setRoiHeightPct}
            onApplyScannedResults={handleApplyScannedResults}
          />
        )}

        {activeTab === 'board' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#131924] p-6">
              <h2 className="text-base font-semibold text-slate-100 mb-4">
                Roda Física Completa (37 Números)
              </h2>
              <EuropeanWheel
                lastNumber={analysis.lastNumber}
                suggestedNumbers={analysis.suggestedChips}
                hotNumbers={analysis.hotNumbers.map((x) => x.number)}
                onSelectNumber={handleRegisterSpin}
              />
            </div>

            <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#131924] p-6 space-y-5">
              <div>
                <h2 className="text-base font-semibold text-slate-100">
                  Mesa Horizontal Creedroomz
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Toque nos números abaixo para marcar o resultado e atualizar acertos e erros
                </p>
              </div>
              <CreedroomzBoard
                lastNumber={analysis.lastNumber}
                suggestedChips={analysis.suggestedChips}
                fieldSuggestions={fieldSuggestions}
                onRegisterSpin={handleRegisterSpin}
              />
            </div>
          </div>
        )}

        {activeTab === 'android' && (
          <AndroidBuilderTab roiTopPct={roiTopPct} roiHeightPct={roiHeightPct} />
        )}
      </main>
    </div>
  );
}
