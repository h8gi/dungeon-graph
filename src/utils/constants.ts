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

export function getRoomColor(room: { type: RoomType; community_id: number }, colorMode: 'role' | 'community'): string {
  if (colorMode === 'community') {
    return COMMUNITY_COLORS[room.community_id % COMMUNITY_COLORS.length];
  }
  return ROOM_TYPE_META[room.type]?.color || '#64748b';
}
