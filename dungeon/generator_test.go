package dungeon

import (
	"testing"
)

func TestGenerateMultiFloorDungeon(t *testing.T) {
	cfg := GenerateConfig{
		FloorCount:    3,
		RoomsPerFloor: 10,
		LoopRate:      0.2,
	}

	d, err := GenerateDungeon(cfg)
	if err != nil {
		t.Fatalf("GenerateDungeon failed: %v", err)
	}

	expectedTotalRooms := 3 * 10
	if d.TotalRooms != expectedTotalRooms {
		t.Errorf("expected %d rooms, got %d", expectedTotalRooms, d.TotalRooms)
	}

	if d.FloorCount != 3 {
		t.Errorf("expected 3 floors, got %d", d.FloorCount)
	}

	// Verify Start room is on Floor 1
	if d.Rooms[0].Floor != 1 || d.Rooms[0].Type != RoomStart {
		t.Errorf("room 0 should be start room on floor 1")
	}

	// Verify Boss room is on top floor (Floor 3)
	bossRoom := d.Rooms[d.BossID]
	if bossRoom.Floor != 3 {
		t.Errorf("boss room should be on floor 3, got floor %d", bossRoom.Floor)
	}

	if len(d.MainPath) == 0 {
		t.Errorf("expected main path to boss across floors, got empty")
	}

	// Verify inter-floor stair edges count
	interFloorCount := 0
	for _, h := range d.Hallways {
		if h.IsInterFloor {
			interFloorCount++
		}
	}
	if interFloorCount != 2 { // 3 floors -> 2 stair connections
		t.Errorf("expected 2 inter-floor stair edges, got %d", interFloorCount)
	}

	t.Logf("Generated 3-Floor Dungeon: TotalRooms=%d, Edges=%d (InterFloor=%d), BossID=%d (floor=%d, dist=%d), KeyID=%d, MainPathLen=%d",
		d.TotalRooms, len(d.Hallways), interFloorCount, d.BossID, bossRoom.Floor, bossRoom.Distance, d.KeyID, len(d.MainPath))
}
