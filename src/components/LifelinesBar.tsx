import { Lock, RefreshCw, Scissors, ShieldCheck } from 'lucide-react';
import { LIFELINE_COST, type LifelineKey, type LifelinesUsed } from '@/lib/rank';

interface Props {
  points: number;
  used: LifelinesUsed;
  disabled: boolean;
  fiftyFiftySupported?: boolean;
  freezeActive?: boolean;
  securedScore?: number | null;
  onUse: (key: LifelineKey) => void;
}

export function LifelinesBar({
  points,
  used,
  disabled,
  fiftyFiftySupported = true,
  freezeActive = false,
  securedScore = null,
  onUse,
}: Props) {
  const canAfford = points >= LIFELINE_COST;

  const items: Array<{
    key: LifelineKey;
    label: string;
    icon: JSX.Element;
    supported: boolean;
    unsupportedHint?: string;
  }> = [
    {
      key: 'fiftyFifty',
      label: 'حذف إجابتين غلط',
      icon: <Scissors className="h-4 w-4" />,
      supported: fiftyFiftySupported,
      unsupportedHint: 'للاختيارات فقط',
    },
    {
      key: 'swap',
      label: 'تغيير السؤال',
      icon: <RefreshCw className="h-4 w-4" />,
      supported: true,
    },
    {
      key: 'freeze',
      label: 'تثبيت النقطة الحالية',
      icon: <ShieldCheck className="h-4 w-4" />,
      supported: true,
    },
  ];

  return (
    <div className="mb-4">
      <div className="grid grid-cols-3 gap-2">
        {items.map((item) => {
          const isUsed = used[item.key];
          const isDisabled = disabled || isUsed || !item.supported || !canAfford;

          return (
            <button
              key={item.key}
              type="button"
              disabled={isDisabled}
              onClick={() => onUse(item.key)}
              className={`group flex flex-col items-center justify-center gap-1 rounded-2xl border px-2 py-2.5 text-center transition-all ${
                isUsed
                  ? 'cursor-not-allowed border-white/10 bg-pitch-950/60 text-white/35'
                  : !item.supported
                    ? 'cursor-not-allowed border-white/10 bg-pitch-950/40 text-white/30'
                    : !canAfford || disabled
                      ? 'cursor-not-allowed border-white/10 bg-pitch-900/50 text-white/40'
                      : 'border-gold-500/40 bg-pitch-900/80 text-white hover:border-gold-400 hover:bg-gold-500/15'
              }`}
            >
              <span
                className={`flex items-center gap-1 text-xs font-extrabold leading-tight sm:text-[13px] ${
                  isUsed ? 'text-white/35' : !isDisabled ? 'text-gold-200' : ''
                }`}
              >
                {isUsed ? <Lock className="h-3.5 w-3.5" /> : item.icon}
                <span>{item.label}</span>
              </span>
              <span
                className={`text-[10px] font-bold tabular-nums ${
                  isUsed
                    ? 'text-white/30'
                    : !item.supported
                      ? 'text-white/30'
                      : canAfford
                        ? 'text-red-300/90'
                        : 'text-red-400/70'
                }`}
              >
                {isUsed
                  ? 'تم الاستخدام'
                  : !item.supported
                    ? item.unsupportedHint
                    : `-${LIFELINE_COST.toLocaleString('ar-EG')} نقطة`}
              </span>
            </button>
          );
        })}
      </div>

      {!canAfford && !disabled && (
        <p className="mt-1.5 text-center text-[11px] font-bold text-white/45">
          تحتاج {LIFELINE_COST.toLocaleString('ar-EG')} نقطة على الأقل في رصيدك لاستخدام وسائل المساعدة (رصيدك: {points.toLocaleString('ar-EG')})
        </p>
      )}

      {(freezeActive || securedScore !== null) && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-xs font-bold">
          {freezeActive && (
            <span className="inline-flex items-center gap-1 rounded-xl border border-sky-400/40 bg-sky-500/15 px-3 py-1 text-sky-200">
              <ShieldCheck className="h-3.5 w-3.5" /> المؤقت موقوف والسلسلة محمية لهذا السؤال
            </span>
          )}
          {securedScore !== null && (
            <span className="inline-flex items-center gap-1 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-emerald-200 tabular-nums">
              نقاط مثبّتة: {securedScore.toLocaleString('ar-EG')}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
