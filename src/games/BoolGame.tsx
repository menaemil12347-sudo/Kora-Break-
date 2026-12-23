import { useState } from 'react';
import { Scale } from 'lucide-react';
import { AllSolvedCard } from '@/components/AllSolvedCard';
import { GameShell } from '@/components/GameShell';
import { LifelinesBar } from '@/components/LifelinesBar';
import { boolQuestions, pickRound } from '@/data/questions';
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
const SECONDS = 12;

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
  const remaining = boolQuestions.filter((q) => !solvedIds.includes(q.id));
  return pickRound(remaining, Math.min(ROUND_SIZE, remaining.length));
}

function pickReplacement(currentRound: Round, solvedIds: number[]) {
  const inRound = new Set(currentRound.map((item) => item.id));
  const unsolved = boolQuestions.filter((item) => !inRound.has(item.id) && !solvedIds.includes(item.id));
  const fallback = boolQuestions.filter((item) => !inRound.has(item.id));
  const pool = unsolved.length > 0 ? unsolved : fallback;
  if (pool.length === 0) return null;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function BoolGame({
  player,
  onAnswerRecorded,
  onRoundFinish,
  onSpendLifeline,
  onStreakBonus,
  onResetSolved,
  onExit,
}: Props) {
  const [round, setRound] = useState<Round>(() => buildRound(player.solved.bool));
  const [resetting, setResetting] = useState(false);
  const [usedLifelines, setUsedLifelines] = useState<LifelinesUsed>(INITIAL_LIFELINES_USED);
  const [securedScore, setSecuredScore] = useState<number | null>(null);

  const engine = useQuizEngine({
    total: round.length,
    secondsPerQuestion: SECONDS,
    onFinish: (score) => onRoundFinish('bool', score),
    onStreakBonus,
    onQuestionAnswered: (qIndex, isCorrect) => {
      const current = round[qIndex];
      if (current) onAnswerRecorded('bool', current.id, isCorrect);
    },
  });

  const restart = () => {
    setRound(buildRound(player.solved.bool));
    setUsedLifelines(INITIAL_LIFELINES_USED);
    setSecuredScore(null);
    engine.reset(SECONDS);
  };

  const handleReset = async () => {
    setResetting(true);
    try {
      await onResetSolved(
        'bool',
        boolQuestions.map((q) => q.id)
      );
      setRound(buildRound([]));
      setUsedLifelines(INITIAL_LIFELINES_USED);
      setSecuredScore(null);
      engine.reset(SECONDS);
    } finally {
      setResetting(false);
    }
  };

  const handleUseLifeline = (key: LifelineKey) => {
    if (engine.answered !== null || usedLifelines[key] || player.points < LIFELINE_COST) {
      return;
    }

    if (key === 'swap') {
      const replacement = pickReplacement(round, player.solved.bool);
      if (!replacement) return;
      if (!onSpendLifeline()) return;
      setRound((prev) => prev.map((item, idx) => (idx === engine.index ? replacement : item)));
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
        title="أسرار الكورة: صح أم خطأ"
        totalQuestions={boolQuestions.length}
        resetting={resetting}
        onReset={() => void handleReset()}
        onExit={onExit}
      />
    );
  }

  const q = round[engine.index];
  const answered = engine.answered !== null;

  return (
    <GameShell
      title="معلومات وأسرار الكورة - صح أم خطأ"
      subtitle="معلومات تاريخية وقوانين تحكيم وأرقام قياسية - ١٠ نقط لكل إجابة صح"
      icon={<Scale className="h-6 w-6" />}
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
      onNext={engine.next}
    >
      <LifelinesBar
        points={player.points}
        used={usedLifelines}
        disabled={answered}
        fiftyFiftySupported={false}
        freezeActive={engine.streakProtected}
        securedScore={securedScore}
        onUse={handleUseLifeline}
      />

      <div className={`card-surface rounded-3xl p-6 sm:p-8 ${engine.answered === 'wrong' ? 'anim-shake' : 'anim-fade-up'}`}>
        <p className="text-center text-xl sm:text-2xl font-extrabold leading-relaxed text-white">
          {q.statement}
        </p>

        <div className="mt-8 grid grid-cols-2 gap-4">
          {([true, false] as const).map((val) => {
            const label = val ? 'صح ✔' : 'خطأ ✘';
            const isAnswer = q.answer === val;
            let cls = val
              ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/25 hover:scale-[1.02]'
              : 'border-red-400/40 bg-red-500/10 text-red-200 hover:bg-red-500/25 hover:scale-[1.02]';
            if (answered) {
              if (isAnswer) cls = 'border-emerald-400 bg-emerald-500/30 text-emerald-100 scale-[1.03] shadow-lg shadow-emerald-500/20';
              else cls = 'border-white/5 bg-pitch-900/60 text-white/30';
            }
            return (
              <button
                key={String(val)}
                disabled={answered}
                onClick={() => engine.answer(q.answer === val)}
                className={`rounded-3xl border-2 px-6 py-6 text-2xl font-black transition-all duration-200 disabled:cursor-default ${cls}`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {answered && (
          <div className={`mt-6 rounded-2xl border p-4 anim-fade-in ${engine.answered === 'correct' ? 'border-emerald-400/40 bg-emerald-500/10' : 'border-red-400/40 bg-red-500/10'}`}>
            <p className="font-bold mb-1" style={{ color: engine.answered === 'correct' ? '#6ee7b7' : '#fca5a5' }}>
              {engine.answered === 'correct'
                ? 'إجابة صحيحة! (+١٠ نقط)'
                : engine.answered === 'timeout'
                ? 'انتهى الوقت!'
                : 'إجابة خاطئة!'}
            </p>
            <p className="text-white/80 leading-relaxed">{q.explain}</p>
          </div>
        )}
      </div>
    </GameShell>
  );
}
