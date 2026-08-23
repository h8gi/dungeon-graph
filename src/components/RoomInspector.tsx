import React from 'react';
import { Room, LockKey } from '../types/dungeon';
import { ROOM_TYPE_META } from '../utils/constants';
import { getBiomeLabel } from '../utils/l10n';
import { Scan, MousePointerClick, KeyRound } from 'lucide-react';

interface RoomInspectorProps {
  room: Room | null;
  lockKeys?: LockKey[];
}

export const RoomInspector: React.FC<RoomInspectorProps> = ({ room, lockKeys }) => {
  if (!room) {
    return (
      <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-4 shadow-lg backdrop-blur-sm">
        <div className="flex items-center gap-2 text-slate-100 font-bold text-xs mb-2">
          <Scan className="w-4 h-4 text-indigo-400" />
          <span>部屋インスペクタ</span>
        </div>
        <div className="flex flex-col items-center justify-center py-6 text-center text-slate-500 text-xs border border-dashed border-slate-800 rounded-lg bg-slate-950/40">
          <MousePointerClick className="w-6 h-6 mb-2 text-slate-600 animate-bounce" />
          <span>部屋ノードにカーソルを合わせるか</span>
          <span>クリックして詳細を表示</span>
        </div>
      </div>
    );
  }

  const meta = ROOM_TYPE_META[room.type];
  const lockKey = lockKeys?.find((k) => k.room_id === room.id);

  return (
    <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-4 shadow-lg backdrop-blur-sm">
      <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <span className="text-base">{meta?.icon}</span>
          <div>
            <div className="font-bold text-sm text-slate-100">
              部屋 #{room.id}
            </div>
            <div className="text-[11px] text-slate-400">
              {room.floor} 階 (Floor {room.floor})
            </div>
          </div>
        </div>
        <span
          className="px-2.5 py-1 rounded-md text-[11px] font-bold"
          style={{
            backgroundColor: `${meta?.color}20`,
            color: meta?.color,
            border: `1px solid ${meta?.color}40`,
          }}
        >
          {meta?.label}
        </span>
      </div>

      {lockKey && (
        <div className="mb-3 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center gap-2 text-xs">
          <KeyRound className="w-4 h-4 text-amber-400 shrink-0" />
          <div>
            <div className="font-bold text-amber-300">{lockKey.name}</div>
            <div className="text-[10px] text-slate-400">
              {lockKey.floor}F の扉 (#{lockKey.door_from} ↔ #{lockKey.door_to}) を解錠
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80">
          <div className="text-slate-400 text-[10px]">1Fスタート距離</div>
          <div className="font-bold font-mono text-amber-400 text-sm mt-0.5">
            {room.distance} <span className="text-xs font-normal text-slate-400">通路</span>
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80">
          <div className="text-slate-400 text-[10px]">バイオーム / 区画</div>
          <div className="font-bold text-sky-400 text-xs mt-0.5 truncate" title={getBiomeLabel(room.biome)}>
            {getBiomeLabel(room.biome)}
          </div>
          <div className="text-[10px] text-slate-500 font-mono">ID #{room.community_id}</div>
        </div>

        <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80">
          <div className="text-slate-400 text-[10px]">Betweenness Centrality</div>
          <div className="font-mono text-slate-200 font-semibold mt-0.5">{room.betweenness.toFixed(4)}</div>
        </div>

        <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80">
          <div className="text-slate-400 text-[10px]">Closeness Centrality</div>
          <div className="font-mono text-slate-200 font-semibold mt-0.5">
            {room.closeness ? room.closeness.toFixed(4) : '-'}
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80">
          <div className="text-slate-400 text-[10px]">PageRank</div>
          <div className="font-mono text-slate-200 font-semibold mt-0.5">
            {room.pagerank ? room.pagerank.toFixed(4) : '-'}
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80">
          <div className="text-slate-400 text-[10px]">切断点 (要衝判定)</div>
          <div className={`font-bold mt-0.5 ${room.is_articulation ? 'text-rose-400' : 'text-slate-400'}`}>
            {room.is_articulation ? 'YES ⚠️ (切断点)' : 'NO (通常)'}
          </div>
        </div>
      </div>
    </div>
  );
};
