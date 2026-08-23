package dungeon

import (
	"encoding/json"
	"fmt"
	"strings"
)

// ExportGraphML converts a Dungeon into standard GraphML (XML) string.
func ExportGraphML(d *Dungeon) (string, error) {
	var sb strings.Builder

	sb.WriteString("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n")
	sb.WriteString("<graphml xmlns=\"http://graphml.graphdrawing.org/xmlns\"\n")
	sb.WriteString("         xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\"\n")
	sb.WriteString("         xsi:schemaLocation=\"http://graphml.graphdrawing.org/xmlns http://graphml.graphdrawing.org/xmlns/1.0/graphml.xsd\">\n")

	// Keys for Node attributes
	sb.WriteString("  <key id=\"floor\" for=\"node\" attr.name=\"floor\" attr.type=\"int\"/>\n")
	sb.WriteString("  <key id=\"type\" for=\"node\" attr.name=\"type\" attr.type=\"string\"/>\n")
	sb.WriteString("  <key id=\"x\" for=\"node\" attr.name=\"x\" attr.type=\"double\"/>\n")
	sb.WriteString("  <key id=\"y\" for=\"node\" attr.name=\"y\" attr.type=\"double\"/>\n")
	sb.WriteString("  <key id=\"distance\" for=\"node\" attr.name=\"distance\" attr.type=\"int\"/>\n")
	sb.WriteString("  <key id=\"betweenness\" for=\"node\" attr.name=\"betweenness\" attr.type=\"double\"/>\n")
	sb.WriteString("  <key id=\"closeness\" for=\"node\" attr.name=\"closeness\" attr.type=\"double\"/>\n")
	sb.WriteString("  <key id=\"pagerank\" for=\"node\" attr.name=\"pagerank\" attr.type=\"double\"/>\n")
	sb.WriteString("  <key id=\"is_articulation\" for=\"node\" attr.name=\"is_articulation\" attr.type=\"boolean\"/>\n")
	sb.WriteString("  <key id=\"community_id\" for=\"node\" attr.name=\"community_id\" attr.type=\"int\"/>\n")
	sb.WriteString("  <key id=\"biome\" for=\"node\" attr.name=\"biome\" attr.type=\"string\"/>\n")

	// Keys for Edge attributes
	sb.WriteString("  <key id=\"is_main\" for=\"edge\" attr.name=\"is_main\" attr.type=\"boolean\"/>\n")
	sb.WriteString("  <key id=\"is_inter_floor\" for=\"edge\" attr.name=\"is_inter_floor\" attr.type=\"boolean\"/>\n")
	sb.WriteString("  <key id=\"is_one_way\" for=\"edge\" attr.name=\"is_one_way\" attr.type=\"boolean\"/>\n")
	sb.WriteString("  <key id=\"is_locked\" for=\"edge\" attr.name=\"is_locked\" attr.type=\"boolean\"/>\n")
	sb.WriteString("  <key id=\"lock_key_id\" for=\"edge\" attr.name=\"lock_key_id\" attr.type=\"int\"/>\n")
	sb.WriteString("  <key id=\"edge_type\" for=\"edge\" attr.name=\"edge_type\" attr.type=\"string\"/>\n")

	sb.WriteString("  <graph id=\"DungeonGraph\" edgedefault=\"directed\">\n")

	// Nodes
	for _, r := range d.Rooms {
		sb.WriteString(fmt.Sprintf("    <node id=\"n%d\">\n", r.ID))
		sb.WriteString(fmt.Sprintf("      <data key=\"floor\">%d</data>\n", r.Floor))
		sb.WriteString(fmt.Sprintf("      <data key=\"type\">%s</data>\n", r.Type))
		sb.WriteString(fmt.Sprintf("      <data key=\"x\">%.2f</data>\n", r.X))
		sb.WriteString(fmt.Sprintf("      <data key=\"y\">%.2f</data>\n", r.Y))
		sb.WriteString(fmt.Sprintf("      <data key=\"distance\">%d</data>\n", r.Distance))
		sb.WriteString(fmt.Sprintf("      <data key=\"betweenness\">%.4f</data>\n", r.Betweenness))
		sb.WriteString(fmt.Sprintf("      <data key=\"closeness\">%.4f</data>\n", r.Closeness))
		sb.WriteString(fmt.Sprintf("      <data key=\"pagerank\">%.4f</data>\n", r.PageRank))
		sb.WriteString(fmt.Sprintf("      <data key=\"is_articulation\">%t</data>\n", r.IsArticulation))
		sb.WriteString(fmt.Sprintf("      <data key=\"community_id\">%d</data>\n", r.CommunityID))
		sb.WriteString(fmt.Sprintf("      <data key=\"biome\">%s</data>\n", r.Biome))
		sb.WriteString("    </node>\n")
	}

	// Edges
	for i, h := range d.Hallways {
		sb.WriteString(fmt.Sprintf("    <edge id=\"e%d\" source=\"n%d\" target=\"n%d\">\n", i, h.From, h.To))
		sb.WriteString(fmt.Sprintf("      <data key=\"is_main\">%t</data>\n", h.IsMain))
		sb.WriteString(fmt.Sprintf("      <data key=\"is_inter_floor\">%t</data>\n", h.IsInterFloor))
		sb.WriteString(fmt.Sprintf("      <data key=\"is_one_way\">%t</data>\n", h.IsOneWay))
		sb.WriteString(fmt.Sprintf("      <data key=\"is_locked\">%t</data>\n", h.IsLocked))
		sb.WriteString(fmt.Sprintf("      <data key=\"lock_key_id\">%d</data>\n", h.LockKeyID))
		sb.WriteString(fmt.Sprintf("      <data key=\"edge_type\">%s</data>\n", h.Type))
		sb.WriteString("    </edge>\n")
	}


	sb.WriteString("  </graph>\n")
	sb.WriteString("</graphml>\n")

	return sb.String(), nil
}

