package dungeon

import (
	"math"
	"math/rand"

	"github.com/h8gi/go-igraph"
)

var defaultBiomes = []BiomeType{
	BiomeRockCavern,
	BiomeAncientShrine,
	BiomeWaterway,
	BiomeLavaForge,
	BiomeMagicLibrary,
	BiomeDarkCorridor,
	BiomeBarracks,
	BiomeDragonNest,
}

// GraphAnalysisResult holds graph metrics and topology features calculated across all floors.
type GraphAnalysisResult struct {
	Distances          []int
	Betweenness        []float64
	Closeness          []float64
	PageRank           []float64
	Degrees            []int
	ArticulationPoints map[int]bool
	CommunityIDs       []int
	Biomes             []BiomeType
	BossID             int
	MainPath           []int
	MainEdgeSet        map[string]bool
}

// analyzeGraph performs multi-floor graph analytics including distances, centralities,
// articulation points, communities, and critical path.
func analyzeGraph(unifiedGraph *igraph.Graph, floorCount, roomsPerFloor int) (*GraphAnalysisResult, error) {
	totalRooms := floorCount * roomsPerFloor
	allSel := igraph.AllVertices()
	startSel, err := igraph.VertexIDs(0)
	if err != nil {
		return nil, err
	}

	result := &GraphAnalysisResult{
		Distances:          make([]int, totalRooms),
		Betweenness:        make([]float64, totalRooms),
		Closeness:          make([]float64, totalRooms),
		PageRank:           make([]float64, totalRooms),
		Degrees:            make([]int, totalRooms),
		ArticulationPoints: make(map[int]bool),
		CommunityIDs:       make([]int, totalRooms),
		Biomes:             make([]BiomeType, totalRooms),
		MainEdgeSet:        make(map[string]bool),
	}

	// 1. Distances from Start (Room 0)
	distMatrix, err := unifiedGraph.Distances(startSel, allSel, igraph.PathOptions{})
	if err != nil {
		return nil, err
	}

	topFloorStart := (floorCount - 1) * roomsPerFloor
	maxDist := -1.0
	bossID := topFloorStart

	for i := 0; i < totalRooms; i++ {
		d, err := distMatrix.At(0, i)
		if err == nil && !math.IsInf(d, 0) {
			result.Distances[i] = int(d)
			if i >= topFloorStart && d > maxDist {
				maxDist = d
				bossID = i
			}
		}
	}
	result.BossID = bossID

	// 2. Degrees across all vertices (Leaf nodes for Treasure etc.)
	degrees, err := unifiedGraph.Degree(allSel, igraph.DegreeOptions{Direction: igraph.DirectionAll})
	if err == nil && len(degrees) == totalRooms {
		result.Degrees = degrees
	}

	// 3. Betweenness Centrality
	betweenness, err := unifiedGraph.VertexBetweenness(allSel, igraph.BetweennessOptions{})
	if err == nil && len(betweenness) == totalRooms {
		result.Betweenness = betweenness
	}

	// 4. Closeness Centrality
	closenessRes, err := unifiedGraph.Closeness(allSel, igraph.DistanceCentralityOptions{})
	if err == nil && len(closenessRes.Scores) == totalRooms {
		result.Closeness = closenessRes.Scores
	}

	// 5. PageRank
	pageRankRes, err := unifiedGraph.PageRank(allSel, igraph.PageRankOptions{})
	if err == nil && len(pageRankRes.Scores) == totalRooms {
		result.PageRank = pageRankRes.Scores
	}

	// 6. Articulation Points (Cut Vertices)
	artPoints, err := unifiedGraph.ArticulationPoints()
	if err == nil {
		for _, id := range artPoints {
			if id >= 0 && id < totalRooms {
				result.ArticulationPoints[id] = true
			}
		}
	}

	// 7. Shortest Path from Start to Boss (Main Path)
	path, err := unifiedGraph.ShortestPath(0, bossID, igraph.PathOptions{})
	if err == nil && path.Found {
		result.MainPath = path.Vertices
		for i := 0; i < len(result.MainPath)-1; i++ {
			u, v := result.MainPath[i], result.MainPath[i+1]
			result.MainEdgeSet[fmtEdgeKey(u, v)] = true
		}
	}

	// 8. Community Detection (Multilevel / Louvain)
	partition, err := unifiedGraph.CommunityMultilevel(igraph.MultilevelOptions{})
	if err == nil && len(partition.Membership) == totalRooms {
		for i := 0; i < totalRooms; i++ {
			cID := partition.Membership[i]
			result.CommunityIDs[i] = cID
			biomeIndex := cID % len(defaultBiomes)
			result.Biomes[i] = defaultBiomes[biomeIndex]
		}
	}

	return result, nil
}

// analyzeDirectedFlow constructs directed hallways (with one-way shortcuts and locked doors) and evaluates
// reachability and MaxFlow from start (0) to boss.
func analyzeDirectedFlow(
	totalRooms int,
	allEdges []igraph.Edge,
	mainEdgeSet, interFloorEdgeSet map[string]bool,
	lockKeys []LockKey,
	bossID int,
	rng *rand.Rand,
) ([]Hallway, float64, bool, error) {
	var hallways []Hallway
	var directedEdges []igraph.Edge

	doorKeyMap := make(map[string]int)
	for _, lk := range lockKeys {
		doorKeyMap[fmtEdgeKey(lk.DoorFrom, lk.DoorTo)] = lk.ID
	}

	for _, e := range allEdges {
		u, v := e.From, e.To
		key := fmtEdgeKey(u, v)
		isMain := mainEdgeSet[key]
		isInter := interFloorEdgeSet[key]
		lockKeyID := doorKeyMap[key]
		isLocked := lockKeyID > 0

		isOneWay := false
		hType := "normal"

		if isLocked {
			hType = "locked_door"
		} else if !isMain && !isInter && rng.Float64() < 0.35 {
			isOneWay = true
			hType = "one_way"
		}

		hallways = append(hallways, Hallway{
			From:         u,
			To:           v,
			IsMain:       isMain,
			IsInterFloor: isInter,
			IsOneWay:     isOneWay,
			IsLocked:     isLocked,
			LockKeyID:    lockKeyID,
			Type:         hType,
		})

		directedEdges = append(directedEdges, igraph.Edge{From: u, To: v})
		if !isOneWay {
			directedEdges = append(directedEdges, igraph.Edge{From: v, To: u})
		}
	}

	flowGraph, err := igraph.NewGraphFromEdges(totalRooms, directedEdges, true)
	if err != nil {
		return hallways, 0.0, false, err
	}
	defer flowGraph.Close()

	maxFlowVal := 0.0
	isReachable := false

	flowRes, err := flowGraph.MaxFlow(0, bossID, nil)
	if err == nil {
		maxFlowVal = flowRes.Value
		if maxFlowVal > 0 {
			isReachable = true
		}
	}

	return hallways, maxFlowVal, isReachable, nil
}
