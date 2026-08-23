import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Dungeon, Room, ColorMode } from '../../types/dungeon';
import { getRoomColor, ROOM_TYPE_META } from '../../utils/constants';
import { getBiomeLabel } from '../../utils/l10n';
import { ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';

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

  // Pan & Zoom state
  const [zoom, setZoom] = useState<number>(1.0);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [hasDragged, setHasDragged] = useState<boolean>(false);

  const floorRooms = dungeon.rooms.filter((r) => r.floor === currentFloor);
  const roomMap = new Map<number, Room>(dungeon.rooms.map((r) => [r.id, r]));

  // Reset zoom & pan on floor change or dungeon regeneration
  useEffect(() => {
    setZoom(1.0);
    setPan({ x: 0, y: 0 });
  }, [currentFloor, dungeon]);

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

  // Compute base auto-fit transform
  const getAutoFitTransform = useCallback(() => {
    if (floorRooms.length === 0) {
      return { scale: 1, offsetX: 0, offsetY: 0 };
    }

    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;

    for (const r of floorRooms) {
      if (r.x < minX) minX = r.x;
      if (r.x > maxX) maxX = r.x;
      if (r.y < minY) minY = r.y;
      if (r.y > maxY) maxY = r.y;
    }

    const graphW = Math.max(maxX - minX, 100);
    const graphH = Math.max(maxY - minY, 100);
    const graphCenterX = (minX + maxX) / 2;
    const graphCenterY = (minY + maxY) / 2;

    const paddingX = 65;
    const paddingY = 65;

    const availableW = Math.max(dimensions.width - paddingX * 2, 100);
    const availableH = Math.max(dimensions.height - paddingY * 2, 100);

    const scale = Math.min(availableW / graphW, availableH / graphH);
    const offsetX = dimensions.width / 2 - graphCenterX * scale;
    const offsetY = dimensions.height / 2 - graphCenterY * scale;

    return { scale, offsetX, offsetY };
  }, [dimensions, floorRooms]);

  // Screen coordinate conversion
  const toScreen = useCallback((x: number, y: number) => {
    const { scale, offsetX, offsetY } = getAutoFitTransform();
    const fitX = x * scale + offsetX;
    const fitY = y * scale + offsetY;

    const screenX = fitX * zoom + pan.x;
    const screenY = fitY * zoom + pan.y;

    return { x: screenX, y: screenY };
  }, [getAutoFitTransform, zoom, pan]);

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

    // 1. Dynamic Infinite Background Grid
    ctx.strokeStyle = '#172033';
    ctx.lineWidth = 1;
    const baseGridSize = 36 * Math.max(zoom * 0.8, 0.6);
    const startX = ((pan.x % baseGridSize) + baseGridSize) % baseGridSize;
    const startY = ((pan.y % baseGridSize) + baseGridSize) % baseGridSize;

    for (let x = startX; x <= width; x += baseGridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = startY; y <= height; y += baseGridSize) {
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

      const uPos = toScreen(u.x, u.y);
      const vPos = toScreen(v.x, v.y);

      if (h.is_inter_floor) {
        // Stairs Connection Highlight
        const onFloorNode = isUOnFloor ? uPos : vPos;
        ctx.beginPath();
        ctx.arc(onFloorNode.x, onFloorNode.y, 22 * Math.max(zoom * 0.8, 0.7), 0, Math.PI * 2);
        ctx.strokeStyle = '#38bdf8';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.setLineDash([]);
        return;
      }

      if (isUOnFloor && isVOnFloor) {
        ctx.beginPath();
        ctx.moveTo(uPos.x, uPos.y);
        ctx.lineTo(vPos.x, vPos.y);

        const lockKey = dungeon.lock_keys?.find((k) => k.id === h.lock_key_id);

        if (h.is_locked) {
          ctx.strokeStyle = lockKey ? lockKey.color : '#f43f5e';
          ctx.lineWidth = Math.min(Math.max(4 * zoom, 2.5), 6);
          ctx.setLineDash([6, 3]);
          ctx.shadowColor = lockKey ? lockKey.color : '#f43f5e';
          ctx.shadowBlur = 8;
        } else if (h.is_main && showMainPath) {
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = Math.min(Math.max(4.5 * zoom, 3), 7);
          ctx.shadowColor = '#f59e0b';
          ctx.shadowBlur = 10;
        } else if (h.is_one_way) {
          ctx.strokeStyle = '#a855f7';
          ctx.lineWidth = Math.min(Math.max(2.5 * zoom, 2), 5);
          ctx.shadowBlur = 0;
        } else {
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = Math.min(Math.max(2.5 * zoom, 1.8), 4.5);
          ctx.shadowBlur = 0;
        }
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.shadowBlur = 0;

        // Draw lock icon on locked door hallways
        if (h.is_locked) {
          const midX = (uPos.x + vPos.x) / 2;
          const midY = (uPos.y + vPos.y) / 2;
          const badgeRadius = Math.min(Math.max(10 * zoom, 8), 16);

          ctx.save();
          ctx.beginPath();
          ctx.arc(midX, midY, badgeRadius, 0, Math.PI * 2);
          ctx.fillStyle = '#0f172a';
          ctx.fill();
          ctx.strokeStyle = lockKey ? lockKey.color : '#f43f5e';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.font = `${Math.round(badgeRadius * 1.1)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🔒', midX, midY);
          ctx.restore();
        } else if (h.is_one_way) {
          // Draw arrow for one-way hallways
          const midX = (uPos.x + vPos.x) / 2;
          const midY = (uPos.y + vPos.y) / 2;
          const angle = Math.atan2(vPos.y - uPos.y, vPos.x - uPos.x);
          const arrowSize = Math.min(Math.max(9 * zoom, 7), 14);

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
      const pos = toScreen(r.x, r.y);
      const isSelected = selectedRoom?.id === r.id;
      const isHovered = hoveredRoom?.id === r.id;
      const nodeColor = getRoomColor(r, colorMode);
      const nodeRadius = Math.min(Math.max(14 * Math.sqrt(zoom), 11), 22);

      // Articulation Point Warning Ring
      if (r.is_articulation) {
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, nodeRadius * 1.5, 0, Math.PI * 2);
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 2;
        ctx.setLineDash([3, 3]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Selection & Hover Ring
      if (isSelected || isHovered) {
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, nodeRadius * 1.4, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      // Room Node Base
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, nodeRadius, 0, Math.PI * 2);
      ctx.fillStyle = nodeColor;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#0f172a';
      ctx.stroke();

      // Node Label
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${Math.min(Math.max(11 * Math.sqrt(zoom), 9), 15)}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${r.id}`, pos.x, pos.y);

      // Node Type Icon above
      const icon = ROOM_TYPE_META[r.type]?.icon;
      if (icon && r.type !== 'normal') {
        const iconSize = Math.min(Math.max(12 * Math.sqrt(zoom), 10), 16);
        ctx.font = `${iconSize}px Apple Color Emoji, Segoe UI Emoji, sans-serif`;
        ctx.fillText(icon, pos.x, pos.y - nodeRadius - 6);
      }
    });
  }, [dungeon, currentFloor, colorMode, showMainPath, selectedRoom, hoveredRoom, floorRooms, roomMap, dimensions, getAutoFitTransform, toScreen, zoom, pan]);

  useEffect(() => {
    draw();
  }, [draw]);

  const HIT_RADIUS = 26;

  // Mouse Wheel: Zoom centered at cursor
  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const zoomFactor = e.deltaY < 0 ? 1.12 : 0.89;
    const newZoom = Math.min(Math.max(zoom * zoomFactor, 0.4), 3.5);
    if (newZoom === zoom) return;

    // Zoom anchored to cursor position
    const ratio = newZoom / zoom;
    const newPanX = mouseX - (mouseX - pan.x) * ratio;
    const newPanY = mouseY - (mouseY - pan.y) * ratio;

    setZoom(newZoom);
    setPan({ x: newPanX, y: newPanY });
  };

  // Mouse Down: Start Pan Drag
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return; // Left click only
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
    setHasDragged(false);
  };

  // Mouse Move: Pan Dragging & Room Hover
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    if (isDragging) {
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      if (Math.hypot(dx, dy) > 2) {
        setHasDragged(true);
      }
      setPan((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
      setDragStart({ x: e.clientX, y: e.clientY });
      setHoveredRoom(null);
      setTooltipPos(null);
      return;
    }

    // Room Hit Testing
    let found: Room | null = null;
    for (const r of floorRooms) {
      const pos = toScreen(r.x, r.y);
      if (Math.hypot(pos.x - mouseX, pos.y - mouseY) <= HIT_RADIUS) {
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

  // Mouse Up: Room Click
  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isDragging) {
      setIsDragging(false);
    }

    // If dragged, do not trigger node click selection
    if (hasDragged) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    for (const r of floorRooms) {
      const pos = toScreen(r.x, r.y);
      if (Math.hypot(pos.x - mouseX, pos.y - mouseY) <= HIT_RADIUS) {
        onSelectRoom(r);
        return;
      }
    }
    onSelectRoom(null);
  };

  // Double Click: Reset to Auto-fit
  const handleDoubleClick = () => {
    setZoom(1.0);
    setPan({ x: 0, y: 0 });
  };

  const handleMouseLeave = () => {
    setIsDragging(false);
    setHoveredRoom(null);
    setTooltipPos(null);
    onHoverRoom(null);
  };

  const handleZoomIn = () => {
    const newZoom = Math.min(zoom * 1.25, 3.5);
    if (newZoom === zoom) return;
    const cx = dimensions.width / 2;
    const cy = dimensions.height / 2;
    const ratio = newZoom / zoom;
    setPan({
      x: cx - (cx - pan.x) * ratio,
      y: cy - (cy - pan.y) * ratio,
    });
    setZoom(newZoom);
  };

  const handleZoomOut = () => {
    const newZoom = Math.max(zoom / 1.25, 0.4);
    if (newZoom === zoom) return;
    const cx = dimensions.width / 2;
    const cy = dimensions.height / 2;
    const ratio = newZoom / zoom;
    setPan({
      x: cx - (cx - pan.x) * ratio,
      y: cy - (cy - pan.y) * ratio,
    });
    setZoom(newZoom);
  };

  const handleResetFit = () => {
    setZoom(1.0);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full min-h-[350px] overflow-hidden bg-slate-950 flex items-center justify-center select-none ${
        isDragging ? 'cursor-grabbing' : hoveredRoom ? 'cursor-pointer' : 'cursor-grab'
      }`}
    >
      <canvas
        ref={canvasRef}
        style={{ width: `${dimensions.width}px`, height: `${dimensions.height}px` }}
        className="block"
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        onDoubleClick={handleDoubleClick}
      />

      {/* Floating HUD Controls (Top-Right) */}
      <div className="absolute top-3 right-3 flex items-center gap-1 p-1 rounded-lg bg-slate-900/85 border border-slate-800/90 shadow-lg backdrop-blur-md z-20">
        <span className="text-[11px] font-mono font-bold text-slate-300 px-2 select-none">
          {Math.round(zoom * 100)}%
        </span>
        <div className="w-[1px] h-3.5 bg-slate-800" />
        <button
          onClick={handleZoomIn}
          className="p-1.5 rounded hover:bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
          title="ズームイン (+)"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={handleZoomOut}
          className="p-1.5 rounded hover:bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
          title="ズームアウト (-)"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={handleResetFit}
          className="p-1.5 rounded hover:bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
          title="オートフィットにリセット (ダブルクリック)"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Bottom-Left Operation Hint */}
      <div className="absolute bottom-2 left-3 text-[10px] text-slate-500 font-mono pointer-events-none select-none z-10 hidden sm:block">
        🖐️ ドラッグで移動 │ 🔍 ホイールでズーム │ ⊡ Wクリックでリセット
      </div>

      {/* Floating Tooltip */}
      {hoveredRoom && tooltipPos && !isDragging && (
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
              <div className="text-sky-400">🏞️ バイオーム: {getBiomeLabel(hoveredRoom.biome)} (#{hoveredRoom.community_id})</div>
            )}
            {dungeon.lock_keys?.some((k) => k.room_id === hoveredRoom.id) && (
              <div className="font-bold text-amber-300 flex items-center gap-1">
                <span>🔑</span>
                <span>
                  {dungeon.lock_keys.find((k) => k.room_id === hoveredRoom.id)?.name} (扉 #{dungeon.lock_keys.find((k) => k.room_id === hoveredRoom.id)?.door_from}-{dungeon.lock_keys.find((k) => k.room_id === hoveredRoom.id)?.door_to} を解錠)
                </span>
              </div>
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
