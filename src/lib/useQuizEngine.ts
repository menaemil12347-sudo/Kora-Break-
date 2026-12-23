import { useCallback, useEffect, useRef, useState } from 'react';
import {
  POINTS_PER_CORRECT,
  STREAK_BONUS_POINTS,
  STREAK_BONUS_THRESHOLD,
} from '@/lib/rank';
import { playCorrectSound, playStreakSound, playWrongSound } from '@/lib/sound';

export type QuizStatus = 'playing' | 'finished';

interface UseQuizEngineOpts {
  total: number;
  secondsPerQuestion: number;
  onFinish: (score: number, correctCount: number) => void;
  onQuestionAnswered?: (questionIndex: number, isCorrect: boolean, isTimeout: boolean) => void;
  onStreakBonus?: () => void;
}

export function useQuizEngine({
  total,
  secondsPerQuestion,
  onFinish,
  onQuestionAnswered,
  onStreakBonus,
}: UseQuizEngineOpts) {
  const [index, setIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(secondsPerQuestion);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [status, setStatus] = useState<QuizStatus>('playing');
  const [answered, setAnswered] = useState<null | 'correct' | 'wrong' | 'timeout'>(null);
  const [streak, setStreak] = useState(0);
  const [streakBonusJustHit, setStreakBonusJustHit] = useState(false);
  const [timerPaused, setTimerPaused] = useState(false);
  const [streakProtected, setStreakProtected] = useState(false);
  const lastGainRef = useRef(0);
  const finishedRef = useRef(false);
  const questionTime = useRef(secondsPerQuestion);

  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const onAnsweredRef = useRef(onQuestionAnswered);
  onAnsweredRef.current = onQuestionAnswered;

  const onStreakBonusRef = useRef(onStreakBonus);
  onStreakBonusRef.current = onStreakBonus;

  const reset = useCallback((sPerQ: number) => {
    questionTime.current = sPerQ;
    setIndex(0);
    setTimeLeft(sPerQ);
    setScore(0);
    setCorrectCount(0);
    setStatus('playing');
    setAnswered(null);
    setStreak(0);
    setStreakBonusJustHit(false);
    setTimerPaused(false);
    setStreakProtected(false);
    lastGainRef.current = 0;
    finishedRef.current = false;
  }, []);

  const resetTimer = useCallback(() => {
    setTimeLeft(questionTime.current);
    setTimerPaused(false);
    setStreakProtected(false);
  }, []);

  const freezeCurrent = useCallback(() => {
    setTimerPaused(true);
    setStreakProtected(true);
  }, []);

  useEffect(() => {
    if (total === 0 || status !== 'playing' || answered !== null || timerPaused) return;
    if (timeLeft <= 0) {
      lastGainRef.current = 0;
      setAnswered('timeout');
      if (!streakProtected) setStreak(0);
      playWrongSound();
      onAnsweredRef.current?.(index, false, true);
      return;
    }
    const t = setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [timeLeft, status, answered, total, index, timerPaused, streakProtected]);

  const answer = useCallback(
    (isCorrect: boolean) => {
      if (answered !== null || total === 0) return;
      if (isCorrect) {
        const nextStreak = streak + 1;
        const hitBonus = nextStreak > 0 && nextStreak % STREAK_BONUS_THRESHOLD === 0;
        const gain = hitBonus ? POINTS_PER_CORRECT + STREAK_BONUS_POINTS : POINTS_PER_CORRECT;
        lastGainRef.current = gain;
        setScore((s) => s + gain);
        setCorrectCount((c) => c + 1);
        setStreak(nextStreak);
        setStreakBonusJustHit(hitBonus);
        setAnswered('correct');
        onAnsweredRef.current?.(index, true, false);
        if (hitBonus) {
          playStreakSound();
          onStreakBonusRef.current?.();
        } else {
          playCorrectSound();
        }
      } else {
        lastGainRef.current = 0;
        setStreakBonusJustHit(false);
        if (!streakProtected) setStreak(0);
        setAnswered('wrong');
        playWrongSound();
        onAnsweredRef.current?.(index, false, false);
      }
    },
    [answered, total, index, streak, streakProtected]
  );

  const next = useCallback(() => {
    if (index + 1 >= total) {
      setStatus('finished');
      if (!finishedRef.current) {
        finishedRef.current = true;
        onFinishRef.current(score, correctCount);
      }
    } else {
      setIndex((i) => i + 1);
      setTimeLeft(questionTime.current);
      setAnswered(null);
      setStreakBonusJustHit(false);
      setTimerPaused(false);
      setStreakProtected(false);
    }
  }, [index, total, score, correctCount]);

  return {
    index,
    timeLeft,
    score,
    correctCount,
    status,
    answered,
    streak,
    streakBonusJustHit,
    timerPaused,
    streakProtected,
    lastGain: lastGainRef.current,
    answer,
    next,
    reset,
    resetTimer,
    freezeCurrent,
  };
}
