import React from 'react';
import { Castle, Layers } from 'lucide-react';

export const Header: React.FC = () => {
  return (
    <header className="flex flex-col md:flex-row items-start md:items-center justify-between pb-6 border-b border-slate-800 gap-4">
      <div className="flex items-center gap-3.5">
        <div className="p-2.5 rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400">
          <Castle className="w-7 h-7" />
        </div>
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-black tracking-tight text-slate-50 font-mono">
              dungeon-graph
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
              <Layers className="w-3 h-3" />
              v1.0 React+TS
            </span>
          </div>
          <p className="text-xs md:text-sm text-slate-400 mt-0.5">
            グラフ理論・多階層プロシージャルダンジョン生成 &amp; 解析ビジュアライザ
          </p>
        </div>
      </div>
    </header>
  );
};
