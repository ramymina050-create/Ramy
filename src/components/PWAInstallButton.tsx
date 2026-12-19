import React from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstalled, canInstall, showIOSGuide, setShowIOSGuide, promptInstall } = usePWAInstall();

  if (isInstalled || !canInstall) return null;

  return (
    <>
      <button
        type="button"
        onClick={promptInstall}
        className="flex h-8 shrink-0 items-center gap-1 rounded-xl border border-emerald-400/60 bg-emerald-600/90 px-2.5 text-[11px] font-black text-white shadow hover:bg-emerald-500 active:scale-95"
        aria-label="تثبيت اللعبة"
      >
        <Download className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">تثبيت اللعبة</span>
      </button>

      {showIOSGuide && (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-emerald-400/50 bg-neutral-950 p-5 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-black text-emerald-400">تثبيت اللعبة على آيفون / آيباد</span>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="rounded-lg bg-neutral-800 p-1 text-neutral-300 hover:bg-neutral-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs leading-relaxed font-bold text-neutral-200">
              اضغط على زر المشاركة <Share className="inline h-3.5 w-3.5 text-sky-400" /> أسفل Safari ثم اختر{' '}
              <span className="text-amber-300">«إضافة إلى الشاشة الرئيسية»</span> ليتم تثبيت اللعبة على جهازك مباشرة.
            </p>
          </div>
        </div>
      )}
    </>
  );
};
