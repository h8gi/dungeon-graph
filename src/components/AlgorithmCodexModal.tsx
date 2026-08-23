import React, { useState, useMemo } from 'react';
import { CODEX_ENTRIES, CodexEntry } from '../data/codex';
import { BookOpen, X, Search, Sparkles, Binary, Gamepad2, Tag } from 'lucide-react';

interface AlgorithmCodexModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialEntryId?: string | null;
}

const CATEGORY_TABS = [
  { id: 'all', label: 'すべて', icon: '📚' },
  { id: 'topology', label: '幾何通路網', icon: '📐' },
  { id: 'layout', label: '部屋配置レイアウト', icon: '⚛️' },
  { id: 'metrics', label: 'グラフ解析指標', icon: '📊' },
  { id: 'puzzle', label: 'ロック＆キーパズル', icon: '🗝️' },
];

export const AlgorithmCodexModal: React.FC<AlgorithmCodexModalProps> = ({
  isOpen,
  onClose,
  initialEntryId,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeEntryId, setActiveEntryId] = useState<string>(initialEntryId || CODEX_ENTRIES[0].id);

  // Sync initialEntryId if changed
  React.useEffect(() => {
    if (initialEntryId) {
      setActiveEntryId(initialEntryId);
      const entry = CODEX_ENTRIES.find((e) => e.id === initialEntryId);
      if (entry) {
        setSelectedCategory(entry.category);
      }
    }
  }, [initialEntryId]);

  const filteredEntries = useMemo(() => {
    return CODEX_ENTRIES.filter((entry) => {
      const matchCategory = selectedCategory === 'all' || entry.category === selectedCategory;
      const matchSearch =
        searchQuery === '' ||
        entry.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        entry.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
        entry.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchCategory && matchSearch;
    });
  }, [selectedCategory, searchQuery]);

  const activeEntry: CodexEntry | undefined = useMemo(() => {
    return CODEX_ENTRIES.find((e) => e.id === activeEntryId) || filteredEntries[0] || CODEX_ENTRIES[0];
  }, [activeEntryId, filteredEntries]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-4xl h-[85vh] flex flex-col rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/80 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <span>ダンジョン生成・グラフ理論 図鑑 (Algorithm Codex)</span>
                <span className="text-[11px] font-normal px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-mono">
                  v2.0
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                幾何グラフ、力学・階層レイアウト、およびゲームデザインにおける数理的活用法
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer"
            title="閉じる (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Tabs */}
        <div className="px-6 py-3 border-b border-slate-800/80 bg-slate-950/40 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar py-0.5">
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedCategory(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  selectedCategory === tab.id
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
                    : 'bg-slate-800/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          <div className="relative min-w-[200px] max-w-xs">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
            <input
              type="text"
              placeholder="キーワード検索..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900/90 text-xs text-slate-200 placeholder-slate-500 outline-none focus:border-indigo-500 transition-colors"
            />
          </div>
        </div>

        {/* Content Body: Left sidebar + Right article */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-12 min-h-0 overflow-hidden">
          {/* Left Entry List (col-span-4) */}
          <div className="md:col-span-4 border-r border-slate-800/80 overflow-y-auto p-3 space-y-1.5 custom-scrollbar bg-slate-950/20">
            {filteredEntries.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">該当する項目が見つかりません</div>
            ) : (
              filteredEntries.map((entry) => {
                const isActive = activeEntry?.id === entry.id;
                return (
                  <button
                    key={entry.id}
                    onClick={() => setActiveEntryId(entry.id)}
                    className={`w-full text-left p-3 rounded-xl transition-all cursor-pointer border ${
                      isActive
                        ? 'bg-indigo-950/40 border-indigo-500/50 shadow-md shadow-indigo-950/50'
                        : 'bg-slate-900/40 border-slate-800/60 hover:bg-slate-800/50 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-base">{entry.icon}</span>
                      <span
                        className={`text-xs font-bold truncate ${
                          isActive ? 'text-indigo-300' : 'text-slate-200'
                        }`}
                      >
                        {entry.title.split('(')[0].trim()}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 truncate mt-1">{entry.subtitle}</div>
                  </button>
                );
              })
            )}
          </div>

          {/* Right Article View (col-span-8) */}
          <div className="md:col-span-8 overflow-y-auto p-6 custom-scrollbar bg-slate-900/30">
            {activeEntry ? (
              <div className="space-y-6">
                {/* Title & Subtitle */}
                <div>
                  <div className="flex items-center gap-3">
                    <span className="text-3xl p-2.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 shadow-inner">
                      {activeEntry.icon}
                    </span>
                    <div>
                      <h3 className="text-lg font-extrabold text-slate-100">{activeEntry.title}</h3>
                      <p className="text-xs text-indigo-400 font-medium mt-0.5">{activeEntry.subtitle}</p>
                    </div>
                  </div>
                </div>

                {/* Summary */}
                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/90 text-xs text-slate-200 leading-relaxed">
                  <div className="flex items-center gap-1.5 font-bold text-amber-400 mb-1.5 text-[11px]">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>概要</span>
                  </div>
                  {activeEntry.summary}
                </div>

                {/* Math Concept */}
                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/90 text-xs text-slate-300 leading-relaxed">
                  <div className="flex items-center gap-1.5 font-bold text-sky-400 mb-1.5 text-[11px]">
                    <Binary className="w-3.5 h-3.5" />
                    <span>グラフ理論・アルゴリズムの数理的仕組み</span>
                  </div>
                  {activeEntry.mathConcept}
                </div>

                {/* Game Application */}
                <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/30 text-xs text-emerald-200/90 leading-relaxed">
                  <div className="flex items-center gap-1.5 font-bold text-emerald-400 mb-1.5 text-[11px]">
                    <Gamepad2 className="w-3.5 h-3.5" />
                    <span>ゲームデザイン・ダンジョン生成での活用</span>
                  </div>
                  {activeEntry.gameApplication}
                </div>

                {/* Tags */}
                <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                  <Tag className="w-3.5 h-3.5 text-slate-500" />
                  <div className="flex flex-wrap gap-1.5">
                    {activeEntry.tags.map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 rounded-md bg-slate-800 text-[10px] text-slate-400 font-mono"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-slate-500 text-xs">項目を選択してください</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
