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
}

export const DungeonCanvas2D: React.FC<DungeonCanvas2DProps> = ({
  dungeon,
  currentFloor,
  colorMode,
  showMainPath,
  selectedRoom,
  onSelectRoom,
  onHoverRoom,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hoveredRoom, setHoveredRoom] = useState<Room | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);
  const [dimensions, setDimensions] = useState<{ width: number; height: number }>({
    width: 800,
    height: 600,
  });

  const floorRooms = dungeon.rooms.filter((r) => r.floor === currentFloor);
  const roomMap = new Map<number, Room>(dungeon.rooms.map((r) => [r.id, r]));

  // Auto-resize Canvas to fill entire container
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          setDimensions({ width, height });
        }
      }
    });

    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // Compute scale and offset to fit actual floor rooms bounding box into the container
  const getTransform = useCallback(() => {
    if (floorRooms.length === 0) {
      return { scale: 1, offsetX: 0, offsetY: 0 };
    }

    // 1. Calculate actual bounding box of rooms on the current floor
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const r of floorRooms) {
      if (r.x < minX) minX = r.x;
      if (r.x > maxX) maxX = r.x;
      if (r.y < minY) minY = r.y;
      if (r.y > maxY) maxY = r.y;
    }

    // Graph geometric width, height, and center
    const graphW = Math.max(maxX - minX, 100);
    const graphH = Math.max(maxY - minY, 100);
    const graphCenterX = (minX + maxX) / 2;
    const graphCenterY = (minY + maxY) / 2;

    // 2. Safe padding (considering node radius, selection rings, and icons above nodes)
    const paddingX = 65;
    const paddingY = 65;

    const availableW = Math.max(dimensions.width - paddingX * 2, 100);
    const availableH = Math.max(dimensions.height - paddingY * 2, 100);

    // 3. Compute scale to expand graph to maximum available space
    const scale = Math.min(availableW / graphW, availableH / graphH);

    // 4. Center the graph precisely in the viewport
    const offsetX = dimensions.width / 2 - graphCenterX * scale;
    const offsetY = dimensions.height / 2 - graphCenterY * scale;

    return { scale, offsetX, offsetY };
  }, [dimensions, floorRooms]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const { width, height } = dimensions;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, width, height);

    // 1. Seamless Full-bleed Background Grid
    ctx.strokeStyle = '#172033';
    ctx.lineWidth = 1;
    const gridSize = 36;
    for (let x = 0; x <= width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y <= height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    const { scale, offsetX, offsetY } = getTransform();

    const toScreenX = (x: number) => x * scale + offsetX;
    const toScreenY = (y: number) => y * scale + offsetY;

    // 2. Draw Hallways
    dungeon.hallways.forEach((h) => {
      const u = roomMap.get(h.from);
      const v = roomMap.get(h.to);
      if (!u || !v) return;

      const isUOnFloor = u.floor === currentFloor;
      const isVOnFloor = v.floor === currentFloor;

      if (!isUOnFloor && !isVOnFloor) return;

      const ux = toScreenX(u.x);
      const uy = toScreenY(u.y);
      const vx = toScreenX(v.x);
      const vy = toScreenY(v.y);

      if (h.is_inter_floor) {
        // Stairs Connection Highlight
        const onFloorNode = isUOnFloor ? { x: ux, y: uy } : { x: vx, y: vy };
        ctx.beginPath();
        ctx.arc(onFloorNode.x, onFloorNode.y, 22 * scale, 0, Math.PI * 2);
        ctx.strokeStyle = '#38bdf8';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.setLineDash([]);
        return;
      }

      if (isUOnFloor && isVOnFloor) {
        ctx.beginPath();
        ctx.moveTo(ux, uy);
        ctx.lineTo(vx, vy);

        if (h.is_main && showMainPath) {
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 4.5;
          ctx.shadowColor = '#f59e0b';
          ctx.shadowBlur = 10;
        } else if (h.is_one_way) {
          ctx.strokeStyle = '#a855f7';
          ctx.lineWidth = 2.5;
          ctx.shadowBlur = 0;
        } else {
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 2.5;
          ctx.shadowBlur = 0;
        }
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Draw arrow for one-way hallways
        if (h.is_one_way) {
          const midX = (ux + vx) / 2;
          const midY = (uy + vy) / 2;
          const angle = Math.atan2(vy - uy, vx - ux);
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
      const rx = toScreenX(r.x);
      const ry = toScreenY(r.y);

      const isSelected = selectedRoom?.id === r.id;
      const isHovered = hoveredRoom?.id === r.id;
      const nodeColor = getRoomColor(r, colorMode);
      const nodeRadius = 14;

      // Articulation Point Warning Ring
      if (r.is_articulation) {
        ctx.beginPath();
        ctx.arc(rx, ry, 22, 0, Math.PI * 2);
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 2;
        ctx.setLineDash([3, 3]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Selection & Hover Ring
      if (isSelected || isHovered) {
        ctx.beginPath();
        ctx.arc(rx, ry, 20, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      // Room Node Base
      ctx.beginPath();
      ctx.arc(rx, ry, nodeRadius, 0, Math.PI * 2);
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
      ctx.fillText(`${r.id}`, rx, ry);

      // Node Type Icon above
      const icon = ROOM_TYPE_META[r.type]?.icon;
      if (icon && r.type !== 'normal') {
        ctx.font = '12px Apple Color Emoji, Segoe UI Emoji, sans-serif';
        ctx.fillText(icon, rx, ry - 20);
      }
    });
  }, [dungeon, currentFloor, colorMode, showMainPath, selectedRoom, hoveredRoom, floorRooms, roomMap, dimensions, getTransform]);

  useEffect(() => {
    draw();
  }, [draw]);

  const HIT_RADIUS = 26;

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const { scale, offsetX, offsetY } = getTransform();

    let found: Room | null = null;
    for (const r of floorRooms) {
      const rx = r.x * scale + offsetX;
      const ry = r.y * scale + offsetY;
      if (Math.hypot(rx - mouseX, ry - mouseY) <= HIT_RADIUS) {
        found = r;
        break;
      }
    }

    setHoveredRoom(found);
    onHoverRoom(found);
    if (found) {
      const offsetTooltipX = mouseX > dimensions.width - 220 ? -210 : 15;
      const offsetTooltipY = mouseY > dimensions.height - 200 ? -180 : 15;
      setTooltipPos({ x: mouseX + offsetTooltipX, y: mouseY + offsetTooltipY });
    } else {
      setTooltipPos(null);
    }
  };

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const { scale, offsetX, offsetY } = getTransform();

    for (const r of floorRooms) {
      const rx = r.x * scale + offsetX;
      const ry = r.y * scale + offsetY;
      if (Math.hypot(rx - mouseX, ry - mouseY) <= HIT_RADIUS) {
        onSelectRoom(r);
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
    <div
      ref={containerRef}
      className="relative w-full h-full min-h-[350px] overflow-hidden bg-slate-950 flex items-center justify-center select-none"
    >
      <canvas
        ref={canvasRef}
        style={{ width: `${dimensions.width}px`, height: `${dimensions.height}px` }}
        className="cursor-crosshair block"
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
          </div>
        </div>
      )}
    </div>
  );
};
