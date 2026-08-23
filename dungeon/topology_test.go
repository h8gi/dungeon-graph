package dungeon

import (
	"math/rand"
	"testing"

	"github.com/h8gi/go-igraph"
)

func TestInitRooms(t *testing.T) {
	rng := rand.New(rand.NewSource(42))
	floorCount := 3
	roomsPerFloor := 10
	width := 800.0
	height := 600.0
	margin := 60.0

	rooms := initRooms(floorCount, roomsPerFloor, rng, width, height, margin)

	if len(rooms) != 30 {
		t.Fatalf("expected 30 rooms, got %d", len(rooms))
	}

	for i, r := range rooms {
		if r.ID != i {
			t.Errorf("expected room ID %d, got %d", i, r.ID)
		}
		expectedFloor := (i / roomsPerFloor) + 1
		if r.Floor != expectedFloor {
			t.Errorf("room %d expected floor %d, got %d", i, expectedFloor, r.Floor)
		}
		if r.X < margin || r.X > width-margin {
			t.Errorf("room %d X coordinate out of bounds: %f", i, r.X)
		}
		if r.Y < margin || r.Y > height-margin {
			t.Errorf("room %d Y coordinate out of bounds: %f", i, r.Y)
		}
		if r.Type != RoomNormal {
			t.Errorf("room %d expected type normal, got %s", i, r.Type)
		}
	}
}

func TestGenerateFloorTopology(t *testing.T) {
	rng := rand.New(rand.NewSource(42))
	roomsPerFloor := 10
	rooms := initRooms(1, roomsPerFloor, rng, 800, 600, 60)

	// Test with loopRate = 0.0 (exact spanning tree: N-1 edges)
	edges0, err := generateFloorTopology(rooms, 0, roomsPerFloor, 0.0, TopologyDelaunay, rng)
	if err != nil {
		t.Fatalf("generateFloorTopology failed: %v", err)
	}
	if len(edges0) != roomsPerFloor-1 {
		t.Errorf("expected spanning tree with %d edges, got %d", roomsPerFloor-1, len(edges0))
	}

	// Verify floor is connected
	g0, err := igraph.NewGraphFromEdges(roomsPerFloor, edges0, false)
	if err != nil {
		t.Fatalf("NewGraphFromEdges failed: %v", err)
	}
	defer g0.Close()

	components, err := g0.ConnectedComponents(igraph.ConnectednessWeak)
	if err != nil {
		t.Fatalf("ConnectedComponents failed: %v", err)
	}
	if components.Count != 1 {
		t.Errorf("expected 1 connected component, got %d", components.Count)
	}

	// Test with loopRate = 0.5 (more edges than spanning tree)
	edgesLoop, err := generateFloorTopology(rooms, 0, roomsPerFloor, 0.5, TopologyDelaunay, rng)
	if err != nil {
		t.Fatalf("generateFloorTopology with loops failed: %v", err)
	}
	if len(edgesLoop) <= len(edges0) {
		t.Errorf("expected more edges with loopRate=0.5, got %d (tree had %d)", len(edgesLoop), len(edges0))
	}
}

func TestGeometricTopologyMethods(t *testing.T) {
	methods := []TopologyMethod{
		TopologyDelaunay,
		TopologyGabriel,
		TopologyRNG,
		TopologyKNN,
	}

	for _, method := range methods {
		t.Run(string(method), func(t *testing.T) {
			rng := rand.New(rand.NewSource(100))
			roomsPerFloor := 12
			rooms := initRooms(1, roomsPerFloor, rng, 800, 600, 60)

			edges, err := generateFloorTopology(rooms, 0, roomsPerFloor, 0.3, method, rng)
			if err != nil {
				t.Fatalf("generateFloorTopology failed for method %s: %v", method, err)
			}

			// Must be connected
			g, err := igraph.NewGraphFromEdges(roomsPerFloor, edges, false)
			if err != nil {
				t.Fatalf("NewGraphFromEdges failed: %v", err)
			}
			defer g.Close()

			comp, err := g.ConnectedComponents(igraph.ConnectednessWeak)
			if err != nil {
				t.Fatalf("ConnectedComponents failed: %v", err)
			}
			if comp.Count != 1 {
				t.Errorf("method %s generated %d disconnected components, want 1", method, comp.Count)
			}
		})
	}
}

func TestConnectInterFloorStairs(t *testing.T) {
	rng := rand.New(rand.NewSource(42))
	floorCount := 3
	roomsPerFloor := 10
	rooms := initRooms(floorCount, roomsPerFloor, rng, 800, 600, 60)

	var allEdges []igraph.Edge
	for f := 0; f < floorCount; f++ {
		floorEdges, err := generateFloorTopology(rooms, f, roomsPerFloor, 0.2, TopologyDelaunay, rng)
		if err != nil {
			t.Fatalf("generateFloorTopology failed for floor %d: %v", f, err)
		}
		allEdges = append(allEdges, floorEdges...)
	}

	updatedEdges, interFloorMap, err := connectInterFloorStairs(rooms, floorCount, roomsPerFloor, allEdges, rng)
	if err != nil {
		t.Fatalf("connectInterFloorStairs failed: %v", err)
	}

	expectedStairs := floorCount - 1
	if len(interFloorMap) != expectedStairs {
		t.Errorf("expected %d inter-floor stairs, got %d", expectedStairs, len(interFloorMap))
	}
	if len(updatedEdges) != len(allEdges)+expectedStairs {
		t.Errorf("expected %d total edges, got %d", len(allEdges)+expectedStairs, len(updatedEdges))
	}

	// Check that floor 1 has stairs_up, floor 2 has stairs_down and stairs_up, floor 3 has stairs_down
	stairsUpCount := 0
	stairsDownCount := 0
	for _, r := range rooms {
		if r.Type == RoomStairsUp {
			stairsUpCount++
		}
		if r.Type == RoomStairsDown {
			stairsDownCount++
		}
	}
	if stairsUpCount != expectedStairs {
		t.Errorf("expected %d stairs_up rooms, got %d", expectedStairs, stairsUpCount)
	}
	if stairsDownCount != expectedStairs {
		t.Errorf("expected %d stairs_down rooms, got %d", expectedStairs, stairsDownCount)
	}
}
