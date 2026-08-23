import React from 'react';
import { Dungeon } from '../types/dungeon';
import { Hash, Network, Footprints, CheckCircle2, AlertTriangle } from 'lucide-react';

interface StatsBarProps {
  dungeon: Dungeon | null;
}

export const StatsBar: React.FC<StatsBarProps> = ({ dungeon }) => {
  if (!dungeon) return null;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full text-xs">
      <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-slate-900/80 border border-slate-800/80">
        <Hash className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
        <div className="truncate">
          <span className="text-[10px] text-slate-400 mr-1.5">総部屋数:</span>
          <span className="font-bold font-mono text-slate-100">{dungeon.total_rooms}</span>
        </div>
      </div>

      <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-slate-900/80 border border-slate-800/80">
        <Network className="w-3.5 h-3.5 text-sky-400 shrink-0" />
        <div className="truncate">
          <span className="text-[10px] text-slate-400 mr-1.5">総通路数:</span>
          <span className="font-bold font-mono text-slate-100">{dungeon.hallways.length}</span>
        </div>
      </div>

      <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-slate-900/80 border border-slate-800/80">
        <Footprints className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        <div className="truncate">
          <span className="text-[10px] text-slate-400 mr-1.5">ボス最短距離:</span>
          <span className="font-bold font-mono text-amber-400">
            {dungeon.main_path.length > 0 ? `${dungeon.main_path.length - 1} 部屋` : '-'}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-slate-900/80 border border-slate-800/80">
        {dungeon.is_reachable ? (
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        ) : (
          <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
        )}
        <div className="truncate">
          <span className="text-[10px] text-slate-400 mr-1.5">ボス到達性:</span>
          <span className={`font-bold font-mono ${dungeon.is_reachable ? 'text-emerald-400' : 'text-rose-400'}`}>
            {dungeon.is_reachable ? `OK (${dungeon.max_flow_value.toFixed(1)})` : '不可 ⚠️'}
          </span>
        </div>
      </div>
    </div>
  );
};
