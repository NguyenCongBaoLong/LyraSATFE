import React from 'react';
import { Strikethrough, Undo2 } from 'lucide-react';
import RichContent from './RichContent';

/**
 * Một đáp án trắc nghiệm khi làm bài, kèm nút loại trừ đáp án (giống Option Eliminator của Bluebook).
 * - Đáp án bị loại: mờ, có đường gạch ngang và không chọn được; phải bấm nút hoàn tác mới chọn lại được.
 * - Nút loại trừ là button riêng nên bấm vào không bị tính là chọn đáp án.
 */
export default function AnswerOption({ optionKey, text, isSelected, isEliminated, onSelect, onToggleEliminate }) {
    const handleSelect = () => {
        if (isEliminated) return;
        onSelect(optionKey);
    };

    return (
        <div className="flex items-center gap-2">
            {/* biome-ignore lint/a11y/useSemanticElements: option row keeps rich math/text selectable and contains block content */}
            <div
                role="button"
                tabIndex={isEliminated ? -1 : 0}
                aria-disabled={isEliminated}
                aria-pressed={isSelected}
                onClick={handleSelect}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelect();
                    }
                }}
                className={`relative flex-1 min-w-0 flex items-center gap-3.5 p-3.5 md:p-4 rounded-2xl border transition ${
                    isEliminated
                        ? 'border-slate-200 bg-slate-50 cursor-not-allowed'
                        : isSelected
                            ? 'border-pink-500 bg-pink-50/50 shadow-xs ring-1 ring-pink-500 cursor-pointer'
                            : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50/60 cursor-pointer'
                }`}
            >
                <div className={`w-7 h-7 rounded-full border flex items-center justify-center font-bold text-xs transition flex-shrink-0 ${
                    isEliminated
                        ? 'border-slate-300 text-slate-400 bg-slate-100 opacity-60'
                        : isSelected
                            ? 'bg-pink-500 text-white border-pink-500 shadow-xs'
                            : 'border-slate-300 text-slate-600 bg-slate-50'
                }`}>
                    {optionKey}
                </div>
                <RichContent
                    content={text}
                    className={`option-rich flex-1 min-w-0 overflow-x-auto text-sm font-medium select-text ${
                        isEliminated ? 'text-slate-400 line-through opacity-60 cursor-not-allowed' : 'text-slate-800 cursor-text'
                    }`}
                />
                {/* Đường gạch ngang vẽ đè lên để gạch được cả công thức toán (KaTeX) và ảnh */}
                {isEliminated && (
                    <span
                        aria-hidden="true"
                        className="pointer-events-none absolute left-3 right-3 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-slate-400/80"
                    />
                )}
            </div>

            <button
                type="button"
                onClick={(e) => {
                    e.stopPropagation();
                    onToggleEliminate(optionKey);
                }}
                aria-label={isEliminated ? `Bỏ loại đáp án ${optionKey}` : `Loại đáp án ${optionKey}`}
                title={isEliminated ? `Bỏ loại đáp án ${optionKey}` : `Loại đáp án ${optionKey}`}
                className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center transition cursor-pointer ${
                    isEliminated
                        ? 'text-pink-600 hover:bg-pink-50'
                        : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                }`}
            >
                {isEliminated ? <Undo2 size={18} /> : <Strikethrough size={18} />}
            </button>
        </div>
    );
}
