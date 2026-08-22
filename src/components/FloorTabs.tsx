import React from 'react';
import { Dungeon } from '../types/dungeon';

interface FloorTabsProps {
  dungeon: Dungeon;
  currentFloor: number;
  onSelectFloor: (floor: number) => void;
}

export const FloorTabs: React.FC<FloorTabsProps> = ({
  dungeon,
  currentFloor,
  onSelectFloor,
}) => {
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1">
      <span className="text-xs font-semibold text-slate-400 shrink-0">表示階層:</span>
      <div className="flex items-center gap-1.5">
        {Array.from({ length: dungeon.floor_count }, (_, i) => i + 1).map((f) => {
          const roomsOnFloor = dungeon.rooms.filter((r) => r.floor === f);
          const hasStart = roomsOnFloor.some((r) => r.type === 'start');
          const hasBoss = roomsOnFloor.some((r) => r.type === 'boss');
          const hasMidBoss = roomsOnFloor.some((r) => r.type === 'mid_boss');
          const hasKey = roomsOnFloor.some((r) => r.type === 'key');

          return (
            <button
              key={f}
              onClick={() => onSelectFloor(f)}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                currentFloor === f
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700/60'
              }`}
            >
              <span>{f}F</span>
              {hasStart && <span title="スタート">🟢</span>}
              {hasBoss && <span title="ボス">🔴</span>}
              {hasMidBoss && <span title="中ボス">⚔️</span>}
              {hasKey && <span title="鍵">🔑</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
};
