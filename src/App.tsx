import React, { useState, useEffect, useCallback } from 'react';
import { Dungeon, Room, GenerateConfig, ColorMode, ViewMode } from './types/dungeon';
import { generateDungeonApi } from './services/api';
import { Header } from './components/Header';
import { ControlPanel } from './components/ControlPanel';
import { ExportPanel } from './components/ExportPanel';
import { DisplaySettings } from './components/DisplaySettings';
import { Legend } from './components/Legend';
import { RoomInspector } from './components/RoomInspector';
import { StatsBar } from './components/StatsBar';
import { FloorTabs } from './components/FloorTabs';
import { DungeonCanvas2D } from './components/views/DungeonCanvas2D';
import { DungeonView3D } from './components/views/DungeonView3D';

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

  const [config, setConfig] = useState<GenerateConfig>({
    floor_count: 3,
    rooms_per_floor: 12,
    loop_rate: 0.2,
    layout_method: 'fruchterman_reingold',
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
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <Header />

        {error && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Sidebar (Controls) */}
          <aside className="lg:col-span-4 space-y-4">
            <ControlPanel
              config={config}
              onChangeConfig={setConfig}
              onGenerate={handleGenerate}
              isLoading={isLoading}
            />

            <DisplaySettings
              colorMode={colorMode}
              onChangeColorMode={setColorMode}
              viewMode={viewMode}
              onChangeViewMode={setViewMode}
              showMainPath={showMainPath}
              onToggleMainPath={setShowMainPath}
            />

            <ExportPanel config={config} />

            <Legend />

            <RoomInspector room={hoveredRoom || selectedRoom} />
          </aside>

          {/* Right Main Area (Visualizer & Stats) */}
          <main className="lg:col-span-8 space-y-4">
            {dungeon && (
              <>
                <div className="flex items-center justify-between">
                  <FloorTabs
                    dungeon={dungeon}
                    currentFloor={currentFloor}
                    onSelectFloor={setCurrentFloor}
                  />
                </div>

                {viewMode === '2d' ? (
                  <DungeonCanvas2D
                    dungeon={dungeon}
                    currentFloor={currentFloor}
                    colorMode={colorMode}
                    showMainPath={showMainPath}
                    selectedRoom={selectedRoom}
                    onSelectRoom={setSelectedRoom}
                    onHoverRoom={setHoveredRoom}
                    onFloorChange={setCurrentFloor}
                  />
                ) : (
                  <DungeonView3D
                    dungeon={dungeon}
                    colorMode={colorMode}
                    showMainPath={showMainPath}
                  />
                )}

                <StatsBar dungeon={dungeon} />
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};

export default App;
