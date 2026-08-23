import React from 'react';
import { Dungeon } from '../types/dungeon';
import { Hash, Network, Footprints, CheckCircle2, AlertTriangle } from 'lucide-react';

interface StatsBarProps {
  dungeon: Dungeon | null;
}

export const StatsBar: React.FC<StatsBarProps> = ({ dungeon }) => {
  if (!dungeon) return null;

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 shrink-0">
      <div className="flex items-center gap-2.5 p-2.5 rounded-lg border border-slate-800/80 bg-slate-900/60 shadow-sm">
        <div className="p-1.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
          <Hash className="w-3.5 h-3.5" />
        </div>
        <div>
          <div className="text-[10px] text-slate-400">総部屋数 (全階層)</div>
          <div className="text-sm font-bold font-mono text-slate-100">{dungeon.total_rooms}</div>
        </div>
      </div>

      <div className="flex items-center gap-2.5 p-2.5 rounded-lg border border-slate-800/80 bg-slate-900/60 shadow-sm">
        <div className="p-1.5 rounded bg-sky-500/10 text-sky-400 border border-sky-500/20">
          <Network className="w-3.5 h-3.5" />
        </div>
        <div>
          <div className="text-[10px] text-slate-400">総通路数 (階段含む)</div>
          <div className="text-sm font-bold font-mono text-slate-100">{dungeon.hallways.length}</div>
        </div>
      </div>

      <div className="flex items-center gap-2.5 p-2.5 rounded-lg border border-slate-800/80 bg-slate-900/60 shadow-sm">
        <div className="p-1.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
          <Footprints className="w-3.5 h-3.5" />
        </div>
        <div>
          <div className="text-[10px] text-slate-400">最上階ボス最短距離</div>
          <div className="text-sm font-bold font-mono text-amber-400">
            {dungeon.main_path.length > 0 ? `${dungeon.main_path.length - 1} 部屋` : '-'}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2.5 p-2.5 rounded-lg border border-slate-800/80 bg-slate-900/60 shadow-sm">
        <div className={`p-1.5 rounded ${
          dungeon.is_reachable
            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
            : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
        }`}>
          {dungeon.is_reachable ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
        </div>
        <div>
          <div className="text-[10px] text-slate-400">ボス到達性 (MaxFlow)</div>
          <div className={`text-sm font-bold font-mono ${dungeon.is_reachable ? 'text-emerald-400' : 'text-rose-400'}`}>
            {dungeon.is_reachable ? `OK (${dungeon.max_flow_value.toFixed(1)})` : '到達不可 ⚠️'}
          </div>
        </div>
      </div>
    </div>
  );
};
