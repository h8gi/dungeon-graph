package dungeon

import (
	"fmt"
	"math"
	"math/rand"

	"github.com/h8gi/go-igraph"
)

// initRooms allocates initial rooms for all floors with random positions.
func initRooms(floorCount, roomsPerFloor int, rng *rand.Rand, width, height, margin float64) []Room {
	totalRooms := floorCount * roomsPerFloor
	rooms := make([]Room, totalRooms)

	for f := 0; f < floorCount; f++ {
		for r := 0; r < roomsPerFloor; r++ {
			id := f*roomsPerFloor + r
			rooms[id] = Room{
				ID:    id,
				Floor: f + 1,
				X:     margin + rng.Float64()*(width-2*margin),
				Y:     margin + rng.Float64()*(height-2*margin),
				Type:  RoomNormal,
			}
		}
	}
	return rooms
}

// roomsToMatrix converts a floor's room coordinates into an igraph.Matrix.
func roomsToMatrix(rooms []Room, floorStartID, roomsPerFloor int) (igraph.Matrix, error) {
	rows := make([][]float64, roomsPerFloor)
	for i := 0; i < roomsPerFloor; i++ {
		r := rooms[floorStartID+i]
		rows[i] = []float64{r.X, r.Y}
	}
	return igraph.NewMatrixFromRows(rows)
}

// buildProximityCandidateEdges constructs candidate floor edges using spatial geometric graphs
// (Delaunay triangulation, Gabriel graph, Relative Neighborhood Graph, or k-NN).
func buildProximityCandidateEdges(
	points igraph.Matrix,
	roomsPerFloor int,
	method TopologyMethod,
) ([]igraph.Edge, error) {
	var candidateGraph *igraph.Graph
	var err error

	switch method {
	case TopologyGabriel:
		candidateGraph, err = igraph.NewGabrielGraph(points)
	case TopologyRNG:
		candidateGraph, err = igraph.NewRelativeNeighborhoodGraph(points)
	case TopologyKNN:
		k := 4
		candidateGraph, err = igraph.NewNearestNeighborGraph(points, igraph.NearestNeighborOptions{
			MaxNeighbors: &k,
		})
	default: // TopologyDelaunay
		candidateGraph, err = igraph.NewDelaunayGraph(points)
	}
	if err != nil {
		return nil, err
	}
	defer candidateGraph.Close()

	// Ensure the candidate graph is connected; if disconnected (rare edge case with RNG), supplement with Delaunay edges
	comp, err := candidateGraph.ConnectedComponents(igraph.ConnectednessWeak)
	if err == nil && comp.Count > 1 {
		delaunayGraph, dErr := igraph.NewDelaunayGraph(points)
		if dErr == nil {
			defer delaunayGraph.Close()
			dEdges, _ := delaunayGraph.Edges()
			for _, e := range dEdges {
				adj, _ := candidateGraph.AreAdjacent(e.From, e.To)
				if !adj {
					_ = candidateGraph.AddEdge(e.From, e.To)
				}
			}
		}
	}

	return candidateGraph.Edges()
}

