import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Home,
  Link2,
  PlusCircle,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Confetti } from '@/components/Confetti';
import { OnlineGuessArena } from '@/components/OnlineGuessArena';
import { OnlineQuizArena } from '@/components/OnlineQuizArena';
import { famousPlayers, type FamousPlayer } from '@/data/players';
import {
  buildRoomInviteUrl,
  cancelWaitingRoom,
  getRoomModeLabel,
  readRoomSecret,
  subscribeRoom,
  subscribeRoomMoves,
  type RoomDoc,
  type RoomMoveDoc,
} from '@/lib/roomStore';
import { GUESS_WIN_POINTS, type GameKey, type PlayerState } from '@/lib/rank';
import { playWinSound } from '@/lib/sound';

interface Props {
  roomCode: string;
  initialRoom: RoomDoc | null;
  player: PlayerState;
  onWin: (mode: GameKey) => void;
  onStreakBonus: () => void;
  onCreateAnother: () => void;
  onExit: () => void;
}

function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => false);
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return Promise.resolve(ok);
  } catch {
    return Promise.resolve(false);
  }
}

function RevealCard({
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
        <span className="rounded-lg border border-gold-400/35 bg-gold-500/10 px-2 py-0.5 text-gold-200 tabular-nums">
          كرة ذهبية: {p.ballonDor.toLocaleString('ar-EG')}
        </span>
      </div>
    </div>
  );
}

