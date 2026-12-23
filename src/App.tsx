import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { LogIn } from 'lucide-react';
import { Home } from '@/components/Home';
import { OnlineRoomModal, type RoomModalTab } from '@/components/OnlineRoomModal';
import { OnlineRoomScreen } from '@/components/OnlineRoomScreen';
import { OfflineIndicator } from '@/components/OfflineIndicator';
import { PWAInstallButton } from '@/components/PWAInstallButton';
import { ProgressCard } from '@/components/RankBadge';
import { SoundToggle } from '@/components/SoundToggle';
import { CareerGame } from '@/games/CareerGame';
import { BoolGame } from '@/games/BoolGame';
import { NumbersGame } from '@/games/NumbersGame';
import { GuessPlayerGame } from '@/games/GuessPlayerGame';
import { auth, googleProvider } from '@/lib/firebase';
import {
  createPlayerInCloud,
  loadPlayerFromCloud,
  recordAnswerInCloud,
  recordBestScoreInCloud,
  recordGuessWinInCloud,
  recordOnlineWinInCloud,
  recordStreakBonusInCloud,
  resetGameSolvedInCloud,
  spendLifelineInCloud,
  updatePlayerNameInCloud,
} from '@/lib/playerStore';
import { isValidRoomCode, normalizeRoomCode, type RoomDoc } from '@/lib/roomStore';
import {
  getRank,
  GUESS_WIN_POINTS,
  isValidPlayerName,
  LIFELINE_COST,
  PLAYER_NAME_MAX,
  POINTS_PER_CORRECT,
  sanitizePlayerName,
  STREAK_BONUS_POINTS,
  type GameKey,
  type PlayerState,
  type QuizGameKey,
} from '@/lib/rank';

type Screen = 'home' | GameKey | 'online';

