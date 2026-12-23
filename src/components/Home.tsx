import { useState } from 'react';
import {
  CheckCircle2,
  HelpCircle,
  KeyRound,
  Play,
  PlusCircle,
  Scale,
  Shirt,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { famousPlayers } from '@/data/players';
import { boolQuestions, careerQuestions, numbersQuestions } from '@/data/questions';
import { PWAInstallButton } from '@/components/PWAInstallButton';
import {
  GUESS_WIN_POINTS,
  POINTS_PER_CORRECT,
  RANKS,
  type GameKey,
  type QuizGameKey,
  type SolvedMap,
} from '@/lib/rank';

interface Props {
  points: number;
  bestScores: Record<GameKey, number>;
  solved: SolvedMap;
  onPlay: (game: GameKey) => void;
  onCreateRoom: () => void;
  onJoinRoom: () => void;
}

const games: Array<{
  id: GameKey;
  title: string;
  desc: string;
  icon: JSX.Element;
  tag: string;
  level: string;
  total?: number;
}> = [
  {
    id: 'career',
    title: 'خمن اللاعب من مسيرته',
    desc: 'الأندية بتظهر بالترتيب.. تقدر تعرف اللاعب من محطاته الغريبة؟ ٢٠ ثانية لكل سؤال.',
    icon: <Shirt className="h-8 w-8" />,
    tag: '٢٠ ثانية / سؤال',
    level: 'صعب جداً',
    total: careerQuestions.length,
  },
  {
    id: 'bool',
    title: 'أسرار الكورة: صح أم خطأ',
    desc: 'قوانين تحكيم غريبة، أرقام قياسية غير متوقعة في المونديال والأبطال والدوري المصري. ١٢ ثانية!',
    icon: <Scale className="h-8 w-8" />,
    tag: '١٢ ثانية / سؤال',
    level: 'صعب',
    total: boolQuestions.length,
  },
  {
    id: 'numbers',
    title: 'تحدي الأرقام والبطولات',
    desc: 'هداف كأس العالم 2006؟ الكرة الذهبية 2003؟ تفاصيل نهائيات حسمت كل حاجة. جرّب نفسك!',
    icon: <Trophy className="h-8 w-8" />,
    tag: '١٢ ثانية / سؤال',
    level: 'صعب',
    total: numbersQuestions.length,
  },
  {
    id: 'guess',
    title: 'تخمين لاعب الخصم',
    desc: `قاعدة بيانات ${famousPlayers.length.toLocaleString('ar-EG')} لاعب مشهور! اسأل أسئلة «نعم / لا» ضد الكمبيوتر أو لاعب تاني على نفس الجهاز. الفائز +${GUESS_WIN_POINTS.toLocaleString('ar-EG')} نقطة!`,
    icon: <HelpCircle className="h-8 w-8" />,
    tag: `+${GUESS_WIN_POINTS.toLocaleString('ar-EG')} نقطة للفوز`,
    level: 'استنتاج وذكاء',
  },
];

export function Home({
  points,
  bestScores,
  solved,
  onPlay,
  onCreateRoom,
  onJoinRoom,
}: Props) {
  const [leaving, setLeaving] = useState<string | null>(null);

  const handlePlay = (id: GameKey) => {
    setLeaving(id);
    setTimeout(() => onPlay(id), 220);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16">
      {/* Hero */}
      <header className="pt-10 text-center anim-fade-up">
        <div
          className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-pitch-500 to-pitch-700 border border-gold-500/40 shadow-2xl shadow-pitch-500/30 anim-float text-4xl"
          aria-hidden
        >
          ⚽
        </div>
        <h1 className="font-display text-5xl sm:text-6xl leading-tight">
          <span className="gold-text">Kora Break</span>
        </h1>
        <p className="mt-2 text-white/60 text-lg">كورة بريك - تحديات كورة لمحترفيها بس</p>
        <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-gold-500/30 bg-gold-500/10 px-4 py-1.5 text-sm text-gold-300">
          <Zap className="h-4 w-4" /> كل إجابة صحيحة = {POINTS_PER_CORRECT.toLocaleString('ar-EG')} نقط ثابتة
        </p>
        <div className="mt-4 flex justify-center">
          <PWAInstallButton />
        </div>
      </header>

      {/* Online 1v1 Rooms Bar */}
      <section className="mt-8 anim-fade-up">
        <div className="card-surface flex flex-col items-center justify-between gap-4 rounded-3xl border border-gold-500/35 p-5 sm:flex-row">
          <div className="flex items-center gap-3.5 text-right">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-500 to-gold-600 text-pitch-950 shadow-lg shadow-yellow-500/25">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white">تحدى صاحبك أونلاين (١ ضد ١)</h2>
              <p className="text-xs text-white/60">
                العب من موبايلين مختلفين في نفس اللحظة في أي وضع — والفائز +{GUESS_WIN_POINTS.toLocaleString('ar-EG')} نقطة
              </p>
            </div>
          </div>
          <div className="flex w-full gap-2.5 sm:w-auto">
            <button
              onClick={onCreateRoom}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-gold-500 to-gold-600 px-5 py-3 text-sm font-black text-pitch-950 shadow-lg shadow-yellow-500/25 transition hover:brightness-110 sm:flex-initial"
            >
              <PlusCircle className="h-4 w-4" /> إنشاء غرفة
            </button>
            <button
              onClick={onJoinRoom}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border border-gold-400/45 bg-gold-500/10 px-5 py-3 text-sm font-black text-gold-200 transition hover:bg-gold-500/20 sm:flex-initial"
            >
              <KeyRound className="h-4 w-4" /> انضمام لغرفة
            </button>
          </div>
        </div>
      </section>

      {/* Games */}
      <section className="mt-10">
        <h2 className="mb-5 text-center font-display text-3xl text-white/90 anim-fade-up">
          اختار تحديك
        </h2>
        <div className="grid gap-5 md:grid-cols-2">
          {games.map((g, i) => {
            const isQuiz = g.id !== 'guess';
            const total = g.total ?? 1;
            const solvedCount = isQuiz ? solved[g.id as QuizGameKey].length : 0;
            const completed = isQuiz && solvedCount >= total;
            const progressPct = isQuiz ? Math.min(100, Math.round((solvedCount / total) * 100)) : 0;
            const guessWins = Math.floor((bestScores.guess ?? 0) / GUESS_WIN_POINTS);

            return (
              <button
                key={g.id}
                onClick={() => handlePlay(g.id)}
                className={`card-surface group relative overflow-hidden rounded-3xl p-6 text-right transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl hover:shadow-gold-500/10 anim-fade-up delay-${Math.min(i + 1, 3)} ${leaving === g.id ? 'scale-95 opacity-60' : ''}`}
              >
                <div className="absolute -left-6 -top-6 h-28 w-28 rounded-full bg-gold-500/10 blur-2xl transition group-hover:bg-gold-400/25" />
                <div className="flex items-start justify-between">
                  <div
                    className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-500 to-gold-600 text-pitch-950 shadow-lg shadow-yellow-500/25 transition group-hover:scale-110"
                    aria-hidden
                  >
                    {g.icon}
                  </div>
                  <span className="rounded-full border border-white/15 bg-pitch-900/70 px-3 py-1 text-xs text-white/60">
                    {g.tag}
                  </span>
                </div>
                <h3 className="mt-4 text-xl font-extrabold text-white">{g.title}</h3>
                <p className="mt-2 min-h-[56px] text-sm leading-relaxed text-white/55">{g.desc}</p>

                {/* Solved progress (quiz) or match stats (guess) */}
                {isQuiz ? (
                  <div className="mt-3">
                    <div className="mb-1 flex items-center justify-between text-xs tabular-nums">
                      {completed ? (
                        <span className="inline-flex items-center gap-1 font-bold text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5" /> مكتمل ({total.toLocaleString('ar-EG')}/{total.toLocaleString('ar-EG')})
                        </span>
                      ) : (
                        <span className="text-white/60">
                          حلّيت {solvedCount.toLocaleString('ar-EG')} من {total.toLocaleString('ar-EG')}
                        </span>
                      )}
                      <span className="text-white/40">{progressPct.toLocaleString('ar-EG')}%</span>
                    </div>
                    <div className="timer-track h-1.5 w-full overflow-hidden rounded-full">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${completed ? 'bg-emerald-400' : 'bg-gradient-to-l from-gold-400 to-gold-600'}`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs tabular-nums">
                    <span className="rounded-lg border border-gold-500/25 bg-gold-500/10 px-2.5 py-1 font-bold text-gold-200">
                      ضد الكمبيوتر أو لاعبين
                    </span>
                    <span className="rounded-lg border border-white/10 bg-pitch-900/70 px-2.5 py-1 text-white/70">
                      {famousPlayers.length.toLocaleString('ar-EG')} لاعب • ٦ بيانات
                    </span>
                  </div>
                )}

                <div className="mt-3 flex items-center justify-between">
                  <span className="text-xs font-bold text-red-300/90">مستوى: {g.level}</span>
                  {isQuiz && bestScores[g.id] > 0 && (
                    <span className="text-xs text-gold-300/90 tabular-nums">
                      أفضل جولة: {bestScores[g.id].toLocaleString('ar-EG')}
                    </span>
                  )}
                  {!isQuiz && guessWins > 0 && (
                    <span className="text-xs text-gold-300/90 tabular-nums">
                      انتصاراتك: {guessWins.toLocaleString('ar-EG')} (+{bestScores.guess.toLocaleString('ar-EG')} نقطة)
                    </span>
                  )}
                </div>
                <span className="mt-4 flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-gold-500 to-gold-600 py-3 font-black text-pitch-950 transition group-hover:brightness-110">
                  <Play className="h-5 w-5 fill-current" /> {completed ? 'استعراض التحدي' : 'ابدأ اللعب'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Ranks ladder */}
      <section className="mt-12 anim-fade-up">
        <h2 className="mb-5 text-center font-display text-3xl text-white/90">سلّم الرانكات</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {RANKS.map((r) => {
            const active = points >= r.min && points <= r.max;
            const range =
              r.max === Infinity
                ? `+${(r.min - 1).toLocaleString('en-US')}`
                : `${r.min.toLocaleString('en-US')} - ${r.max.toLocaleString('en-US')}`;
            return (
              <div
                key={r.key}
                className={`rounded-2xl border p-4 text-center transition-all duration-300 ${
                  active
                    ? 'border-gold-500/70 bg-gold-500/10 shadow-lg shadow-gold-500/20 scale-[1.03]'
                    : 'border-white/10 bg-pitch-900/60 opacity-60'
                }`}
              >
                <div className="text-3xl" aria-hidden>
                  {r.icon}
                </div>
                <div className="mt-2 font-extrabold text-white">{r.shortName}</div>
                <div className="text-xs text-white/50 tabular-nums">{range} نقطة</div>
                {active && <div className="mt-1 text-[11px] font-bold text-gold-300">مكانك الحالي</div>}
              </div>
            );
          })}
        </div>
      </section>

      <footer className="mt-14 text-center text-sm text-white/35">
        Kora Break ⚽ اسمك ونقطك والرانك والأسئلة المحلولة محفوظة تلقائيًا في حسابك
      </footer>
    </div>
  );
}
