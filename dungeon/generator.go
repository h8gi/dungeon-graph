package dungeon

import (
	"fmt"
	"math"
	"math/rand"
	"sort"
	"time"

	"github.com/h8gi/go-igraph"
)

type RoomType string

const (
	RoomStart    RoomType = "start"
	RoomBoss     RoomType = "boss"
	RoomKey      RoomType = "key"
	RoomTreasure RoomType = "treasure"
	RoomNormal   RoomType = "normal"
)

type Room struct {
	ID          int      `json:"id"`
	X           float64  `json:"x"`
	Y           float64  `json:"y"`
	Type        RoomType `json:"type"`
	Distance    int      `json:"distance"`
	Betweenness float64  `json:"betweenness"`
}

type Hallway struct {
	From   int  `json:"from"`
	To     int  `json:"to"`
	IsMain bool `json:"is_main"` // ショートパスの一部かどうか
}

type Dungeon struct {
	Rooms     []Room    `json:"rooms"`
	Hallways  []Hallway `json:"hallways"`
	MainPath  []int     `json:"main_path"` // スタートからボスへのノード順パス
	BossID    int       `json:"boss_id"`
	KeyID     int       `json:"key_id"`
	RoomCount int       `json:"room_count"`
}

type GenerateConfig struct {
	RoomCount int     `json:"room_count"`
	LoopRate  float64 `json:"loop_rate"` // 0.0 ~ 0.5
}