// generateFloorTopology creates intra-floor edges using geometric proximity graph candidates,
// Spanning Tree extraction, and loop addition based on loopRate.
func generateFloorTopology(
	rooms []Room,
	floorIndex int,
	roomsPerFloor int,
	loopRate float64,
	method TopologyMethod,
	rng *rand.Rand,
) ([]igraph.Edge, error) {
	floorStartID := floorIndex * roomsPerFloor

	// 1. Build Proximity Candidate Edges using go-igraph
	pointMatrix, err := roomsToMatrix(rooms, floorStartID, roomsPerFloor)
	if err != nil {
		return nil, err
	}

	candidateEdges, err := buildProximityCandidateEdges(pointMatrix, roomsPerFloor, method)
	if err != nil {
		return nil, err
	}

	// 2. Generate Random Spanning Tree on floor graph
	floorGraph, err := igraph.NewGraphFromEdges(roomsPerFloor, candidateEdges, false)
	if err != nil {
		return nil, err
	}
	defer floorGraph.Close()

	seed := uint64(rng.Intn(1 << 30))
	stEdgeIDs, err := floorGraph.RandomSpanningTree(igraph.SpanningTreeOptions{Seed: &seed})
	if err != nil {
		return nil, err
	}

	stEdgeSet := make(map[int]bool)
	for _, id := range stEdgeIDs {
		stEdgeSet[id] = true
	}

	var selectedEdges []igraph.Edge
	var unusedCandidateIDs []int

	for id, e := range candidateEdges {
		globalEdge := igraph.Edge{From: e.From + floorStartID, To: e.To + floorStartID}
		if stEdgeSet[id] {
			selectedEdges = append(selectedEdges, globalEdge)
		} else {
			unusedCandidateIDs = append(unusedCandidateIDs, id)
		}
	}

	// 3. Add extra loop edges based on loopRate
	extraCount := int(float64(len(unusedCandidateIDs)) * loopRate)
	rng.Shuffle(len(unusedCandidateIDs), func(i, j int) {
		unusedCandidateIDs[i], unusedCandidateIDs[j] = unusedCandidateIDs[j], unusedCandidateIDs[i]
	})
	for i := 0; i < extraCount && i < len(unusedCandidateIDs); i++ {
		e := candidateEdges[unusedCandidateIDs[i]]
		selectedEdges = append(selectedEdges, igraph.Edge{
			From: e.From + floorStartID,
			To:   e.To + floorStartID,
		})
	}

	return selectedEdges, nil
}

// connectInterFloorStairs connects consecutive floors by finding the furthest room
// from each floor's entrance and linking it to the next floor.
func connectInterFloorStairs(
	rooms []Room,
	floorCount, roomsPerFloor int,
	allEdges []igraph.Edge,
	rng *rand.Rand,
) ([]igraph.Edge, map[string]bool, error) {
	updatedEdges := make([]igraph.Edge, len(allEdges))
	copy(updatedEdges, allEdges)

	interFloorMap := make(map[string]bool)
	currentEntranceID := 0

	for f := 0; f < floorCount-1; f++ {
		floorStartID := f * roomsPerFloor
		nextFloorStartID := (f + 1) * roomsPerFloor

		// Build intra-floor graph for floor f
		var floorLocalEdges []igraph.Edge
		for _, e := range updatedEdges {
			if e.From >= floorStartID && e.From < floorStartID+roomsPerFloor &&
				e.To >= floorStartID && e.To < floorStartID+roomsPerFloor {
				floorLocalEdges = append(floorLocalEdges, igraph.Edge{
					From: e.From - floorStartID,
					To:   e.To - floorStartID,
				})
			}
		}

		floorGraph, err := igraph.NewGraphFromEdges(roomsPerFloor, floorLocalEdges, false)
		stairUpID := floorStartID + (currentEntranceID-floorStartID+1)%roomsPerFloor

		if err == nil {
			localEntranceID := currentEntranceID - floorStartID
			startSel, err1 := igraph.VertexIDs(localEntranceID)
			allSel := igraph.AllVertices()

			if err1 == nil {
				distMat, err2 := floorGraph.Distances(startSel, allSel, igraph.PathOptions{})
				if err2 == nil {
					maxDist := -1.0
					bestExitLocalID := (localEntranceID + 1) % roomsPerFloor

					for i := 0; i < roomsPerFloor; i++ {
						if i == localEntranceID {
							continue
						}
						d, err := distMat.At(0, i)
						if err == nil && !math.IsInf(d, 0) && d > maxDist {
							maxDist = d
							bestExitLocalID = i
						}
					}
					stairUpID = floorStartID + bestExitLocalID
				}
			}
			floorGraph.Close()
		}

		rooms[stairUpID].Type = RoomStairsUp

		// Stair Down in next floor (f+1)
		stairDownID := nextFloorStartID + rng.Intn(roomsPerFloor)
		rooms[stairDownID].Type = RoomStairsDown

		stairEdge := igraph.Edge{From: stairUpID, To: stairDownID}
		updatedEdges = append(updatedEdges, stairEdge)
		interFloorMap[fmtEdgeKey(stairUpID, stairDownID)] = true

		currentEntranceID = stairDownID
	}

	return updatedEdges, interFloorMap, nil
}

func fmtEdgeKey(u, v int) string {
	if u > v {
		u, v = v, u
	}
	return fmt.Sprintf("%d-%d", u, v)
}
