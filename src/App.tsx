import React, { useState, useEffect, useCallback } from 'react';
import { Dungeon, Room, GenerateConfig, ColorMode, ViewMode } from './types/dungeon';
import { generateDungeonApi } from './services/api';
import { Header } from './components/Header';
import { ControlPanel } from './components/ControlPanel';
import { DisplaySettings } from './components/DisplaySettings';
import { Legend } from './components/Legend';
import { RoomInspector } from './components/RoomInspector';
import { StatsBar } from './components/StatsBar';
import { FloorTabs } from './components/FloorTabs';
import { DungeonCanvas2D } from './components/views/DungeonCanvas2D';
import { DungeonView3D } from './components/views/DungeonView3D';
import { AlgorithmCodexModal } from './components/AlgorithmCodexModal';

export const App: React.FC = () => {
  const [dungeon, setDungeon] = useState<Dungeon | null>(null);
  const [currentFloor, setCurrentFloor] = useState<number>(1);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [hoveredRoom, setHoveredRoom] = useState<Room | null>(null);
  const [colorMode, setColorMode] = useState<ColorMode>('role');
  const [viewMode, setViewMode] = useState<ViewMode>('2d');
  const [showMainPath, setShowMainPath] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isCodexOpen, setIsCodexOpen] = useState<boolean>(false);
  const [codexInitialEntryId, setCodexInitialEntryId] = useState<string | null>(null);

  const handleOpenCodex = useCallback((entryId?: string) => {
    setCodexInitialEntryId(entryId || null);
    setIsCodexOpen(true);
  }, []);

  const [config, setConfig] = useState<GenerateConfig>({
    floor_count: 3,
    rooms_per_floor: 12,
    loop_rate: 0.2,
    layout_method: 'fruchterman_reingold',
    topology_method: 'delaunay',
  });

  const handleGenerate = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await generateDungeonApi(config);
      setDungeon(data);
      setCurrentFloor(1);
      setSelectedRoom(null);
      setHoveredRoom(null);
    } catch (err) {
      console.error('Failed to generate dungeon:', err);
      setError(err instanceof Error ? err.message : 'ダンジョン生成に失敗しました');
    } finally {
      setIsLoading(false);
    }
  }, [config]);

  useEffect(() => {
    handleGenerate();
  }, []);

  return (
    <div className="min-h-screen xl:h-screen flex flex-col bg-slate-950 text-slate-100 overflow-x-hidden xl:overflow-hidden">
      {/* 1. Global Header */}
      <Header config={config} onOpenCodex={handleOpenCodex} />

      {error && (
        <div className="mx-4 mt-2 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
          {error}
        </div>
      )}

      {/* 2. Main 3-Column Workspace */}
      <div className="flex-1 grid grid-cols-1 xl:grid-cols-12 gap-4 p-4 min-h-0 overflow-y-auto xl:overflow-hidden">
        {/* Left Column (col-span-3): Generation Settings & Display Options */}
        <aside className="xl:col-span-3 flex flex-col gap-3.5 xl:overflow-y-auto pr-0.5 custom-scrollbar">
          <ControlPanel
            config={config}
            onChangeConfig={setConfig}
            onGenerate={handleGenerate}
            isLoading={isLoading}
            onOpenCodex={handleOpenCodex}
          />

          <DisplaySettings
            colorMode={colorMode}
            onChangeColorMode={setColorMode}
            viewMode={viewMode}
            onChangeViewMode={setViewMode}
            showMainPath={showMainPath}
            onToggleMainPath={setShowMainPath}
            onOpenCodex={handleOpenCodex}
          />
        </aside>

        {/* Center Column (col-span-6): Integrated Viewport (FloorTabs + Canvas + Stats) */}
        <main className="xl:col-span-6 flex flex-col min-h-0">
          {dungeon && (
            <div className="flex-1 flex flex-col rounded-xl border border-slate-800/80 bg-slate-900/60 shadow-lg backdrop-blur-sm overflow-hidden min-h-0">
              {/* Top Bar: Floor Tabs */}
              <div className="px-4 py-2 border-b border-slate-800/80 bg-slate-950/40 shrink-0">
                <FloorTabs
                  dungeon={dungeon}
                  currentFloor={currentFloor}
                  onSelectFloor={setCurrentFloor}
                />
              </div>

              {/* Center Canvas Viewport */}
              <div className="flex-1 min-h-[420px] xl:min-h-0 relative overflow-hidden bg-slate-950 flex items-center justify-center">
                {viewMode === '2d' ? (
                  <DungeonCanvas2D
                    dungeon={dungeon}
                    currentFloor={currentFloor}
                    colorMode={colorMode}
                    showMainPath={showMainPath}
                    selectedRoom={selectedRoom}
                    onSelectRoom={setSelectedRoom}
                    onHoverRoom={setHoveredRoom}
                  />
                ) : (
                  <DungeonView3D
                    dungeon={dungeon}
                    colorMode={colorMode}
                    showMainPath={showMainPath}
                  />
                )}
              </div>

              {/* Bottom Bar: Stats */}
              <div className="px-3 py-2 border-t border-slate-800/80 bg-slate-950/40 shrink-0">
                <StatsBar dungeon={dungeon} />
              </div>
            </div>
          )}
        </main>

        {/* Right Column (col-span-3): Inspector & Legend */}
        <aside className="xl:col-span-3 flex flex-col gap-3.5 xl:overflow-y-auto pl-0.5 custom-scrollbar">
          <RoomInspector room={hoveredRoom || selectedRoom} lockKeys={dungeon?.lock_keys} onOpenCodex={handleOpenCodex} />
          <Legend colorMode={colorMode} />
        </aside>
      </div>

      {/* Educational Algorithm Codex Modal */}
      <AlgorithmCodexModal
        isOpen={isCodexOpen}
        onClose={() => setIsCodexOpen(false)}
        initialEntryId={codexInitialEntryId}
      />
    </div>
  );
};

export default App;
