import React from 'react';
import { Room, LockKey } from '../types/dungeon';
import { ROOM_TYPE_META } from '../utils/constants';
import { getBiomeLabel } from '../utils/l10n';
import { HelpTooltip } from './HelpTooltip';
import { Scan, MousePointerClick } from 'lucide-react';

interface RoomInspectorProps {
  room: Room | null;
  lockKeys?: LockKey[];
  onOpenCodex?: (entryId: string) => void;
}

export const RoomInspector: React.FC<RoomInspectorProps> = ({ room, lockKeys, onOpenCodex }) => {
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
        <div
          className="mb-3 p-2.5 rounded-lg border flex items-center gap-2.5 text-xs shadow-sm"
          style={{
            backgroundColor: `${lockKey.color}15`,
            borderColor: `${lockKey.color}50`,
          }}
        >
          <div
            className="w-7 h-7 rounded-md flex items-center justify-center font-bold text-xs shrink-0 shadow"
            style={{ backgroundColor: `${lockKey.color}30`, color: lockKey.color }}
          >
            🔑{lockKey.id}
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-bold flex items-center justify-between" style={{ color: lockKey.color }}>
              <span>{lockKey.name}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900/80 font-mono text-slate-300">ペア #{lockKey.id}</span>
            </div>
            <div className="text-[10px] text-slate-300 mt-0.5">
              ➔ <span className="font-semibold text-slate-200">{lockKey.floor}F</span> の施錠扉 <span className="font-mono text-amber-300">🔒#{lockKey.id}</span> (#{lockKey.door_from} ↔ #{lockKey.door_to}) を解錠
            </div>
          </div>
        </div>
      )}

      {/* Door hint banner if room connects to a locked door */}
      {lockKeys?.some((k) => (k.door_from === room.id || k.door_to === room.id) && k.room_id !== room.id) && (
        <div className="mb-3 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 flex items-center gap-2.5 text-xs">
          <div className="w-7 h-7 rounded-md bg-rose-500/20 text-rose-300 flex items-center justify-center font-bold text-xs shrink-0">
            🔒
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-bold text-rose-300 flex items-center justify-between">
              <span>施錠された扉に隣接</span>
            </div>
            <div className="text-[10px] text-slate-300 mt-0.5">
              {lockKeys
                .filter((k) => k.door_from === room.id || k.door_to === room.id)
                .map((k) => (
                  <span key={k.id}>
                    解錠鍵: <span className="font-semibold" style={{ color: k.color }}>🔑#{k.id} {k.name}</span> (部屋 #{k.room_id})
                  </span>
                ))}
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
          <div className="flex items-center justify-between">
            <div className="text-slate-400 text-[10px]">バイオーム / 区画</div>
            <HelpTooltip entryId="community" onOpenCodex={onOpenCodex} />
          </div>
          <div className="font-bold text-sky-400 text-xs mt-0.5 truncate" title={getBiomeLabel(room.biome)}>
            {getBiomeLabel(room.biome)}
          </div>
          <div className="text-[10px] text-slate-500 font-mono">ID #{room.community_id}</div>
        </div>

        <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80">
          <div className="flex items-center justify-between">
            <div className="text-slate-400 text-[10px]">Betweenness Centrality</div>
            <HelpTooltip entryId="betweenness" onOpenCodex={onOpenCodex} />
          </div>
          <div className="font-mono text-slate-200 font-semibold mt-0.5">{room.betweenness.toFixed(4)}</div>
        </div>

        <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80">
          <div className="flex items-center justify-between">
            <div className="text-slate-400 text-[10px]">Closeness Centrality</div>
            <HelpTooltip entryId="closeness" onOpenCodex={onOpenCodex} />
          </div>
          <div className="font-mono text-slate-200 font-semibold mt-0.5">
            {room.closeness ? room.closeness.toFixed(4) : '-'}
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80">
          <div className="flex items-center justify-between">
            <div className="text-slate-400 text-[10px]">PageRank</div>
            <HelpTooltip entryId="pagerank" onOpenCodex={onOpenCodex} />
          </div>
          <div className="font-mono text-slate-200 font-semibold mt-0.5">
            {room.pagerank ? room.pagerank.toFixed(4) : '-'}
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80">
          <div className="flex items-center justify-between">
            <div className="text-slate-400 text-[10px]">切断点 (要衝判定)</div>
            <HelpTooltip entryId="articulation" onOpenCodex={onOpenCodex} />
          </div>
          <div className={`font-bold mt-0.5 ${room.is_articulation ? 'text-rose-400' : 'text-slate-400'}`}>
            {room.is_articulation ? 'YES ⚠️ (切断点)' : 'NO (通常)'}
          </div>
        </div>
      </div>
    </div>
  );
};
