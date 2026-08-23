package dungeon

import (
	"math/rand"
	"testing"

	"github.com/h8gi/go-igraph"
)

func TestGenerateLockKeyPairs(t *testing.T) {
	rng := rand.New(rand.NewSource(42))
	floorCount := 3
	roomsPerFloor := 12
	rooms := initRooms(floorCount, roomsPerFloor, rng, 800, 600, 60)

	var allEdges []igraph.Edge
	for f := 0; f < floorCount; f++ {
		floorEdges, err := generateFloorTopology(rooms, f, roomsPerFloor, 0.2, TopologyDelaunay, rng)
		if err != nil {
			t.Fatalf("generateFloorTopology failed: %v", err)
		}
		allEdges = append(allEdges, floorEdges...)
	}

	allEdges, interFloorMap, err := connectInterFloorStairs(rooms, floorCount, roomsPerFloor, allEdges, rng)
	if err != nil {
		t.Fatalf("connectInterFloorStairs failed: %v", err)
	}

	unifiedGraph, err := igraph.NewGraphFromEdges(len(rooms), allEdges, false)
	if err != nil {
		t.Fatalf("NewGraphFromEdges failed: %v", err)
	}
	defer unifiedGraph.Close()

	analysis, err := analyzeGraph(unifiedGraph, floorCount, roomsPerFloor)
	if err != nil {
		t.Fatalf("analyzeGraph failed: %v", err)
	}

	lockKeys, lockedEdgeMap, err := generateLockKeyPairs(unifiedGraph, rooms, allEdges, analysis, interFloorMap, rng)
	if err != nil {
		t.Fatalf("generateLockKeyPairs failed: %v", err)
	}

	if len(lockKeys) == 0 {
		t.Logf("Warning: no bridges found for lock-key pairs (small graph or high loop rate)")
		return
	}

	t.Logf("Generated %d Lock-Key pairs", len(lockKeys))

	// Verify each LockKey pair satisfies deadlock-free property
	for _, lk := range lockKeys {
		if lk.RoomID == 0 {
			t.Errorf("key should not be placed in start room (0)")
		}
		if lk.RoomID == analysis.BossID {
			t.Errorf("key should not be placed in boss room (%d)", analysis.BossID)
		}

		keyEdge := fmtEdgeKey(lk.DoorFrom, lk.DoorTo)
		if !lockedEdgeMap[keyEdge] {
			t.Errorf("door edge %s should be in lockedEdgeMap", keyEdge)
		}

		// Simulate removing this door edge: Start (0) must still reach the Key Room
		var openEdges []igraph.Edge
		for _, e := range allEdges {
			if fmtEdgeKey(e.From, e.To) != keyEdge {
				openEdges = append(openEdges, e)
			}
		}

		subGraph, err := igraph.NewGraphFromEdges(len(rooms), openEdges, false)
		if err != nil {
			t.Fatalf("subGraph creation failed: %v", err)
		}

		startSel, _ := igraph.VertexIDs(0)
		keySel, _ := igraph.VertexIDs(lk.RoomID)
		distMat, err := subGraph.Distances(startSel, keySel, igraph.PathOptions{})
		subGraph.Close()

		if err != nil {
			t.Fatalf("Distances failed: %v", err)
		}

		distToKey, _ := distMat.At(0, 0)
		if distToKey < 0 || distToKey > 1e8 {
			t.Errorf("Deadlock detected! Key room #%d is NOT reachable from Start when door (%d, %d) is locked (dist = %f)",
				lk.RoomID, lk.DoorFrom, lk.DoorTo, distToKey)
		}
	}
}
