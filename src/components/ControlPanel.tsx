import React from 'react';
import { GenerateConfig, LayoutMethod, TopologyMethod } from '../types/dungeon';
import { Sparkles, Sliders, HelpCircle } from 'lucide-react';

interface ControlPanelProps {
  config: GenerateConfig;
  onChangeConfig: (config: GenerateConfig) => void;
  onGenerate: () => void;
  isLoading: boolean;
  onOpenGuide?: (tab: 'topology' | 'layout') => void;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  config,
  onChangeConfig,
  onGenerate,
  isLoading,
  onOpenGuide,
}) => {
  return (
    <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-4 shadow-lg backdrop-blur-sm">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-slate-100 font-bold text-xs">
          <Sliders className="w-4 h-4 text-indigo-400" />
          <span>ダンジョン生成パラメータ</span>
        </div>
        {onOpenGuide && (
          <button
            type="button"
            onClick={() => onOpenGuide('topology')}
            className="text-[11px] text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1 cursor-pointer transition-colors px-1.5 py-0.5 rounded hover:bg-slate-800"
            title="アルゴリズム解説ガイドを開く"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>解説ガイド</span>
          </button>
        )}
      </div>

      <div className="space-y-3.5 text-xs">
        {/* Floor Count */}
        <div>
          <div className="flex justify-between items-center mb-1 text-slate-300 font-medium">
            <label htmlFor="floorCount">階層数 (Floors):</label>
            <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-mono font-bold">
              {config.floor_count}F
            </span>
          </div>
          <input
            id="floorCount"
            type="range"
            min="1"
            max="5"
            step="1"
            value={config.floor_count}
            onChange={(e) => onChangeConfig({ ...config, floor_count: parseInt(e.target.value) })}
            className="w-full accent-indigo-500 bg-slate-800 rounded-lg cursor-pointer h-1.5"
          />
        </div>

        {/* Rooms Per Floor */}
        <div>
          <div className="flex justify-between items-center mb-1 text-slate-300 font-medium">
            <label htmlFor="roomsPerFloor">1階あたりの部屋数:</label>
            <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-mono font-bold">
              {config.rooms_per_floor}
            </span>
          </div>
          <input
            id="roomsPerFloor"
            type="range"
            min="5"
            max="25"
            step="1"
            value={config.rooms_per_floor}
            onChange={(e) => onChangeConfig({ ...config, rooms_per_floor: parseInt(e.target.value) })}
            className="w-full accent-indigo-500 bg-slate-800 rounded-lg cursor-pointer h-1.5"
          />
        </div>

        {/* Loop Rate */}
        <div>
          <div className="flex justify-between items-center mb-1 text-slate-300 font-medium">
            <label htmlFor="loopRate">ループ経路率:</label>
            <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-mono font-bold">
              {Math.round(config.loop_rate * 100)}%
            </span>
          </div>
          <input
            id="loopRate"
            type="range"
            min="0"
            max="0.5"
            step="0.05"
            value={config.loop_rate}
            onChange={(e) => onChangeConfig({ ...config, loop_rate: parseFloat(e.target.value) })}
            className="w-full accent-indigo-500 bg-slate-800 rounded-lg cursor-pointer h-1.5"
          />
        </div>

        {/* Topology Method */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="topologyMethod" className="text-slate-300 font-medium">
              通路生成アルゴリズム:
            </label>
            {onOpenGuide && (
              <button
                type="button"
                onClick={() => onOpenGuide('topology')}
                className="text-[11px] text-indigo-400 hover:text-indigo-300 transition-colors flex items-center gap-1 cursor-pointer"
                title="通路生成アルゴリズムの解説を見る"
              >
                <HelpCircle className="w-3 h-3" />
                <span>解説</span>
              </button>
            )}
          </div>
          <select
            id="topologyMethod"
            value={config.topology_method || 'delaunay'}
            onChange={(e) => onChangeConfig({ ...config, topology_method: e.target.value as TopologyMethod })}
            className="w-full rounded-lg border border-slate-700 bg-slate-800/90 px-2.5 py-1.5 text-slate-200 outline-none focus:border-indigo-500 transition-colors text-xs"
          >
            <option value="delaunay">Delaunay 三角形分割 (交差なし・標準)</option>
            <option value="gabriel">Gabriel グラフ (均等接続)</option>
            <option value="relative_neighborhood">相対近傍グラフ RNG (スリム骨格)</option>
            <option value="knn">k-NN 近傍 (従来方式)</option>
          </select>
        </div>

        {/* Layout Method */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="layoutMethod" className="text-slate-300 font-medium">
              部屋配置レイアウト:
            </label>
            {onOpenGuide && (
              <button
                type="button"
                onClick={() => onOpenGuide('layout')}
                className="text-[11px] text-indigo-400 hover:text-indigo-300 transition-colors flex items-center gap-1 cursor-pointer"
                title="部屋配置レイアウトの解説を見る"
              >
                <HelpCircle className="w-3 h-3" />
                <span>解説</span>
              </button>
            )}
          </div>
          <select
            id="layoutMethod"
            value={config.layout_method}
            onChange={(e) => onChangeConfig({ ...config, layout_method: e.target.value as LayoutMethod })}
            className="w-full rounded-lg border border-slate-700 bg-slate-800/90 px-2.5 py-1.5 text-slate-200 outline-none focus:border-indigo-500 transition-colors text-xs"
          >
            <option value="fruchterman_reingold">Fruchterman-Reingold (力学モデル)</option>
            <option value="kamada_kawai">Kamada-Kawai (応力分散モデル)</option>
            <option value="sugiyama">Sugiyama 階層レイアウト (進行DAG)</option>
            <option value="random">Random (完全ランダム)</option>
          </select>
        </div>

        {/* Generate Button */}
        <button
          onClick={onGenerate}
          disabled={isLoading}
          className="w-full mt-2 flex items-center justify-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white font-bold py-2.5 px-4 shadow-lg shadow-indigo-600/25 transition-all disabled:opacity-50 cursor-pointer text-xs"
        >
          <Sparkles className="w-4 h-4" />
          <span>{isLoading ? '階層生成中...' : '新しいダンジョンを生成'}</span>
        </button>
      </div>
    </div>
  );
};
