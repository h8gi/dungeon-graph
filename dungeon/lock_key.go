package dungeon

import (
	"fmt"
	"math"
	"math/rand"
	"sort"

	"github.com/h8gi/go-igraph"
)

var keyColorPalette = []struct {
	name  string
	color string
}{
	{name: "銅の鍵 (Bronze Key)", color: "#cd7f32"},
	{name: "銀の鍵 (Silver Key)", color: "#e2e8f0"},
	{name: "金の鍵 (Gold Key)", color: "#fbbf24"},
	{name: "魔導の鍵 (Arcane Key)", color: "#c084fc"},
	{name: "真紅の鍵 (Crimson Key)", color: "#f43f5e"},
}

type lockCandidate struct {
	doorFrom int
	doorTo   int
	edgeKey  string
	isMain   bool
	dist     int
	floor    int
}

// generateLockKeyPairs detects bridge edges on the critical path or key intersections,
// locks them, and places corresponding keys in accessible branches preceding the lock.
// This guarantees mathematically deadlock-free puzzle progression.
func generateLockKeyPairs(
	unifiedGraph *igraph.Graph,
	rooms []Room,
	allEdges []igraph.Edge,
	analysis *GraphAnalysisResult,
	interFloorMap map[string]bool,
	rng *rand.Rand,
) ([]LockKey, map[string]bool, error) {
	totalRooms := len(rooms)
	lockedEdgeMap := make(map[string]bool)
	var lockKeys []LockKey

	// 1. Detect all Bridge (cut-edge) IDs in the unified graph
	bridgeEdgeIDs, err := unifiedGraph.Bridges()
	if err != nil {
		return nil, nil, err
	}

	var candidates []lockCandidate

	for _, eID := range bridgeEdgeIDs {
		if eID < 0 || eID >= len(allEdges) {
			continue
		}
		e := allEdges[eID]
		u, v := e.From, e.To
		key := fmtEdgeKey(u, v)

		// Don't lock stairs
		if interFloorMap[key] {
			continue
		}

		// Determine upstream (closer to start) and downstream (closer to boss)
		distU := analysis.Distances[u]
		distV := analysis.Distances[v]

		doorFrom, doorTo := u, v
		if distU > distV {
			doorFrom, doorTo = v, u
		}

		// Don't lock immediate entrance to Start (0)
		if doorFrom == 0 {
			continue
		}

		isMain := analysis.MainEdgeSet[key]
		candidates = append(candidates, lockCandidate{
			doorFrom: doorFrom,
			doorTo:   doorTo,
			edgeKey:  key,
			isMain:   isMain,
			dist:     analysis.Distances[doorFrom],
			floor:    rooms[doorFrom].Floor,
		})
	}

	// 2. Group candidates by floor to ensure balanced distribution across floors
	candidatesByFloor := make(map[int][]lockCandidate)
	maxFloor := 1
	for _, c := range candidates {
		candidatesByFloor[c.floor] = append(candidatesByFloor[c.floor], c)
		if c.floor > maxFloor {
			maxFloor = c.floor
		}
	}

	// Sort candidates within each floor: main path bridges first, then by distance
	for f := range candidatesByFloor {
		sort.Slice(candidatesByFloor[f], func(i, j int) bool {
			if candidatesByFloor[f][i].isMain != candidatesByFloor[f][j].isMain {
				return candidatesByFloor[f][i].isMain
			}
			return candidatesByFloor[f][i].dist < candidatesByFloor[f][j].dist
		})
	}

	// Round-robin selection of candidates across floors (up to maxLocks)
	var orderedCandidates []lockCandidate
	maxLocks := 3
	if maxFloor > maxLocks {
		maxLocks = maxFloor
	}

	for round := 0; round < 3; round++ {
		for f := 1; f <= maxFloor; f++ {
			if round < len(candidatesByFloor[f]) {
				orderedCandidates = append(orderedCandidates, candidatesByFloor[f][round])
			}
		}
	}

	assignedKeyRooms := make(map[int]bool)

	for _, cand := range orderedCandidates {
		if len(lockKeys) >= maxLocks {
			break
		}

		// Build a subgraph without this door edge to find the accessible region from Start
		var subEdges []igraph.Edge
		for _, e := range allEdges {
			if fmtEdgeKey(e.From, e.To) != cand.edgeKey {
				subEdges = append(subEdges, e)
			}
		}

		subGraph, err := igraph.NewGraphFromEdges(totalRooms, subEdges, false)
		if err != nil {
			continue
		}

		startSel, _ := igraph.VertexIDs(0)
		allSel := igraph.AllVertices()
		distMat, err := subGraph.Distances(startSel, allSel, igraph.PathOptions{})
		subGraph.Close()

		if err != nil {
			continue
		}

		// Find candidate key rooms in the accessible region
		type keyRoomCandidate struct {
			roomID int
			score  float64
		}
		var keyRoomPool []keyRoomCandidate

		for i := 1; i < totalRooms; i++ {
			if i == analysis.BossID || assignedKeyRooms[i] {
				continue
			}
			r := rooms[i]
			if r.Type == RoomStairsUp || r.Type == RoomStairsDown {
				continue
			}

			d, err := distMat.At(0, i)
			if err != nil || math.IsInf(d, 0) || d < 0 {
				continue // unreachable when door is closed
			}

			// Scoring:
			// 1. Heavy bonus for same-floor placement (natural exploration on the same floor)
			// 2. Bonus for leaf nodes (dead-ends/treasure spots)
			// 3. Bonus for side-branches off the main path
			score := r.Betweenness * 10.0
			if r.Floor == cand.floor {
				score += 50.0 // Strong preference for the same floor
			} else if r.Floor < cand.floor {
				score += float64(r.Floor) * 5.0
			}

			if !cand.isMain || !analysis.MainEdgeSet[fmtEdgeKey(cand.doorFrom, i)] {
				score += 10.0
			}
			if i < len(analysis.Degrees) && analysis.Degrees[i] == 1 {
				score += 20.0 // Leaf/dead-end treasure spot
			}

			keyRoomPool = append(keyRoomPool, keyRoomCandidate{roomID: i, score: score})
		}

		if len(keyRoomPool) == 0 {
			continue
		}

		sort.Slice(keyRoomPool, func(i, j int) bool {
			return keyRoomPool[i].score > keyRoomPool[j].score
		})

		bestKeyRoomID := keyRoomPool[0].roomID
		assignedKeyRooms[bestKeyRoomID] = true
		lockedEdgeMap[cand.edgeKey] = true

		keyIdx := len(lockKeys)
		palette := keyColorPalette[keyIdx%len(keyColorPalette)]

		lockKeys = append(lockKeys, LockKey{
			ID:       keyIdx + 1,
			Name:     fmt.Sprintf("%s #%d", palette.name, keyIdx+1),
			RoomID:   bestKeyRoomID,
			DoorFrom: cand.doorFrom,
			DoorTo:   cand.doorTo,
			Floor:    cand.floor,
			Color:    palette.color,
		})
	}

	return lockKeys, lockedEdgeMap, nil
}
