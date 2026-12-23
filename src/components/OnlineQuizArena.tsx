import { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, Check, Flame, X } from 'lucide-react';
import {
  boolQuestions,
  careerQuestions,
  numbersQuestions,
  shuffle,
  type BoolQuestion,
  type CareerQuestion,
  type NumbersQuestion,
} from '@/data/questions';
import { updateQuizRoomProgress, type RoomDoc } from '@/lib/roomStore';
import {
  POINTS_PER_CORRECT,
  STREAK_BONUS_POINTS,
  STREAK_BONUS_THRESHOLD,
} from '@/lib/rank';
import { playCorrectSound, playStreakSound, playWrongSound } from '@/lib/sound';

interface Props {
  room: RoomDoc;
  myUid: string;
  onStreakBonus: () => void;
  onError: (msg: string) => void;
}

type PreparedQuestion =
  | { kind: 'career'; q: CareerQuestion; shuffledOptions: string[] }
  | { kind: 'bool'; q: BoolQuestion }
  | { kind: 'numbers'; q: NumbersQuestion; shuffledOptions: string[] };

export function OnlineQuizArena({ room, myUid, onStreakBonus, onError }: Props) {
  const isHost = room.hostUid === myUid;
  const myName = isHost ? room.hostName : room.guestName ?? 'أنت';
  const oppName = isHost ? room.guestName ?? 'الخصم' : room.hostName;
  const myDone = isHost ? room.hostDone : room.guestDone;
  const oppDone = isHost ? room.guestDone : room.hostDone;
  const myRemoteScore = isHost ? room.hostScore : room.guestScore;
  const oppRemoteScore = isHost ? room.guestScore : room.hostScore;
  const myRemoteProgress = isHost ? room.hostProgress : room.guestProgress;
  const oppRemoteProgress = isHost ? room.guestProgress : room.hostProgress;

  const secondsPerQ = room.mode === 'career' ? 20 : 12;

  const questions: PreparedQuestion[] = useMemo(() => {
    const ids = room.roundQuestionIds;
    if (room.mode === 'career') {
      const byId = new Map(careerQuestions.map((q) => [q.id, q]));
      return ids
        .map((id) => byId.get(id))
        .filter((q): q is CareerQuestion => Boolean(q))
        .map((q) => ({ kind: 'career' as const, q, shuffledOptions: shuffle(q.options) }));
    }
    if (room.mode === 'bool') {
      const byId = new Map(boolQuestions.map((q) => [q.id, q]));
      return ids
        .map((id) => byId.get(id))
        .filter((q): q is BoolQuestion => Boolean(q))
        .map((q) => ({ kind: 'bool' as const, q }));
    }
    const byId = new Map(numbersQuestions.map((q) => [q.id, q]));
    return ids
      .map((id) => byId.get(id))
      .filter((q): q is NumbersQuestion => Boolean(q))
      .map((q) => ({ kind: 'numbers' as const, q, shuffledOptions: shuffle(q.options) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room.mode, room.roundQuestionIds.join(',')]);

  const [index, setIndex] = useState(() =>
    Math.min(myRemoteProgress, Math.max(0, questions.length - 1))
  );
  const [localScore, setLocalScore] = useState(myRemoteScore);
  const [localDone, setLocalDone] = useState(myDone);
  const [timeLeft, setTimeLeft] = useState(secondsPerQ);
  const [feedback, setFeedback] = useState<{ correct: boolean; picked: string } | null>(null);
  const [streak, setStreak] = useState(0);
  const [streakBonusHit, setStreakBonusHit] = useState(false);
  const answeredRef = useRef(false);
  const streakRef = useRef(0);

  const current = questions[index];

  // Live countdown timer
  useEffect(() => {
    if (localDone || feedback || !current) return;
    setTimeLeft(secondsPerQ);
    answeredRef.current = false;

    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          if (!answeredRef.current) {
            void commitAnswer(false, '__timeout__');
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, localDone, room.code]);

  const commitAnswer = async (isCorrect: boolean, pickedLabel: string) => {
    if (answeredRef.current || !current) return;
    answeredRef.current = true;
    const nextScore = isCorrect ? localScore + POINTS_PER_CORRECT : localScore;
    const nextProgress = index + 1;
    const isLast = nextProgress >= questions.length;

    if (isCorrect) {
      streakRef.current += 1;
      const nextStreak = streakRef.current;
      const hitBonus = nextStreak > 0 && nextStreak % STREAK_BONUS_THRESHOLD === 0;
      setStreak(nextStreak);
      setStreakBonusHit(hitBonus);
      if (hitBonus) {
        playStreakSound();
        onStreakBonus();
      } else {
        playCorrectSound();
      }
    } else {
      streakRef.current = 0;
      setStreak(0);
      setStreakBonusHit(false);
      playWrongSound();
    }

    setLocalScore(nextScore);
    setFeedback({ correct: isCorrect, picked: pickedLabel });

    try {
      await updateQuizRoomProgress(room.code, myUid, nextScore, nextProgress, isLast);
    } catch (err) {
      console.error('Failed to sync quiz progress:', err);
      onError('تعذر مزامنة نتيجتك لحظياً. تأكد من الاتصال.');
    }

    window.setTimeout(() => {
      setFeedback(null);
      setStreakBonusHit(false);
      if (isLast) {
        setLocalDone(true);
      } else {
        setIndex((i) => i + 1);
      }
    }, 950);
  };

  // Live opponent scoreboard strip
  const scoreboard = (
    <div className="mb-4 grid grid-cols-2 gap-3">
      <div className="rounded-2xl border border-gold-400/50 bg-gold-500/10 p-3.5 text-right">
        <div className="flex items-center justify-between gap-2 text-xs text-gold-200">
          <span className="font-extrabold truncate">{myName} (أنت)</span>
          <span className="tabular-nums">
            {Math.min(questions.length, Math.max(index + (localDone ? 1 : 0), myRemoteProgress)).toLocaleString('ar-EG')}/{questions.length.toLocaleString('ar-EG')}
          </span>
        </div>
        <div className="mt-1 text-2xl font-black text-white tabular-nums">
          {Math.max(localScore, myRemoteScore).toLocaleString('ar-EG')}
        </div>
      </div>

      <div className="rounded-2xl border border-sky-400/40 bg-sky-500/10 p-3.5 text-right">
        <div className="flex items-center justify-between gap-2 text-xs text-sky-200">
          <span className="font-extrabold truncate">{oppName}</span>
          <span className="tabular-nums">
            {oppDone ? 'أنهى ✓' : `${oppRemoteProgress.toLocaleString('ar-EG')}/${questions.length.toLocaleString('ar-EG')}`}
          </span>
        </div>
        <div className="mt-1 text-2xl font-black text-white tabular-nums">
          {oppRemoteScore.toLocaleString('ar-EG')}
        </div>
      </div>
    </div>
  );

  if (localDone || myDone) {
    return (
      <div>
        {scoreboard}
        <div className="card-surface rounded-3xl p-8 text-center">
          <div className="text-5xl" aria-hidden>
            ⏱️
          </div>
          <h3 className="mt-3 font-display text-3xl text-white">أنهيت جولتك بنجاح!</h3>
          <p className="mt-2 text-sm text-white/65 tabular-nums">
            نتيجتك: <span className="font-black text-gold-300">{Math.max(localScore, myRemoteScore).toLocaleString('ar-EG')}</span> نقطة — بانتظار إنهاء <span className="font-bold text-sky-300">{oppName}</span> لإعلان الفائز...
          </p>
        </div>
      </div>
    );
  }

  if (!current) return null;

  const pct = Math.max(0, Math.round((timeLeft / secondsPerQ) * 100));
  const revealedClubsCount =
    current.kind === 'career'
      ? Math.min(
          current.q.clubs.length,
          Math.max(
            2,
            Math.ceil(
              ((secondsPerQ - timeLeft) / Math.max(1, secondsPerQ - 4)) * current.q.clubs.length
            ) + 1
          )
        )
      : 0;

  return (
    <div>
      {scoreboard}

      {streakBonusHit && (
        <div className="mb-3 anim-pop rounded-2xl border border-gold-400/70 bg-gradient-to-l from-amber-500/25 via-gold-500/20 to-emerald-500/20 px-4 py-2.5 text-center">
          <p className="text-sm font-black text-gold-200">
            🔥 عاش يا بطل! {streak.toLocaleString('ar-EG')} إجابات صح متتالية — مكافأة +{STREAK_BONUS_POINTS.toLocaleString('ar-EG')} نقطة!
          </p>
        </div>
      )}

      <div className="card-surface rounded-3xl p-6">
        <div className="mb-3 flex items-center justify-between gap-2 text-sm tabular-nums">
          <span className="font-bold text-white/70">
            سؤال {(index + 1).toLocaleString('ar-EG')} من {questions.length.toLocaleString('ar-EG')}
          </span>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-black ${
                streak >= STREAK_BONUS_THRESHOLD
                  ? 'border-gold-400 bg-gold-500/20 text-gold-200'
                  : streak > 0
                    ? 'border-orange-400/50 bg-orange-500/20 text-orange-300'
                    : 'border-white/10 bg-pitch-900/70 text-white/45'
              }`}
            >
              <Flame className="h-3.5 w-3.5" /> {streak.toLocaleString('ar-EG')}/{STREAK_BONUS_THRESHOLD.toLocaleString('ar-EG')}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 font-black ${
                timeLeft <= 4 ? 'text-red-300' : 'text-gold-300'
              }`}
            >
              <Clock className="h-4 w-4" /> {timeLeft.toLocaleString('ar-EG')} ث
            </span>
          </div>
        </div>

        <div className="timer-track mb-5 h-2 w-full overflow-hidden rounded-full">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              timeLeft <= 4 ? 'bg-red-400' : 'bg-gradient-to-l from-gold-400 to-gold-600'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>

        {current.kind === 'career' && (
          <div>
            <p className="mb-3 text-center text-sm font-bold text-white/65">
              من هو هذا اللاعب من مسيرته؟
            </p>
            <div className="mb-5 flex flex-wrap justify-center gap-2">
              {current.q.clubs.slice(0, revealedClubsCount).map((club, i) => (
                <span
                  key={`${club}-${i}`}
                  className="rounded-xl border border-gold-500/35 bg-pitch-950/75 px-3.5 py-2 text-sm font-extrabold text-gold-200 anim-pop"
                >
                  {club}
                </span>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {current.shuffledOptions.map((opt) => {
                const isAnswer = opt === current.q.answer;
                const isPicked = feedback?.picked === opt;
                let cls =
                  'border-white/15 bg-pitch-900/75 text-white hover:border-gold-400/60 hover:bg-pitch-800/80';
                if (feedback) {
                  if (isAnswer) cls = 'border-emerald-400 bg-emerald-500/20 text-emerald-200';
                  else if (isPicked) cls = 'border-red-400 bg-red-500/20 text-red-200';
                  else cls = 'border-white/5 bg-pitch-950/40 text-white/40';
                }
                return (
                  <button
                    key={opt}
                    disabled={Boolean(feedback)}
                    onClick={() => void commitAnswer(isAnswer, opt)}
                    className={`rounded-2xl border p-4 text-base font-extrabold transition ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {current.kind === 'bool' && (
          <div>
            <p className="mb-6 text-center text-xl font-black leading-relaxed text-white">
              {current.q.statement}
            </p>
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: 'صح', val: true, icon: <Check className="h-6 w-6" /> },
                { label: 'خطأ', val: false, icon: <X className="h-6 w-6" /> },
              ].map((btn) => {
                const isAnswer = current.q.answer === btn.val;
                const isPicked = feedback?.picked === btn.label;
                let cls =
                  'border-white/15 bg-pitch-900/75 text-white hover:border-gold-400/60 hover:bg-pitch-800/80';
                if (feedback) {
                  if (isAnswer) cls = 'border-emerald-400 bg-emerald-500/20 text-emerald-200';
                  else if (isPicked) cls = 'border-red-400 bg-red-500/20 text-red-200';
                  else cls = 'border-white/5 bg-pitch-950/40 text-white/40';
                }
                return (
                  <button
                    key={btn.label}
                    disabled={Boolean(feedback)}
                    onClick={() => void commitAnswer(isAnswer, btn.label)}
                    className={`inline-flex items-center justify-center gap-2 rounded-2xl border py-5 text-xl font-black transition ${cls}`}
                  >
                    {btn.icon} {btn.label}
                  </button>
                );
              })}
            </div>
            {feedback && (
              <p className="mt-4 text-center text-xs font-bold text-white/70">{current.q.explain}</p>
            )}
          </div>
        )}

        {current.kind === 'numbers' && (
          <div>
            <p className="mb-5 text-center text-xl font-black leading-relaxed text-white">
              {current.q.question}
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {current.shuffledOptions.map((opt) => {
                const isAnswer = opt === current.q.answer;
                const isPicked = feedback?.picked === opt;
                let cls =
                  'border-white/15 bg-pitch-900/75 text-white hover:border-gold-400/60 hover:bg-pitch-800/80';
                if (feedback) {
                  if (isAnswer) cls = 'border-emerald-400 bg-emerald-500/20 text-emerald-200';
                  else if (isPicked) cls = 'border-red-400 bg-red-500/20 text-red-200';
                  else cls = 'border-white/5 bg-pitch-950/40 text-white/40';
                }
                return (
                  <button
                    key={opt}
                    disabled={Boolean(feedback)}
                    onClick={() => void commitAnswer(isAnswer, opt)}
                    className={`rounded-2xl border p-4 text-base font-extrabold transition ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
