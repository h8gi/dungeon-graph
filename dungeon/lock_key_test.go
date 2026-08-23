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

func TestLockKeyFloorBalancedDistribution(t *testing.T) {
	floorCount := 3
	roomsPerFloor := 10
	trials := 50

	keyFloorCount := make(map[int]int)
	doorFloorCount := make(map[int]int)
	sameFloorKeyCount := 0
	totalLocks := 0

	for seed := int64(1); seed <= int64(trials); seed++ {
		cfg := GenerateConfig{
			Seed:          &seed,
			FloorCount:    floorCount,
			RoomsPerFloor: roomsPerFloor,
			LoopRate:      0.2,
		}
		d, err := GenerateDungeon(cfg)
		if err != nil {
			t.Fatalf("GenerateDungeon failed: %v", err)
		}

		for _, lk := range d.LockKeys {
			keyRoom := d.Rooms[lk.RoomID]
			keyFloorCount[keyRoom.Floor]++
			doorFloorCount[lk.Floor]++
			if keyRoom.Floor == lk.Floor {
				sameFloorKeyCount++
			}
			totalLocks++
		}
	}

	// Verify all floors have keys and doors
	for f := 1; f <= floorCount; f++ {
		if keyFloorCount[f] == 0 {
			t.Errorf("expected floor %d to have keys, got 0", f)
		}
		if doorFloorCount[f] == 0 {
			t.Errorf("expected floor %d to have doors, got 0", f)
		}
	}

	sameFloorRate := float64(sameFloorKeyCount) / float64(totalLocks)
	if sameFloorRate < 0.6 {
		t.Errorf("expected same-floor key locality >= 60%%, got %.1f%%", sameFloorRate*100)
	}

	t.Logf("Floor Distribution Verified: TotalLocks=%d, SameFloorRate=%.1f%%, KeyDistribution=%v, DoorDistribution=%v",
		totalLocks, sameFloorRate*100, keyFloorCount, doorFloorCount)
}
