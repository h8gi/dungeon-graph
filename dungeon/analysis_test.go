package dungeon

import (
	"math/rand"
	"testing"

	"github.com/h8gi/go-igraph"
)

func TestAnalyzeGraph(t *testing.T) {
	rng := rand.New(rand.NewSource(42))
	floorCount := 3
	roomsPerFloor := 10
	rooms := initRooms(floorCount, roomsPerFloor, rng, 800, 600, 60)

	var allEdges []igraph.Edge
	for f := 0; f < floorCount; f++ {
		floorEdges, err := generateFloorTopology(rooms, f, roomsPerFloor, 0.2, TopologyDelaunay, rng)
		if err != nil {
			t.Fatalf("generateFloorTopology failed: %v", err)
		}
		allEdges = append(allEdges, floorEdges...)
	}

	updatedEdges, interFloorMap, err := connectInterFloorStairs(rooms, floorCount, roomsPerFloor, allEdges, rng)
	if err != nil {
		t.Fatalf("connectInterFloorStairs failed: %v", err)
	}

	unifiedGraph, err := igraph.NewGraphFromEdges(len(rooms), updatedEdges, false)
	if err != nil {
		t.Fatalf("NewGraphFromEdges failed: %v", err)
	}
	defer unifiedGraph.Close()

	analysis, err := analyzeGraph(unifiedGraph, floorCount, roomsPerFloor)
	if err != nil {
		t.Fatalf("analyzeGraph failed: %v", err)
	}

	if analysis.BossID < (floorCount-1)*roomsPerFloor {
		t.Errorf("boss should be on top floor, got ID %d", analysis.BossID)
	}
	if len(analysis.MainPath) == 0 {
		t.Errorf("main path should not be empty")
	}
	if analysis.MainPath[0] != 0 {
		t.Errorf("main path start should be 0, got %d", analysis.MainPath[0])
	}
	if analysis.MainPath[len(analysis.MainPath)-1] != analysis.BossID {
		t.Errorf("main path end should be BossID %d, got %d", analysis.BossID, analysis.MainPath[len(analysis.MainPath)-1])
	}
	if len(analysis.Degrees) != len(rooms) {
		t.Errorf("expected %d degree values, got %d", len(rooms), len(analysis.Degrees))
	}
	if len(analysis.Betweenness) != len(rooms) {
		t.Errorf("expected %d betweenness values, got %d", len(rooms), len(analysis.Betweenness))
	}
	if len(analysis.Closeness) != len(rooms) {
		t.Errorf("expected %d closeness values, got %d", len(rooms), len(analysis.Closeness))
	}
	if len(analysis.PageRank) != len(rooms) {
		t.Errorf("expected %d pagerank values, got %d", len(rooms), len(analysis.PageRank))
	}

	// Test analyzeDirectedFlow
	hallways, maxFlow, isReachable, err := analyzeDirectedFlow(len(rooms), updatedEdges, analysis.MainEdgeSet, interFloorMap, nil, analysis.BossID, rng)
	if err != nil {
		t.Fatalf("analyzeDirectedFlow failed: %v", err)
	}
	if !isReachable {
		t.Errorf("dungeon should be reachable")
	}
	if maxFlow <= 0 {
		t.Errorf("max flow should be positive, got %f", maxFlow)
	}
	if len(hallways) != len(updatedEdges) {
		t.Errorf("expected %d hallways, got %d", len(updatedEdges), len(hallways))
	}
}
