import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Dices,
  Eye,
  EyeOff,
  HelpCircle,
  Search,
  Target,
  X,
} from 'lucide-react';
import {
  buildDeductiveQuestions,
  CATEGORY_LABELS,
  famousPlayers,
  filterCandidates,
  pickRandomPlayer,
  type DeductiveQuestion,
  type FamousPlayer,
  type QAEntry,
  type QuestionCategory,
} from '@/data/players';
import {
  lockGuessSecretInRoom,
  resolveGuessPendingAction,
  submitGuessPendingAction,
  type RoomDoc,
  type RoomMoveDoc,
} from '@/lib/roomStore';
import { GUESS_WIN_POINTS } from '@/lib/rank';

const CATEGORIES: QuestionCategory[] = [
  'position',
  'league',
  'nationality',
  'club',
  'age',
  'ballonDor',
];

function StatBadges({ p }: { p: FamousPlayer }) {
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

interface Props {
  room: RoomDoc;
  myUid: string;
  mySecretId: number | null;
  moves: RoomMoveDoc[];
  onSecretLocked: (playerId: number) => void;
  onError: (msg: string) => void;
}

export function OnlineGuessArena({
  room,
  myUid,
  mySecretId,
  moves,
  onSecretLocked,
  onError,
}: Props) {
  const allQuestions = useMemo(() => buildDeductiveQuestions(famousPlayers), []);
  const questionById = useMemo(
    () => new Map(allQuestions.map((q) => [q.id, q])),
    [allQuestions]
  );
  const playerById = useMemo(
    () => new Map(famousPlayers.map((p) => [p.id, p])),
    []
  );

  const isHost = room.hostUid === myUid;
  const myName = isHost ? room.hostName : room.guestName ?? 'أنت';
  const oppName = isHost ? room.guestName ?? 'الخصم' : room.hostName;
  const myReady = isHost ? room.hostReady : room.guestReady;
  const oppReady = isHost ? room.guestReady : room.hostReady;
  const mySecret = mySecretId !== null ? playerById.get(mySecretId) ?? null : null;

  const isMyTurn = room.status === 'playing' && room.turnUid === myUid && !room.pendingKind;
  const awaitingReply =
    room.status === 'playing' && room.pendingKind !== null && room.pendingActorUid === myUid;

  const [selectSearch, setSelectSearch] = useState('');
  const [locking, setLocking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [hideSecret, setHideSecret] = useState(false);
  const [activeCategory, setActiveCategory] = useState<QuestionCategory>('league');
  const [questionSearch, setQuestionSearch] = useState('');
  const [showCandidates, setShowCandidates] = useState(false);
  const [candidateSearch, setCandidateSearch] = useState('');
  const [showGuessModal, setShowGuessModal] = useState(false);
  const [guessSearch, setGuessSearch] = useState('');

  const resolvingKeyRef = useRef<string | null>(null);

  // Automatic real-time responder when opponent asks a question or makes a guess
  useEffect(() => {
    if (
      room.status !== 'playing' ||
      !room.pendingKind ||
      !room.pendingActorUid ||
      room.pendingActorUid === myUid ||
      !mySecret
    ) {
      return;
    }

    const actionKey = `${room.moveCount}:${room.pendingActorUid}:${room.pendingKind}:${room.pendingQuestionId ?? ''}:${room.pendingGuessedPlayerId ?? ''}`;
    if (resolvingKeyRef.current === actionKey) return;
    resolvingKeyRef.current = actionKey;

    let answer = false;
    if (room.pendingKind === 'question' && room.pendingQuestionId) {
      const q = questionById.get(room.pendingQuestionId);
      answer = q ? q.test(mySecret) : false;
    } else if (room.pendingKind === 'guess' && room.pendingGuessedPlayerId !== null) {
      answer = room.pendingGuessedPlayerId === mySecret.id;
    }

    resolveGuessPendingAction(room, myUid, answer).catch((err) => {
      resolvingKeyRef.current = null;
      console.error('Failed to auto-reply to opponent:', err);
      onError('تعذر إرسال الرد التلقائي. تأكد من الاتصال.');
    });
  }, [room, myUid, mySecret, questionById, onError]);

  const myMoves = useMemo(() => moves.filter((m) => m.actorUid === myUid), [moves, myUid]);
  const oppMoves = useMemo(() => moves.filter((m) => m.actorUid !== myUid), [moves, myUid]);

  const myQA: QAEntry[] = useMemo(
    () =>
      myMoves
        .filter((m) => m.kind === 'question' && Boolean(m.questionId))
        .map((m) => ({
          questionId: m.questionId as string,
          label: m.label,
          answer: m.answer,
        })),
    [myMoves]
  );

  const myWrongIds = useMemo(
    () =>
      myMoves
        .filter((m) => m.kind === 'wrong_guess' && typeof m.guessedPlayerId === 'number')
        .map((m) => m.guessedPlayerId as number),
    [myMoves]
  );

  const askedMap = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const q of myQA) map.set(q.questionId, q.answer);
    return map;
  }, [myQA]);

  const myCandidates = useMemo(
    () =>
      filterCandidates(famousPlayers, myQA, allQuestions).filter(
        (p) => !myWrongIds.includes(p.id)
      ),
    [myQA, myWrongIds, allQuestions]
  );

  const filteredSelectPlayers = useMemo(() => {
    const q = selectSearch.trim().toLowerCase();
    if (!q) return famousPlayers;
    return famousPlayers.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.club.toLowerCase().includes(q) ||
        p.nationality.toLowerCase().includes(q) ||
        p.league.toLowerCase().includes(q)
    );
  }, [selectSearch]);

  const filteredQuestions = useMemo(() => {
    const q = questionSearch.trim().toLowerCase();
    return allQuestions.filter((item) => {
      if (q) return item.label.toLowerCase().includes(q);
      return item.category === activeCategory;
    });
  }, [allQuestions, activeCategory, questionSearch]);

  const filteredCandidates = useMemo(() => {
    const q = candidateSearch.trim().toLowerCase();
    if (!q) return myCandidates;
    return myCandidates.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.club.toLowerCase().includes(q) ||
        p.nationality.toLowerCase().includes(q)
    );
  }, [myCandidates, candidateSearch]);

  const filteredGuessPool = useMemo(() => {
    const q = guessSearch.trim().toLowerCase();
    const pool = famousPlayers.filter((p) => !myWrongIds.includes(p.id));
    if (!q) return pool;
    return pool.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.club.toLowerCase().includes(q) ||
        p.nationality.toLowerCase().includes(q)
    );
  }, [guessSearch, myWrongIds]);

  const handleLockSecret = async (p: FamousPlayer) => {
    setLocking(true);
    onError('');
    try {
      await lockGuessSecretInRoom(room.code, myUid, p.id);
      onSecretLocked(p.id);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'تعذر حفظ لاعبك السري. حاول مرة أخرى.');
    } finally {
      setLocking(false);
    }
  };

  const handleAsk = async (q: DeductiveQuestion) => {
    if (!isMyTurn || submitting || askedMap.has(q.id)) return;
    setSubmitting(true);
    onError('');
    try {
      await submitGuessPendingAction(room.code, myUid, {
        kind: 'question',
        questionId: q.id,
        label: q.label,
      });
    } catch (err) {
      onError(err instanceof Error ? err.message : 'تعذر إرسال سؤالك.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGuess = async (p: FamousPlayer) => {
    if (!isMyTurn || submitting) return;
    setShowGuessModal(false);
    setGuessSearch('');
    setSubmitting(true);
    onError('');
    try {
      await submitGuessPendingAction(room.code, myUid, {
        kind: 'guess',
        guessedPlayerId: p.id,
        label: `خمّن اللاعب: ${p.name}`,
      });
    } catch (err) {
      onError(err instanceof Error ? err.message : 'تعذر إرسال التخمين.');
    } finally {
      setSubmitting(false);
    }
  };

  // =================== SELECTING PHASE ===================
  if (room.status === 'selecting') {
    if (myReady && mySecret) {
      return (
        <div className="card-surface mx-auto max-w-2xl rounded-3xl p-8 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300">
            <Check className="h-7 w-7" />
          </div>
          <h2 className="font-display text-3xl text-white">تم حفظ لاعبك السري!</h2>
          <p className="mt-2 text-sm text-white/65">
            لاعبك محفوظ بسرية تامة ولا يمكن لـ <span className="font-bold text-gold-300">{oppName}</span> رؤيته حتى نهاية الجيم.
          </p>
          <div className="mt-5 rounded-2xl border border-gold-500/35 bg-pitch-950/70 p-4 text-right">
            <div className="text-xl font-black text-white">{mySecret.name}</div>
            <StatBadges p={mySecret} />
          </div>
          <div className="mt-6 rounded-2xl border border-white/10 bg-pitch-900/70 px-4 py-3 text-sm font-bold text-gold-200">
            بانتظار {oppName} لاختيار لاعبه السري...
          </div>
        </div>
      );
    }

    return (
      <div className="card-surface rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-3xl text-white">اختر لاعبك السري</h2>
            <p className="mt-1 text-sm text-white/60">
              {oppReady
                ? `${oppName} اختار لاعبه وجاهز! اختر أنت لتبدأ المباراة فوراً.`
                : `انضم ${oppName} للغرفة! اختارا معاً في نفس اللحظة.`}
            </p>
          </div>
          <button
            disabled={locking}
            onClick={() => void handleLockSecret(pickRandomPlayer(famousPlayers))}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-l from-gold-500 to-gold-600 px-5 py-2.5 text-sm font-black text-pitch-950 transition hover:brightness-110 disabled:opacity-50"
          >
            <Dices className="h-4 w-4" /> اختيار عشوائي
          </button>
        </div>

        <div className="relative mt-4">
          <Search className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
          <input
            value={selectSearch}
            onChange={(e) => setSelectSearch(e.target.value)}
            placeholder="ابحث بالاسم أو النادي أو الجنسية أو الدوري..."
            className="w-full rounded-2xl border border-white/15 bg-pitch-950/80 py-3 pr-11 pl-4 text-sm font-semibold text-white placeholder:text-white/35 focus:border-gold-400 focus:outline-none"
          />
        </div>

        <div className="mt-4 grid max-h-[55vh] gap-3 overflow-y-auto pl-1 sm:grid-cols-2 lg:grid-cols-3">
          {filteredSelectPlayers.map((p) => (
            <button
              key={p.id}
              disabled={locking}
              onClick={() => void handleLockSecret(p)}
              className="rounded-2xl border border-white/10 bg-pitch-900/75 p-4 text-right transition hover:border-gold-400/60 hover:bg-pitch-800/80 disabled:opacity-50"
            >
              <div className="text-base font-extrabold text-white">{p.name}</div>
              <StatBadges p={p} />
            </button>
          ))}
        </div>
      </div>
    );
  }

  // =================== PLAYING PHASE ===================
  return (
    <div className="space-y-4">
      {/* Turn status banner */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-sm font-black ${
          isMyTurn
            ? 'border-gold-400/60 bg-gold-500/15 text-gold-200'
            : awaitingReply
              ? 'border-sky-400/50 bg-sky-500/15 text-sky-200'
              : 'border-white/15 bg-pitch-900/70 text-white/75'
        }`}
      >
        <span>
          {awaitingReply
            ? `تم إرسال حركتك — بانتظار رد ${oppName} التلقائي...`
            : isMyTurn
              ? 'دورك الآن! اسأل سؤالاً أو خمّن اسم لاعب خصمك'
              : `دور ${oppName} الآن — سيظهر سؤاله والرد لحظياً`}
        </span>
        <span className="text-xs font-bold opacity-80">
          {myName} ضد {oppName}
        </span>
      </div>

      {/* Pinned secret player */}
      {mySecret && (
        <div className="card-surface rounded-2xl border border-gold-500/35 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex-1">
              <div className="text-xs font-bold text-gold-300">
                لاعبك السري (مخفي عن {oppName} حتى نهاية الجيم)
              </div>
              {hideSecret ? (
                <div className="mt-1 text-sm font-bold text-white/45">
                  مخفي عن الشاشة • اضغط «إظهار» لرؤية بيانات لاعبك
                </div>
              ) : (
                <>
                  <div className="mt-0.5 text-2xl font-black text-white">{mySecret.name}</div>
                  <StatBadges p={mySecret} />
                </>
              )}
            </div>
            <button
              onClick={() => setHideSecret((h) => !h)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-pitch-900/80 px-3.5 py-2 text-xs font-bold text-white/80 hover:bg-white/10"
            >
              {hideSecret ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              {hideSecret ? 'إظهار' : 'إخفاء'}
            </button>
          </div>
        </div>
      )}

      {/* Last move banner */}
      {room.lastMoveLabel && room.lastMoveActorUid && (
        <div
          className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-sm ${
            room.lastMoveKind === 'wrong_guess'
              ? 'border-red-400/40 bg-red-500/10 text-red-200'
              : room.lastMoveAnswer
                ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-100'
                : 'border-white/15 bg-pitch-900/70 text-white/85'
          }`}
        >
          <div>
            <span className="font-extrabold">
              {room.lastMoveActorUid === myUid ? myName : oppName}:
            </span>{' '}
            {room.lastMoveLabel}
          </div>
          {room.lastMoveKind === 'question' && room.lastMoveAnswer !== null && (
            <span
              className={`rounded-lg px-3 py-1 text-xs font-black ${
                room.lastMoveAnswer
                  ? 'bg-emerald-500/30 text-emerald-200'
                  : 'bg-red-500/30 text-red-200'
              }`}
            >
              {room.lastMoveAnswer ? 'نعم ✓' : 'لا ✗'}
            </span>
          )}
          {room.lastMoveKind === 'wrong_guess' && (
            <span className="rounded-lg bg-red-500/30 px-3 py-1 text-xs font-black text-red-200">
              تخمين خاطئ
            </span>
          )}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Questions & Guess */}
        <div className="space-y-4 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              onClick={() => setShowCandidates((s) => !s)}
              className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-pitch-900/80 px-4 py-2.5 text-sm font-bold text-white hover:bg-white/10 tabular-nums"
            >
              <HelpCircle className="h-4 w-4 text-gold-300" />
              الاحتمالات المتبقية: {myCandidates.length.toLocaleString('ar-EG')} لاعب
              {showCandidates ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>

            <button
              onClick={() => setShowGuessModal(true)}
              disabled={!isMyTurn || submitting}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-l from-gold-500 to-gold-600 px-5 py-2.5 text-sm font-black text-pitch-950 transition hover:brightness-110 disabled:opacity-40"
            >
              <Target className="h-4 w-4" /> خمّن اسم اللاعب مباشرة
            </button>
          </div>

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
                      <StatBadges p={p} />
                    </div>
                    <button
                      disabled={!isMyTurn || submitting}
                      onClick={() => void handleGuess(p)}
                      className="rounded-xl border border-gold-400/50 bg-gold-500/15 px-3 py-1.5 text-xs font-black text-gold-200 transition hover:bg-gold-500 hover:text-pitch-950 disabled:opacity-40"
                    >
                      خمّن
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="card-surface rounded-3xl p-5">
            <h3 className="text-lg font-black text-white">اسأل سؤالاً استنتاجياً</h3>
            <p className="mt-0.5 text-xs text-white/55">
              يصل سؤالك لحظياً لجهاز {oppName} ويظهر لك الرد التلقائي «نعم / لا» فوراً.
            </p>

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
                placeholder="ابحث في الأسئلة (ريال مدريد، مصرية، كرة ذهبية)..."
                className="w-full rounded-xl border border-white/15 bg-pitch-950/70 py-2.5 pr-10 pl-3 text-sm text-white placeholder:text-white/35 focus:border-gold-400 focus:outline-none"
              />
            </div>

            <div className="mt-4 grid max-h-[42vh] gap-2 overflow-y-auto pl-1 sm:grid-cols-2">
              {filteredQuestions.map((q) => {
                const alreadyAsked = askedMap.has(q.id);
                const prevAns = askedMap.get(q.id);
                return (
                  <button
                    key={q.id}
                    disabled={alreadyAsked || !isMyTurn || submitting}
                    onClick={() => void handleAsk(q)}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-right text-sm font-bold transition ${
                      alreadyAsked
                        ? 'cursor-default border-white/5 bg-pitch-950/50 text-white/45'
                        : isMyTurn
                          ? 'border-white/10 bg-pitch-900/75 text-white hover:border-gold-400/60 hover:bg-pitch-800/80'
                          : 'cursor-not-allowed border-white/10 bg-pitch-900/40 text-white/45'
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

        {/* Live Q&A Logs */}
        <div className="space-y-4">
          <div className="card-surface rounded-3xl p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-white">أسئلتك ({myName})</h3>
              <span className="text-xs text-white/50 tabular-nums">
                {myMoves.length.toLocaleString('ar-EG')} حركة
              </span>
            </div>
            <div className="mt-3 max-h-56 space-y-2 overflow-y-auto pl-1">
              {myMoves.length === 0 ? (
                <p className="text-xs text-white/40">لم تسأل بعد.</p>
              ) : (
                myMoves.map((m) => (
                  <div
                    key={m.index}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-pitch-950/60 px-3 py-2 text-xs"
                  >
                    <span className="text-white/85">{m.label}</span>
                    <span
                      className={`inline-flex shrink-0 items-center gap-0.5 rounded-lg px-2 py-0.5 font-black ${
                        m.answer ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'
                      }`}
                    >
                      {m.answer ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                      {m.kind === 'question' ? (m.answer ? 'نعم' : 'لا') : m.answer ? 'صح' : 'خطأ'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="card-surface rounded-3xl p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-white">أسئلة {oppName}</h3>
              <span className="text-xs text-white/50 tabular-nums">
                {oppMoves.length.toLocaleString('ar-EG')} حركة
              </span>
            </div>
            <div className="mt-3 max-h-56 space-y-2 overflow-y-auto pl-1">
              {oppMoves.length === 0 ? (
                <p className="text-xs text-white/40">لم يسأل بعد.</p>
              ) : (
                oppMoves.map((m) => (
                  <div
                    key={m.index}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-pitch-950/60 px-3 py-2 text-xs"
                  >
                    <span className="text-white/85">{m.label}</span>
                    <span
                      className={`inline-flex shrink-0 items-center gap-0.5 rounded-lg px-2 py-0.5 font-black ${
                        m.answer ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'
                      }`}
                    >
                      {m.answer ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                      {m.kind === 'question' ? (m.answer ? 'نعم' : 'لا') : m.answer ? 'صح' : 'خطأ'}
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
              <h3 className="font-display text-2xl text-gold-300">خمّن لاعب {oppName}</h3>
              <button
                onClick={() => setShowGuessModal(false)}
                className="rounded-xl border border-white/15 p-2 text-white/70 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-white/60">
              لو خمنت صح تفوز فوراً وتأخذ +{GUESS_WIN_POINTS.toLocaleString('ar-EG')} نقطة! ولو خطأ ينتقل الدور لـ {oppName}.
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
                  onClick={() => void handleGuess(p)}
                  className="w-full rounded-xl border border-white/10 bg-pitch-900/75 p-3 text-right transition hover:border-gold-400 hover:bg-pitch-800/85"
                >
                  <div className="text-sm font-extrabold text-white">{p.name}</div>
                  <StatBadges p={p} />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
