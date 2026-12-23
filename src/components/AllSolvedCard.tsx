import { RotateCcw } from 'lucide-react';

interface AllSolvedCardProps {
  title: string;
  totalQuestions: number;
  resetting: boolean;
  onReset: () => void;
  onExit: () => void;
}

export function AllSolvedCard({
  title,
  totalQuestions,
  resetting,
  onReset,
  onExit,
}: AllSolvedCardProps) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <div className="card-surface anim-pop rounded-3xl p-8 text-center">
        <div
          className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 text-4xl shadow-lg shadow-emerald-500/30 anim-float"
          aria-hidden
        >
          🎉
        </div>
        <h2 className="font-display text-4xl text-gold-300">أحسنت! خلّصت كل الأسئلة</h2>
        <p className="mt-3 text-white/70 leading-relaxed">
          لقد أجبت على جميع أسئلة «{title}» ({totalQuestions.toLocaleString('ar-EG')} سؤال) بدون تكرار.
          نقطك ورانكك محفوظين بالكامل في حسابك!
        </p>

        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={onExit}
            className="rounded-2xl bg-gradient-to-l from-gold-500 to-gold-600 px-8 py-3.5 font-black text-pitch-950 shadow-lg shadow-yellow-500/30 transition hover:scale-[1.03]"
          >
            اختار تحدي تاني
          </button>
          <button
            onClick={onReset}
            disabled={resetting}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/20 px-6 py-3.5 font-bold text-white/80 transition hover:bg-white/10 disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" />
            {resetting ? 'جاري التجهيز...' : 'بدء دورة أسئلة جديدة'}
          </button>
        </div>
      </div>
    </div>
  );
}
