package dungeon

import (
	"math"
	"math/rand"

	"github.com/h8gi/go-igraph"
)

// applyFloorLayout applies a force-directed or geometric layout to a single floor's rooms
// and normalizes the resulting coordinates into the bounding box defined by width, height, and margin.
func applyFloorLayout(
	rooms []Room,
	floorIndex int,
	roomsPerFloor int,
	floorEdges []igraph.Edge,
	method LayoutMethod,
	rng *rand.Rand,
	width, height, margin float64,
) error {
	floorStartID := floorIndex * roomsPerFloor

	var floorLocalEdges []igraph.Edge
	for _, e := range floorEdges {
		if e.From >= floorStartID && e.From < floorStartID+roomsPerFloor &&
			e.To >= floorStartID && e.To < floorStartID+roomsPerFloor {
			floorLocalEdges = append(floorLocalEdges, igraph.Edge{
				From: e.From - floorStartID,
				To:   e.To - floorStartID,
			})
		}
	}

	layoutGraph, err := igraph.NewGraphFromEdges(roomsPerFloor, floorLocalEdges, false)
	if err != nil {
		return err
	}
	defer layoutGraph.Close()

	var mat igraph.Matrix
	seedVal := uint64(rng.Intn(1 << 30))

	switch method {
	case LayoutKamadaKawai:
		mat, err = layoutGraph.LayoutKamadaKawai(igraph.KamadaKawaiOptions{Seed: &seedVal})
	case LayoutSugiyama:
		// Build layer assignments based on distance from the floor's entrance node (0)
		startSel, _ := igraph.VertexIDs(0)
		allSel := igraph.AllVertices()
		distMat, distErr := layoutGraph.Distances(startSel, allSel, igraph.PathOptions{})
		var layers []int
		var dagEdges []igraph.Edge

		if distErr == nil {
			layers = make([]int, roomsPerFloor)
			for i := 0; i < roomsPerFloor; i++ {
				d, _ := distMat.At(0, i)
				if math.IsInf(d, 0) || d < 0 {
					layers[i] = 0
				} else {
					layers[i] = int(d)
				}
			}

			for _, e := range floorLocalEdges {
				du, dv := layers[e.From], layers[e.To]
				if du < dv {
					dagEdges = append(dagEdges, igraph.Edge{From: e.From, To: e.To})
				} else if du > dv {
					dagEdges = append(dagEdges, igraph.Edge{From: e.To, To: e.From})
				} else {
					if e.From < e.To {
						dagEdges = append(dagEdges, igraph.Edge{From: e.From, To: e.To})
					} else {
						dagEdges = append(dagEdges, igraph.Edge{From: e.To, To: e.From})
					}
				}
			}
		}

		if len(dagEdges) > 0 {
			dagGraph, dagErr := igraph.NewGraphFromEdges(roomsPerFloor, dagEdges, true)
			if dagErr == nil {
				mat, err = dagGraph.LayoutSugiyama(layers, igraph.SugiyamaOptions{
					HGap:    1.5,
					VGap:    1.5,
					MaxIter: 100,
				})
				dagGraph.Close()
			}
		}

		// Fallback to FruchtermanReingold if Sugiyama failed or couldn't run
		rows, _ := mat.Dims()
		if err != nil || rows == 0 {
			mat, err = layoutGraph.LayoutFruchtermanReingold(igraph.FruchtermanReingoldOptions{
				Seed:  &seedVal,
				NIter: 500,
			})
		}
	case LayoutRandom:
		mat, err = layoutGraph.LayoutRandom(igraph.LayoutRandomOptions{Seed: &seedVal})
	default: // LayoutFruchtermanReingold
		mat, err = layoutGraph.LayoutFruchtermanReingold(igraph.FruchtermanReingoldOptions{
			Seed:  &seedVal,
			NIter: 500,
		})
	}
	if err != nil {
		return err
	}

	// Normalize coordinates to [margin, width-margin] and [margin, height-margin]
	minX, maxX := math.Inf(1), math.Inf(-1)
	minY, maxY := math.Inf(1), math.Inf(-1)

	for i := 0; i < roomsPerFloor; i++ {
		x, _ := mat.At(i, 0)
		y, _ := mat.At(i, 1)
		if x < minX {
			minX = x
		}
		if x > maxX {
			maxX = x
		}
		if y < minY {
			minY = y
		}
		if y > maxY {
			maxY = y
		}
	}

	dx := maxX - minX
	if dx == 0 {
		dx = 1.0
	}
	dy := maxY - minY
	if dy == 0 {
		dy = 1.0
	}

	for i := 0; i < roomsPerFloor; i++ {
		id := floorStartID + i
		x, _ := mat.At(i, 0)
		y, _ := mat.At(i, 1)

		rooms[id].X = margin + ((x-minX)/dx)*(width-2*margin)
		rooms[id].Y = margin + ((y-minY)/dy)*(height-2*margin)
	}

	return nil
}
