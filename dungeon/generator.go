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

type Room struct {
	ID             int      `json:"id"`
	Floor          int      `json:"floor"` // 1-indexed
	X              float64  `json:"x"`
	Y              float64  `json:"y"`
	Type           RoomType `json:"type"`
	Distance       int      `json:"distance"`
	Betweenness    float64  `json:"betweenness"`
	Closeness      float64  `json:"closeness"`
	PageRank       float64  `json:"pagerank"`
	IsArticulation bool     `json:"is_articulation"`
	CommunityID    int      `json:"community_id"`
	Biome          string   `json:"biome"`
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


type GenerateConfig struct {
	FloorCount    int     `json:"floor_count"`     // 1 ~ 5
	RoomsPerFloor int     `json:"rooms_per_floor"` // 5 ~ 30
	LoopRate      float64 `json:"loop_rate"`       // 0.0 ~ 0.5
	LayoutMethod  string  `json:"layout_method"`   // "fruchterman_reingold", "kamada_kawai", "random"
}

// GenerateDungeon generates a multi-floor dungeon using go-igraph algorithms.
func GenerateDungeon(cfg GenerateConfig) (*Dungeon, error) {
	if cfg.FloorCount < 1 {
		cfg.FloorCount = 1
	}
	if cfg.FloorCount > 5 {
		cfg.FloorCount = 5
	}
	if cfg.RoomsPerFloor < 5 {
		cfg.RoomsPerFloor = 5
	}
	if cfg.RoomsPerFloor > 30 {
		cfg.RoomsPerFloor = 30
	}
	if cfg.LayoutMethod == "" {
		cfg.LayoutMethod = "fruchterman_reingold"
	}

	totalRooms := cfg.FloorCount * cfg.RoomsPerFloor
	rng := rand.New(rand.NewSource(time.Now().UnixNano()))

	rooms := make([]Room, totalRooms)
	width := 800.0
	height := 600.0
	margin := 60.0

	// 1. Initial Rooms Allocation
	for f := 0; f < cfg.FloorCount; f++ {
		for r := 0; r < cfg.RoomsPerFloor; r++ {
			id := f*cfg.RoomsPerFloor + r
			rooms[id] = Room{
				ID:    id,
				Floor: f + 1, // 1, 2, 3...
				X:     margin + rng.Float64()*(width-2*margin),
				Y:     margin + rng.Float64()*(height-2*margin),
				Type:  RoomNormal,
			}
		}
	}

	var allSelectedEdges []igraph.Edge
	interFloorEdgeSet := make(map[string]bool)

	// 2. Generate Intra-floor Edges for each floor using igraph Spanning Tree
	for f := 0; f < cfg.FloorCount; f++ {
		floorStartID := f * cfg.RoomsPerFloor

		type candidateEdge struct {
			from, to int
			dist     float64
		}
		var candidates []candidateEdge
		edgeMap := make(map[string]bool)

		for i := 0; i < cfg.RoomsPerFloor; i++ {
			uID := floorStartID + i
			type neighbor struct {
				id   int
				dist float64
			}
			var neighbors []neighbor
			for j := 0; j < cfg.RoomsPerFloor; j++ {
				if i == j {
					continue
				}
				vID := floorStartID + j
				dx := rooms[uID].X - rooms[vID].X
				dy := rooms[uID].Y - rooms[vID].Y
				dist := math.Hypot(dx, dy)
				neighbors = append(neighbors, neighbor{id: vID, dist: dist})
			}

			sort.Slice(neighbors, func(a, b int) bool {
				return neighbors[a].dist < neighbors[b].dist
			})

			k := 4
			if k > len(neighbors) {
				k = len(neighbors)
			}
			for _, n := range neighbors[:k] {
				u, v := uID, n.id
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

		var candidateEdges []igraph.Edge
		for _, c := range candidates {
			candidateEdges = append(candidateEdges, igraph.Edge{From: c.from, To: c.to})
		}

		// Create intra-floor graph in igraph
		floorGraph, err := igraph.NewGraphFromEdges(totalRooms, candidateEdges, false)
		if err != nil {
			return nil, err
		}

		seed := uint64(rng.Intn(1 << 30))
		stEdgeIDs, err := floorGraph.RandomSpanningTree(igraph.SpanningTreeOptions{Seed: &seed})
		floorGraph.Close()
		if err != nil {
			return nil, err
		}

		stEdgeSet := make(map[int]bool)
		for _, id := range stEdgeIDs {
			stEdgeSet[id] = true
		}

		var floorSelectedEdges []igraph.Edge

		var unusedCandidateIDs []int
		for id, e := range candidateEdges {
			if stEdgeSet[id] {
				allSelectedEdges = append(allSelectedEdges, e)
				floorSelectedEdges = append(floorSelectedEdges, e)
			} else {
				unusedCandidateIDs = append(unusedCandidateIDs, id)
			}
		}

		extraCount := int(float64(len(unusedCandidateIDs)) * cfg.LoopRate)
		rng.Shuffle(len(unusedCandidateIDs), func(i, j int) {
			unusedCandidateIDs[i], unusedCandidateIDs[j] = unusedCandidateIDs[j], unusedCandidateIDs[i]
		})
		for i := 0; i < extraCount && i < len(unusedCandidateIDs); i++ {
			e := candidateEdges[unusedCandidateIDs[i]]
			allSelectedEdges = append(allSelectedEdges, e)
			floorSelectedEdges = append(floorSelectedEdges, e)
		}

		// 2b. Apply Force-Directed Layout per floor using igraph
		var floorLocalEdges []igraph.Edge
		for _, e := range floorSelectedEdges {
			floorLocalEdges = append(floorLocalEdges, igraph.Edge{
				From: e.From - floorStartID,
				To:   e.To - floorStartID,
			})
		}
		layoutGraph, err := igraph.NewGraphFromEdges(cfg.RoomsPerFloor, floorLocalEdges, false)
		if err == nil {
			var mat igraph.Matrix
			seedVal := uint64(rng.Intn(1 << 30))

			if cfg.LayoutMethod == "kamada_kawai" {
				mat, err = layoutGraph.LayoutKamadaKawai(igraph.KamadaKawaiOptions{Seed: &seedVal})
			} else if cfg.LayoutMethod == "random" {

				mat, err = layoutGraph.LayoutRandom(igraph.LayoutRandomOptions{Seed: &seedVal})
			} else { // default: fruchterman_reingold
				mat, err = layoutGraph.LayoutFruchtermanReingold(igraph.FruchtermanReingoldOptions{
					Seed:  &seedVal,
					NIter: 500,
				})
			}
			layoutGraph.Close()

			if err == nil {
				// Normalize coordinates to [margin, width-margin] and [margin, height-margin]
				minX, maxX := math.Inf(1), math.Inf(-1)
				minY, maxY := math.Inf(1), math.Inf(-1)

				for i := 0; i < cfg.RoomsPerFloor; i++ {
					x, _ := mat.At(i, 0)
					y, _ := mat.At(i, 1)
					if x < minX {
						minX = x
					}
					if x > maxX {
						maxX = x
					}
					if y < minY {
						minY = y
					}
					if y > maxY {
						maxY = y
					}
				}

				dx := maxX - minX
				if dx == 0 {
					dx = 1.0
				}
				dy := maxY - minY
				if dy == 0 {
					dy = 1.0
				}

				for i := 0; i < cfg.RoomsPerFloor; i++ {
					id := floorStartID + i
					x, _ := mat.At(i, 0)
					y, _ := mat.At(i, 1)

					rooms[id].X = margin + ((x-minX)/dx)*(width-2*margin)
					rooms[id].Y = margin + ((y-minY)/dy)*(height-2*margin)
				}
			}
		}
	}


	// 3. Connect Inter-floor Stair Edges with Maximum Distance (Eccentricity) Guarantee
	// For each floor, select StairUp to be the FURTHEST possible node from that floor's entrance (Start / StairDown).
	currentEntranceID := 0

	for f := 0; f < cfg.FloorCount-1; f++ {
		floorStartID := f * cfg.RoomsPerFloor
		nextFloorStartID := (f + 1) * cfg.RoomsPerFloor

		// Build intra-floor graph for floor f
		var floorLocalEdges []igraph.Edge
		for _, e := range allSelectedEdges {
			if e.From >= floorStartID && e.From < floorStartID+cfg.RoomsPerFloor &&
				e.To >= floorStartID && e.To < floorStartID+cfg.RoomsPerFloor {
				floorLocalEdges = append(floorLocalEdges, igraph.Edge{
					From: e.From - floorStartID,
					To:   e.To - floorStartID,
				})
			}
		}

		floorGraph, err := igraph.NewGraphFromEdges(cfg.RoomsPerFloor, floorLocalEdges, false)
		stairUpID := floorStartID + (currentEntranceID-floorStartID+1)%cfg.RoomsPerFloor

		if err == nil {
			localEntranceID := currentEntranceID - floorStartID
			startSel, err1 := igraph.VertexIDs(localEntranceID)
			allSel := igraph.AllVertices()

			if err1 == nil {
				distMat, err2 := floorGraph.Distances(startSel, allSel, igraph.PathOptions{})
				if err2 == nil {
					maxDist := -1.0
					bestExitLocalID := (localEntranceID + 1) % cfg.RoomsPerFloor

					for i := 0; i < cfg.RoomsPerFloor; i++ {
						if i == localEntranceID {
							continue
						}
						d, err := distMat.At(0, i)
						if err == nil && !math.IsInf(d, 0) && d > maxDist {
							maxDist = d
							bestExitLocalID = i
						}
					}
					stairUpID = floorStartID + bestExitLocalID
				}
			}
			floorGraph.Close()
		}

		rooms[stairUpID].Type = RoomStairsUp

		// Stair Down in next floor (f+1)
		stairDownID := nextFloorStartID + rng.Intn(cfg.RoomsPerFloor)
		rooms[stairDownID].Type = RoomStairsDown

		stairEdge := igraph.Edge{From: stairUpID, To: stairDownID}
		allSelectedEdges = append(allSelectedEdges, stairEdge)
		interFloorEdgeSet[fmtEdgeKey(stairUpID, stairDownID)] = true

		// Set next floor entrance ID
		currentEntranceID = stairDownID
	}


	// 4. Create Unified Multi-Floor Graph in igraph
	unifiedGraph, err := igraph.NewGraphFromEdges(totalRooms, allSelectedEdges, false)
	if err != nil {
		return nil, err
	}
	defer unifiedGraph.Close()

	// 5. Analyze Graph Properties with igraph across ALL Floors
	allSel := igraph.AllVertices()
	startSel, err := igraph.VertexIDs(0)
	if err != nil {
		return nil, err
	}

	distMatrix, err := unifiedGraph.Distances(startSel, allSel, igraph.PathOptions{})
	if err != nil {
		return nil, err
	}

	// Find Boss Room: Furthest room on top floor
	topFloorStart := (cfg.FloorCount - 1) * cfg.RoomsPerFloor
	maxDist := -1.0
	bossID := topFloorStart

	for i := 0; i < totalRooms; i++ {
		d, err := distMatrix.At(0, i)
		if err == nil && !math.IsInf(d, 0) {
			rooms[i].Distance = int(d)
			if i >= topFloorStart && d > maxDist {
				maxDist = d
				bossID = i
			}
		}
	}

	// Betweenness Centrality across all floors
	betweenness, err := unifiedGraph.VertexBetweenness(allSel, igraph.BetweennessOptions{})
	if err == nil && len(betweenness) == totalRooms {
		for i := 0; i < totalRooms; i++ {
			rooms[i].Betweenness = betweenness[i]
		}
	}

	// Closeness Centrality across all floors
	closenessRes, err := unifiedGraph.Closeness(allSel, igraph.DistanceCentralityOptions{})
	if err == nil && len(closenessRes.Scores) == totalRooms {
		for i := 0; i < totalRooms; i++ {
			rooms[i].Closeness = closenessRes.Scores[i]
		}
	}

	// PageRank Centrality across all floors
	pageRankRes, err := unifiedGraph.PageRank(allSel, igraph.PageRankOptions{})
	if err == nil && len(pageRankRes.Scores) == totalRooms {
		for i := 0; i < totalRooms; i++ {
			rooms[i].PageRank = pageRankRes.Scores[i]
		}
	}

	// Assign Room Types
	rooms[0].Type = RoomStart
	rooms[bossID].Type = RoomBoss

	// Find Unified Shortest Path from Start (0) to Top-Floor Boss
	path, err := unifiedGraph.ShortestPath(0, bossID, igraph.PathOptions{})
	var mainPath []int
	mainEdgeSet := make(map[string]bool)

	if err == nil && path.Found {
		mainPath = path.Vertices
		for i := 0; i < len(mainPath)-1; i++ {
			u, v := mainPath[i], mainPath[i+1]
			mainEdgeSet[fmtEdgeKey(u, v)] = true
		}
	}

	// Detect Articulation Points (Cut Vertices) using igraph
	artPoints, err := unifiedGraph.ArticulationPoints()
	artPointSet := make(map[int]bool)
	if err == nil {
		for _, id := range artPoints {
			if id >= 0 && id < totalRooms {
				rooms[id].IsArticulation = true
				artPointSet[id] = true
			}
		}
	}

	// Assign MidBoss Room: Articulation Point on Main Path (preferably with high Betweenness)
	midBossID := -1
	bestMidBossScore := -1.0
	for _, id := range mainPath {
		if id == 0 || id == bossID || rooms[id].Type == RoomStairsUp || rooms[id].Type == RoomStairsDown {
			continue
		}
		if artPointSet[id] {
			if rooms[id].Betweenness > bestMidBossScore {
				bestMidBossScore = rooms[id].Betweenness
				midBossID = id
			}
		}
	}
	// Fallback if no Articulation Point found on main path
	if midBossID == -1 && len(mainPath) > 2 {
		for _, id := range mainPath {
			if id == 0 || id == bossID || rooms[id].Type == RoomStairsUp || rooms[id].Type == RoomStairsDown {
				continue
			}
			if rooms[id].Betweenness > bestMidBossScore {
				bestMidBossScore = rooms[id].Betweenness
				midBossID = id
			}
		}
	}
	if midBossID != -1 {
		rooms[midBossID].Type = RoomMidBoss
	}

	// Assign Gate Rooms: Remaining Articulation Points that are Normal rooms
	for id := range artPointSet {
		if rooms[id].Type == RoomNormal {
			rooms[id].Type = RoomGate
		}
	}

	// Assign Shop Room: Normal room with highest Closeness Centrality
	shopID := -1
	maxCloseness := -1.0
	for i := 1; i < totalRooms; i++ {
		if rooms[i].Type != RoomNormal {
			continue
		}
		if rooms[i].Closeness > maxCloseness {
			maxCloseness = rooms[i].Closeness
			shopID = i
		}
	}
	if shopID != -1 {
		rooms[shopID].Type = RoomShop
	}

	// Assign Rest Room (Safehouse): Normal room with second highest Closeness Centrality
	restID := -1
	secondCloseness := -1.0
	for i := 1; i < totalRooms; i++ {
		if rooms[i].Type != RoomNormal || i == shopID {
			continue
		}
		if rooms[i].Closeness > secondCloseness {
			secondCloseness = rooms[i].Closeness
			restID = i
		}
	}
	if restID != -1 {
		rooms[restID].Type = RoomRest
	}

	// Assign GuardPost Room: Normal room with highest PageRank
	guardID := -1
	maxPageRank := -1.0
	for i := 1; i < totalRooms; i++ {
		if rooms[i].Type != RoomNormal {
			continue
		}
		if rooms[i].PageRank > maxPageRank {
			maxPageRank = rooms[i].PageRank
			guardID = i
		}
	}
	if guardID != -1 {
		rooms[guardID].Type = RoomGuardPost
	}

	// Find Key Room: Vertex with highest Betweenness (excluding already assigned special rooms)
	keyID := -1
	maxBetweenness := -1.0
	for i := 1; i < totalRooms; i++ {
		if rooms[i].Type != RoomNormal {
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


	// Assign Treasure Rooms: Leaf nodes (Degree == 1) that are normal rooms
	for i := 1; i < totalRooms; i++ {
		if rooms[i].Type != RoomNormal {
			continue
		}
		neighbors, err := unifiedGraph.Neighbors(i, igraph.DirectionAll)
		if err == nil && len(neighbors) == 1 {
			rooms[i].Type = RoomTreasure
		}
	}

	// Community Detection (Louvain / Multilevel algorithm) using igraph
	biomeNames := []string{
		"岩石・洞窟区画",
		"古代礼拝堂",
		"地下水脈エリア",
		"溶岩・錬金工房",
		"魔導図書館",
		"暗黒回廊",
		"居住・兵舎エリア",
		"竜のネスト",
	}

	partition, err := unifiedGraph.CommunityMultilevel(igraph.MultilevelOptions{})
	if err == nil && len(partition.Membership) == totalRooms {
		for i := 0; i < totalRooms; i++ {
			cID := partition.Membership[i]
			rooms[i].CommunityID = cID
			biomeIndex := cID % len(biomeNames)
			rooms[i].Biome = biomeNames[biomeIndex]
		}
	}



	// Construct Response & Analyze Directed Graph Flow
	var hallways []Hallway
	var directedEdges []igraph.Edge

	for _, e := range allSelectedEdges {
		u, v := e.From, e.To
		key := fmtEdgeKey(u, v)
		isMain := mainEdgeSet[key]
		isInter := interFloorEdgeSet[key]

		isOneWay := false
		hType := "normal"

		// Non-main and non-stair edges have a chance to be a one-way shortcut/jump
		if !isMain && !isInter && rng.Float64() < 0.35 {
			isOneWay = true
			hType = "one_way"
		}

		hallways = append(hallways, Hallway{
			From:         u,
			To:           v,
			IsMain:       isMain,
			IsInterFloor: isInter,
			IsOneWay:     isOneWay,
			Type:         hType,
		})

		// Add edges to directed graph
		directedEdges = append(directedEdges, igraph.Edge{From: u, To: v})
		if !isOneWay {
			directedEdges = append(directedEdges, igraph.Edge{From: v, To: u})
		}
	}

	// Flow Analysis on Directed Graph using igraph MaxFlow
	flowGraph, err := igraph.NewGraphFromEdges(totalRooms, directedEdges, true)
	maxFlowVal := 0.0
	isReachable := false

	if err == nil {
		defer flowGraph.Close()
		flowRes, err := flowGraph.MaxFlow(0, bossID, nil)
		if err == nil {
			maxFlowVal = flowRes.Value
			if maxFlowVal > 0 {
				isReachable = true
			}
		}
	}

	return &Dungeon{
		Rooms:        rooms,
		Hallways:     hallways,
		MainPath:     mainPath,
		BossID:       bossID,
		KeyID:        keyID,
		FloorCount:   cfg.FloorCount,
		TotalRooms:   totalRooms,
		MaxFlowValue: maxFlowVal,
		IsReachable:  isReachable,
	}, nil
}


func fmtEdgeKey(u, v int) string {
	if u > v {
		u, v = v, u
	}
	return fmt.Sprintf("%d-%d", u, v)
}
