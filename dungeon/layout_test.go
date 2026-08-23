package dungeon

import (
	"math/rand"
	"testing"
)

func TestApplyFloorLayout(t *testing.T) {
	rng := rand.New(rand.NewSource(42))
	roomsPerFloor := 8
	rooms := initRooms(1, roomsPerFloor, rng, 800, 600, 60)
	edges, err := generateFloorTopology(rooms, 0, roomsPerFloor, 0.2, TopologyDelaunay, rng)
	if err != nil {
		t.Fatalf("generateFloorTopology failed: %v", err)
	}

	methods := []LayoutMethod{
		LayoutFruchtermanReingold,
		LayoutKamadaKawai,
		LayoutSugiyama,
		LayoutRandom,
	}

	width := 800.0
	height := 600.0
	margin := 60.0

	for _, method := range methods {
		t.Run(string(method), func(t *testing.T) {
			testRooms := make([]Room, len(rooms))
			copy(testRooms, rooms)

			err := applyFloorLayout(testRooms, 0, roomsPerFloor, edges, method, rng, width, height, margin)
			if err != nil {
				t.Fatalf("applyFloorLayout failed for %s: %v", method, err)
			}

			// Validate all coordinates are inside margins
			for _, r := range testRooms {
				if r.X < margin-1e-6 || r.X > width-margin+1e-6 {
					t.Errorf("room %d X out of range [%f, %f]: %f", r.ID, margin, width-margin, r.X)
				}
				if r.Y < margin-1e-6 || r.Y > height-margin+1e-6 {
					t.Errorf("room %d Y out of range [%f, %f]: %f", r.ID, margin, height-margin, r.Y)
				}
			}
		})
	}
}
