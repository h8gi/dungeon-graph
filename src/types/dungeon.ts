export type RoomType =
  | 'start'
  | 'boss'
  | 'mid_boss'
  | 'gate'
  | 'shop'
  | 'rest'
  | 'guard_post'
  | 'key'
  | 'treasure'
  | 'stairs_up'
  | 'stairs_down'
  | 'normal';

export type BiomeType =
  | 'rock_cavern'
  | 'ancient_shrine'
  | 'waterway'
  | 'lava_forge'
  | 'magic_library'
  | 'dark_corridor'
  | 'barracks'
  | 'dragon_nest';

export interface Room {
  id: number;
  floor: number;
  x: number;
  y: number;
  type: RoomType;
  distance: number;
  betweenness: number;
  closeness: number;
  pagerank: number;
  is_articulation: boolean;
  community_id: number;
  biome: BiomeType;
}

export interface Hallway {
  from: number;
  to: number;
  is_main: boolean;
  is_inter_floor: boolean;
  is_one_way: boolean;
  type: 'normal' | 'one_way' | 'warp' | string;
}

export interface Dungeon {
  seed: number;
  rooms: Room[];
  hallways: Hallway[];
  main_path: number[];
  boss_id: number;
  key_id: number;
  floor_count: number;
  total_rooms: number;
  max_flow_value: number;
  is_reachable: boolean;
}

export type LayoutMethod = 'fruchterman_reingold' | 'kamada_kawai' | 'random';
export type TopologyMethod = 'delaunay' | 'gabriel' | 'relative_neighborhood' | 'knn';

export interface GenerateConfig {
  seed?: number;
  floor_count: number;
  rooms_per_floor: number;
  loop_rate: number;
  layout_method: LayoutMethod;
  topology_method?: TopologyMethod;
}

export type ColorMode = 'role' | 'community';
export type ViewMode = '2d' | '3d';
