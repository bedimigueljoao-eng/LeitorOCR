import React from 'react';
import { getRouletteColor } from '../utils/rouletteEngine';
import { Sparkles, MousePointerClick } from 'lucide-react';

interface RouletteTableGridProps {
  lastNumber: number | null;
  spins: number[];
  onSelectNumber: (num: number) => void;
  suggestedColor?: 'Vermelho' | 'Preto';
  suggestedHalf?: '1–18 (Baixo)' | '19–36 (Alto)';
}

export const RouletteTableGrid: React.FC<RouletteTableGridProps> = ({
  lastNumber,
  spins,
  onSelectNumber,
  suggestedColor,
  suggestedHalf,
}) => {
  const row1 = [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36];
  const row2 = [2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35];
  const row3 = [1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34];

  const getNumberBg = (num: number) => {
    if (num === 0) return 'bg-emerald-800 text-white border-emerald-600 hover:bg-emerald-700';
    const col = getRouletteColor(num);
    if (col === 'red') return 'bg-[#B91C1C] text-white border-red-700 hover:bg-red-600';
    return 'bg-slate-900 text-white border-slate-700 hover:bg-slate-800';
  };

  const isHighlightedBySuggestion = (num: number) => {
    if (num === 0) return false;
    const isRed = RED_NUMBERS_SET.has(num);
    const isLow = num >= 1 && num <= 18;

    if (suggestedColor === 'Vermelho' && isRed) return true;
    if (suggestedColor === 'Preto' && !isRed) return true;
    if (suggestedHalf === '1–18 (Baixo)' && isLow) return true;
    if (suggestedHalf === '19–36 (Alto)' && !isLow) return true;
    return false;
  };

  return (
    <div className="rounded-xl border border-amber-500/40 bg-[#131924] p-5 space-y-4 shadow-2xl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MousePointerClick className="h-4 w-4 text-amber-400" />
          <h3 className="text-sm font-bold text-slate-100">
            Mesa Oficial de Roleta Europeia (Clique para Inserir Resultado ou Apostar)
          </h3>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono text-amber-300 bg-amber-500/10 border border-amber-400/30 px-3 py-1 rounded-lg">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Olhar Humano + IA Quântica Integrados</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-2">
        <div className="inline-flex min-w-[700px] rounded-xl border border-emerald-900/60 bg-emerald-950/50 p-3 gap-2 items-center shadow-inner">
          {/* Célula do Zero (0) */}
          <button
            type="button"
            onClick={() => onSelectNumber(0)}
            className={`flex h-[130px] w-16 items-center justify-center rounded-xl border-2 font-mono text-xl font-extrabold shadow-lg cursor-pointer transition-all hover:scale-105 active:scale-95 ${getNumberBg(
              0
            )} ${lastNumber === 0 ? 'ring-4 ring-amber-400 scale-105' : ''}`}
          >
            0
          </button>

          {/* Grelha das 3 linhas (1-36) */}
          <div className="flex-1 flex flex-col gap-2">
            {[row1, row2, row3].map((row, rIdx) => (
              <div key={rIdx} className="grid grid-cols-12 gap-2">
                {row.map((num) => {
                  const isLast = lastNumber === num;
                  const isSuggested = isHighlightedBySuggestion(num);
                  const countInHistory = spins.filter((s) => s === num).length;

                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => onSelectNumber(num)}
                      className={`relative flex h-11 items-center justify-center rounded-lg border-2 font-mono text-sm font-bold shadow-md cursor-pointer transition-all hover:scale-110 active:scale-95 ${getNumberBg(
                        num
                      )} ${isLast ? 'ring-4 ring-amber-400 scale-110 font-black shadow-amber-400/50 z-10' : ''} ${
                        isSuggested ? 'ring-2 ring-cyan-300/80 bg-opacity-95' : ''
                      }`}
                    >
                      <span>{num}</span>
                      {countInHistory > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-amber-500 text-[10px] font-black text-slate-950 shadow">
                          {countInHistory}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="text-[11px] text-slate-400 flex items-center justify-between px-1">
        <span>💡 Dica: Clique directamente em qualquer número da mesa para registar o resultado da roda ou testar a sua intuição.</span>
        <span className="text-cyan-300 font-mono">Dourado = Sugestão Ativa do Motor</span>
      </div>
    </div>
  );
};

const RED_NUMBERS_SET = new Set<number>([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);
