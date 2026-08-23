package dungeon

import (
	"math/rand"
	"testing"

	"github.com/h8gi/go-igraph"
)

func TestAssignRoomRoles(t *testing.T) {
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

	updatedEdges, _, err := connectInterFloorStairs(rooms, floorCount, roomsPerFloor, allEdges, rng)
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

	keyID := assignRoomRoles(rooms, analysis, nil)

	// Check Start and Boss
	if rooms[0].Type != RoomStart {
		t.Errorf("expected room 0 to be RoomStart, got %s", rooms[0].Type)
	}
	if rooms[analysis.BossID].Type != RoomBoss {
		t.Errorf("expected boss room to be RoomBoss, got %s", rooms[analysis.BossID].Type)
	}

	// Check special room roles existence
	typeCount := make(map[RoomType]int)
	for _, r := range rooms {
		typeCount[r.Type]++
	}

	if typeCount[RoomStart] != 1 {
		t.Errorf("expected 1 Start room, got %d", typeCount[RoomStart])
	}
	if typeCount[RoomBoss] != 1 {
		t.Errorf("expected 1 Boss room, got %d", typeCount[RoomBoss])
	}
	if typeCount[RoomShop] == 0 {
		t.Errorf("expected at least 1 Shop room")
	}
	if typeCount[RoomRest] == 0 {
		t.Errorf("expected at least 1 Rest room")
	}
	if typeCount[RoomGuardPost] == 0 {
		t.Errorf("expected at least 1 GuardPost room")
	}
	if keyID != -1 && rooms[keyID].Type != RoomKey {
		t.Errorf("keyID room %d should have type RoomKey, got %s", keyID, rooms[keyID].Type)
	}

	// Verify metrics populated
	for _, r := range rooms {
		if r.Biome == "" {
			t.Errorf("room %d has empty Biome", r.ID)
		}
	}
}
