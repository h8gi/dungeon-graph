import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Dungeon, Room, ColorMode } from '../../types/dungeon';
import { getRoomColor, ROOM_TYPE_META } from '../../utils/constants';

interface DungeonCanvas2DProps {
  dungeon: Dungeon;
  currentFloor: number;
  colorMode: ColorMode;
  showMainPath: boolean;
  selectedRoom: Room | null;
  onSelectRoom: (room: Room | null) => void;
  onHoverRoom: (room: Room | null) => void;
  onFloorChange: (floor: number) => void;
}

export const DungeonCanvas2D: React.FC<DungeonCanvas2DProps> = ({
  dungeon,
  currentFloor,
  colorMode,
  showMainPath,
  selectedRoom,
  onSelectRoom,
  onHoverRoom,
  onFloorChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hoveredRoom, setHoveredRoom] = useState<Room | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);

  const floorRooms = dungeon.rooms.filter((r) => r.floor === currentFloor);
  const roomMap = new Map<number, Room>(dungeon.rooms.map((r) => [r.id, r]));

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle high DPI
    const width = 800;
    const height = 600;

    ctx.clearRect(0, 0, width, height);

    // 1. Grid Background
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // 2. Draw Hallways
    dungeon.hallways.forEach((h) => {
      const u = roomMap.get(h.from);
      const v = roomMap.get(h.to);
      if (!u || !v) return;

      const isUOnFloor = u.floor === currentFloor;
      const isVOnFloor = v.floor === currentFloor;

      if (!isUOnFloor && !isVOnFloor) return;

      if (h.is_inter_floor) {
        // Stairs connection
        const onFloorNode = isUOnFloor ? u : v;
        ctx.beginPath();
        ctx.arc(onFloorNode.x, onFloorNode.y, 22, 0, Math.PI * 2);
        ctx.strokeStyle = '#38bdf8';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.setLineDash([]);
        return;
      }

      if (isUOnFloor && isVOnFloor) {
        ctx.beginPath();
        ctx.moveTo(u.x, u.y);
        ctx.lineTo(v.x, v.y);

        if (h.is_main && showMainPath) {
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 4.5;
          ctx.shadowColor = '#f59e0b';
          ctx.shadowBlur = 8;
        } else if (h.is_one_way) {
          ctx.strokeStyle = '#a855f7';
          ctx.lineWidth = 2.5;
          ctx.shadowBlur = 0;
        } else {
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 2.5;
          ctx.shadowBlur = 0;
        }
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Draw arrow for one-way hallways
        if (h.is_one_way) {
          const midX = (u.x + v.x) / 2;
          const midY = (u.y + v.y) / 2;
          const angle = Math.atan2(v.y - u.y, v.x - u.x);
          const arrowSize = 9;

          ctx.save();
          ctx.translate(midX, midY);
          ctx.rotate(angle);
          ctx.fillStyle = '#c084fc';
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(-arrowSize, -arrowSize / 2);
          ctx.lineTo(-arrowSize, arrowSize / 2);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
    });

    // 3. Draw Rooms
    floorRooms.forEach((r) => {
      const isSelected = selectedRoom?.id === r.id;
      const isHovered = hoveredRoom?.id === r.id;
      const nodeColor = getRoomColor(r, colorMode);

      // Articulation Point Warning Ring
      if (r.is_articulation) {
        ctx.beginPath();
        ctx.arc(r.x, r.y, 22, 0, Math.PI * 2);
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 2;
        ctx.setLineDash([3, 3]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Selection & Hover Ring
      if (isSelected || isHovered) {
        ctx.beginPath();
        ctx.arc(r.x, r.y, 20, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      // Room Node Base
      ctx.beginPath();
      ctx.arc(r.x, r.y, 14, 0, Math.PI * 2);
      ctx.fillStyle = nodeColor;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#0f172a';
      ctx.stroke();

      // Node Label
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${r.id}`, r.x, r.y);

      // Node Type Icon above
      const icon = ROOM_TYPE_META[r.type]?.icon;
      if (icon && r.type !== 'normal') {
        ctx.font = '12px Apple Color Emoji, Segoe UI Emoji, sans-serif';
        ctx.fillText(icon, r.x, r.y - 20);
      }
    });
  }, [dungeon, currentFloor, colorMode, showMainPath, selectedRoom, hoveredRoom, floorRooms, roomMap]);

  useEffect(() => {
    draw();
  }, [draw]);

  const getCanvasCoords = (canvas: HTMLCanvasElement, e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      canvasX: (e.clientX - rect.left) * scaleX,
      canvasY: (e.clientY - rect.top) * scaleY,
      cssX: e.clientX - rect.left,
      cssY: e.clientY - rect.top,
      rectWidth: rect.width,
      rectHeight: rect.height,
    };
  };

  const HIT_RADIUS = 26; // 判定半径を快適なサイズに拡大

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const { canvasX, canvasY, cssX, cssY, rectWidth, rectHeight } = getCanvasCoords(canvas, e);

    let found: Room | null = null;
    for (const r of floorRooms) {
      if (Math.hypot(r.x - canvasX, r.y - canvasY) <= HIT_RADIUS) {
        found = r;
        break;
      }
    }

    setHoveredRoom(found);
    onHoverRoom(found);
    if (found) {
      // 画面端でのツールチップのはみ出し防止
      const offsetX = cssX > rectWidth - 220 ? -210 : 15;
      const offsetY = cssY > rectHeight - 200 ? -180 : 15;
      setTooltipPos({ x: cssX + offsetX, y: cssY + offsetY });
    } else {
      setTooltipPos(null);
    }
  };

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const { canvasX, canvasY } = getCanvasCoords(canvas, e);

    for (const r of floorRooms) {
      if (Math.hypot(r.x - canvasX, r.y - canvasY) <= HIT_RADIUS) {
        onSelectRoom(r);
        if (r.type === 'stairs_up' && currentFloor < dungeon.floor_count) {
          onFloorChange(currentFloor + 1);
        } else if (r.type === 'stairs_down' && currentFloor > 1) {
          onFloorChange(currentFloor - 1);
        }
        return;
      }
    }
    onSelectRoom(null);
  };

  const handleMouseLeave = () => {
    setHoveredRoom(null);
    setTooltipPos(null);
    onHoverRoom(null);
  };

  return (
    <div className="relative w-full overflow-hidden rounded-xl border border-slate-700/60 bg-slate-950 shadow-2xl">
      <canvas
        ref={canvasRef}
        width={800}
        height={600}
        className="w-full h-auto cursor-crosshair block"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={handleClick}
      />

      {/* Floating Tooltip */}
      {hoveredRoom && tooltipPos && (
        <div
          className="pointer-events-none absolute z-50 rounded-lg border border-slate-700/80 bg-slate-900/95 p-3 text-xs text-slate-100 shadow-xl backdrop-blur-md transition-opacity duration-150"
          style={{ left: `${tooltipPos.x}px`, top: `${tooltipPos.y}px` }}
        >
          <div className="flex items-center gap-1.5 font-bold text-sm text-slate-50">
            <span>{ROOM_TYPE_META[hoveredRoom.type]?.icon}</span>
            <span>部屋 #{hoveredRoom.id}</span>
            <span className="text-slate-400 font-normal">({hoveredRoom.floor}F)</span>
          </div>
          <div className="mt-1.5 space-y-0.5 text-slate-300">
            <div>役割: <span className="font-semibold text-slate-100">{ROOM_TYPE_META[hoveredRoom.type]?.label}</span></div>
            <div>スタートからの距離: <span className="font-semibold text-amber-400">{hoveredRoom.distance} 通路</span></div>
            <div>Betweenness: <span className="font-mono text-slate-200">{hoveredRoom.betweenness.toFixed(3)}</span></div>
            <div>Closeness: <span className="font-mono text-slate-200">{hoveredRoom.closeness ? hoveredRoom.closeness.toFixed(4) : '-'}</span></div>
            <div>PageRank: <span className="font-mono text-slate-200">{hoveredRoom.pagerank ? hoveredRoom.pagerank.toFixed(4) : '-'}</span></div>
            {hoveredRoom.biome && (
              <div className="text-sky-400">🏞️ バイオーム: {hoveredRoom.biome} (#{hoveredRoom.community_id})</div>
            )}
            {hoveredRoom.is_articulation && (
              <div className="font-semibold text-rose-400">⚠️ 切断点 (Articulation Point)</div>
            )}
            {hoveredRoom.type === 'stairs_up' && (
              <div className="font-semibold text-sky-400">👉 クリックで上の階へ移動</div>
            )}
            {hoveredRoom.type === 'stairs_down' && (
              <div className="font-semibold text-orange-400">👉 クリックで下の階へ移動</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