// TiledMap represents a simplified Tiled Map JSON structure compatible with game engines.
type TiledMap struct {
	Width        int          `json:"width"`
	Height       int          `json:"height"`
	TileWidth    int          `json:"tilewidth"`
	TileHeight   int          `json:"tileheight"`
	Orientation  string       `json:"orientation"`
	RenderOrder  string       `json:"renderorder"`
	Version      string       `json:"version"`
	TiledVersion string       `json:"tiledversion"`
	Layers       []TiledLayer `json:"layers"`
}

type TiledLayer struct {
	ID      int           `json:"id"`
	Name    string        `json:"name"`
	Type    string        `json:"type"` // "tilelayer" or "objectgroup"
	Width   int           `json:"width,omitempty"`
	Height  int           `json:"height,omitempty"`
	Visible bool          `json:"visible"`
	Opacity float64       `json:"opacity"`
	Objects []TiledObject `json:"objects,omitempty"`
}

type TiledObject struct {
	ID         int               `json:"id"`
	Name       string            `json:"name"`
	Type       string            `json:"type"`
	X          float64           `json:"x"`
	Y          float64           `json:"y"`
	Width      float64           `json:"width"`
	Height     float64           `json:"height"`
	Properties []TiledProp       `json:"properties,omitempty"`
}

type TiledProp struct {
	Name  string      `json:"name"`
	Type  string      `json:"type"`
	Value interface{} `json:"value"`
}

// ExportTiledJSON converts a Dungeon into Tiled JSON format.
func ExportTiledJSON(d *Dungeon) ([]byte, error) {
	var objects []TiledObject

	for _, r := range d.Rooms {
		obj := TiledObject{
			ID:     r.ID + 1,
			Name:   fmt.Sprintf("Room_%d", r.ID),
			Type:   string(r.Type),
			X:      r.X,
			Y:      r.Y,
			Width:  32,
			Height: 32,
			Properties: []TiledProp{
				{Name: "floor", Type: "int", Value: r.Floor},
				{Name: "distance", Type: "int", Value: r.Distance},
				{Name: "betweenness", Type: "float", Value: r.Betweenness},
				{Name: "closeness", Type: "float", Value: r.Closeness},
				{Name: "pagerank", Type: "float", Value: r.PageRank},
				{Name: "is_articulation", Type: "bool", Value: r.IsArticulation},
				{Name: "community_id", Type: "int", Value: r.CommunityID},
				{Name: "biome", Type: "string", Value: r.Biome},
			},
		}
		objects = append(objects, obj)
	}




	tiledMap := TiledMap{
		Width:        25,
		Height:       20,
		TileWidth:    32,
		TileHeight:   32,
		Orientation:  "orthogonal",
		RenderOrder:  "right-down",
		Version:      "1.10",
		TiledVersion: "1.10.2",
		Layers: []TiledLayer{
			{
				ID:      1,
				Name:    "Rooms & Objects",
				Type:    "objectgroup",
				Visible: true,
				Opacity: 1.0,
				Objects: objects,
			},
		},
	}

	return json.MarshalIndent(tiledMap, "", "  ")
}
