package main

import (
	"embed"
	"encoding/json"
	"fmt"
	"io/fs"
	"log"
	"net/http"

	"dungeon-graph/dungeon"
)

//go:embed static/*
var staticFS embed.FS

func main() {
	mux := http.NewServeMux()

	// 1. Static Files (HTML/CSS/JS embedded)
	sub, err := fs.Sub(staticFS, "static")
	if err != nil {
		log.Fatalf("failed to create sub filesystem: %v", err)
	}
	mux.Handle("/", http.FileServer(http.FS(sub)))

	// 2. Dungeon Generation API
	mux.HandleFunc("/api/generate", handleGenerate)

	port := "8080"
	fmt.Printf("🏰 Graph Dungeon Server running on http://localhost:%s\n", port)
	fmt.Println("👉 Open your browser to test the interactive Dungeon Generator!")

	if err := http.ListenAndServe(":"+port, mux); err != nil {
		log.Fatalf("server failed: %v", err)
	}
}

func handleGenerate(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method Not Allowed", http.StatusMethodNotAllowed)
		return
	}

	var cfg dungeon.GenerateConfig
	if err := json.NewDecoder(r.Body).Decode(&cfg); err != nil {
		http.Error(w, "Invalid JSON payload", http.StatusBadRequest)
		return
	}

	d, err := dungeon.GenerateDungeon(cfg)
	if err != nil {
		log.Printf("dungeon generation error: %v", err)
		http.Error(w, fmt.Sprintf("Failed to generate dungeon: %v", err), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(d)
}
