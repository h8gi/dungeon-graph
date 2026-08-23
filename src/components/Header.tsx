import React, { useState } from 'react';
import { GenerateConfig } from '../types/dungeon';
import { exportDungeon } from '../services/api';
import { Castle, Layers, FileCode, Gamepad2 } from 'lucide-react';

interface HeaderProps {
  config: GenerateConfig;
  onOpenCodex?: (entryId?: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ config, onOpenCodex }) => {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async (url: string, filename: string) => {
    setIsExporting(true);
    try {
      await exportDungeon(url, filename, config);
    } catch (err) {
      console.error('Export failed:', err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <header className="flex items-center justify-between px-6 py-3.5 border-b border-slate-800/80 bg-slate-900/60 backdrop-blur-md shrink-0">
      {/* Left: Branding */}
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-indigo-600/20 border border-indigo-500/30 text-indigo-400">
          <Castle className="w-5 h-5" />
        </div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-lg font-black tracking-tight text-slate-50 font-mono">
            dungeon-graph
          </h1>
          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
            <Layers className="w-3 h-3" />
            v2.0
          </span>
          <span className="hidden lg:inline text-xs text-slate-400 border-l border-slate-800 pl-2.5">
            グラフ理論・多階層プロシージャルダンジョン生成 &amp; 解析ビジュアライザ
          </span>
        </div>
      </div>

      {/* Right: Codex & Export Actions */}
      <div className="flex items-center gap-2">
        {onOpenCodex && (
          <button
            onClick={() => onOpenCodex()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 border border-indigo-500/50 transition-all cursor-pointer mr-2 shadow-sm"
            title="グラフ理論と生成アルゴリズムの図鑑を開く"
          >
            <span>📚</span>
            <span>アルゴリズム図鑑</span>
          </button>
        )}

        <span className="text-xs text-slate-400 mr-1 hidden sm:inline">エクスポート:</span>
        <button
          onClick={() => handleExport('/api/export/graphml', 'dungeon.graphml')}
          disabled={isExporting}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800/90 hover:bg-slate-700 active:bg-slate-600 text-slate-200 border border-slate-700/80 transition-colors disabled:opacity-50 cursor-pointer"
          title="Gephi などのグラフ分析ツール用"
        >
          <FileCode className="w-3.5 h-3.5 text-sky-400" />
          <span>GraphML</span>
        </button>
        <button
          onClick={() => handleExport('/api/export/tiled', 'dungeon.tmx.json')}
          disabled={isExporting}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800/90 hover:bg-slate-700 active:bg-slate-600 text-slate-200 border border-slate-700/80 transition-colors disabled:opacity-50 cursor-pointer"
          title="Tiled Map Editor / Unity / Godot 用 JSON"
        >
          <Gamepad2 className="w-3.5 h-3.5 text-emerald-400" />
          <span>Tiled JSON</span>
        </button>
      </div>
    </header>
  );
};
