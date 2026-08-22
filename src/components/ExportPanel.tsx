import React, { useState } from 'react';
import { GenerateConfig } from '../types/dungeon';
import { exportDungeon } from '../services/api';
import { Download, FileCode, Gamepad2 } from 'lucide-react';

interface ExportPanelProps {
  config: GenerateConfig;
}

export const ExportPanel: React.FC<ExportPanelProps> = ({ config }) => {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async (url: string, filename: string) => {
    setIsExporting(true);
    try {
      await exportDungeon(url, filename, config);
    } catch (err) {
      console.error('Export failed:', err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg backdrop-blur-sm">
      <div className="flex items-center gap-2 mb-3 text-slate-100 font-bold text-sm">
        <Download className="w-4 h-4 text-emerald-400" />
        <span>データエクスポート</span>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs">
        <button
          onClick={() => handleExport('/api/export/graphml', 'dungeon.graphml')}
          disabled={isExporting}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-slate-200 py-2 px-3 transition-colors cursor-pointer disabled:opacity-50"
        >
          <FileCode className="w-3.5 h-3.5 text-sky-400" />
          <span>GraphML</span>
        </button>

        <button
          onClick={() => handleExport('/api/export/tiled', 'dungeon.tmx.json')}
          disabled={isExporting}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-slate-200 py-2 px-3 transition-colors cursor-pointer disabled:opacity-50"
        >
          <Gamepad2 className="w-3.5 h-3.5 text-emerald-400" />
          <span>Tiled JSON</span>
        </button>
      </div>
    </div>
  );
};