export function OnlineRoomScreen({
  roomCode,
  initialRoom,
  player,
  onWin,
  onStreakBonus,
  onCreateAnother,
  onExit,
}: Props) {
  const [room, setRoom] = useState<RoomDoc | null>(initialRoom);
  const [deletedOrMissing, setDeletedOrMissing] = useState(false);
  const [moves, setMoves] = useState<RoomMoveDoc[]>([]);
  const [mySecretId, setMySecretId] = useState<number | null>(null);
  const [oppSecretId, setOppSecretId] = useState<number | null>(null);
  const [roomError, setRoomError] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [canceling, setCanceling] = useState(false);

  const rewardClaimedRef = useRef(false);
  const playerById = useMemo(() => new Map(famousPlayers.map((p) => [p.id, p])), []);

  // Subscribe to room document in real time
  useEffect(() => {
    const unsub = subscribeRoom(
      roomCode,
      (nextRoom) => {
        if (!nextRoom) {
          setDeletedOrMissing(true);
          setRoom(null);
          return;
        }
        setDeletedOrMissing(false);
        setRoom(nextRoom);
      },
      () => {
        setRoomError('انقطع الاتصال اللحظي بالغرفة. تحقق من الإنترنت.');
      }
    );
    return unsub;
  }, [roomCode]);

  const isHost = room ? room.hostUid === player.uid : false;
  const oppUid = room ? (isHost ? room.guestUid : room.hostUid) : null;
  const isGuessMode = room?.mode === 'guess';
  const canSubscribeMoves = Boolean(room && isGuessMode && room.guestUid);

  // Subscribe to guess-mode moves in real time
  useEffect(() => {
    if (!canSubscribeMoves || !room) return;
    const unsub = subscribeRoomMoves(
      roomCode,
      player.uid,
      room.hostUid === player.uid,
      (list) => setMoves(list),
      () => setRoomError('تعذر مزامنة سجل الأسئلة.')
    );
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomCode, player.uid, canSubscribeMoves]);

  // Restore my secret player ID on reload/reconnect
  useEffect(() => {
    if (!room || !isGuessMode || mySecretId !== null) return;
    if (room.status === 'waiting') return;
    readRoomSecret(roomCode, player.uid)
      .then((id) => {
        if (id !== null) setMySecretId(id);
      })
      .catch(() => {
        // Not chosen yet
      });
  }, [room, roomCode, player.uid, isGuessMode, mySecretId]);

  // Reveal opponent secret player ONLY when room finishes
  useEffect(() => {
    if (!room || !isGuessMode || room.status !== 'finished' || !oppUid || oppSecretId !== null) {
      return;
    }
    readRoomSecret(roomCode, oppUid)
      .then((id) => {
        if (id !== null) setOppSecretId(id);
      })
      .catch((err) => {
        console.error('Failed to reveal opponent secret:', err);
      });
  }, [room, roomCode, isGuessMode, oppUid, oppSecretId]);

  // Award +50 bonus points once when I win
  useEffect(() => {
    if (!room || room.status !== 'finished' || rewardClaimedRef.current) return;
    if (room.winnerUid === player.uid) {
      rewardClaimedRef.current = true;
      playWinSound();
      onWin(room.mode);
    }
  }, [room, player.uid, onWin]);

  const handleCopyCode = async () => {
    const ok = await copyText(roomCode);
    if (ok) {
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    }
  };

  const handleCopyInvite = async () => {
    const ok = await copyText(buildRoomInviteUrl(roomCode));
    if (ok) {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleCancelRoom = async () => {
    setCanceling(true);
    try {
      await cancelWaitingRoom(roomCode);
      onExit();
    } catch {
      setRoomError('تعذر إلغاء الغرفة الآن.');
      setCanceling(false);
    }
  };

  if (deletedOrMissing) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md items-center justify-center px-4">
        <div className="card-surface w-full rounded-3xl p-8 text-center">
          <h2 className="font-display text-3xl text-white">انتهت هذه الغرفة</h2>
          <p className="mt-2 text-sm text-white/60">تم إلغاء الغرفة أو لم تعد موجودة.</p>
          <button
            onClick={onExit}
            className="mt-6 w-full rounded-2xl bg-gradient-to-l from-gold-500 to-gold-600 py-3.5 font-black text-pitch-950"
          >
            العودة للرئيسية
          </button>
        </div>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md items-center justify-center px-4">
        <div className="card-surface w-full rounded-3xl p-8 text-center">
          <p className="text-lg font-bold text-white/80">جاري الاتصال بالغرفة #{roomCode}...</p>
        </div>
      </div>
    );
  }

  const myName = isHost ? room.hostName : room.guestName ?? player.name;
  const oppName = isHost ? room.guestName ?? 'الخصم' : room.hostName;
  const inviteUrl = buildRoomInviteUrl(room.code);

  // =================== WAITING LOBBY ===================
  if (room.status === 'waiting') {
    return (
      <div className="mx-auto flex min-h-screen max-w-xl items-center justify-center px-4 py-8">
        <div className="card-surface anim-pop w-full rounded-3xl p-7 text-center">
          <span className="inline-block rounded-full border border-gold-500/35 bg-gold-500/10 px-4 py-1 text-xs font-bold text-gold-200">
            {getRoomModeLabel(room.mode)} • ١ ضد ١ أونلاين
          </span>
          <h2 className="mt-3 font-display text-3xl text-white">الغرفة جاهزة!</h2>
          <p className="mt-1 text-sm text-white/60">
            أرسل كود الغرفة أو رابط الدعوة لصديقك للدخول فوراً من موبايله
          </p>

          <div
            dir="ltr"
            className="mt-5 rounded-2xl border border-gold-400/50 bg-pitch-950/80 py-5 text-5xl font-black tracking-[0.28em] text-gold-300 tabular-nums"
          >
            {room.code}
          </div>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            <button
              onClick={() => void handleCopyCode()}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-gold-500 to-gold-600 py-3 text-sm font-black text-pitch-950 transition hover:brightness-110"
            >
              {copiedCode ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copiedCode ? 'تم نسخ الكود!' : 'نسخ كود الغرفة'}
            </button>
            <button
              onClick={() => void handleCopyInvite()}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-gold-400/45 bg-gold-500/15 py-3 text-sm font-black text-gold-200 transition hover:bg-gold-500/25"
            >
              {copiedLink ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
              {copiedLink ? 'تم نسخ الرابط!' : 'نسخ رابط الدعوة'}
            </button>
          </div>

          <div
            dir="ltr"
            className="mt-3 truncate rounded-xl border border-white/10 bg-pitch-950/60 px-3 py-2 text-[11px] text-white/45"
          >
            {inviteUrl}
          </div>

          <div className="mt-6 flex items-center justify-center gap-2 text-sm font-bold text-emerald-300">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
            بانتظار انضمام خصمك...
          </div>

          {roomError && <p className="mt-3 text-sm font-bold text-red-300">{roomError}</p>}

          <div className="mt-6 flex gap-3">
            {isHost ? (
              <button
                onClick={() => void handleCancelRoom()}
                disabled={canceling}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border border-red-400/35 bg-red-500/10 py-3 text-sm font-bold text-red-200 transition hover:bg-red-500/20 disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" /> {canceling ? 'جاري الإلغاء...' : 'إلغاء الغرفة'}
              </button>
            ) : (
              <button
                onClick={onExit}
                className="flex-1 rounded-2xl border border-white/15 py-3 text-sm font-bold text-white/80 hover:bg-white/10"
              >
                رجوع للرئيسية
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // =================== FINISHED SCREEN ===================
  if (room.status === 'finished') {
    const iWon = room.winnerUid === player.uid;
    const isDraw = room.isDraw;
    const myPlayerObj = mySecretId !== null ? playerById.get(mySecretId) ?? null : null;
    const oppPlayerObj = oppSecretId !== null ? playerById.get(oppSecretId) ?? null : null;
    const myScore = isHost ? room.hostScore : room.guestScore;
    const oppScore = isHost ? room.guestScore : room.hostScore;

    return (
      <div className="mx-auto flex min-h-screen max-w-3xl items-center justify-center px-4 py-10">
        <Confetti show={iWon} />
        <div className="card-surface anim-pop w-full rounded-3xl p-8 text-center">
          <div className="text-6xl" aria-hidden>
            {iWon ? '🏆' : isDraw ? '🤝' : '😔'}
          </div>
          <h2 className="mt-3 font-display text-4xl">
            <span className="gold-text">
              {iWon
                ? `مبروك يا ${myName}! كسبت المواجهة`
                : isDraw
                  ? 'تعادل قوي بينكما!'
                  : `فاز ${oppName}!`}
            </span>
          </h2>
          <p className="mt-1 text-sm text-white/65">
            {getRoomModeLabel(room.mode)} • غرفة #{room.code}
          </p>

          {iWon && (
            <div className="mx-auto mt-4 inline-flex items-center gap-2 rounded-2xl border border-gold-400/50 bg-gold-500/15 px-5 py-2.5 text-base font-black text-gold-200">
              <Sparkles className="h-5 w-5" /> +{GUESS_WIN_POINTS.toLocaleString('ar-EG')} نقطة أُضيفت للرانك
            </div>
          )}

          {room.mode === 'guess' ? (
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {myPlayerObj && (
                <RevealCard
                  title={`لاعبك السري (${myName})`}
                  p={myPlayerObj}
                  highlighted={!iWon && !isDraw}
                />
              )}
              {oppPlayerObj && (
                <RevealCard
                  title={`لاعب ${oppName} السري`}
                  p={oppPlayerObj}
                  highlighted={iWon}
                />
              )}
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-2 gap-4">
              <div
                className={`rounded-2xl border p-5 ${
                  iWon ? 'border-emerald-400/60 bg-emerald-500/10' : 'border-white/15 bg-pitch-900/70'
                }`}
              >
                <div className="text-xs font-bold text-white/60">{myName} (أنت)</div>
                <div className="mt-1 text-4xl font-black text-white tabular-nums">
                  {myScore.toLocaleString('ar-EG')}
                </div>
              </div>
              <div
                className={`rounded-2xl border p-5 ${
                  !iWon && !isDraw
                    ? 'border-emerald-400/60 bg-emerald-500/10'
                    : 'border-white/15 bg-pitch-900/70'
                }`}
              >
                <div className="text-xs font-bold text-white/60">{oppName}</div>
                <div className="mt-1 text-4xl font-black text-white tabular-nums">
                  {oppScore.toLocaleString('ar-EG')}
                </div>
              </div>
            </div>
          )}

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <button
              onClick={onCreateAnother}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-gold-500 to-gold-600 py-3.5 text-base font-black text-pitch-950 transition hover:brightness-110"
            >
              <PlusCircle className="h-5 w-5" /> غرفة جديدة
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

  // =================== SELECTING / PLAYING ===================
  return (
    <div className="mx-auto max-w-6xl px-4 py-5 pb-16">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onExit}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-pitch-900/70 px-3.5 py-2 text-sm font-bold text-white/80 hover:bg-white/10"
        >
          <ArrowRight className="h-4 w-4" /> الرئيسية
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-xl border border-white/10 bg-pitch-900/70 px-3 py-2 text-xs font-bold text-white/75">
            {getRoomModeLabel(room.mode)}
          </span>
          <span
            dir="ltr"
            className="rounded-xl border border-gold-500/35 bg-gold-500/10 px-3 py-2 text-xs font-black tracking-widest text-gold-200 tabular-nums"
          >
            #{room.code}
          </span>
        </div>
      </div>

      {roomError && (
        <div className="mb-4 rounded-2xl border border-red-400/40 bg-red-500/15 px-4 py-2.5 text-center text-sm font-bold text-red-200">
          {roomError}
        </div>
      )}

      {room.mode === 'guess' ? (
        <OnlineGuessArena
          room={room}
          myUid={player.uid}
          mySecretId={mySecretId}
          moves={moves}
          onSecretLocked={(id) => setMySecretId(id)}
          onError={setRoomError}
        />
      ) : (
        <OnlineQuizArena
          room={room}
          myUid={player.uid}
          onStreakBonus={onStreakBonus}
          onError={setRoomError}
        />
      )}
    </div>
  );
}
