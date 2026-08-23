import React from 'react';
import { ROOM_TYPE_META } from '../utils/constants';
import { Info } from 'lucide-react';

export const Legend: React.FC = () => {
  return (
    <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-4 shadow-lg backdrop-blur-sm">
      <div className="flex items-center gap-2 mb-2.5 text-slate-100 font-bold text-xs">
        <Info className="w-4 h-4 text-amber-400" />
        <span>凡例（Graph 役割一覧）</span>
      </div>

      <div className="space-y-1.5 text-xs text-slate-300">
        {Object.entries(ROOM_TYPE_META).map(([key, meta]) => (
          <div key={key} className="flex items-center justify-between py-0.5 border-b border-slate-800/40 last:border-0">
            <div className="flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0 shadow-sm"
                style={{ backgroundColor: meta.color }}
              />
              <span className="font-semibold text-slate-200 text-[11px]">{meta.label}</span>
            </div>
            <span className="text-[10px] text-slate-400 font-mono">
              {key === 'start' && '1F Room 0'}
              {key === 'boss' && '最上階最遠'}
              {key === 'mid_boss' && '主経路切断点'}
              {key === 'gate' && '要衝切断点'}
              {key === 'shop' && '高Closeness'}
              {key === 'rest' && '第2Closeness'}
              {key === 'guard_post' && '高PageRank'}
              {key === 'key' && '高Betweenness'}
              {key === 'stairs_up' && '上り階層接続'}
              {key === 'stairs_down' && '下り階層接続'}
              {key === 'treasure' && '葉ノード (次数1)'}
              {key === 'normal' && '一般部屋'}
            </span>
          </div>
        ))}
        <div className="flex items-center justify-between pt-1 text-[11px]">
          <div className="flex items-center gap-2">
            <span className="text-xs">🔒</span>
            <span className="font-semibold text-slate-200">施錠扉 (Locked Door)</span>
          </div>
          <span className="text-[10px] text-slate-400 font-mono">橋・進行ロック</span>
        </div>
        <div className="flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-500 shrink-0" />
            <span className="font-semibold text-slate-200">一方通行通路 ➔</span>
          </div>
          <span className="text-[10px] text-slate-400 font-mono">段差/ショートカット</span>
        </div>
      </div>
    </div>
  );
};
