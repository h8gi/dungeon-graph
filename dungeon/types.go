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

type Hallway struct {
	From         int    `json:"from"`
	To           int    `json:"to"`
	IsMain       bool   `json:"is_main"`
	IsInterFloor bool   `json:"is_inter_floor"` // 階層間を跨ぐ階段エッジ
	IsOneWay     bool   `json:"is_one_way"`     // 一方通行（段差・ショートカット）
	Type         string `json:"type"`           // "normal", "one_way", "warp"
}

type Dungeon struct {
	Seed         int64     `json:"seed"`
	Rooms        []Room    `json:"rooms"`
	Hallways     []Hallway `json:"hallways"`
	MainPath     []int     `json:"main_path"` // スタートからボスへのノード順パス
	BossID       int       `json:"boss_id"`
	KeyID        int       `json:"key_id"`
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
