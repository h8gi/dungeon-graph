import React, { useState } from 'react';
import { HelpCircle, ExternalLink } from 'lucide-react';
import { CODEX_ENTRIES } from '../data/codex';

interface HelpTooltipProps {
  entryId: string;
  onOpenCodex?: (entryId: string) => void;
  className?: string;
}

export const HelpTooltip: React.FC<HelpTooltipProps> = ({ entryId, onOpenCodex, className = '' }) => {
  const [isVisible, setIsVisible] = useState(false);
  const entry = CODEX_ENTRIES.find((e) => e.id === entryId);

  if (!entry) return null;

  return (
    <div className={`relative inline-flex items-center ${className}`}>
      <button
        type="button"
        onMouseEnter={() => setIsVisible(true)}
        onMouseLeave={() => setIsVisible(false)}
        onClick={(e) => {
          e.stopPropagation();
          onOpenCodex?.(entryId);
        }}
        className="text-slate-400 hover:text-indigo-400 p-0.5 rounded transition-colors cursor-pointer"
        title="解説を見る"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>

      {isVisible && (
        <div
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-50 w-64 p-3 rounded-xl border border-slate-700 bg-slate-900/95 text-xs text-slate-100 shadow-2xl backdrop-blur-md pointer-events-auto transition-all animate-in fade-in zoom-in-95 duration-150"
          onMouseEnter={() => setIsVisible(true)}
          onMouseLeave={() => setIsVisible(false)}
        >
          <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-800">
            <div className="font-bold text-slate-200 flex items-center gap-1.5">
              <span>{entry.icon}</span>
              <span className="truncate">{entry.title.split('(')[0].trim()}</span>
            </div>
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-mono">
              {entry.category}
            </span>
          </div>
          <div className="text-[11px] text-slate-300 leading-relaxed line-clamp-3">
            {entry.summary}
          </div>
          {onOpenCodex && (
            <button
              type="button"
              onClick={() => onOpenCodex(entryId)}
              className="mt-2 w-full pt-1.5 border-t border-slate-800/80 flex items-center justify-center gap-1 text-[10px] text-indigo-400 hover:text-indigo-300 font-bold transition-colors cursor-pointer"
            >
              <span>図鑑で詳しく学ぶ</span>
              <ExternalLink className="w-2.5 h-2.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