function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [player, setPlayer] = useState<PlayerState | null>(null);
  const [screen, setScreen] = useState<Screen>('home');

  const [nameInput, setNameInput] = useState('');
  const [formError, setFormError] = useState('');
  const [authError, setAuthError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [roomModal, setRoomModal] = useState<{ open: boolean; tab: RoomModalTab; code: string }>({
    open: false,
    tab: 'create',
    code: '',
  });
  const [activeRoomCode, setActiveRoomCode] = useState<string | null>(null);
  const [activeRoomInitial, setActiveRoomInitial] = useState<RoomDoc | null>(null);

  // Queue Firestore writes sequentially per player using server-synced state
  // (separate from optimistic UI state so answered questionIds are never skipped).
  const writeQueueRef = useRef<Promise<void>>(Promise.resolve());
  const syncedPlayerRef = useRef<PlayerState | null>(null);
  const inviteCheckedRef = useRef(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError('');
      setSaveError('');

      if (!nextUser) {
        syncedPlayerRef.current = null;
        setPlayer(null);
        setScreen('home');
        setLoadingProfile(false);
        setAuthReady(true);
        return;
      }

      setLoadingProfile(true);
      try {
        const existing = await loadPlayerFromCloud(nextUser.uid);
        if (existing) {
          syncedPlayerRef.current = existing;
          setPlayer(existing);
        } else {
          syncedPlayerRef.current = null;
          setPlayer(null);
          setNameInput(sanitizePlayerName(nextUser.displayName ?? ''));
        }
      } catch (err) {
        console.error('Failed to load player profile:', err);
        setAuthError('تعذر تحميل بيانات حسابك الآن. تأكد من الاتصال وحاول مرة أخرى.');
      } finally {
        setLoadingProfile(false);
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  // Auto-open join modal if user landed via ?room=12345 invite link
  useEffect(() => {
    if (!player || inviteCheckedRef.current) return;
    inviteCheckedRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const rawCode = params.get('room');
    if (rawCode) {
      const clean = normalizeRoomCode(rawCode);
      if (isValidRoomCode(clean)) {
        setRoomModal({ open: true, tab: 'join', code: clean });
      }
      params.delete('room');
      const nextQuery = params.toString();
      const nextUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', nextUrl);
    }
  }, [player]);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setSubmitting(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error('Google sign-in failed:', err);
      setAuthError('تعذر تسجيل الدخول بحساب Google. حاول مرة أخرى.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    await writeQueueRef.current;
    await signOut(auth);
  };

  const handleCreateProfile = async () => {
    if (!user) return;
    if (!isValidPlayerName(nameInput)) {
      setFormError('اكتب اسمك (من حرفين إلى ٣٠ حرفاً) لتبدأ التحدي');
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      const created = await createPlayerInCloud(user.uid, nameInput);
      syncedPlayerRef.current = created;
      setPlayer(created);
      setScreen('home');
    } catch (err) {
      console.error('Failed to create player profile:', err);
      setFormError('تعذر حفظ الحساب الآن. حاول مرة أخرى.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRename = async (newName: string) => {
    if (!player) return;
    await writeQueueRef.current;
    const savedName = await updatePlayerNameInCloud(player.uid, newName);
    if (syncedPlayerRef.current) {
      syncedPlayerRef.current = { ...syncedPlayerRef.current, name: savedName };
    }
    setPlayer((prev) => (prev ? { ...prev, name: savedName } : prev));
  };

  const handleAnswerRecorded = (game: QuizGameKey, questionId: number, isCorrect: boolean) => {
    setSaveError('');

    // Optimistic UI update so points/rank/solved reflect immediately
    setPlayer((prev) => {
      if (!prev || prev.solved[game].includes(questionId)) return prev;
      const nextPoints = isCorrect ? prev.points + POINTS_PER_CORRECT : prev.points;
      return {
        ...prev,
        points: nextPoints,
        rankKey: getRank(nextPoints).key,
        solved: {
          ...prev.solved,
          [game]: [...prev.solved[game], questionId],
        },
      };
    });

    // Sequentially persist to Firestore against the last server-synced snapshot
    const run = async () => {
      const base = syncedPlayerRef.current;
      if (!base) return;
      try {
        const updated = await recordAnswerInCloud(base, game, questionId, isCorrect);
        syncedPlayerRef.current = updated;
        setPlayer(updated);
      } catch (err) {
        console.error('Auto-save answer failed:', err);
        setPlayer(syncedPlayerRef.current);
        setSaveError('تعذر حفظ آخر إجابة في السحابة. تأكد من اتصالك بالإنترنت.');
      }
    };

    writeQueueRef.current = writeQueueRef.current.then(run, run);
  };

  const handleRoundFinish = (game: QuizGameKey, score: number) => {
    setSaveError('');
    const run = async () => {
      const current = syncedPlayerRef.current;
      if (!current) return;
      try {
        const updated = await recordBestScoreInCloud(current, game, score);
        syncedPlayerRef.current = updated;
        setPlayer(updated);
      } catch (err) {
        console.error('Auto-save best score failed:', err);
        setSaveError('تعذر حفظ أفضل نتيجة الآن.');
      }
    };
    writeQueueRef.current = writeQueueRef.current.then(run, run);
  };

  const handleGuessWin = () => {
    setSaveError('');
    setPlayer((prev) => {
      if (!prev) return prev;
      const nextPoints = prev.points + GUESS_WIN_POINTS;
      return {
        ...prev,
        points: nextPoints,
        rankKey: getRank(nextPoints).key,
        bestScores: {
          ...prev.bestScores,
          guess: (prev.bestScores.guess ?? 0) + GUESS_WIN_POINTS,
        },
      };
    });

    const run = async () => {
      const base = syncedPlayerRef.current;
      if (!base) return;
      try {
        const updated = await recordGuessWinInCloud(base);
        syncedPlayerRef.current = updated;
        setPlayer(updated);
      } catch (err) {
        console.error('Auto-save guess win failed:', err);
        setPlayer(syncedPlayerRef.current);
        setSaveError('تعذر حفظ مكافأة الفوز (+50 نقطة) الآن.');
      }
    };
    writeQueueRef.current = writeQueueRef.current.then(run, run);
  };

  const handleOnlineWin = (mode: GameKey) => {
    setSaveError('');
    const updateGuessBest = mode === 'guess';
    setPlayer((prev) => {
      if (!prev) return prev;
      const nextPoints = prev.points + GUESS_WIN_POINTS;
      return {
        ...prev,
        points: nextPoints,
        rankKey: getRank(nextPoints).key,
        bestScores: {
          ...prev.bestScores,
          guess: updateGuessBest
            ? (prev.bestScores.guess ?? 0) + GUESS_WIN_POINTS
            : prev.bestScores.guess ?? 0,
        },
      };
    });

    const run = async () => {
      const base = syncedPlayerRef.current;
      if (!base) return;
      try {
        const updated = await recordOnlineWinInCloud(base, updateGuessBest);
        syncedPlayerRef.current = updated;
        setPlayer(updated);
      } catch (err) {
        console.error('Auto-save online win failed:', err);
        setPlayer(syncedPlayerRef.current);
        setSaveError('تعذر حفظ مكافأة الفوز (+50 نقطة) الآن.');
      }
    };
    writeQueueRef.current = writeQueueRef.current.then(run, run);
  };

  const handleSpendLifeline = (): boolean => {
    if (!player || player.points < LIFELINE_COST) return false;
    setSaveError('');

    setPlayer((prev) => {
      if (!prev || prev.points < LIFELINE_COST) return prev;
      const nextPoints = prev.points - LIFELINE_COST;
      return {
        ...prev,
        points: nextPoints,
        rankKey: getRank(nextPoints).key,
      };
    });

    const run = async () => {
      const base = syncedPlayerRef.current;
      if (!base || base.points < LIFELINE_COST) return;
      try {
        const updated = await spendLifelineInCloud(base);
        syncedPlayerRef.current = updated;
        setPlayer(updated);
      } catch (err) {
        console.error('Auto-save lifeline spend failed:', err);
        setPlayer(syncedPlayerRef.current);
        setSaveError('تعذر خصم تكلفة وسيلة المساعدة الآن. تأكد من اتصالك.');
      }
    };
    writeQueueRef.current = writeQueueRef.current.then(run, run);
    return true;
  };

  const handleStreakBonus = () => {
    setSaveError('');
    setPlayer((prev) => {
      if (!prev) return prev;
      const nextPoints = prev.points + STREAK_BONUS_POINTS;
      return {
        ...prev,
        points: nextPoints,
        rankKey: getRank(nextPoints).key,
      };
    });

    const run = async () => {
      const base = syncedPlayerRef.current;
      if (!base) return;
      try {
        const updated = await recordStreakBonusInCloud(base);
        syncedPlayerRef.current = updated;
        setPlayer(updated);
      } catch (err) {
        console.error('Auto-save streak bonus failed:', err);
        setPlayer(syncedPlayerRef.current);
        setSaveError('تعذر حفظ مكافأة السلسلة (+25 نقطة) الآن.');
      }
    };
    writeQueueRef.current = writeQueueRef.current.then(run, run);
  };

  const enterOnlineRoom = (room: RoomDoc) => {
    setRoomModal((prev) => ({ ...prev, open: false }));
    setActiveRoomCode(room.code);
    setActiveRoomInitial(room);
    setScreen('online');
  };

  const handleResetSolved = async (game: QuizGameKey, questionIds: number[]) => {
    if (!player) return;
    setSaveError('');
    await writeQueueRef.current;
    await resetGameSolvedInCloud(player.uid, game, questionIds);
    const base = syncedPlayerRef.current;
    if (base) {
      const next: PlayerState = {
        ...base,
        solved: { ...base.solved, [game]: [] },
      };
      syncedPlayerRef.current = next;
      setPlayer(next);
    }
  };

  // Loading state while checking auth session & profile
  if (!authReady || loadingProfile) {
    return (
      <main className="pitch-bg min-h-screen flex items-center justify-center px-4">
        <div className="card-surface w-full max-w-sm rounded-3xl p-8 text-center">
          <div
            className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-pitch-500 to-pitch-700 border border-gold-500/40 text-3xl anim-float"
            aria-hidden
          >
            ⚽
          </div>
          <p className="text-lg font-bold text-white/80">جاري تحميل حسابك...</p>
        </div>
      </main>
    );
  }

  // Signed-out login screen
  if (!user) {
    return (
      <main className="pitch-bg min-h-screen flex items-center justify-center px-4">
        <div className="card-surface anim-pop w-full max-w-md rounded-3xl p-8 text-center">
          <div
            className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-pitch-500 to-pitch-700 border border-gold-500/40 shadow-2xl shadow-pitch-500/30 anim-float text-4xl"
            aria-hidden
          >
            ⚽
          </div>
          <h1 className="font-display text-4xl">
            <span className="gold-text">Kora Break</span>
          </h1>
          <p className="mt-2 text-white/60 leading-relaxed">
            سجّل دخولك عشان اسمك ونقطك والرانك والأسئلة اللي حلّيتها تتحفظ تلقائيًا وتكمل من مكان ما وقفت في أي وقت
          </p>

          <div className="mt-6 space-y-3">
            <button
              onClick={() => void handleGoogleSignIn()}
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-gold-500 to-gold-600 py-4 text-lg font-black text-pitch-950 shadow-lg shadow-yellow-500/30 transition hover:scale-[1.02] hover:brightness-110 disabled:opacity-60"
            >
              <LogIn className="h-5 w-5" />
              {submitting ? 'جاري تسجيل الدخول...' : 'تسجيل الدخول بحساب Google'}
            </button>
            {authError && <p className="text-sm font-bold text-red-300 anim-shake">{authError}</p>}
            <div className="flex justify-center pt-1">
              <PWAInstallButton />
            </div>
          </div>
        </div>
        <OfflineIndicator />
      </main>
    );
  }

  // First-time signed-in user: choose display name
  if (!player) {
    return (
      <main className="pitch-bg min-h-screen flex items-center justify-center px-4">
        <div className="card-surface anim-pop w-full max-w-md rounded-3xl p-8 text-center">
          <div
            className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-pitch-500 to-pitch-700 border border-gold-500/40 shadow-2xl shadow-pitch-500/30 anim-float text-4xl"
            aria-hidden
          >
            ⚽
          </div>
          <h1 className="font-display text-4xl">
            <span className="gold-text">Kora Break</span>
          </h1>
          <p className="mt-2 text-white/60">اختر الاسم اللي هيظهر بيه رانكك وابدأ من ناشئ لأسطورة الكورة</p>

          <div className="mt-6 space-y-3">
            <input
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value);
                setFormError('');
              }}
              onKeyDown={(e) => e.key === 'Enter' && void handleCreateProfile()}
              placeholder="اكتب اسمك هنا..."
              maxLength={PLAYER_NAME_MAX}
              disabled={submitting}
              className="w-full rounded-2xl border border-white/15 bg-pitch-900/80 px-5 py-4 text-center text-lg font-bold text-white placeholder:text-white/30 transition"
            />
            {formError && <p className="text-sm font-bold text-red-300 anim-shake">{formError}</p>}
            <button
              onClick={() => void handleCreateProfile()}
              disabled={submitting}
              className="w-full rounded-2xl bg-gradient-to-l from-gold-500 to-gold-600 py-4 text-lg font-black text-pitch-950 shadow-lg shadow-yellow-500/30 transition hover:scale-[1.02] hover:brightness-110 disabled:opacity-60"
            >
              {submitting ? 'جاري الحفظ...' : 'يلا نبدأ! 🚀'}
            </button>
            <button
              onClick={() => void handleSignOut()}
              className="w-full rounded-2xl border border-white/15 py-2.5 text-sm font-bold text-white/60 transition hover:bg-white/10"
            >
              تغيير الحساب
            </button>
          </div>
        </div>
      </main>
    );
  }

  const goHome = () => setScreen('home');

  return (
    <main className="pitch-bg min-h-screen">
      <SoundToggle />
      <OfflineIndicator />
      {saveError && (
        <div className="mx-auto max-w-5xl px-4 pt-4">
          <div className="rounded-2xl border border-red-400/40 bg-red-500/15 px-4 py-2.5 text-center text-sm font-bold text-red-200">
            {saveError}
          </div>
        </div>
      )}
      {screen === 'home' && (
        <div className="pt-6">
          <div className="mx-auto max-w-5xl px-4">
            <ProgressCard
              player={player}
              onRename={handleRename}
              onSignOut={() => void handleSignOut()}
            />
          </div>
          <Home
            points={player.points}
            bestScores={player.bestScores}
            solved={player.solved}
            onPlay={(g) => setScreen(g)}
            onCreateRoom={() => setRoomModal({ open: true, tab: 'create', code: '' })}
            onJoinRoom={() => setRoomModal({ open: true, tab: 'join', code: '' })}
          />
        </div>
      )}
      {screen === 'career' && (
        <CareerGame
          player={player}
          onAnswerRecorded={handleAnswerRecorded}
          onRoundFinish={handleRoundFinish}
          onSpendLifeline={handleSpendLifeline}
          onStreakBonus={handleStreakBonus}
          onResetSolved={handleResetSolved}
          onExit={goHome}
        />
      )}
      {screen === 'bool' && (
        <BoolGame
          player={player}
          onAnswerRecorded={handleAnswerRecorded}
          onRoundFinish={handleRoundFinish}
          onSpendLifeline={handleSpendLifeline}
          onStreakBonus={handleStreakBonus}
          onResetSolved={handleResetSolved}
          onExit={goHome}
        />
      )}
      {screen === 'numbers' && (
        <NumbersGame
          player={player}
          onAnswerRecorded={handleAnswerRecorded}
          onRoundFinish={handleRoundFinish}
          onSpendLifeline={handleSpendLifeline}
          onStreakBonus={handleStreakBonus}
          onResetSolved={handleResetSolved}
          onExit={goHome}
        />
      )}
      {screen === 'guess' && (
        <GuessPlayerGame player={player} onWin={handleGuessWin} onExit={goHome} />
      )}
      {screen === 'online' && activeRoomCode && (
        <OnlineRoomScreen
          roomCode={activeRoomCode}
          initialRoom={activeRoomInitial}
          player={player}
          onWin={handleOnlineWin}
          onStreakBonus={handleStreakBonus}
          onCreateAnother={() => {
            setActiveRoomCode(null);
            setActiveRoomInitial(null);
            setScreen('home');
            setRoomModal({ open: true, tab: 'create', code: '' });
          }}
          onExit={() => {
            setActiveRoomCode(null);
            setActiveRoomInitial(null);
            setScreen('home');
          }}
        />
      )}
      {roomModal.open && (
        <OnlineRoomModal
          player={player}
          initialTab={roomModal.tab}
          initialCode={roomModal.code}
          onClose={() => setRoomModal((prev) => ({ ...prev, open: false }))}
          onRoomEntered={enterOnlineRoom}
        />
      )}
    </main>
  );
}

export default App;
