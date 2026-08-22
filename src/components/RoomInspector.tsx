import React from 'react';
import { Room } from '../types/dungeon';
import { ROOM_TYPE_META } from '../utils/constants';
import { Scan } from 'lucide-react';

interface RoomInspectorProps {
  room: Room | null;
}

export const RoomInspector: React.FC<RoomInspectorProps> = ({ room }) => {
  if (!room) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg backdrop-blur-sm">
        <div className="flex items-center gap-2 text-slate-100 font-bold text-sm mb-2">
          <Scan className="w-4 h-4 text-purple-400" />
          <span>部屋インスペクタ</span>
        </div>
        <p className="text-xs text-slate-400">
          部屋ノードにカーソルを合わせるかクリックすると、詳細なグラフ解析パラメータ（中心性・切断点等）が表示されます。
        </p>
      </div>
    );
  }

  const meta = ROOM_TYPE_META[room.type];

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg backdrop-blur-sm">
      <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <span className="text-base">{meta?.icon}</span>
          <span className="font-bold text-sm text-slate-100">
            部屋 #{room.id} <span className="text-xs font-normal text-slate-400">({room.floor}F)</span>
          </span>
        </div>
        <span
          className="px-2 py-0.5 rounded text-[11px] font-semibold"
          style={{ backgroundColor: `${meta?.color}20`, color: meta?.color, border: `1px solid ${meta?.color}40` }}
        >
          {meta?.label}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="p-2 rounded-lg bg-slate-950 border border-slate-800/80">
          <div className="text-slate-400 text-[10px]">1Fスタート距離</div>
          <div className="font-bold font-mono text-amber-400 text-sm">{room.distance} 通路</div>
        </div>

        <div className="p-2 rounded-lg bg-slate-950 border border-slate-800/80">
          <div className="text-slate-400 text-[10px]">バイオーム / 区画</div>
          <div className="font-bold text-sky-400 text-xs truncate">
            {room.biome || '未設定'} (#{room.community_id})
          </div>
        </div>

        <div className="p-2 rounded-lg bg-slate-950 border border-slate-800/80">
          <div className="text-slate-400 text-[10px]">Betweenness Centrality</div>
          <div className="font-mono text-slate-200">{room.betweenness.toFixed(4)}</div>
        </div>

        <div className="p-2 rounded-lg bg-slate-950 border border-slate-800/80">
          <div className="text-slate-400 text-[10px]">Closeness Centrality</div>
          <div className="font-mono text-slate-200">{room.closeness ? room.closeness.toFixed(4) : '-'}</div>
        </div>

        <div className="p-2 rounded-lg bg-slate-950 border border-slate-800/80">
          <div className="text-slate-400 text-[10px]">PageRank</div>
          <div className="font-mono text-slate-200">{room.pagerank ? room.pagerank.toFixed(4) : '-'}</div>
        </div>

        <div className="p-2 rounded-lg bg-slate-950 border border-slate-800/80">
          <div className="text-slate-400 text-[10px]">切断点 (Articulation)</div>
          <div className={`font-semibold ${room.is_articulation ? 'text-rose-400' : 'text-slate-400'}`}>
            {room.is_articulation ? 'YES ⚠️ (要衝)' : 'NO'}
          </div>
        </div>
      </div>
    </div>
  );
};
