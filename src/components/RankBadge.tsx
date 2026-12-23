import { useState } from 'react';
import { Check, LogOut, Pencil, X } from 'lucide-react';
import {
  getRank,
  getNextRank,
  isValidPlayerName,
  PLAYER_NAME_MAX,
  progressToNext,
  type PlayerState,
} from '@/lib/rank';

export function RankBadge({ points, size = 'md' }: { points: number; size?: 'sm' | 'md' | 'lg' }) {
  const rank = getRank(points);
  const sizes = {
    sm: 'text-xs px-2 py-0.5 gap-1',
    md: 'text-sm px-3 py-1 gap-1.5',
    lg: 'text-lg px-5 py-2 gap-2',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full bg-gradient-to-l ${rank.color} ${sizes[size]} font-bold text-pitch-950 shadow-lg ${rank.glow}`}
    >
      <span aria-hidden>{rank.icon}</span>
      <span>{rank.name}</span>
    </span>
  );
}

interface ProgressCardProps {
  player: PlayerState;
  onRename: (newName: string) => Promise<void>;
  onSignOut: () => void;
}

export function ProgressCard({ player, onRename, onSignOut }: ProgressCardProps) {
  const rank = getRank(player.points);
  const next = getNextRank(player.points);
  const { pct, remaining } = progressToNext(player.points);

  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState(player.name);
  const [nameError, setNameError] = useState('');
  const [saving, setSaving] = useState(false);

  const startEdit = () => {
    setNameDraft(player.name);
    setNameError('');
    setEditing(true);
  };

  const cancelEdit = () => {
    setEditing(false);
    setNameError('');
  };

  const saveEdit = async () => {
    if (!isValidPlayerName(nameDraft)) {
      setNameError('الاسم يجب أن يكون من حرفين إلى ٣٠ حرفاً');
      return;
    }
    setSaving(true);
    setNameError('');
    try {
      await onRename(nameDraft);
      setEditing(false);
    } catch {
      setNameError('تعذر حفظ الاسم الآن');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card-surface rounded-3xl p-6 sm:p-8 anim-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center gap-5 justify-between">
        <div className="flex items-center gap-4 min-w-0">
          <div
            className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${rank.color} text-3xl shadow-lg ${rank.glow} anim-float`}
            aria-hidden
          >
            {rank.icon}
          </div>
          <div className="min-w-0">
            <p className="text-white/50 text-sm">أهلاً بك</p>
            {editing ? (
              <div className="mt-1 space-y-1">
                <div className="flex items-center gap-2">
                  <input
                    value={nameDraft}
                    onChange={(e) => {
                      setNameDraft(e.target.value);
                      setNameError('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void saveEdit();
                      if (e.key === 'Escape') cancelEdit();
                    }}
                    maxLength={PLAYER_NAME_MAX}
                    disabled={saving}
                    className="w-40 sm:w-52 rounded-xl border border-white/20 bg-pitch-900/90 px-3 py-1.5 text-base font-bold text-white"
                  />
                  <button
                    onClick={() => void saveEdit()}
                    disabled={saving}
                    aria-label="حفظ الاسم"
                    className="rounded-xl bg-emerald-500/20 border border-emerald-400/40 p-2 text-emerald-300 transition hover:bg-emerald-500/30 disabled:opacity-50"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                  <button
                    onClick={cancelEdit}
                    disabled={saving}
                    aria-label="إلغاء"
                    className="rounded-xl bg-white/5 border border-white/15 p-2 text-white/70 transition hover:bg-white/10"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                {nameError && <p className="text-xs font-bold text-red-300">{nameError}</p>}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <h3 className="truncate text-2xl font-extrabold text-white">{player.name}</h3>
                <button
                  onClick={startEdit}
                  aria-label="تعديل الاسم"
                  className="shrink-0 rounded-lg p-1.5 text-white/40 transition hover:bg-white/10 hover:text-gold-300"
                >
                  <Pencil className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between gap-2">
          <div className="flex flex-col items-start sm:items-end gap-1.5">
            <div className="text-4xl font-black gold-text leading-none tabular-nums">
              {player.points.toLocaleString('ar-EG')}
            </div>
            <span className="text-white/60 text-sm">نقطة</span>
            <RankBadge points={player.points} size="sm" />
          </div>
          <button
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-pitch-900/70 px-3 py-1.5 text-xs font-bold text-white/70 transition hover:border-red-400/50 hover:text-red-200"
          >
            <LogOut className="h-3.5 w-3.5" /> تسجيل الخروج
          </button>
        </div>
      </div>

      <div className="mt-6">
        <div className="flex items-center justify-between text-sm mb-2">
          <span className="font-bold text-gold-400">
            {rank.icon} {rank.name}
          </span>
          {next ? (
            <span className="text-white/60">
              باقي{' '}
              <span className="font-bold text-gold-300 tabular-nums">
                {remaining.toLocaleString('ar-EG')}
              </span>{' '}
              نقطة على {next.name}
            </span>
          ) : (
            <span className="font-bold text-gold-300">وصلت للقمة! لا يوجد رانك أعلى</span>
          )}
        </div>
        <div className="timer-track h-4 w-full overflow-hidden rounded-full border border-white/10">
          <div
            className={`anim-progress h-full rounded-full bg-gradient-to-l ${rank.color} transition-all duration-700`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="mt-2 flex justify-between text-xs text-white/40 tabular-nums">
          <span>{rank.min.toLocaleString('ar-EG')}</span>
          <span>{next ? next.min.toLocaleString('ar-EG') : '∞'}</span>
        </div>
      </div>
    </div>
  );
}
