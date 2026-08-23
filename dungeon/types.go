package dungeon

type RoomType string

const (
	RoomStart      RoomType = "start"
	RoomBoss       RoomType = "boss"
	RoomMidBoss    RoomType = "mid_boss"
	RoomGate       RoomType = "gate"
	RoomShop       RoomType = "shop"
	RoomRest       RoomType = "rest"
	RoomGuardPost  RoomType = "guard_post"
	RoomKey        RoomType = "key"
	RoomTreasure   RoomType = "treasure"
	RoomStairsUp   RoomType = "stairs_up"
	RoomStairsDown RoomType = "stairs_down"
	RoomNormal     RoomType = "normal"
)

type BiomeType string

const (
	BiomeRockCavern    BiomeType = "rock_cavern"
	BiomeAncientShrine BiomeType = "ancient_shrine"
	BiomeWaterway      BiomeType = "waterway"
	BiomeLavaForge     BiomeType = "lava_forge"
	BiomeMagicLibrary  BiomeType = "magic_library"
	BiomeDarkCorridor  BiomeType = "dark_corridor"
	BiomeBarracks      BiomeType = "barracks"
	BiomeDragonNest    BiomeType = "dragon_nest"
)

type Room struct {
	ID             int       `json:"id"`
	Floor          int       `json:"floor"` // 1-indexed
	X              float64   `json:"x"`
	Y              float64   `json:"y"`
	Type           RoomType  `json:"type"`
	Distance       int       `json:"distance"`
	Betweenness    float64   `json:"betweenness"`
	Closeness      float64   `json:"closeness"`
	PageRank       float64   `json:"pagerank"`
	IsArticulation bool      `json:"is_articulation"`
	CommunityID    int       `json:"community_id"`
	Biome          BiomeType `json:"biome"`
}

type LockKey struct {
	ID       int    `json:"id"`        // 1-based index
	Name     string `json:"name"`      // e.g. "銅の鍵 (Bronze Key)", "銀の鍵 (Silver Key)", "金の鍵 (Gold Key)"
	RoomID   int    `json:"room_id"`   // 鍵が配置された部屋ID
	DoorFrom int    `json:"door_from"` // ロックされた扉エッジのFromノード
	DoorTo   int    `json:"door_to"`   // ロックされた扉エッジのToノード
	Floor    int    `json:"floor"`     // 扉がある階層
	Color    string `json:"color"`     // UI表示用カラー
}

type Hallway struct {
	From         int    `json:"from"`
	To           int    `json:"to"`
	IsMain       bool   `json:"is_main"`
	IsInterFloor bool   `json:"is_inter_floor"` // 階層間を跨ぐ階段エッジ
	IsOneWay     bool   `json:"is_one_way"`     // 一方通行（段差・ショートカット）
	IsLocked     bool   `json:"is_locked"`      // 施錠された扉
	LockKeyID    int    `json:"lock_key_id"`    // 解錠に必要なLockKeyのID (0なら未施錠)
	Type         string `json:"type"`           // "normal", "one_way", "warp", "locked_door"
}

type Dungeon struct {
	Seed         int64     `json:"seed"`
	Rooms        []Room    `json:"rooms"`
	Hallways     []Hallway `json:"hallways"`
	LockKeys     []LockKey `json:"lock_keys"`
	MainPath     []int     `json:"main_path"` // スタートからボスへのノード順パス
	BossID       int       `json:"boss_id"`
	KeyID        int       `json:"key_id"`    // Primary key ID (for backwards compatibility)
	FloorCount   int       `json:"floor_count"`
	TotalRooms   int       `json:"total_rooms"`
	MaxFlowValue float64   `json:"max_flow_value"`
	IsReachable  bool      `json:"is_reachable"`
}

type LayoutMethod string

const (
	LayoutFruchtermanReingold LayoutMethod = "fruchterman_reingold"
	LayoutKamadaKawai         LayoutMethod = "kamada_kawai"
	LayoutRandom              LayoutMethod = "random"
)

type TopologyMethod string

const (
	TopologyDelaunay TopologyMethod = "delaunay"
	TopologyGabriel  TopologyMethod = "gabriel"
	TopologyRNG      TopologyMethod = "relative_neighborhood"
	TopologyKNN      TopologyMethod = "knn"
)

type GenerateConfig struct {
	Seed           *int64         `json:"seed,omitempty"`
	FloorCount     int            `json:"floor_count"`     // 1 ~ 5
	RoomsPerFloor  int            `json:"rooms_per_floor"` // 5 ~ 30
	LoopRate       float64        `json:"loop_rate"`       // 0.0 ~ 0.5
	LayoutMethod   LayoutMethod   `json:"layout_method"`   // "fruchterman_reingold", "kamada_kawai", "random"
	TopologyMethod TopologyMethod `json:"topology_method"` // "delaunay", "gabriel", "relative_neighborhood", "knn"
}
