package dungeon

import (
	"testing"
)

func TestGenerateDungeon(t *testing.T) {
	cfg := GenerateConfig{
		RoomCount: 20,
		LoopRate:  0.2,
	}

	d, err := GenerateDungeon(cfg)
	if err != nil {
		t.Fatalf("GenerateDungeon failed: %v", err)
	}

	if len(d.Rooms) != 20 {
		t.Errorf("expected 20 rooms, got %d", len(d.Rooms))
	}

	if d.BossID == 0 {
		t.Errorf("boss room should not be start room 0")
	}

	if len(d.MainPath) == 0 {
		t.Errorf("expected main path to boss, got empty")
	}

	t.Logf("Generated Dungeon: Rooms=%d, Edges=%d, BossID=%d (dist=%d), KeyID=%d, MainPathLen=%d",
		len(d.Rooms), len(d.Hallways), d.BossID, d.Rooms[d.BossID].Distance, d.KeyID, len(d.MainPath))
}
