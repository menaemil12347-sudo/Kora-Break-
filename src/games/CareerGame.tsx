import { useState } from 'react';
import { Shirt } from 'lucide-react';
import { AllSolvedCard } from '@/components/AllSolvedCard';
import { GameShell } from '@/components/GameShell';
import { LifelinesBar } from '@/components/LifelinesBar';
import { careerQuestions, pickRound, shuffle } from '@/data/questions';
import { useQuizEngine } from '@/lib/useQuizEngine';
import {
  INITIAL_LIFELINES_USED,
  LIFELINE_COST,
  type LifelineKey,
  type LifelinesUsed,
  type PlayerState,
  type QuizGameKey,
} from '@/lib/rank';

const ROUND_SIZE = 8;
const SECONDS = 20;

interface Props {
  player: PlayerState;
  onAnswerRecorded: (game: QuizGameKey, questionId: number, isCorrect: boolean) => void;
  onRoundFinish: (game: QuizGameKey, score: number) => void;
  onSpendLifeline: () => boolean;
  onStreakBonus: () => void;
  onResetSolved: (game: QuizGameKey, questionIds: number[]) => Promise<void>;
  onExit: () => void;
}

type Round = ReturnType<typeof buildRound>;

function buildRound(solvedIds: number[]) {
  const remaining = careerQuestions.filter((q) => !solvedIds.includes(q.id));
  return pickRound(remaining, Math.min(ROUND_SIZE, remaining.length)).map((q) => ({
    ...q,
    options: shuffle(q.options),
  }));
}

function pickReplacement(currentRound: Round, solvedIds: number[]) {
  const inRound = new Set(currentRound.map((item) => item.id));
  const unsolved = careerQuestions.filter((item) => !inRound.has(item.id) && !solvedIds.includes(item.id));
  const fallback = careerQuestions.filter((item) => !inRound.has(item.id));
  const pool = unsolved.length > 0 ? unsolved : fallback;
  if (pool.length === 0) return null;
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  return { ...chosen, options: shuffle(chosen.options) };
}

