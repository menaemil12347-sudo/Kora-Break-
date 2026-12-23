import { useState } from 'react';
import {
  HelpCircle,
  KeyRound,
  PlusCircle,
  Scale,
  Shirt,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  createOnlineRoom,
  isValidRoomCode,
  joinOnlineRoom,
  normalizeRoomCode,
  type RoomDoc,
} from '@/lib/roomStore';
import { GUESS_WIN_POINTS, type GameKey, type PlayerState } from '@/lib/rank';

export type RoomModalTab = 'create' | 'join';

interface Props {
  player: PlayerState;
  initialTab: RoomModalTab;
  initialCode?: string;
  onClose: () => void;
  onRoomEntered: (room: RoomDoc) => void;
}

const MODE_OPTIONS: Array<{
  id: GameKey;
  title: string;
  desc: string;
  icon: JSX.Element;
}> = [
  {
    id: 'guess',
    title: 'تخمين لاعب الخصم',
    desc: 'أسئلة نعم / لا سرية ومباشرة بينكما',
    icon: <HelpCircle className="h-5 w-5" />,
  },
  {
    id: 'career',
    title: 'خمن اللاعب من مسيرته',
    desc: 'نفس ٨ لاعبين والوقت لكما معاً',
    icon: <Shirt className="h-5 w-5" />,
  },
  {
    id: 'bool',
    title: 'أسرار الكورة: صح أم خطأ',
    desc: '٨ جمل سريعة — من يجمع نقاط أكثر؟',
    icon: <Scale className="h-5 w-5" />,
  },
  {
    id: 'numbers',
    title: 'تحدي الأرقام والبطولات',
    desc: '٨ أسئلة أرقام وتاريخ متزامنة لحظياً',
    icon: <Trophy className="h-5 w-5" />,
  },
];

export function OnlineRoomModal({
  player,
  initialTab,
  initialCode = '',
  onClose,
  onRoomEntered,
}: Props) {
  const [tab, setTab] = useState<RoomModalTab>(initialTab);
  const [selectedMode, setSelectedMode] = useState<GameKey>('guess');
  const [joinCode, setJoinCode] = useState(() => normalizeRoomCode(initialCode));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async () => {
    setBusy(true);
    setError('');
    try {
      const room = await createOnlineRoom(player, selectedMode);
      onRoomEntered(room);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إنشاء الغرفة الآن. حاول مرة أخرى.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async () => {
    const clean = normalizeRoomCode(joinCode);
    if (!isValidRoomCode(clean)) {
      setError('اكتب كود الغرفة المكون من ٥ أرقام كاملة.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      const room = await joinOnlineRoom(clean, player);
      onRoomEntered(room);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر الانضمام للغرفة. تأكد من الكود.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="card-surface anim-pop w-full max-w-lg rounded-3xl p-6 text-right">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-gold-500 to-gold-600 text-pitch-950">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-2xl text-white">غرف اللعب الأونلاين</h2>
              <p className="text-xs text-white/55">
                ١ ضد ١ مباشر من موبايلات مختلفة • الفائز +{GUESS_WIN_POINTS.toLocaleString('ar-EG')} نقطة
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl border border-white/15 p-2 text-white/70 transition hover:bg-white/10"
            aria-label="إغلاق"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="mt-5 grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-pitch-950/70 p-1.5">
          <button
            onClick={() => {
              setTab('create');
              setError('');
            }}
            className={`inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-black transition ${
              tab === 'create'
                ? 'bg-gradient-to-l from-gold-500 to-gold-600 text-pitch-950'
                : 'text-white/70 hover:bg-white/5'
            }`}
          >
            <PlusCircle className="h-4 w-4" /> إنشاء غرفة
          </button>
          <button
            onClick={() => {
              setTab('join');
              setError('');
            }}
            className={`inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-black transition ${
              tab === 'join'
                ? 'bg-gradient-to-l from-gold-500 to-gold-600 text-pitch-950'
                : 'text-white/70 hover:bg-white/5'
            }`}
          >
            <KeyRound className="h-4 w-4" /> انضمام لغرفة
          </button>
        </div>

        {tab === 'create' ? (
          <div className="mt-5 space-y-3">
            <div className="text-xs font-bold text-white/60">اختر وضع اللعب للغرفة:</div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {MODE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setSelectedMode(opt.id)}
                  className={`rounded-2xl border p-3.5 text-right transition ${
                    selectedMode === opt.id
                      ? 'border-gold-400 bg-gold-500/15 text-gold-100'
                      : 'border-white/10 bg-pitch-900/70 text-white/75 hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center gap-2 font-extrabold text-sm">
                    <span className={selectedMode === opt.id ? 'text-gold-300' : 'text-white/60'}>
                      {opt.icon}
                    </span>
                    {opt.title}
                  </div>
                  <p className="mt-1 text-[11px] opacity-70">{opt.desc}</p>
                </button>
              ))}
            </div>

            {error && <p className="text-center text-sm font-bold text-red-300 anim-shake">{error}</p>}

            <button
              onClick={() => void handleCreate()}
              disabled={busy}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-gold-500 to-gold-600 py-3.5 text-base font-black text-pitch-950 shadow-lg shadow-yellow-500/25 transition hover:brightness-110 disabled:opacity-60"
            >
              <PlusCircle className="h-5 w-5" />
              {busy ? 'جاري إنشاء الغرفة...' : 'إنشاء غرفة والحصول على الكود'}
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            <p className="text-sm text-white/70">
              اكتب كود الغرفة المكون من <span className="font-extrabold text-gold-300">٥ أرقام</span> اللي أرسله لك صديقك:
            </p>
            <input
              autoFocus
              dir="ltr"
              inputMode="numeric"
              value={joinCode}
              onChange={(e) => {
                setJoinCode(normalizeRoomCode(e.target.value));
                setError('');
              }}
              onKeyDown={(e) => e.key === 'Enter' && void handleJoin()}
              placeholder="12345"
              maxLength={5}
              className="w-full rounded-2xl border border-white/15 bg-pitch-950/80 py-4 text-center text-3xl font-black tracking-[0.35em] text-gold-300 placeholder:text-white/20 focus:border-gold-400 focus:outline-none tabular-nums"
            />

            {error && <p className="text-center text-sm font-bold text-red-300 anim-shake">{error}</p>}

            <button
              onClick={() => void handleJoin()}
              disabled={busy || joinCode.length !== 5}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-gold-500 to-gold-600 py-3.5 text-base font-black text-pitch-950 shadow-lg shadow-yellow-500/25 transition hover:brightness-110 disabled:opacity-50"
            >
              <KeyRound className="h-5 w-5" />
              {busy ? 'جاري الدخول للغرفة...' : 'دخول الغرفة الآن'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
