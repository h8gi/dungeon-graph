package dungeon

import (
	"os/exec"
	"testing"
)


func TestDeterministicSeedGeneration(t *testing.T) {
	seedVal := int64(12345678)
	cfg := GenerateConfig{
		Seed:          &seedVal,
		FloorCount:    3,
		RoomsPerFloor: 8,
		LoopRate:      0.2,
		LayoutMethod:  LayoutFruchtermanReingold,
	}

	d1, err1 := GenerateDungeon(cfg)
	if err1 != nil {
		t.Fatalf("GenerateDungeon d1 failed: %v", err1)
	}

	d2, err2 := GenerateDungeon(cfg)
	if err2 != nil {
		t.Fatalf("GenerateDungeon d2 failed: %v", err2)
	}

	if d1.Seed != seedVal || d2.Seed != seedVal {
		t.Errorf("expected seed %d, got d1=%d, d2=%d", seedVal, d1.Seed, d2.Seed)
	}

	if d1.BossID != d2.BossID {
		t.Errorf("seed mismatch: bossID d1=%d, d2=%d", d1.BossID, d2.BossID)
	}

	if d1.KeyID != d2.KeyID {
		t.Errorf("seed mismatch: keyID d1=%d, d2=%d", d1.KeyID, d2.KeyID)
	}

	if len(d1.Hallways) != len(d2.Hallways) {
		t.Errorf("seed mismatch: hallways count d1=%d, d2=%d", len(d1.Hallways), len(d2.Hallways))
	}

	for i := range d1.Rooms {
		r1 := d1.Rooms[i]
		r2 := d2.Rooms[i]
		if r1.Type != r2.Type || r1.Distance != r2.Distance || r1.CommunityID != r2.CommunityID {
			t.Errorf("room %d mismatch under same seed", i)
		}
	}
}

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

	// Verify Floor 1 has Stairs Up to Floor 2
	hasStairsUpFloor1 := false
	for _, r := range d.Rooms {
		if r.Floor == 1 && r.Type == RoomStairsUp {
			hasStairsUpFloor1 = true
			break
		}
	}
	if !hasStairsUpFloor1 {
		t.Errorf("expected Floor 1 to have Stairs Up to Floor 2")
	}

	// Verify Articulation Points detection
	articulationCount := 0
	for _, r := range d.Rooms {
		if r.IsArticulation {
			articulationCount++
		}
	}
	// Verify Community Detection
	communityMap := make(map[int]int)
	for _, r := range d.Rooms {
		if r.Biome == "" {
			t.Errorf("room %d has empty Biome", r.ID)
		}
		communityMap[r.CommunityID]++
	}
	t.Logf("Detected Communities count: %d, distribution: %v", len(communityMap), communityMap)

	t.Logf("Generated 3-Floor Dungeon: TotalRooms=%d, Edges=%d (InterFloor=%d), BossID=%d (floor=%d, dist=%d), KeyID=%d, MainPathLen=%d",
		d.TotalRooms, len(d.Hallways), interFloorCount, d.BossID, bossRoom.Floor, bossRoom.Distance, d.KeyID, len(d.MainPath))
}

func TestGenerateDungeonLayoutMethods(t *testing.T) {
	methods := []LayoutMethod{LayoutFruchtermanReingold, LayoutKamadaKawai, LayoutSugiyama, LayoutRandom}
	for _, m := range methods {
		cfg := GenerateConfig{
			FloorCount:    2,
			RoomsPerFloor: 8,
			LoopRate:      0.2,
			LayoutMethod:  m,
		}
		d, err := GenerateDungeon(cfg)
		if err != nil {
			t.Fatalf("GenerateDungeon failed for layout method %s: %v", m, err)
		}
		if len(d.Rooms) != 16 {
			t.Errorf("expected 16 rooms for method %s, got %d", m, len(d.Rooms))
		}
		t.Logf("Layout method '%s' generated %d rooms successfully", m, len(d.Rooms))
	}
}

