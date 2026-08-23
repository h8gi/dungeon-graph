import React from 'react';
import { ColorMode, ViewMode } from '../types/dungeon';
import { HelpTooltip } from './HelpTooltip';
import { Eye, Palette, Navigation, Box, LayoutGrid } from 'lucide-react';

interface DisplaySettingsProps {
  colorMode: ColorMode;
  onChangeColorMode: (mode: ColorMode) => void;
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  showMainPath: boolean;
  onToggleMainPath: (show: boolean) => void;
  onOpenCodex?: (entryId: string) => void;
}

export const DisplaySettings: React.FC<DisplaySettingsProps> = ({
  colorMode,
  onChangeColorMode,
  viewMode,
  onChangeViewMode,
  showMainPath,
  onToggleMainPath,
  onOpenCodex,
}) => {
  return (
    <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-4 shadow-lg backdrop-blur-sm">
      <div className="flex items-center gap-2 mb-3 text-slate-100 font-bold text-xs">
        <Eye className="w-4 h-4 text-sky-400" />
        <span>表示・カラー設定</span>
      </div>

      <div className="space-y-3 text-xs">
        {/* 2D / 3D Mode Toggle */}
        <div>
          <span className="block text-slate-400 mb-1.5 font-medium">描画ビュー</span>
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-950 border border-slate-800">
            <button
              onClick={() => onChangeViewMode('2d')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-md font-semibold text-xs transition-all ${
                viewMode === '2d'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>2D 平面図</span>
            </button>
            <button
              onClick={() => onChangeViewMode('3d')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-md font-semibold text-xs transition-all ${
                viewMode === '3d'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>3D タワー</span>
            </button>
          </div>
        </div>

        {/* Color Mode */}
        <div>
          <span className="block text-slate-400 mb-1.5 font-medium">カラーモード</span>
          <div className="space-y-1.5">
            <label className="flex items-center justify-between text-slate-300 hover:text-white cursor-pointer">
              <div className="flex items-center gap-2">
                <input
                  type="radio"
                  name="colorMode"
                  value="role"
                  checked={colorMode === 'role'}
                  onChange={() => onChangeColorMode('role')}
                  className="accent-indigo-500"
                />
                <span className="flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-indigo-400" />
                  部屋の役割別 (Role)
                </span>
              </div>
            </label>
            <label className="flex items-center justify-between text-slate-300 hover:text-white cursor-pointer">
              <div className="flex items-center gap-2">
                <input
                  type="radio"
                  name="colorMode"
                  value="community"
                  checked={colorMode === 'community'}
                  onChange={() => onChangeColorMode('community')}
                  className="accent-indigo-500"
                />
                <span className="flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-emerald-400" />
                  バイオーム別 (Louvain)
                </span>
              </div>
              <HelpTooltip entryId="community" onOpenCodex={onOpenCodex} />
            </label>

            {/* Heatmap Metrics */}
            <div className="pt-1.5 mt-1.5 border-t border-slate-800/60 space-y-1.5">
              <span className="block text-[10px] text-slate-400 font-mono">グラフ理論 ヒートマップ:</span>
              <label className="flex items-center justify-between text-slate-300 hover:text-white cursor-pointer">
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="colorMode"
                    value="betweenness"
                    checked={colorMode === 'betweenness'}
                    onChange={() => onChangeColorMode('betweenness')}
                    className="accent-indigo-500"
                  />
                  <span>🌉 媒介中心性 (Betweenness)</span>
                </div>
                <HelpTooltip entryId="betweenness" onOpenCodex={onOpenCodex} />
              </label>
              <label className="flex items-center justify-between text-slate-300 hover:text-white cursor-pointer">
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="colorMode"
                    value="closeness"
                    checked={colorMode === 'closeness'}
                    onChange={() => onChangeColorMode('closeness')}
                    className="accent-indigo-500"
                  />
                  <span>📍 近接中心性 (Closeness)</span>
                </div>
                <HelpTooltip entryId="closeness" onOpenCodex={onOpenCodex} />
              </label>
              <label className="flex items-center justify-between text-slate-300 hover:text-white cursor-pointer">
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="colorMode"
                    value="pagerank"
                    checked={colorMode === 'pagerank'}
                    onChange={() => onChangeColorMode('pagerank')}
                    className="accent-indigo-500"
                  />
                  <span>📈 PageRank</span>
                </div>
                <HelpTooltip entryId="pagerank" onOpenCodex={onOpenCodex} />
              </label>
              <label className="flex items-center justify-between text-slate-300 hover:text-white cursor-pointer">
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="colorMode"
                    value="distance"
                    checked={colorMode === 'distance'}
                    onChange={() => onChangeColorMode('distance')}
                    className="accent-indigo-500"
                  />
                  <span>🚶 スタート距離 (Distance)</span>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Main Path Toggle */}
        <div className="pt-2 border-t border-slate-800/80">
          <label className="flex items-center justify-between text-slate-300 hover:text-white cursor-pointer">
            <span className="flex items-center gap-1.5">
              <Navigation className="w-3.5 h-3.5 text-amber-400" />
              最短ルートを点灯
            </span>
            <input
              type="checkbox"
              checked={showMainPath}
              onChange={(e) => onToggleMainPath(e.target.checked)}
              className="accent-indigo-500 rounded cursor-pointer"
            />
          </label>
        </div>
      </div>
    </div>
  );
};
