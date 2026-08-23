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

//go:embed dist/*
var distFS embed.FS

func main() {
	mux := http.NewServeMux()

	// 1. Static Files (HTML/CSS/JS from Vite build embedded)
	sub, err := fs.Sub(distFS, "dist")
	if err != nil {
		log.Fatalf("failed to create sub filesystem: %v", err)
	}
	fileServer := http.FileServer(http.FS(sub))
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-cache, no-store, must-revalidate")
		fileServer.ServeHTTP(w, r)
	})

	// 2. Dungeon APIs
	mux.HandleFunc("/api/generate", handleGenerate)
	mux.HandleFunc("/api/export/graphml", handleExportGraphML)
	mux.HandleFunc("/api/export/tiled", handleExportTiled)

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

func handleExportGraphML(w http.ResponseWriter, r *http.Request) {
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
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	xmlStr, err := dungeon.ExportGraphML(d)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/xml")
	w.Header().Set("Content-Disposition", "attachment; filename=\"dungeon.graphml\"")
	w.Write([]byte(xmlStr))
}

func handleExportTiled(w http.ResponseWriter, r *http.Request) {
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
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	jsonBytes, err := dungeon.ExportTiledJSON(d)
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Content-Disposition", "attachment; filename=\"dungeon.tmx.json\"")
	w.Write(jsonBytes)
}