export function CareerGame({
  player,
  onAnswerRecorded,
  onRoundFinish,
  onSpendLifeline,
  onStreakBonus,
  onResetSolved,
  onExit,
}: Props) {
  const [round, setRound] = useState<Round>(() => buildRound(player.solved.career));
  const [selected, setSelected] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);
  const [usedLifelines, setUsedLifelines] = useState<LifelinesUsed>(INITIAL_LIFELINES_USED);
  const [removedOptions, setRemovedOptions] = useState<string[]>([]);
  const [securedScore, setSecuredScore] = useState<number | null>(null);

  const engine = useQuizEngine({
    total: round.length,
    secondsPerQuestion: SECONDS,
    onFinish: (score) => onRoundFinish('career', score),
    onStreakBonus,
    onQuestionAnswered: (qIndex, isCorrect) => {
      const current = round[qIndex];
      if (current) onAnswerRecorded('career', current.id, isCorrect);
    },
  });

  const restart = () => {
    setRound(buildRound(player.solved.career));
    setSelected(null);
    setUsedLifelines(INITIAL_LIFELINES_USED);
    setRemovedOptions([]);
    setSecuredScore(null);
    engine.reset(SECONDS);
  };

  const handleReset = async () => {
    setResetting(true);
    try {
      await onResetSolved(
        'career',
        careerQuestions.map((q) => q.id)
      );
      setRound(buildRound([]));
      setSelected(null);
      setUsedLifelines(INITIAL_LIFELINES_USED);
      setRemovedOptions([]);
      setSecuredScore(null);
      engine.reset(SECONDS);
    } finally {
      setResetting(false);
    }
  };

  const handleUseLifeline = (key: LifelineKey) => {
    const q = round[engine.index];
    if (!q || engine.answered !== null || usedLifelines[key] || player.points < LIFELINE_COST) {
      return;
    }

    if (key === 'fiftyFifty') {
      if (!onSpendLifeline()) return;
      const wrongOpts = q.options.filter((opt) => opt !== q.answer);
      setRemovedOptions(shuffle(wrongOpts).slice(0, 2));
      setUsedLifelines((prev) => ({ ...prev, fiftyFifty: true }));
      return;
    }

    if (key === 'swap') {
      const replacement = pickReplacement(round, player.solved.career);
      if (!replacement) return;
      if (!onSpendLifeline()) return;
      setRound((prev) => prev.map((item, idx) => (idx === engine.index ? replacement : item)));
      setSelected(null);
      setRemovedOptions([]);
      engine.resetTimer();
      setUsedLifelines((prev) => ({ ...prev, swap: true }));
      return;
    }

    if (key === 'freeze') {
      if (!onSpendLifeline()) return;
      setSecuredScore(engine.score);
      engine.freezeCurrent();
      setUsedLifelines((prev) => ({ ...prev, freeze: true }));
    }
  };

  if (round.length === 0) {
    return (
      <AllSolvedCard
        title="خمن اللاعب من مسيرته"
        totalQuestions={careerQuestions.length}
        resetting={resetting}
        onReset={() => void handleReset()}
        onExit={onExit}
      />
    );
  }

  const q = round[engine.index];
  const answered = engine.answered !== null;
  const isCorrect = engine.answered === 'correct';

  return (
    <GameShell
      title="خمن اللاعب من مسيرته"
      subtitle="اقرأ المحطات بالترتيب واختر اللاعب الصحيح - ١٠ نقط لكل إجابة صح"
      icon={<Shirt className="h-6 w-6" />}
      index={engine.index}
      total={round.length}
      timeLeft={engine.timeLeft}
      secondsPerQuestion={SECONDS}
      score={engine.score}
      streak={engine.streak}
      status={engine.status}
      lastGain={engine.lastGain}
      answered={engine.answered}
      correctCount={engine.correctCount}
      points={player.points}
      timerPaused={engine.timerPaused}
      streakBonusJustHit={engine.streakBonusJustHit}
      onRestart={restart}
      onExit={onExit}
      onNext={() => {
        setSelected(null);
        setRemovedOptions([]);
        engine.next();
      }}
    >
      <LifelinesBar
        points={player.points}
        used={usedLifelines}
        disabled={answered}
        fiftyFiftySupported
        freezeActive={engine.streakProtected}
        securedScore={securedScore}
        onUse={handleUseLifeline}
      />

      <div className={`card-surface rounded-3xl p-6 ${answered && !isCorrect ? 'anim-shake' : 'anim-fade-up'}`}>
        <p className="text-center text-sm text-white/50 mb-4">لعب لصالح هذه الأندية بالترتيب:</p>
        <ol className="flex flex-wrap items-center justify-center gap-2" dir="rtl">
          {q.clubs.map((club, i) => (
            <li key={i} className="flex items-center gap-2">
              <span
                className={`rounded-xl px-3 py-1.5 text-sm font-bold border ${
                  answered
                    ? 'bg-pitch-700/70 border-gold-500/40 text-gold-200'
                    : 'bg-pitch-800/80 border-white/10 text-white/85'
                }`}
              >
                {club}
              </span>
              {i < q.clubs.length - 1 && <span className="text-gold-500/70 text-xs">←</span>}
            </li>
          ))}
        </ol>

        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {q.options.map((opt) => {
            const isAnswer = opt === q.answer;
            const chosen = selected === opt;
            const removed = removedOptions.includes(opt);
            let cls = removed
              ? 'border-white/5 bg-pitch-950/40 text-white/25 line-through cursor-not-allowed'
              : 'border-white/10 bg-pitch-800/80 hover:border-gold-400/60 hover:bg-pitch-700/80';
            if (answered) {
              if (isAnswer) cls = 'border-emerald-400 bg-emerald-500/20 text-emerald-200';
              else if (chosen) cls = 'border-red-400 bg-red-500/20 text-red-200';
              else cls = 'border-white/5 bg-pitch-900/60 text-white/40';
            }
            return (
              <button
                key={opt}
                disabled={answered || removed}
                onClick={() => {
                  setSelected(opt);
                  engine.answer(opt === q.answer);
                }}
                className={`rounded-2xl border px-5 py-4 text-right font-bold transition-all duration-200 disabled:cursor-default ${cls}`}
              >
                {opt}
              </button>
            );
          })}
        </div>

        {answered && (
          <div className={`mt-5 rounded-2xl border p-4 text-sm anim-fade-in ${isCorrect ? 'border-emerald-400/40 bg-emerald-500/10' : 'border-red-400/40 bg-red-500/10'}`}>
            {isCorrect ? (
              <p className="font-bold text-emerald-300">إجابة صحيحة! ده فعلاً {q.answer} (+١٠ نقط)</p>
            ) : engine.answered === 'timeout' ? (
              <p className="font-bold text-red-300">انتهى الوقت! اللاعب الصحيح هو: <span className="text-gold-300">{q.answer}</span></p>
            ) : (
              <p className="font-bold text-red-300">خطأ! الإجابة الصحيحة: <span className="text-gold-300">{q.answer}</span></p>
            )}
          </div>
        )}
      </div>
    </GameShell>
  );
}
