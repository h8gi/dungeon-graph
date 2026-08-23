import { BiomeType, RoomType } from '../types/dungeon';

export type Language = 'ja' | 'en';

export interface BiomeMeta {
  label: { ja: string; en: string };
  icon: string;
  description: { ja: string; en: string };
}

export const BIOME_DEFINITIONS: Record<BiomeType, BiomeMeta> = {
  rock_cavern: {
    label: { ja: '岩石・洞窟区画', en: 'Rock Cavern' },
    icon: '🪨',
    description: { ja: '険しい岩肌と鍾乳石が広がる自然の洞窟エリア', en: 'A natural cave area with rugged rocks and stalactites' },
  },
  ancient_shrine: {
    label: { ja: '古代礼拝堂', en: 'Ancient Shrine' },
    icon: '🏛️',
    description: { ja: '失われた文明の神聖な祈りと儀式の場', en: 'A sacred hall of prayers and rituals from a lost civilization' },
  },
  waterway: {
    label: { ja: '地下水脈エリア', en: 'Underground Waterway' },
    icon: '💧',
    description: { ja: '冷たい地下水が流れ込む湿潤な水没回廊', en: 'A submerged corridor where chilly subterranean water flows' },
  },
  lava_forge: {
    label: { ja: '溶岩・錬金工房', en: 'Lava Forge' },
    icon: '🔥',
    description: { ja: '灼熱のマグマと古代の鍛冶施設が稼働する熱帯区画', en: 'A searing forge powered by subterranean magma' },
  },
  magic_library: {
    label: { ja: '魔導図書館', en: 'Arcane Library' },
    icon: '📖',
    description: { ja: '禁忌の魔導書と研究記録が眠る静謐な書庫', en: 'A quiet repository storing forbidden tomes and research records' },
  },
  dark_corridor: {
    label: { ja: '暗黒回廊', en: 'Dark Corridor' },
    icon: '🌑',
    description: { ja: '光が届かない深い闇と罠が潜む迷宮区画', en: 'A perilous labyrinth of deep shadows and hidden traps' },
  },
  barracks: {
    label: { ja: '居住・兵舎エリア', en: 'Barracks & Quarters' },
    icon: '🛡️',
    description: { ja: 'かつてダンジョンを守護した兵士たちの駐屯地跡', en: 'Living quarters and garrison stations of ancient defenders' },
  },
  dragon_nest: {
    label: { ja: '竜のネスト', en: 'Dragon Nest' },
    icon: '🐉',
    description: { ja: '強大な竜族の痕跡が残る最深部の危険地帯', en: 'A hazardous lair bearing marks of ancient dragonkind' },
  },
};

export interface RoomTypeMeta {
  label: { ja: string; en: string };
  icon: string;
  description: { ja: string; en: string };
}

export const ROOM_TYPE_DEFINITIONS: Record<RoomType, RoomTypeMeta> = {
  start: {
    label: { ja: '開始地点', en: 'Start Room' },
    icon: '🟢',
    description: { ja: 'ダンジョンの入口', en: 'Dungeon entrance' },
  },
  boss: {
    label: { ja: 'ボス部屋', en: 'Boss Room' },
    icon: '👑',
    description: { ja: '最深部の主が待ち構える部屋', en: 'Lair of the dungeon ruler' },
  },
  mid_boss: {
    label: { ja: '中ボス部屋', en: 'Mid-Boss Room' },
    icon: '⚔️',
    description: { ja: 'メインパス上の要所を守る強敵', en: 'Chokepoint guardian on the main path' },
  },
  gate: {
    label: { ja: 'ゲート部屋', en: 'Gate Room' },
    icon: '🚪',
    description: { ja: '重要拠点を遮断する関節点', en: 'Articulation cut-vertex connecting subgraphs' },
  },
  shop: {
    label: { ja: 'ショップ', en: 'Shop' },
    icon: '💰',
    description: { ja: '最もアクセスしやすい中心部屋', en: 'Highest closeness centrality hub' },
  },
  rest: {
    label: { ja: '休憩所', en: 'Rest Area' },
    icon: '⛺',
    description: { ja: '安全に休息できる拠点', en: 'Safe haven near the dungeon center' },
  },
  guard_post: {
    label: { ja: '詰所', en: 'Guard Post' },
    icon: '🛡️',
    description: { ja: 'PageRankの高い警備拠点', en: 'High PageRank strategic outpost' },
  },
  key: {
    label: { ja: '鍵の部屋', en: 'Key Room' },
    icon: '🔑',
    description: { ja: '媒介中心性の高い重要部屋', en: 'High betweenness centrality secret room' },
  },
  treasure: {
    label: { ja: '宝物庫', en: 'Treasure Room' },
    icon: '💎',
    description: { ja: '行き止まり（次数1）の隠し部屋', en: 'Dead-end reward chamber' },
  },
  stairs_up: {
    label: { ja: '上り階段', en: 'Stairs Up' },
    icon: '🔼',
    description: { ja: '次の階層へ進む階段', en: 'Ascend to the next floor' },
  },
  stairs_down: {
    label: { ja: '下り階段', en: 'Stairs Down' },
    icon: '🔽',
    description: { ja: '前の階層からの入口階段', en: 'Descend to this floor' },
  },
  normal: {
    label: { ja: '通常部屋', en: 'Normal Room' },
    icon: '⚪',
    description: { ja: '標準的な通路・部屋', en: 'Standard dungeon room' },
  },
};

export function getBiomeLabel(biome: BiomeType | string | undefined, lang: Language = 'ja'): string {
  if (!biome) return lang === 'ja' ? '未設定' : 'Unassigned';
  const meta = BIOME_DEFINITIONS[biome as BiomeType];
  return meta ? `${meta.icon} ${meta.label[lang]}` : biome;
}

export function getBiomeName(biome: BiomeType | string | undefined, lang: Language = 'ja'): string {
  if (!biome) return lang === 'ja' ? '未設定' : 'Unassigned';
  const meta = BIOME_DEFINITIONS[biome as BiomeType];
  return meta ? meta.label[lang] : biome;
}

export function getRoomTypeLabel(type: RoomType, lang: Language = 'ja'): string {
  const meta = ROOM_TYPE_DEFINITIONS[type];
  return meta ? `${meta.icon} ${meta.label[lang]}` : type;
}

export function getRoomTypeName(type: RoomType, lang: Language = 'ja'): string {
  const meta = ROOM_TYPE_DEFINITIONS[type];
  return meta ? meta.label[lang] : type;
}
