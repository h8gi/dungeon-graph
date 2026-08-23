import { describe, it, expect } from 'vitest';
import { ROOM_TYPE_META, COMMUNITY_COLORS, getRoomColor } from '../src/utils/constants';
import { RoomType } from '../src/types/dungeon';

describe('Frontend Types and Constants Validation', () => {
  const allRoomTypes: RoomType[] = [
    'start',
    'boss',
    'mid_boss',
    'gate',
    'shop',
    'rest',
    'guard_post',
    'key',
    'treasure',
    'stairs_up',
    'stairs_down',
    'normal',
  ];

  it('should have metadata defined for every RoomType', () => {
    for (const type of allRoomTypes) {
      expect(ROOM_TYPE_META[type]).toBeDefined();
      expect(ROOM_TYPE_META[type].label).toBeTruthy();
      expect(ROOM_TYPE_META[type].color).toMatch(/^#[0-9a-fA-F]{6}$/);
      expect(ROOM_TYPE_META[type].icon).toBeTruthy();
    }
  });

  it('should have adequate community colors', () => {
    expect(COMMUNITY_COLORS.length).toBeGreaterThanOrEqual(8);
  });

  it('should resolve correct color in role mode', () => {
    const room = { type: 'boss' as RoomType, community_id: 1 };
    const color = getRoomColor(room, 'role');
    expect(color).toBe(ROOM_TYPE_META.boss.color);
  });

  it('should resolve correct color in community mode', () => {
    const room = { type: 'normal' as RoomType, community_id: 2 };
    const color = getRoomColor(room, 'community');
    expect(color).toBe(COMMUNITY_COLORS[2 % COMMUNITY_COLORS.length]);
  });
});

describe('l10n and BiomeType Validation', () => {
  const allBiomes = [
    'rock_cavern',
    'ancient_shrine',
    'waterway',
    'lava_forge',
    'magic_library',
    'dark_corridor',
    'barracks',
    'dragon_nest',
  ] as const;

  it('should resolve Japanese and English labels for all biomes', async () => {
    const { getBiomeLabel, getBiomeName } = await import('../src/utils/l10n');
    for (const b of allBiomes) {
      const jaLabel = getBiomeLabel(b, 'ja');
      const enLabel = getBiomeLabel(b, 'en');
      const jaName = getBiomeName(b, 'ja');
      const enName = getBiomeName(b, 'en');

      expect(jaLabel).toBeTruthy();
      expect(enLabel).toBeTruthy();
      expect(jaName).toBeTruthy();
      expect(enName).toBeTruthy();
      expect(jaLabel).not.toBe(enLabel);
    }
  });

  it('should fallback gracefully for undefined biome', async () => {
    const { getBiomeLabel } = await import('../src/utils/l10n');
    expect(getBiomeLabel(undefined, 'ja')).toBe('未設定');
    expect(getBiomeLabel(undefined, 'en')).toBe('Unassigned');
  });
});

describe('Algorithm Guide Validation', () => {
  it('should contain topology and layout sections with clear explanations', async () => {
    const { ALGORITHM_GUIDE_SECTIONS } = await import('../src/data/codex');
    expect(ALGORITHM_GUIDE_SECTIONS.length).toBe(2);

    const topologySection = ALGORITHM_GUIDE_SECTIONS.find((s) => s.id === 'topology');
    expect(topologySection).toBeDefined();
    expect(topologySection?.items.length).toBe(4);

    const layoutSection = ALGORITHM_GUIDE_SECTIONS.find((s) => s.id === 'layout');
    expect(layoutSection).toBeDefined();
    expect(layoutSection?.items.length).toBe(4);

    for (const section of ALGORITHM_GUIDE_SECTIONS) {
      for (const item of section.items) {
        expect(item.name).toBeTruthy();
        expect(item.badge).toBeTruthy();
        expect(item.description).toBeTruthy();
        expect(item.visualEffect).toBeTruthy();
        expect(item.bestFor).toBeTruthy();
      }
    }
  });
});
