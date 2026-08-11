package dungeon

import (
	"strings"
	"testing"
)

func TestExporter(t *testing.T) {
	cfg := GenerateConfig{
		FloorCount:    2,
		RoomsPerFloor: 8,
		LoopRate:      0.1,
	}

	d, err := GenerateDungeon(cfg)
	if err != nil {
		t.Fatalf("GenerateDungeon failed: %v", err)
	}

	// 1. Test GraphML Export
	xmlStr, err := ExportGraphML(d)
	if err != nil {
		t.Fatalf("ExportGraphML failed: %v", err)
	}
	if !strings.Contains(xmlStr, "<graphml") || !strings.Contains(xmlStr, "</graphml>") {
		t.Errorf("invalid GraphML XML structure")
	}
	if !strings.Contains(xmlStr, "<node id=\"n0\">") {
		t.Errorf("missing node n0 in GraphML output")
	}

	// 2. Test Tiled JSON Export
	jsonBytes, err := ExportTiledJSON(d)
	if err != nil {
		t.Fatalf("ExportTiledJSON failed: %v", err)
	}
	jsonStr := string(jsonBytes)
	if !strings.Contains(jsonStr, "\"tiledversion\"") || !strings.Contains(jsonStr, "\"objectgroup\"") {
		t.Errorf("invalid Tiled JSON structure")
	}

	t.Logf("GraphML Length: %d bytes, Tiled JSON Length: %d bytes", len(xmlStr), len(jsonBytes))
}