// GenerateDungeon generates a dungeon using go-igraph algorithms.
func GenerateDungeon(cfg GenerateConfig) (*Dungeon, error) {
	if cfg.RoomCount < 5 {
		cfg.RoomCount = 5
	}
	if cfg.RoomCount > 100 {
		cfg.RoomCount = 100
	}

	rng := rand.New(rand.NewSource(time.Now().UnixNano()))

	// 1. Generate room positions in a 2D layout (with Poisson-disc like distribution)
	rooms := make([]Room, cfg.RoomCount)
	width := 800.0
	height := 600.0
	margin := 50.0

	for i := 0; i < cfg.RoomCount; i++ {
		rooms[i] = Room{
			ID:   i,
			X:    margin + rng.Float64()*(width-2*margin),
			Y:    margin + rng.Float64()*(height-2*margin),
			Type: RoomNormal,
		}
	}

	// 2. Build potential candidate connections (edges) based on 2D proximity
	type candidateEdge struct {
		from, to int
		dist     float64
	}
	var candidates []candidateEdge
	edgeMap := make(map[string]bool)

	for i := 0; i < cfg.RoomCount; i++ {
		type neighbor struct {
			id   int
			dist float64
		}
		var neighbors []neighbor
		for j := 0; j < cfg.RoomCount; j++ {
			if i == j {
				continue
			}
			dx := rooms[i].X - rooms[j].X
			dy := rooms[i].Y - rooms[j].Y
			dist := math.Hypot(dx, dy)
			neighbors = append(neighbors, neighbor{id: j, dist: dist})
		}

		sort.Slice(neighbors, func(a, b int) bool {
			return neighbors[a].dist < neighbors[b].dist
		})

		// Connect each room to its closest 4 neighbors
		k := 4
		if k > len(neighbors) {
			k = len(neighbors)
		}
		for _, n := range neighbors[:k] {
			u, v := i, n.id
			if u > v {
				u, v = v, u
			}
			key := fmtEdgeKey(u, v)
			if !edgeMap[key] {
				edgeMap[key] = true
				candidates = append(candidates, candidateEdge{from: u, to: v, dist: n.dist})
			}
		}
	}

	// Create initial high-density graph in igraph
	var candidateEdges []igraph.Edge
	for _, c := range candidates {
		candidateEdges = append(candidateEdges, igraph.Edge{From: c.from, To: c.to})
	}

	initGraph, err := igraph.NewGraphFromEdges(cfg.RoomCount, candidateEdges, false)
	if err != nil {
		return nil, err
	}
	defer initGraph.Close()

	// 3. Extract Random Spanning Tree using go-igraph
	seed := uint64(rng.Intn(1 << 30))
	stEdgeIDs, err := initGraph.RandomSpanningTree(igraph.SpanningTreeOptions{Seed: &seed})
	if err != nil {
		return nil, err
	}

	stEdgeSet := make(map[int]bool)
	for _, id := range stEdgeIDs {
		stEdgeSet[id] = true
	}

	// 4. Combine Spanning Tree edges + extra loop edges
	var selectedEdges []igraph.Edge
	var unusedCandidateIDs []int

	for id, e := range candidateEdges {
		if stEdgeSet[id] {
			selectedEdges = append(selectedEdges, e)
		} else {
			unusedCandidateIDs = append(unusedCandidateIDs, id)
		}
	}

	// Add random extra loop edges based on LoopRate
	extraCount := int(float64(len(unusedCandidateIDs)) * cfg.LoopRate)
	rng.Shuffle(len(unusedCandidateIDs), func(i, j int) {
		unusedCandidateIDs[i], unusedCandidateIDs[j] = unusedCandidateIDs[j], unusedCandidateIDs[i]
	})
	for i := 0; i < extraCount && i < len(unusedCandidateIDs); i++ {
		e := candidateEdges[unusedCandidateIDs[i]]
		selectedEdges = append(selectedEdges, e)
	}

	// Create final Dungeon Graph in igraph
	dungeonGraph, err := igraph.NewGraphFromEdges(cfg.RoomCount, selectedEdges, false)
	if err != nil {
		return nil, err
	}
	defer dungeonGraph.Close()

	// 5. Analyze Graph Properties with igraph
	// A. Distance Matrix from Room 0 (Start)
	allSel := igraph.AllVertices()
	startSel, err := igraph.VertexIDs(0)
	if err != nil {
		return nil, err
	}

	distMatrix, err := dungeonGraph.Distances(startSel, allSel, igraph.PathOptions{})
	if err != nil {
		return nil, err
	}

	maxDist := -1.0
	bossID := 0
	for i := 0; i < cfg.RoomCount; i++ {
		d, err := distMatrix.At(0, i)
		if err == nil && !math.IsInf(d, 0) {
			rooms[i].Distance = int(d)
			if d > maxDist {
				maxDist = d
				bossID = i
			}
		}
	}

	// B. Betweenness Centrality
	betweenness, err := dungeonGraph.VertexBetweenness(allSel, igraph.BetweennessOptions{})
	if err == nil && len(betweenness) == cfg.RoomCount {
		for i := 0; i < cfg.RoomCount; i++ {
			rooms[i].Betweenness = betweenness[i]
		}
	}

	// C. Assign Room Types
	rooms[0].Type = RoomStart
	rooms[bossID].Type = RoomBoss

	// Find Key Room: Vertex with highest Betweenness (excluding start & boss)
	keyID := -1
	maxBetweenness := -1.0
	for i := 1; i < cfg.RoomCount; i++ {
		if i == bossID {
			continue
		}
		if rooms[i].Betweenness > maxBetweenness {
			maxBetweenness = rooms[i].Betweenness
			keyID = i
		}
	}
	if keyID != -1 {
		rooms[keyID].Type = RoomKey
	}

	// Assign Treasure Rooms: Leaf nodes (Degree == 1)
	for i := 1; i < cfg.RoomCount; i++ {
		if i == bossID || i == keyID {
			continue
		}
		neighbors, err := dungeonGraph.Neighbors(i, igraph.DirectionAll)
		if err == nil && len(neighbors) == 1 {
			rooms[i].Type = RoomTreasure
		}
	}

	// D. Find Shortest Path from Start (0) to Boss
	path, err := dungeonGraph.ShortestPath(0, bossID, igraph.PathOptions{})
	var mainPath []int
	mainEdgeSet := make(map[string]bool)

	if err == nil && path.Found {
		mainPath = path.Vertices
		for i := 0; i < len(mainPath)-1; i++ {
			u, v := mainPath[i], mainPath[i+1]
			if u > v {
				u, v = v, u
			}
			mainEdgeSet[fmtEdgeKey(u, v)] = true
		}
	}

	// Construct Hallway Response
	var hallways []Hallway
	for _, e := range selectedEdges {
		u, v := e.From, e.To
		if u > v {
			u, v = v, u
		}
		isMain := mainEdgeSet[fmtEdgeKey(u, v)]
		hallways = append(hallways, Hallway{
			From:   e.From,
			To:     e.To,
			IsMain: isMain,
		})
	}

	return &Dungeon{
		Rooms:     rooms,
		Hallways:  hallways,
		MainPath:  mainPath,
		BossID:    bossID,
		KeyID:     keyID,
		RoomCount: cfg.RoomCount,
	}, nil
}

func fmtEdgeKey(u, v int) string {
	if u > v {
		u, v = v, u
	}
	return fmt.Sprintf("%d-%d", u, v)
}
