import { RoomType } from '../types/dungeon';

export const ROOM_TYPE_META: Record<RoomType, { label: string; color: string; icon: string; border: string }> = {
  start: { label: 'スタート部屋', color: '#10b981', icon: '🟢', border: '#059669' },
  boss: { label: '最上階ボス部屋', color: '#ef4444', icon: '🔴', border: '#b91c1c' },
  mid_boss: { label: '中ボス部屋', color: '#f43f5e', icon: '⚔️', border: '#be123c' },
  gate: { label: '関門・扉', color: '#a855f7', icon: '🚪', border: '#7e22ce' },
  shop: { label: 'ショップ', color: '#06b6d4', icon: '🛍️', border: '#0891b2' },
  rest: { label: '休憩所', color: '#14b8a6', icon: '☕', border: '#0d9488' },
  guard_post: { label: '警備室', color: '#f97316', icon: '🛡️', border: '#c2410c' },
  key: { label: '鍵部屋', color: '#eab308', icon: '🔑', border: '#ca8a04' },
  stairs_up: { label: '上り階段', color: '#38bdf8', icon: '🪜', border: '#0284c7' },
  stairs_down: { label: '下り階段', color: '#fb923c', icon: '🪜', border: '#ea580c' },
  treasure: { label: '宝箱部屋', color: '#ec4899', icon: '💎', border: '#db2777' },
  normal: { label: '通常部屋', color: '#64748b', icon: '⚪', border: '#475569' },
};

export const COMMUNITY_COLORS = [
  '#38bdf8', // スカイブルー
  '#22c55e', // エメラルド
  '#a855f7', // パープル
  '#f97316', // オレンジ
  '#ec4899', // ピンク
  '#eab308', // イエロー
  '#14b8a6', // ティール
  '#6366f1', // インディゴ
];

export function interpolateHeatmap(value: number, min: number, max: number): string {
  const norm = max > min ? Math.min(Math.max((value - min) / (max - min), 0), 1) : 0.5;
  // Plasma-style gradient: dark purple/blue (0.0) -> teal (0.33) -> amber (0.66) -> bright pink/rose (1.0)
  if (norm < 0.25) {
    // #3b82f6 (blue) -> #06b6d4 (cyan)
    const t = norm / 0.25;
    const r = Math.round(59 + (6 - 59) * t);
    const g = Math.round(130 + (182 - 130) * t);
    const b = Math.round(246 + (212 - 246) * t);
    return `rgb(${r}, ${g}, ${b})`;
  } else if (norm < 0.5) {
    // #06b6d4 (cyan) -> #10b981 (emerald)
    const t = (norm - 0.25) / 0.25;
    const r = Math.round(6 + (16 - 6) * t);
    const g = Math.round(182 + (185 - 182) * t);
    const b = Math.round(212 + (129 - 212) * t);
    return `rgb(${r}, ${g}, ${b})`;
  } else if (norm < 0.75) {
    // #10b981 (emerald) -> #f59e0b (amber)
    const t = (norm - 0.5) / 0.25;
    const r = Math.round(16 + (245 - 16) * t);
    const g = Math.round(185 + (158 - 185) * t);
    const b = Math.round(129 + (11 - 129) * t);
    return `rgb(${r}, ${g}, ${b})`;
  } else {
    // #f59e0b (amber) -> #ef4444 (red)
    const t = (norm - 0.75) / 0.25;
    const r = Math.round(245 + (239 - 245) * t);
    const g = Math.round(158 + (68 - 158) * t);
    const b = Math.round(11 + (68 - 11) * t);
    return `rgb(${r}, ${g}, ${b})`;
  }
}

export function getRoomColor(
  room: {
    type: RoomType;
    community_id: number;
    betweenness?: number;
    closeness?: number;
    pagerank?: number;
    distance?: number;
  },
  colorMode: string,
  minMax?: { min: number; max: number }
): string {
  if (colorMode === 'community') {
    return COMMUNITY_COLORS[room.community_id % COMMUNITY_COLORS.length];
  }
  if (colorMode === 'betweenness' && room.betweenness !== undefined) {
    return interpolateHeatmap(room.betweenness, minMax?.min ?? 0, minMax?.max ?? 0.3);
  }
  if (colorMode === 'closeness' && room.closeness !== undefined) {
    return interpolateHeatmap(room.closeness, minMax?.min ?? 0.05, minMax?.max ?? 0.3);
  }
  if (colorMode === 'pagerank' && room.pagerank !== undefined) {
    return interpolateHeatmap(room.pagerank, minMax?.min ?? 0.01, minMax?.max ?? 0.15);
  }
  if (colorMode === 'distance' && room.distance !== undefined) {
    return interpolateHeatmap(room.distance, minMax?.min ?? 0, minMax?.max ?? 20);
  }
  return ROOM_TYPE_META[room.type]?.color || '#64748b';
}
