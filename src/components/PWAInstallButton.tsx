import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '@/lib/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex items-center gap-2 rounded-2xl border border-gold-400/50 bg-gold-500/15 px-5 py-2.5 text-sm font-black text-gold-200 shadow-lg shadow-gold-500/10 transition hover:scale-[1.03] hover:bg-gold-500/25"
      >
        <Download className="h-4 w-4" />
        تثبيت التطبيق على الموبايل
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-2 rounded-2xl border border-gold-400/40 bg-gold-500/10 px-4 py-2 text-xs font-bold text-gold-200 transition hover:bg-gold-500/20"
        >
          <Download className="h-4 w-4" />
          تثبيت على آيفون
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
            <div className="card-surface w-full max-w-sm rounded-3xl border border-gold-500/35 p-6 text-right shadow-2xl">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-black text-gold-300">تثبيت Kora Break على آيفون</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="إغلاق"
                  className="rounded-xl p-1.5 text-white/60 transition hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-white/80">
                <li className="flex items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gold-500/20 text-xs font-black text-gold-300">
                    ١
                  </span>
                  <span>
                    اضغط على زر المشاركة <Share className="inline h-4 w-4 text-gold-300" /> في شريط Safari بالأسفل.
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gold-500/20 text-xs font-black text-gold-300">
                    ٢
                  </span>
                  <span>
                    اختر <strong className="text-white">Add to Home Screen</strong> (إضافة إلى الشاشة الرئيسية).
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-2xl bg-gradient-to-l from-gold-500 to-gold-600 py-2.5 text-sm font-black text-pitch-950 transition hover:brightness-110"
              >
                تمام
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
