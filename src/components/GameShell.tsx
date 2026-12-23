import { Flame, Share2, Timer } from 'lucide-react';
import { Confetti } from '@/components/Confetti';
import { RankBadge } from '@/components/RankBadge';
import { STREAK_BONUS_POINTS, STREAK_BONUS_THRESHOLD } from '@/lib/rank';
import type { QuizStatus } from '@/lib/useQuizEngine';

interface GameShellProps {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  index: number;
  total: number;
  timeLeft: number;
  secondsPerQuestion: number;
  score: number;
  streak: number;
  status: QuizStatus;
  lastGain: number;
  answered: null | 'correct' | 'wrong' | 'timeout';
  correctCount: number;
  points: number;
  timerPaused?: boolean;
  streakBonusJustHit?: boolean;
  onRestart: () => void;
  onExit: () => void;
  onNext: () => void;
  children: React.ReactNode;
}

export function GameShell({
  title, subtitle, icon, index, total, timeLeft, secondsPerQuestion,
  score, streak, status, lastGain, answered, correctCount, points,
  timerPaused = false, streakBonusJustHit = false,
  onRestart, onExit, onNext, children,
}: GameShellProps) {
  const timePct = (timeLeft / secondsPerQuestion) * 100;
  const danger = !timerPaused && timeLeft <= Math.max(3, Math.round(secondsPerQuestion * 0.25));

  if (status === 'finished') {
    const pct = Math.round((correctCount / total) * 100);
    const verdict =
      pct >= 80 ? { t: 'أداء أسطوري!', c: 'text-gold-300' }
      : pct >= 60 ? { t: 'مستوى محترف', c: 'text-emerald-300' }
      : pct >= 40 ? { t: 'لاعب واعد', c: 'text-sky-300' }
      : { t: 'محتاج تدريب أكثر', c: 'text-red-300' };

    const waText = encodeURIComponent(
      `⚽ Kora Break | كورة بريك\n🎮 ${title}\n✅ النتيجة: ${correctCount}/${total} (${pct}%)\n🎯 النقاط المكتسبة: ${score}\nالعب أنت كمان وارفع رانكك!`
    );

    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <Confetti show={pct >= 60} />
        <div className="card-surface anim-pop rounded-3xl p-8 text-center">
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-gold-500 to-gold-600 text-4xl shadow-lg shadow-yellow-500/30 anim-float" aria-hidden>
            🏆
          </div>
          <h2 className={`font-display text-4xl ${verdict.c}`}>{verdict.t}</h2>
          <p className="mt-2 text-white/60">{subtitle}</p>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl bg-pitch-900/70 border border-white/10 p-4">
              <div className="text-3xl font-black gold-text tabular-nums">{score}</div>
              <div className="text-xs text-white/50 mt-1">نقطة مكتسبة</div>
            </div>
            <div className="rounded-2xl bg-pitch-900/70 border border-white/10 p-4">
              <div className="text-3xl font-black text-emerald-300 tabular-nums">{correctCount}/{total}</div>
              <div className="text-xs text-white/50 mt-1">إجابات صحيحة</div>
            </div>
            <div className="rounded-2xl bg-pitch-900/70 border border-white/10 p-4 flex flex-col items-center justify-center">
              <RankBadge points={points} size="sm" />
              <div className="text-xs text-white/50 mt-1.5">رانكك الحالي</div>
            </div>
          </div>

          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href={`https://wa.me/?text=${waText}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-green-600 to-green-500 px-6 py-3.5 font-bold text-white shadow-lg shadow-green-600/30 transition hover:scale-[1.03] hover:shadow-green-500/50"
            >
              <Share2 className="h-5 w-5" /> شارك نتيجتك على واتساب
            </a>
            <button
              onClick={onRestart}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-gold-500 to-gold-600 px-6 py-3.5 font-bold text-pitch-950 shadow-lg shadow-yellow-500/30 transition hover:scale-[1.03]"
            >
              العب مرة أخرى
            </button>
            <button
              onClick={onExit}
              className="rounded-2xl border border-white/20 px-6 py-3.5 font-bold text-white/80 transition hover:bg-white/10"
            >
              الرئيسية
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="flex items-center justify-between gap-3 anim-fade-in">
        <button onClick={onExit} className="rounded-xl border border-white/15 px-4 py-2 text-sm text-white/70 transition hover:bg-white/10">
          خروج
        </button>
        <div className="flex items-center gap-3 text-sm">
          <span
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 font-bold tabular-nums ${
              timerPaused
                ? 'border-sky-400/50 bg-sky-500/20 text-sky-200'
                : 'border-white/10 bg-pitch-800/80 text-gold-300'
            }`}
          >
            <Timer className="h-4 w-4" /> {timerPaused ? `${timeLeft} ⏸` : timeLeft}
          </span>
          <span className="relative rounded-xl bg-pitch-800/80 border border-white/10 px-3 py-2 font-bold text-emerald-300 tabular-nums">
            {score}
            {answered === 'correct' && (
              <span className="anim-score-fly absolute -top-1 left-1/2 -translate-x-1/2 whitespace-nowrap text-sm font-black text-gold-300">
                +{lastGain}
              </span>
            )}
          </span>
          <span
            className={`flex items-center gap-1 rounded-xl border px-3 py-2 font-bold tabular-nums transition-all ${
              streak >= STREAK_BONUS_THRESHOLD
                ? 'border-gold-400 bg-gold-500/20 text-gold-200 shadow-md shadow-gold-500/20 anim-pop'
                : streak > 0
                  ? 'border-orange-400/50 bg-orange-500/20 text-orange-300'
                  : 'border-white/10 bg-pitch-800/80 text-white/50'
            }`}
            title={`جاوب ${STREAK_BONUS_THRESHOLD} أسئلة صح ورا بعض لتحصل على +${STREAK_BONUS_POINTS} نقطة`}
          >
            <Flame className="h-4 w-4" />
            <span>{streak.toLocaleString('ar-EG')}</span>
            <span className="text-[11px] opacity-70">/{STREAK_BONUS_THRESHOLD.toLocaleString('ar-EG')}</span>
          </span>
        </div>
      </div>

      {/* Encouraging streak bonus banner */}
      {streakBonusJustHit && (
        <div className="mt-4 anim-pop rounded-2xl border border-gold-400/70 bg-gradient-to-l from-amber-500/25 via-gold-500/20 to-emerald-500/20 px-4 py-3 text-center shadow-lg shadow-gold-500/20">
          <p className="text-base font-black text-gold-200">
            🔥 عاش يا بطل! {streak.toLocaleString('ar-EG')} إجابات صح ورا بعض من غير ولا غلطة!
          </p>
          <p className="mt-0.5 text-xs font-bold text-emerald-200">
            كسبت مكافأة +{STREAK_BONUS_POINTS.toLocaleString('ar-EG')} نقطة إضافية أُضيفت لرصيدك ورانكك!
          </p>
        </div>
      )}

      <div className="mt-6 flex items-center gap-3 anim-fade-up">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-500 to-gold-600 text-pitch-950 shadow-lg shadow-yellow-500/25" aria-hidden>
          {icon}
        </div>
        <div className="min-w-0">
          <h2 className="truncate text-xl font-extrabold text-white">{title}</h2>
          <p className="truncate text-sm text-white/50">{subtitle}</p>
        </div>
      </div>

      <div className="mt-4 timer-track h-2.5 w-full overflow-hidden rounded-full anim-fade-up delay-1">
        <div
          className={`h-full rounded-full transition-all duration-1000 ease-linear ${
            timerPaused
              ? 'bg-sky-400'
              : danger
                ? 'bg-red-500'
                : 'bg-gradient-to-l from-gold-400 to-gold-600'
          }`}
          style={{ width: `${timePct}%` }}
        />
      </div>

      <p className="mt-3 text-center text-xs text-white/40 tabular-nums">
        السؤال {index + 1} من {total}
      </p>

      <div className="mt-4" key={index}>
        {children}
      </div>

      {answered !== null && (
        <div className="mt-6 text-center anim-fade-in">
          <button
            onClick={onNext}
            className="anim-glow inline-flex items-center gap-2 rounded-2xl bg-gradient-to-l from-gold-500 to-gold-600 px-10 py-3.5 text-lg font-black text-pitch-950 shadow-lg transition hover:scale-[1.03]"
          >
            {index + 1 >= total ? 'عرض النتيجة' : 'التالي ⬅'}
          </button>
        </div>
      )}
    </div>
  );
}