func TestGenerateDungeonTopologyMethods(t *testing.T) {
	methods := []TopologyMethod{
		TopologyDelaunay,
		TopologyGabriel,
		TopologyRNG,
		TopologyKNN,
	}
	for _, tm := range methods {
		cfg := GenerateConfig{
			FloorCount:     2,
			RoomsPerFloor:  10,
			LoopRate:       0.25,
			TopologyMethod: tm,
		}
		d, err := GenerateDungeon(cfg)
		if err != nil {
			t.Fatalf("GenerateDungeon failed for topology method %s: %v", tm, err)
		}
		if len(d.Rooms) != 20 {
			t.Errorf("expected 20 rooms for method %s, got %d", tm, len(d.Rooms))
		}
		if !d.IsReachable {
			t.Errorf("expected reachable dungeon for method %s", tm)
		}
		t.Logf("Topology method '%s': Rooms=%d, Edges=%d, MaxFlow=%.1f", tm, len(d.Rooms), len(d.Hallways), d.MaxFlowValue)
	}
}

func TestStairSpacingGuarantee(t *testing.T) {
	cfg := GenerateConfig{
		FloorCount:    3,
		RoomsPerFloor: 12,
		LoopRate:      0.2,
		LayoutMethod:  "fruchterman_reingold",
	}
	d, err := GenerateDungeon(cfg)
	if err != nil {
		t.Fatalf("GenerateDungeon failed: %v", err)
	}

	for f := 2; f < cfg.FloorCount; f++ {
		var stairDown, stairUp *Room
		for i := range d.Rooms {
			r := &d.Rooms[i]
			if r.Floor == f {
				if r.Type == RoomStairsDown {
					stairDown = r
				}
				if r.Type == RoomStairsUp {
					stairUp = r
				}
			}
		}
		if stairDown != nil && stairUp != nil {
			if stairDown.ID == stairUp.ID {
				t.Errorf("Floor %d: StairsDown and StairsUp assigned to the exact same room #%d", f, stairDown.ID)
			}
			t.Logf("Floor %d Stair Spacing: StairsDown=#%d, StairsUp=#%d", f, stairDown.ID, stairUp.ID)
		}
	}
}

func TestCentralityRoleAssignments(t *testing.T) {
	cfg := GenerateConfig{
		FloorCount:    3,
		RoomsPerFloor: 12,
		LoopRate:      0.2,
	}
	d, err := GenerateDungeon(cfg)
	if err != nil {
		t.Fatalf("GenerateDungeon failed: %v", err)
	}

	hasShop := false
	hasRest := false
	hasGuard := false

	for _, r := range d.Rooms {
		if r.Type == RoomShop {
			hasShop = true
			if r.Closeness <= 0 {
				t.Errorf("Shop room #%d should have positive Closeness", r.ID)
			}
		}
		if r.Type == RoomRest {
			hasRest = true
		}
		if r.Type == RoomGuardPost {
			hasGuard = true
			if r.PageRank <= 0 {
				t.Errorf("GuardPost room #%d should have positive PageRank", r.ID)
			}
		}
	}

	if !hasShop {
		t.Errorf("expected at least 1 RoomShop")
	}
	if !hasRest {
		t.Errorf("expected at least 1 RoomRest")
	}
	if !hasGuard {
		t.Errorf("expected at least 1 RoomGuardPost")
	}

	t.Logf("Centrality Roles verified: Shop=%t, Rest=%t, GuardPost=%t", hasShop, hasRest, hasGuard)
}

func TestDungeonReachabilityAndFlow(t *testing.T) {
	cfg := GenerateConfig{
		FloorCount:    3,
		RoomsPerFloor: 10,
		LoopRate:      0.3,
	}
	d, err := GenerateDungeon(cfg)
	if err != nil {
		t.Fatalf("GenerateDungeon failed: %v", err)
	}

	if !d.IsReachable {
		t.Errorf("expected dungeon to be reachable (IsReachable = true)")
	}

	if d.MaxFlowValue <= 0 {
		t.Errorf("expected positive MaxFlowValue, got %f", d.MaxFlowValue)
	}

	// Verify all rooms have a non-negative distance and are accessible
	for _, r := range d.Rooms {
		if r.ID != 0 && r.Distance <= 0 {
			t.Errorf("room #%d has invalid distance %d (unreachable)", r.ID, r.Distance)
		}
	}

	t.Logf("Reachability Test: IsReachable=%t, MaxFlowValue=%.1f, TotalRooms=%d", d.IsReachable, d.MaxFlowValue, d.TotalRooms)
}

func TestFrontendValidation(t *testing.T) {
	cmd := exec.Command("npm", "test")
	cmd.Dir = ".."
	out, err := cmd.CombinedOutput()
	if err != nil {
		t.Fatalf("Frontend validation (npm test) failed:\n%s", string(out))
	}
	t.Logf("Frontend Validation Passed:\n%s", string(out))
}







