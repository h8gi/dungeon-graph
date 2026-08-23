import React from 'react';
import { Dungeon } from '../types/dungeon';
import { Layers } from 'lucide-react';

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
  const currentFloorRooms = dungeon.rooms.filter((r) => r.floor === currentFloor);

  return (
    <div className="flex items-center justify-between w-full">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
          <Layers className="w-3.5 h-3.5 text-indigo-400" />
          <span>表示階層:</span>
        </div>
        <div className="flex items-center gap-1">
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
                className={`flex items-center gap-1 px-3 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                  currentFloor === f
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-850 hover:bg-slate-800 text-slate-300 border border-slate-750'
                }`}
              >
                <span>{f}F</span>
                {hasStart && <span title="スタート" className="text-[10px]">🟢</span>}
                {hasBoss && <span title="ボス" className="text-[10px]">🔴</span>}
                {hasMidBoss && <span title="中ボス" className="text-[10px]">⚔️</span>}
                {hasKey && <span title="鍵" className="text-[10px]">🔑</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div className="text-[11px] text-slate-400 font-mono">
        {currentFloor}F 内: <span className="text-slate-200 font-semibold">{currentFloorRooms.length}</span> 部屋
      </div>
    </div>
  );
};
