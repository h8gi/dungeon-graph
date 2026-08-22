import React from 'react';
import { Dungeon, ColorMode } from '../../types/dungeon';
import { Box, Sparkles } from 'lucide-react';

interface DungeonView3DProps {
  dungeon: Dungeon;
  colorMode: ColorMode;
  showMainPath: boolean;
}

export const DungeonView3D: React.FC<DungeonView3DProps> = ({ dungeon }) => {
  return (
    <div className="relative flex flex-col items-center justify-center w-full h-[600px] rounded-xl border border-slate-700/60 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 shadow-2xl p-8 text-center">
      <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 mb-4 animate-pulse">
        <Box className="w-12 h-12" />
      </div>
      <h3 className="text-xl font-bold text-slate-100 flex items-center gap-2">
        <Sparkles className="w-5 h-5 text-amber-400" />
        3D 多階層タワービュー（Step 2 拡張スロット）
      </h3>
      <p className="text-slate-400 max-w-md mt-2 text-sm leading-relaxed">
        全 {dungeon.floor_count} 階層（計 {dungeon.total_rooms} 部屋）を立体的なタワーとして 3D レンダリング（Three.js / React Three Fiber）するためのプレースホルダーです。
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <div className="px-3 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700 text-xs text-slate-300">
          🗼 階層スタック表示
        </div>
        <div className="px-3 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700 text-xs text-slate-300">
          🪜 階層間階段の3Dポリライン
        </div>
        <div className="px-3 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700 text-xs text-slate-300">
          🎮 カメラ自由回転・ズーム
        </div>
      </div>
    </div>
  );
};
