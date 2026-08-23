package dungeon

import (
	"math/rand"
	"time"

	"github.com/h8gi/go-igraph"
)

const (
	defaultCanvasWidth  = 800.0
	defaultCanvasHeight = 600.0
	defaultCanvasMargin = 60.0
)

// validateConfig normalizes and clamps generation configuration parameters.
func validateConfig(cfg *GenerateConfig) {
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
	if cfg.LoopRate < 0.0 {
		cfg.LoopRate = 0.0
	}
	if cfg.LoopRate > 1.0 {
		cfg.LoopRate = 1.0
	}
	if cfg.LayoutMethod == "" {
		cfg.LayoutMethod = LayoutFruchtermanReingold
	}
	if cfg.TopologyMethod == "" {
		cfg.TopologyMethod = TopologyDelaunay
	}
}

// GenerateDungeon generates a multi-floor procedural dungeon using go-igraph algorithms.
func GenerateDungeon(cfg GenerateConfig) (*Dungeon, error) {
	validateConfig(&cfg)

	// 1. Initialize Seed & RNG
	seed := time.Now().UnixNano()
	if cfg.Seed != nil {
		seed = *cfg.Seed
	}
	rng := rand.New(rand.NewSource(seed))

	// 2. Allocate Rooms
	rooms := initRooms(cfg.FloorCount, cfg.RoomsPerFloor, rng, defaultCanvasWidth, defaultCanvasHeight, defaultCanvasMargin)

	// 3. Generate Intra-floor Topologies & Apply Layouts
	var allEdges []igraph.Edge
	for f := 0; f < cfg.FloorCount; f++ {
		floorEdges, err := generateFloorTopology(rooms, f, cfg.RoomsPerFloor, cfg.LoopRate, cfg.TopologyMethod, rng)
		if err != nil {
			return nil, err
		}

		if err := applyFloorLayout(rooms, f, cfg.RoomsPerFloor, floorEdges, cfg.LayoutMethod, rng, defaultCanvasWidth, defaultCanvasHeight, defaultCanvasMargin); err != nil {
			return nil, err
		}

		allEdges = append(allEdges, floorEdges...)
	}

	// 4. Connect Inter-floor Stairs
	allEdges, interFloorEdgeMap, err := connectInterFloorStairs(rooms, cfg.FloorCount, cfg.RoomsPerFloor, allEdges, rng)
	if err != nil {
		return nil, err
	}

	// 5. Build Unified Graph & Analyze Graph Properties
	totalRooms := cfg.FloorCount * cfg.RoomsPerFloor
	unifiedGraph, err := igraph.NewGraphFromEdges(totalRooms, allEdges, false)
	if err != nil {
		return nil, err
	}
	defer unifiedGraph.Close()

	analysis, err := analyzeGraph(unifiedGraph, cfg.FloorCount, cfg.RoomsPerFloor)
	if err != nil {
		return nil, err
	}

	// 6. Generate Lock & Key Puzzle Pairs (Deadlock-Free Guarantee)
	lockKeys, _, err := generateLockKeyPairs(unifiedGraph, rooms, allEdges, analysis, interFloorEdgeMap, rng)
	if err != nil {
		return nil, err
	}

	// 7. Assign Specialized Room Roles
	keyID := assignRoomRoles(rooms, analysis, lockKeys)

	// 8. Analyze Directed Flow & Hallway Types
	hallways, maxFlowVal, isReachable, err := analyzeDirectedFlow(
		totalRooms,
		allEdges,
		analysis.MainEdgeSet,
		interFloorEdgeMap,
		lockKeys,
		analysis.BossID,
		rng,
	)
	if err != nil {
		return nil, err
	}

	return &Dungeon{
		Seed:         seed,
		Rooms:        rooms,
		Hallways:     hallways,
		LockKeys:     lockKeys,
		MainPath:     analysis.MainPath,
		BossID:       analysis.BossID,
		KeyID:        keyID,
		FloorCount:   cfg.FloorCount,
		TotalRooms:   totalRooms,
		MaxFlowValue: maxFlowVal,
		IsReachable:  isReachable,
	}, nil
}
