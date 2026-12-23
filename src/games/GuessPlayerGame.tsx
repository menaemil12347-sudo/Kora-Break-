import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Check,
  ChevronDown,
  ChevronUp,
  Dices,
  Eye,
  EyeOff,
  HelpCircle,
  Home,
  RotateCcw,
  Search,
  Sparkles,
  Target,
  Users,
  X,
} from 'lucide-react';
import { Confetti } from '@/components/Confetti';
import {
  buildDeductiveQuestions,
  CATEGORY_LABELS,
  famousPlayers,
  filterCandidates,
  pickBestBotQuestion,
  pickRandomPlayer,
  type DeductiveQuestion,
  type FamousPlayer,
  type QAEntry,
  type QuestionCategory,
} from '@/data/players';
import { GUESS_WIN_POINTS, type PlayerState } from '@/lib/rank';
import { playWinSound, playWrongSound } from '@/lib/sound';

type Mode = 'bot' | 'passplay';
type Side = 'p1' | 'p2';
type Phase = 'setup' | 'playing' | 'handoff' | 'finished';

interface LastEvent {
  actor: Side;
  kind: 'question' | 'wrong_guess' | 'win';
  text: string;
  answer?: boolean;
}

interface Props {
  player: PlayerState;
  onWin: () => void;
  onExit: () => void;
}

const CATEGORIES: QuestionCategory[] = [
  'position',
  'league',
  'nationality',
  'club',
  'age',
  'ballonDor',
];

function PlayerStatBadges({ p }: { p: FamousPlayer }) {
  return (
    <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
      <span className="rounded-lg border border-white/10 bg-pitch-950/70 px-2 py-0.5 text-white/80">
        {p.position}
      </span>
      <span className="rounded-lg border border-white/10 bg-pitch-950/70 px-2 py-0.5 text-white/80">
        {p.nationality}
      </span>
      <span className="rounded-lg border border-white/10 bg-pitch-950/70 px-2 py-0.5 text-white/80">
        {p.league}
      </span>
      <span className="rounded-lg border border-gold-500/25 bg-gold-500/10 px-2 py-0.5 text-gold-200">
        {p.club}
      </span>
      <span className="rounded-lg border border-white/10 bg-pitch-950/70 px-2 py-0.5 text-white/75 tabular-nums">
        {p.age.toLocaleString('ar-EG')} سنة
      </span>
      <span
        className={`rounded-lg border px-2 py-0.5 tabular-nums ${
          p.ballonDor > 0
            ? 'border-gold-400/50 bg-gold-500/20 text-gold-200 font-bold'
            : 'border-white/10 bg-pitch-950/70 text-white/55'
        }`}
      >
        كرة ذهبية: {p.ballonDor.toLocaleString('ar-EG')}
      </span>
    </div>
  );
}

