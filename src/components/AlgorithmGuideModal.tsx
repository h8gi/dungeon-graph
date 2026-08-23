import React, { useState } from 'react';
import { ALGORITHM_GUIDE_SECTIONS } from '../data/codex';
import { X } from 'lucide-react';

interface AlgorithmGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'topology' | 'layout';
}

export const AlgorithmGuideModal: React.FC<AlgorithmGuideModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'topology',
}) => {
  const [activeTab, setActiveTab] = useState<'topology' | 'layout'>(initialTab);

  React.useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab, isOpen]);

  if (!isOpen) return null;

  const currentSection = ALGORITHM_GUIDE_SECTIONS.find((s) => s.id === activeTab) || ALGORITHM_GUIDE_SECTIONS[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl max-h-[85vh] flex flex-col rounded-xl border border-slate-700 bg-slate-900 shadow-2xl overflow-hidden text-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60 shrink-0">
          <div>
            <h2 className="text-base font-bold text-slate-100">
              アルゴリズム解説ガイド
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              通路生成と部屋配置レイアウトの仕組み・特徴
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
            title="閉じる"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs (2 Tabs Only) */}
        <div className="flex border-b border-slate-800 bg-slate-950/30 px-6 pt-2 shrink-0">
          {ALGORITHM_GUIDE_SECTIONS.map((section) => (
            <button
              key={section.id}
              onClick={() => setActiveTab(section.id)}
              className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer mr-4 ${
                activeTab === section.id
                  ? 'border-indigo-400 text-indigo-300'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {section.title}
            </button>
          ))}
        </div>

        {/* Section Description */}
        <div className="px-6 py-3 bg-slate-900/80 border-b border-slate-800/80 text-xs text-slate-300 leading-relaxed shrink-0">
          {currentSection.description}
        </div>

        {/* Content List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar">
          {currentSection.items.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-lg border border-slate-800 bg-slate-950/50 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-100">
                  {item.name}
                </h3>
                <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-medium">
                  {item.badge}
                </span>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                {item.description}
              </p>

              <div className="pt-2 border-t border-slate-800/60 space-y-1.5 text-xs">
                <div>
                  <span className="font-semibold text-slate-400 mr-2">ダンジョンの見た目:</span>
                  <span className="text-slate-300">{item.visualEffect}</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-400 mr-2">おすすめの使い所:</span>
                  <span className="text-slate-300">{item.bestFor}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
