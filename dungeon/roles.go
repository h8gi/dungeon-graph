package dungeon

// assignRoomRoles applies calculated metrics to rooms and assigns specialized roles
// (Start, Boss, MidBoss, Gate, Shop, Rest, GuardPost, Key, Treasure, Normal)
// based on graph topology, centralities, and generated lock-key pairs. Returns primaryKeyID.
func assignRoomRoles(rooms []Room, analysis *GraphAnalysisResult, lockKeys []LockKey) int {
	totalRooms := len(rooms)

	// 1. Populate rooms with metrics
	for i := 0; i < totalRooms; i++ {
		rooms[i].Distance = analysis.Distances[i]
		rooms[i].Betweenness = analysis.Betweenness[i]
		rooms[i].Closeness = analysis.Closeness[i]
		rooms[i].PageRank = analysis.PageRank[i]
		rooms[i].IsArticulation = analysis.ArticulationPoints[i]
		rooms[i].CommunityID = analysis.CommunityIDs[i]
		rooms[i].Biome = analysis.Biomes[i]
	}

	// 2. Start & Boss
	rooms[0].Type = RoomStart
	rooms[analysis.BossID].Type = RoomBoss

	// 3. MidBoss: Articulation point on main path with highest Betweenness
	midBossID := -1
	bestMidBossScore := -1.0
	for _, id := range analysis.MainPath {
		if id == 0 || id == analysis.BossID || rooms[id].Type == RoomStairsUp || rooms[id].Type == RoomStairsDown {
			continue
		}
		if analysis.ArticulationPoints[id] {
			if rooms[id].Betweenness > bestMidBossScore {
				bestMidBossScore = rooms[id].Betweenness
				midBossID = id
			}
		}
	}
	// Fallback if no articulation point is on the main path
	if midBossID == -1 && len(analysis.MainPath) > 2 {
		for _, id := range analysis.MainPath {
			if id == 0 || id == analysis.BossID || rooms[id].Type == RoomStairsUp || rooms[id].Type == RoomStairsDown {
				continue
			}
			if rooms[id].Betweenness > bestMidBossScore {
				bestMidBossScore = rooms[id].Betweenness
				midBossID = id
			}
		}
	}
	if midBossID != -1 {
		rooms[midBossID].Type = RoomMidBoss
	}

	// 4. Gate: Remaining articulation points that are normal rooms
	for id := range analysis.ArticulationPoints {
		if rooms[id].Type == RoomNormal {
			rooms[id].Type = RoomGate
		}
	}

	// 5. Shop: Normal room with highest Closeness Centrality
	shopID := -1
	maxCloseness := -1.0
	for i := 1; i < totalRooms; i++ {
		if rooms[i].Type != RoomNormal {
			continue
		}
		if rooms[i].Closeness > maxCloseness {
			maxCloseness = rooms[i].Closeness
			shopID = i
		}
	}
	if shopID != -1 {
		rooms[shopID].Type = RoomShop
	}

	// 6. Rest (Safehouse): Normal room with second highest Closeness Centrality
	restID := -1
	secondCloseness := -1.0
	for i := 1; i < totalRooms; i++ {
		if rooms[i].Type != RoomNormal || i == shopID {
			continue
		}
		if rooms[i].Closeness > secondCloseness {
			secondCloseness = rooms[i].Closeness
			restID = i
		}
	}
	if restID != -1 {
		rooms[restID].Type = RoomRest
	}

	// 7. GuardPost: Normal room with highest PageRank
	guardID := -1
	maxPageRank := -1.0
	for i := 1; i < totalRooms; i++ {
		if rooms[i].Type != RoomNormal {
			continue
		}
		if rooms[i].PageRank > maxPageRank {
			maxPageRank = rooms[i].PageRank
			guardID = i
		}
	}
	if guardID != -1 {
		rooms[guardID].Type = RoomGuardPost
	}

	// 8. Lock Keys: Assign RoomKey to all designated key rooms
	primaryKeyID := -1
	for _, lk := range lockKeys {
		if lk.RoomID > 0 && lk.RoomID < totalRooms && lk.RoomID != analysis.BossID {
			rooms[lk.RoomID].Type = RoomKey
			if primaryKeyID == -1 {
				primaryKeyID = lk.RoomID
			}
		}
	}

	// Fallback Key: If no lockKeys were generated, use highest Betweenness normal room
	if primaryKeyID == -1 {
		maxBetweenness := -1.0
		for i := 1; i < totalRooms; i++ {
			if rooms[i].Type != RoomNormal {
				continue
			}
			if rooms[i].Betweenness > maxBetweenness {
				maxBetweenness = rooms[i].Betweenness
				primaryKeyID = i
			}
		}
		if primaryKeyID != -1 {
			rooms[primaryKeyID].Type = RoomKey
		}
	}

	// 9. Treasure: Leaf nodes (Degree == 1) that are normal rooms
	for i := 1; i < totalRooms; i++ {
		if rooms[i].Type != RoomNormal {
			continue
		}
		if i < len(analysis.Degrees) && analysis.Degrees[i] == 1 {
			rooms[i].Type = RoomTreasure
		}
	}

	return primaryKeyID
}