function PlayerRevealCard({
  title,
  p,
  highlighted,
}: {
  title: string;
  p: FamousPlayer;
  highlighted: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-4 text-right ${
        highlighted
          ? 'border-emerald-400/60 bg-emerald-500/10'
          : 'border-white/15 bg-pitch-900/70'
      }`}
    >
      <div className="text-xs font-bold text-white/55">{title}</div>
      <div className="mt-1 text-xl font-black text-white">{p.name}</div>
      <PlayerStatBadges p={p} />
    </div>
  );
}

export function GuessPlayerGame({ player, onWin, onExit }: Props) {
  const allQuestions = useMemo(() => buildDeductiveQuestions(famousPlayers), []);

  const [mode, setMode] = useState<Mode>('bot');
  const [phase, setPhase] = useState<Phase>('setup');
  const [setupPicker, setSetupPicker] = useState<Side>('p1');
  const [setupCurtain, setSetupCurtain] = useState(false);
  const [setupSearch, setSetupSearch] = useState('');

  const [p1Secret, setP1Secret] = useState<FamousPlayer | null>(null);
  const [p2Secret, setP2Secret] = useState<FamousPlayer | null>(null);

  const [turn, setTurn] = useState<Side>('p1');
  const [hideSecret, setHideSecret] = useState(false);
  const [activeCategory, setActiveCategory] = useState<QuestionCategory>('league');
  const [questionSearch, setQuestionSearch] = useState('');
  const [showCandidates, setShowCandidates] = useState(false);
  const [candidateSearch, setCandidateSearch] = useState('');
  const [showGuessModal, setShowGuessModal] = useState(false);
  const [guessSearch, setGuessSearch] = useState('');
  const [botThinking, setBotThinking] = useState(false);

  const [p1Log, setP1Log] = useState<QAEntry[]>([]);
  const [p2Log, setP2Log] = useState<QAEntry[]>([]);
  const [p1WrongIds, setP1WrongIds] = useState<number[]>([]);
  const [p2WrongIds, setP2WrongIds] = useState<number[]>([]);
  const [lastEvent, setLastEvent] = useState<LastEvent | null>(null);
  const [winner, setWinner] = useState<Side | null>(null);

  const winRewardedRef = useRef(false);

  const p1Name = player.name;
  const p2Name = mode === 'bot' ? 'الكمبيوتر' : 'اللاعب ٢';
  const sideName = (s: Side) => (s === 'p1' ? p1Name : p2Name);

  const p1Candidates = useMemo(
    () =>
      filterCandidates(famousPlayers, p1Log, allQuestions).filter(
        (p) => !p1WrongIds.includes(p.id)
      ),
    [p1Log, p1WrongIds, allQuestions]
  );

  const p2Candidates = useMemo(
    () =>
      filterCandidates(famousPlayers, p2Log, allQuestions).filter(
        (p) => !p2WrongIds.includes(p.id)
      ),
    [p2Log, p2WrongIds, allQuestions]
  );

  const currentLog = turn === 'p1' ? p1Log : p2Log;
  const currentWrongIds = turn === 'p1' ? p1WrongIds : p2WrongIds;
  const currentCandidates = turn === 'p1' ? p1Candidates : p2Candidates;
  const currentSecret = turn === 'p1' ? p1Secret : p2Secret;

  const askedMap = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const entry of currentLog) {
      map.set(entry.questionId, entry.answer);
    }
    return map;
  }, [currentLog]);

  const filteredSetupPlayers = useMemo(() => {
    const q = setupSearch.trim().toLowerCase();
    if (!q) return famousPlayers;
    return famousPlayers.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.club.toLowerCase().includes(q) ||
        p.nationality.toLowerCase().includes(q) ||
        p.league.toLowerCase().includes(q)
    );
  }, [setupSearch]);

  const filteredQuestions = useMemo(() => {
    const q = questionSearch.trim().toLowerCase();
    return allQuestions.filter((item) => {
      if (q) return item.label.toLowerCase().includes(q);
      return item.category === activeCategory;
    });
  }, [allQuestions, activeCategory, questionSearch]);

  const filteredCandidates = useMemo(() => {
    const q = candidateSearch.trim().toLowerCase();
    if (!q) return currentCandidates;
    return currentCandidates.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.club.toLowerCase().includes(q) ||
        p.nationality.toLowerCase().includes(q)
    );
  }, [currentCandidates, candidateSearch]);

  const filteredGuessPool = useMemo(() => {
    const q = guessSearch.trim().toLowerCase();
    const pool = famousPlayers.filter((p) => !currentWrongIds.includes(p.id));
    if (!q) return pool;
    return pool.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.club.toLowerCase().includes(q) ||
        p.nationality.toLowerCase().includes(q)
    );
  }, [guessSearch, currentWrongIds]);

  const finishMatch = (winningSide: Side, guessedName: string) => {
    setWinner(winningSide);
    setLastEvent({
      actor: winningSide,
      kind: 'win',
      text: `${sideName(winningSide)} خمّن اللاعب صح (${guessedName})!`,
    });
    setPhase('finished');
    if (winningSide === 'p1') {
      playWinSound();
      if (!winRewardedRef.current) {
        winRewardedRef.current = true;
        onWin();
      }
    } else {
      playWrongSound();
    }
  };

  const resetMatch = (nextMode: Mode = mode) => {
    winRewardedRef.current = false;
    setMode(nextMode);
    setPhase('setup');
    setSetupPicker('p1');
    setSetupCurtain(false);
    setSetupSearch('');
    setP1Secret(null);
    setP2Secret(null);
    setTurn('p1');
    setHideSecret(false);
    setActiveCategory('league');
    setQuestionSearch('');
    setShowCandidates(false);
    setCandidateSearch('');
    setShowGuessModal(false);
    setGuessSearch('');
    setBotThinking(false);
    setP1Log([]);
    setP2Log([]);
    setP1WrongIds([]);
    setP2WrongIds([]);
    setLastEvent(null);
    setWinner(null);
  };

  const confirmSetupPick = (picked: FamousPlayer) => {
    setSetupSearch('');
    if (mode === 'bot') {
      const botPick = pickRandomPlayer(famousPlayers, picked.id);
      setP1Secret(picked);
      setP2Secret(botPick);
      setTurn('p1');
      setHideSecret(false);
      setPhase('playing');
      return;
    }

    if (setupPicker === 'p1') {
      setP1Secret(picked);
      setSetupPicker('p2');
      setSetupCurtain(true);
    } else {
      setP2Secret(picked);
      setTurn('p1');
      setHideSecret(true);
      setPhase('playing');
    }
  };

  const advanceTurn = (from: Side) => {
    const next: Side = from === 'p1' ? 'p2' : 'p1';
    if (mode === 'passplay') {
      setTurn(next);
      setHideSecret(true);
      setPhase('handoff');
    } else {
      setTurn(next);
    }
  };

  const handleAskQuestion = (q: DeductiveQuestion) => {
    if (phase !== 'playing' || botThinking || !p1Secret || !p2Secret) return;
    if (askedMap.has(q.id)) return;

    const target = turn === 'p1' ? p2Secret : p1Secret;
    const answer = q.test(target);
    const entry: QAEntry = { questionId: q.id, label: q.label, answer };

    if (turn === 'p1') {
      setP1Log((prev) => [entry, ...prev]);
    } else {
      setP2Log((prev) => [entry, ...prev]);
    }

    setLastEvent({ actor: turn, kind: 'question', text: q.label, answer });
    advanceTurn(turn);
  };

  const handleDirectGuess = (guessed: FamousPlayer) => {
    if (phase !== 'playing' || botThinking || !p1Secret || !p2Secret) return;
    setShowGuessModal(false);
    setGuessSearch('');

    const target = turn === 'p1' ? p2Secret : p1Secret;
    if (guessed.id === target.id) {
      finishMatch(turn, guessed.name);
      return;
    }

    if (turn === 'p1') {
      setP1WrongIds((prev) => (prev.includes(guessed.id) ? prev : [...prev, guessed.id]));
    } else {
      setP2WrongIds((prev) => (prev.includes(guessed.id) ? prev : [...prev, guessed.id]));
    }

    playWrongSound();
    setLastEvent({
      actor: turn,
      kind: 'wrong_guess',
      text: `خمّن "${guessed.name}" — إجابة خاطئة!`,
    });
    advanceTurn(turn);
  };

  // Deterministic computer opponent turn (50/50 attribute split, no LLM calls)
  useEffect(() => {
    if (phase !== 'playing' || mode !== 'bot' || turn !== 'p2' || !p1Secret) return;
    setBotThinking(true);

    const timer = window.setTimeout(() => {
      const askedIds = new Set(p2Log.map((e) => e.questionId));
      const candidates = filterCandidates(famousPlayers, p2Log, allQuestions).filter(
        (p) => !p2WrongIds.includes(p.id)
      );

      if (candidates.length > 0 && candidates.length <= 2) {
        const guess = candidates[0];
        if (guess.id === p1Secret.id) {
          setBotThinking(false);
          finishMatch('p2', guess.name);
          return;
        }
        setP2WrongIds((prev) => (prev.includes(guess.id) ? prev : [...prev, guess.id]));
        setLastEvent({
          actor: 'p2',
          kind: 'wrong_guess',
          text: `الكمبيوتر خمّن "${guess.name}" — إجابة خاطئة!`,
        });
        setBotThinking(false);
        setTurn('p1');
        return;
      }

      const bestQuestion = pickBestBotQuestion(candidates, allQuestions, askedIds);
      if (bestQuestion) {
        const answer = bestQuestion.test(p1Secret);
        const entry: QAEntry = {
          questionId: bestQuestion.id,
          label: bestQuestion.label,
          answer,
        };
        setP2Log((prev) => [entry, ...prev]);
        setLastEvent({
          actor: 'p2',
          kind: 'question',
          text: bestQuestion.label,
          answer,
        });
      } else if (candidates.length > 0) {
        const guess = candidates[0];
        if (guess.id === p1Secret.id) {
          setBotThinking(false);
          finishMatch('p2', guess.name);
          return;
        }
        setP2WrongIds((prev) => (prev.includes(guess.id) ? prev : [...prev, guess.id]));
      }

      setBotThinking(false);
      setTurn('p1');
    }, 750);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, mode, turn, p1Secret, p2Log, p2WrongIds, allQuestions]);

  // =================== SETUP ===================
  if (phase === 'setup') {
    if (setupCurtain) {
      return (
        <div className="mx-auto flex min-h-screen max-w-2xl items-center justify-center px-4 py-10">
          <div className="card-surface anim-pop w-full rounded-3xl p-8 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gold-500/20 text-gold-300">
              <EyeOff className="h-8 w-8" />
            </div>
            <h2 className="font-display text-3xl text-white">تم حفظ لاعب {p1Name}!</h2>
            <p className="mt-2 text-white/65">
              سلّم الجهاز الآن لـ <span className="font-extrabold text-gold-300">{p2Name}</span> ليختار لاعبه السري دون أن يرى اختيارك.
            </p>
            <button
              onClick={() => setSetupCurtain(false)}
              className="mt-6 w-full rounded-2xl bg-gradient-to-l from-gold-500 to-gold-600 py-4 text-lg font-black text-pitch-950 transition hover:brightness-110"
            >
              أنا {p2Name} — جاهز للاختيار
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="mx-auto max-w-5xl px-4 py-6 pb-16">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={onExit}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-pitch-900/70 px-4 py-2 text-sm font-bold text-white/80 transition hover:bg-white/10"
          >
            <ArrowRight className="h-4 w-4" /> رجوع للرئيسية
          </button>
          <div className="rounded-xl border border-gold-500/35 bg-gold-500/10 px-4 py-2 text-sm font-bold text-gold-200 tabular-nums">
            قاعدة بيانات: {famousPlayers.length.toLocaleString('ar-EG')} لاعب • الفائز +{GUESS_WIN_POINTS.toLocaleString('ar-EG')} نقطة
          </div>
        </div>

        <div className="card-surface rounded-3xl p-6">
          <div className="text-center">
            <h1 className="font-display text-4xl">
              <span className="gold-text">تخمين لاعب الخصم</span>
            </h1>
            <p className="mt-2 text-sm text-white/65">
              اختر لاعباً سرياً من القائمة (أو عشوائياً)، ثم اسأل أسئلة «نعم / لا» حتى تكشف لاعب خصمك وتفوز بـ +{GUESS_WIN_POINTS.toLocaleString('ar-EG')} نقطة!
            </p>
          </div>

          {/* Mode switch */}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              onClick={() => {
                setMode('bot');
                setSetupPicker('p1');
                setP1Secret(null);
              }}
              className={`flex items-center justify-center gap-3 rounded-2xl border p-4 text-right transition ${
                mode === 'bot'
                  ? 'border-gold-400 bg-gold-500/15 text-gold-200 shadow-lg shadow-gold-500/10'
                  : 'border-white/10 bg-pitch-900/60 text-white/70 hover:bg-white/5'
              }`}
            >
              <Bot className="h-6 w-6 shrink-0" />
              <div>
                <div className="font-extrabold">ضد الكمبيوتر</div>
                <div className="text-xs opacity-75">الكمبيوتر يستنتج بالمنطق ويسألك بالدور</div>
              </div>
            </button>
            <button
              onClick={() => {
                setMode('passplay');
                setSetupPicker('p1');
                setP1Secret(null);
              }}
              className={`flex items-center justify-center gap-3 rounded-2xl border p-4 text-right transition ${
                mode === 'passplay'
                  ? 'border-gold-400 bg-gold-500/15 text-gold-200 shadow-lg shadow-gold-500/10'
                  : 'border-white/10 bg-pitch-900/60 text-white/70 hover:bg-white/5'
              }`}
            >
              <Users className="h-6 w-6 shrink-0" />
              <div>
                <div className="font-extrabold">لاعبين على نفس الجهاز</div>
                <div className="text-xs opacity-75">شاشة خصوصية بين كل دور</div>
              </div>
            </button>
          </div>

          {/* Current picker header + search + random */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-pitch-950/60 p-4">
            <div>
              <div className="text-xs text-white/50">
                {mode === 'passplay' ? `الخطوة ${setupPicker === 'p1' ? '١' : '٢'} من ٢` : 'اختيارك السري'}
              </div>
              <div className="text-lg font-black text-white">
                {sideName(setupPicker)}: اختر لاعبك السري
              </div>
            </div>
            <button
              onClick={() =>
                confirmSetupPick(
                  pickRandomPlayer(famousPlayers, setupPicker === 'p2' ? p1Secret?.id : undefined)
                )
              }
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-l from-gold-500 to-gold-600 px-5 py-2.5 text-sm font-black text-pitch-950 transition hover:brightness-110"
            >
              <Dices className="h-4 w-4" /> اختيار عشوائي
            </button>
          </div>

          <div className="relative mt-4">
            <Search className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
            <input
              value={setupSearch}
              onChange={(e) => setSetupSearch(e.target.value)}
              placeholder="ابحث بالاسم أو النادي أو الجنسية أو الدوري..."
              className="w-full rounded-2xl border border-white/15 bg-pitch-900/80 py-3 pr-11 pl-4 text-sm font-semibold text-white placeholder:text-white/35 focus:border-gold-400 focus:outline-none"
            />
          </div>

          <div className="mt-4 max-h-[52vh] overflow-y-auto pl-1">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredSetupPlayers.map((p) => (
                <button
                  key={p.id}
                  onClick={() => confirmSetupPick(p)}
                  className="rounded-2xl border border-white/10 bg-pitch-900/75 p-4 text-right transition hover:border-gold-400/60 hover:bg-pitch-800/80"
                >
                  <div className="text-base font-extrabold text-white">{p.name}</div>
                  <PlayerStatBadges p={p} />
                </button>
              ))}
            </div>
            {filteredSetupPlayers.length === 0 && (
              <p className="py-10 text-center text-sm text-white/50">لا يوجد لاعب مطابق لبحثك.</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // =================== HANDOFF (2-PLAYER) ===================
  if (phase === 'handoff') {
    return (
      <div className="mx-auto flex min-h-screen max-w-2xl items-center justify-center px-4 py-10">
        <div className="card-surface anim-pop w-full rounded-3xl p-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gold-500/20 text-gold-300">
            <EyeOff className="h-8 w-8" />
          </div>

          {lastEvent && (
            <div className="mb-6 rounded-2xl border border-white/15 bg-pitch-950/70 p-4">
              <div className="text-xs text-white/55">آخر حركة من {sideName(lastEvent.actor)}</div>
              <div className="mt-1 text-base font-bold text-white">{lastEvent.text}</div>
              {lastEvent.kind === 'question' && (
                <div
                  className={`mt-2 inline-flex items-center gap-1 rounded-xl px-4 py-1 text-sm font-black ${
                    lastEvent.answer
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-red-500/20 text-red-300'
                  }`}
                >
                  {lastEvent.answer ? 'نعم ✓' : 'لا ✗'}
                </div>
              )}
            </div>
          )}

          <h2 className="font-display text-3xl text-white">دور {sideName(turn)}</h2>
          <p className="mt-2 text-white/60">
            مرّر الجهاز لـ <span className="font-extrabold text-gold-300">{sideName(turn)}</span> ثم اضغط الزر بالأسفل لبدء الدور.
          </p>
          <button
            onClick={() => {
              setShowCandidates(false);
              setShowGuessModal(false);
              setPhase('playing');
            }}
            className="mt-6 w-full rounded-2xl bg-gradient-to-l from-gold-500 to-gold-600 py-4 text-lg font-black text-pitch-950 transition hover:brightness-110"
          >
            جاهز — أظهر دوري
          </button>
        </div>
      </div>
    );
  }

  // =================== FINISHED ===================
  if (phase === 'finished' && p1Secret && p2Secret && winner) {
    const p1Won = winner === 'p1';
    return (
      <div className="mx-auto flex min-h-screen max-w-3xl items-center justify-center px-4 py-10">
        <Confetti show={p1Won} />
        <div className="card-surface anim-pop w-full rounded-3xl p-8 text-center">
          <div className="text-6xl" aria-hidden>
            {p1Won ? '🏆' : '🤖'}
          </div>
          <h2 className="mt-3 font-display text-4xl">
            <span className="gold-text">
              {p1Won ? `مبروك يا ${p1Name}! كسبت التحدي` : `فاز ${sideName(winner)}!`}
            </span>
          </h2>
          <p className="mt-2 text-white/70">{lastEvent?.text}</p>

          {p1Won && (
            <div className="mx-auto mt-4 inline-flex items-center gap-2 rounded-2xl border border-gold-400/50 bg-gold-500/15 px-5 py-2.5 text-base font-black text-gold-200">
              <Sparkles className="h-5 w-5" /> +{GUESS_WIN_POINTS.toLocaleString('ar-EG')} نقطة أُضيفت للرانك
            </div>
          )}

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <PlayerRevealCard
              title={`لاعب ${p1Name} السري`}
              p={p1Secret}
              highlighted={winner === 'p2'}
            />
            <PlayerRevealCard
              title={`لاعب ${p2Name} السري`}
              p={p2Secret}
              highlighted={winner === 'p1'}
            />
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-sm text-white/65 tabular-nums">
            <span className="rounded-xl border border-white/10 bg-pitch-900/70 px-4 py-2">
              أسئلة {p1Name}: {p1Log.length.toLocaleString('ar-EG')}
            </span>
            <span className="rounded-xl border border-white/10 bg-pitch-900/70 px-4 py-2">
              أسئلة {p2Name}: {p2Log.length.toLocaleString('ar-EG')}
            </span>
          </div>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <button
              onClick={() => resetMatch(mode)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-gold-500 to-gold-600 py-3.5 text-base font-black text-pitch-950 transition hover:brightness-110"
            >
              <RotateCcw className="h-5 w-5" /> جيم جديد
            </button>
            <button
              onClick={onExit}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border border-white/15 bg-pitch-900/70 py-3.5 text-base font-bold text-white/85 transition hover:bg-white/10"
            >
              <Home className="h-5 w-5" /> الرئيسية
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =================== PLAYING ===================
  return (
    <div className="mx-auto max-w-6xl px-4 py-5 pb-16">
      {/* Top Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={onExit}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-pitch-900/70 px-3.5 py-2 text-sm font-bold text-white/80 transition hover:bg-white/10"
          >
            <ArrowRight className="h-4 w-4" /> الرئيسية
          </button>
          <button
            onClick={() => resetMatch(mode)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-pitch-900/70 px-3.5 py-2 text-sm font-bold text-white/80 transition hover:bg-white/10"
          >
            <RotateCcw className="h-4 w-4" /> إعادة
          </button>
        </div>

        <div
          className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-black ${
            turn === 'p1'
              ? 'border-gold-400/60 bg-gold-500/15 text-gold-200'
              : 'border-sky-400/50 bg-sky-500/15 text-sky-200'
          }`}
        >
          {botThinking ? 'الكمبيوتر يفكر الآن...' : `الدور الآن: ${sideName(turn)}`}
        </div>
      </div>

      {/* Pinned Secret Player Card */}
      {currentSecret && (
        <div className="card-surface mb-4 rounded-2xl border border-gold-500/35 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex-1">
              <div className="text-xs font-bold text-gold-300">
                لاعبك السري ({sideName(turn)}) — احفظه ولا تجعل خصمك يراه
              </div>
              {hideSecret ? (
                <div className="mt-1 text-base font-bold text-white/45">
                  مخفي للخصوصية • اضغط «إظهار» لرؤية بيانات لاعبك
                </div>
              ) : (
                <>
                  <div className="mt-0.5 text-2xl font-black text-white">{currentSecret.name}</div>
                  <PlayerStatBadges p={currentSecret} />
                </>
              )}
            </div>
            <button
              onClick={() => setHideSecret((h) => !h)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-pitch-900/80 px-3.5 py-2 text-xs font-bold text-white/80 transition hover:bg-white/10"
            >
              {hideSecret ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              {hideSecret ? 'إظهار' : 'إخفاء'}
            </button>
          </div>
        </div>
      )}

      {/* Last Event Banner */}
      {lastEvent && (
        <div
          className={`mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-sm ${
            lastEvent.kind === 'wrong_guess'
              ? 'border-red-400/40 bg-red-500/10 text-red-200'
              : lastEvent.answer
                ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-100'
                : 'border-white/15 bg-pitch-900/70 text-white/85'
          }`}
        >
          <div>
            <span className="font-extrabold">{sideName(lastEvent.actor)}:</span> {lastEvent.text}
          </div>
          {lastEvent.kind === 'question' && (
            <span
              className={`rounded-lg px-3 py-1 text-xs font-black ${
                lastEvent.answer ? 'bg-emerald-500/30 text-emerald-200' : 'bg-red-500/30 text-red-200'
              }`}
            >
              {lastEvent.answer ? 'نعم ✓' : 'لا ✗'}
            </span>
          )}
        </div>
      )}

      {/* Main Split */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Right 2 cols: Ask deductive question + Guess */}
        <div className="space-y-4 lg:col-span-2">
          {/* Action bar: candidate counter + direct guess */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              onClick={() => setShowCandidates((s) => !s)}
              className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-pitch-900/80 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/10 tabular-nums"
            >
              <HelpCircle className="h-4 w-4 text-gold-300" />
              الاحتمالات المتبقية: {currentCandidates.length.toLocaleString('ar-EG')} لاعب
              {showCandidates ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>

            <button
              onClick={() => setShowGuessModal(true)}
              disabled={botThinking}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-l from-gold-500 to-gold-600 px-5 py-2.5 text-sm font-black text-pitch-950 shadow-lg shadow-yellow-500/20 transition hover:brightness-110 disabled:opacity-50"
            >
              <Target className="h-4 w-4" /> خمّن اسم اللاعب مباشرة
            </button>
          </div>

          {/* Expandable candidate pool */}
          {showCandidates && (
            <div className="card-surface rounded-2xl p-4">
              <div className="relative mb-3">
                <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                <input
                  value={candidateSearch}
                  onChange={(e) => setCandidateSearch(e.target.value)}
                  placeholder="ابحث داخل الاحتمالات المتبقية..."
                  className="w-full rounded-xl border border-white/15 bg-pitch-950/70 py-2.5 pr-10 pl-3 text-sm text-white placeholder:text-white/35 focus:border-gold-400 focus:outline-none"
                />
              </div>
              <div className="max-h-64 space-y-2 overflow-y-auto pl-1">
                {filteredCandidates.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-pitch-900/70 p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-extrabold text-white">{p.name}</div>
                      <PlayerStatBadges p={p} />
                    </div>
                    <button
                      disabled={botThinking}
                      onClick={() => handleDirectGuess(p)}
                      className="rounded-xl border border-gold-400/50 bg-gold-500/15 px-3 py-1.5 text-xs font-black text-gold-200 transition hover:bg-gold-500 hover:text-pitch-950 disabled:opacity-50"
                    >
                      خمّن
                    </button>
                  </div>
                ))}
                {filteredCandidates.length === 0 && (
                  <p className="py-4 text-center text-sm text-white/50">لا يوجد لاعبون متبقون بهذا البحث.</p>
                )}
              </div>
            </div>
          )}

          {/* Question picker */}
          <div className="card-surface rounded-3xl p-5">
            <h3 className="text-lg font-black text-white">اسأل سؤالاً استنتاجياً</h3>
            <p className="mt-0.5 text-xs text-white/55">
              النظام يرد تلقائياً بـ «نعم» أو «لا» حسب بيانات لاعب الخصم، ويقلل قائمة الاحتمالات.
            </p>

            {/* Category tabs */}
            <div className="mt-4 flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => {
                    setActiveCategory(cat);
                    setQuestionSearch('');
                  }}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-extrabold transition ${
                    activeCategory === cat && !questionSearch.trim()
                      ? 'border-gold-400 bg-gold-500 text-pitch-950'
                      : 'border-white/10 bg-pitch-900/70 text-white/75 hover:bg-white/10'
                  }`}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>

            <div className="relative mt-3">
              <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
              <input
                value={questionSearch}
                onChange={(e) => setQuestionSearch(e.target.value)}
                placeholder="ابحث في كل الأسئلة (مثال: ريال مدريد، أرجنتينية، كرة ذهبية)..."
                className="w-full rounded-xl border border-white/15 bg-pitch-950/70 py-2.5 pr-10 pl-3 text-sm text-white placeholder:text-white/35 focus:border-gold-400 focus:outline-none"
              />
            </div>

            <div className="mt-4 grid max-h-[44vh] gap-2 overflow-y-auto pl-1 sm:grid-cols-2">
              {filteredQuestions.map((q) => {
                const alreadyAsked = askedMap.has(q.id);
                const prevAns = askedMap.get(q.id);
                return (
                  <button
                    key={q.id}
                    disabled={alreadyAsked || botThinking}
                    onClick={() => handleAskQuestion(q)}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-right text-sm font-bold transition ${
                      alreadyAsked
                        ? 'cursor-default border-white/5 bg-pitch-950/50 text-white/45'
                        : 'border-white/10 bg-pitch-900/75 text-white hover:border-gold-400/60 hover:bg-pitch-800/80 disabled:opacity-50'
                    }`}
                  >
                    <span>{q.label}</span>
                    {alreadyAsked && (
                      <span
                        className={`shrink-0 rounded-lg px-2 py-0.5 text-xs font-black ${
                          prevAns
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-red-500/20 text-red-300'
                        }`}
                      >
                        {prevAns ? 'نعم' : 'لا'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Left col: Q&A Log for both sides */}
        <div className="space-y-4">
          <div className="card-surface rounded-3xl p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-white">أسئلة {p1Name}</h3>
              <span className="text-xs text-white/50 tabular-nums">
                {p1Log.length.toLocaleString('ar-EG')} سؤال
              </span>
            </div>
            <div className="mt-3 max-h-56 space-y-2 overflow-y-auto pl-1">
              {p1Log.length === 0 ? (
                <p className="text-xs text-white/40">لم تطرح أسئلة بعد.</p>
              ) : (
                p1Log.map((e) => (
                  <div
                    key={e.questionId}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-pitch-950/60 px-3 py-2 text-xs"
                  >
                    <span className="text-white/85">{e.label}</span>
                    <span
                      className={`inline-flex shrink-0 items-center gap-0.5 rounded-lg px-2 py-0.5 font-black ${
                        e.answer ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'
                      }`}
                    >
                      {e.answer ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                      {e.answer ? 'نعم' : 'لا'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="card-surface rounded-3xl p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-white">أسئلة {p2Name}</h3>
              <span className="text-xs text-white/50 tabular-nums">
                {p2Log.length.toLocaleString('ar-EG')} سؤال
              </span>
            </div>
            <div className="mt-3 max-h-56 space-y-2 overflow-y-auto pl-1">
              {p2Log.length === 0 ? (
                <p className="text-xs text-white/40">لم تُطرح أسئلة بعد.</p>
              ) : (
                p2Log.map((e) => (
                  <div
                    key={e.questionId}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-pitch-950/60 px-3 py-2 text-xs"
                  >
                    <span className="text-white/85">{e.label}</span>
                    <span
                      className={`inline-flex shrink-0 items-center gap-0.5 rounded-lg px-2 py-0.5 font-black ${
                        e.answer ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'
                      }`}
                    >
                      {e.answer ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                      {e.answer ? 'نعم' : 'لا'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Direct Guess Modal */}
      {showGuessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="card-surface anim-pop w-full max-w-xl rounded-3xl p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl text-gold-300">خمّن لاعب الخصم</h3>
              <button
                onClick={() => setShowGuessModal(false)}
                className="rounded-xl border border-white/15 p-2 text-white/70 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-white/60">
              لو خمنت صح تفوز فوراً وتأخذ +{GUESS_WIN_POINTS.toLocaleString('ar-EG')} نقطة! ولو خطأ ينتقل الدور لخصمك.
            </p>
            <div className="relative mt-4">
              <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
              <input
                autoFocus
                value={guessSearch}
                onChange={(e) => setGuessSearch(e.target.value)}
                placeholder="اكتب اسم اللاعب أو النادي..."
                className="w-full rounded-xl border border-white/15 bg-pitch-950/80 py-3 pr-10 pl-3 text-sm font-bold text-white placeholder:text-white/35 focus:border-gold-400 focus:outline-none"
              />
            </div>
            <div className="mt-4 max-h-80 space-y-2 overflow-y-auto pl-1">
              {filteredGuessPool.map((p) => (
                <button
                  key={p.id}
                  onClick={() => handleDirectGuess(p)}
                  className="w-full rounded-xl border border-white/10 bg-pitch-900/75 p-3 text-right transition hover:border-gold-400 hover:bg-pitch-800/85"
                >
                  <div className="text-sm font-extrabold text-white">{p.name}</div>
                  <PlayerStatBadges p={p} />
                </button>
              ))}
              {filteredGuessPool.length === 0 && (
                <p className="py-6 text-center text-sm text-white/50">لا يوجد لاعب مطابق.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
