import React from 'react';
import { ROOM_TYPE_META } from '../utils/constants';
import { Info } from 'lucide-react';

export const Legend: React.FC = () => {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg backdrop-blur-sm">
      <div className="flex items-center gap-2 mb-3 text-slate-100 font-bold text-sm">
        <Info className="w-4 h-4 text-amber-400" />
        <span>凡例（Graph 役割）</span>
      </div>

      <div className="grid grid-cols-1 gap-1.5 text-xs text-slate-300">
        {Object.entries(ROOM_TYPE_META).map(([key, meta]) => (
          <div key={key} className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: meta.color }}
            />
            <span className="font-semibold text-slate-100">{meta.label}</span>
            <span className="text-[11px] text-slate-400">
              {key === 'start' && '(1F Room 0)'}
              {key === 'boss' && '(最上階最遠)'}
              {key === 'mid_boss' && '(主経路切断点)'}
              {key === 'gate' && '(要衝切断点)'}
              {key === 'shop' && '(高Closeness)'}
              {key === 'rest' && '(第2Closeness)'}
              {key === 'guard_post' && '(高PageRank)'}
              {key === 'key' && '(高Betweenness)'}
              {key === 'treasure' && '(葉ノード)'}
            </span>
          </div>
        ))}
        <div className="flex items-center gap-2 mt-1 pt-1 border-t border-slate-800">
          <span className="w-2.5 h-2.5 rounded-full bg-purple-500 shrink-0" />
          <span className="font-semibold text-slate-100">一方通行通路 ➔</span>
          <span className="text-[11px] text-slate-400">(段差/ショートカット)</span>
        </div>
      </div>
    </div>
  );
};
