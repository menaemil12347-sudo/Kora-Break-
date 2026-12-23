import { Volume2, VolumeX } from 'lucide-react';
import { playCorrectSound, useSoundMute } from '@/lib/sound';

export function SoundToggle() {
  const [muted, toggleMute] = useSoundMute();

  const handleClick = () => {
    const wasMuted = muted;
    toggleMute();
    if (wasMuted) {
      // Short confirmation chime when turning sound back on
      window.setTimeout(() => playCorrectSound(), 20);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={muted ? 'تشغيل المؤثرات الصوتية' : 'كتم المؤثرات الصوتية'}
      title={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
      className={`fixed top-3 left-3 z-40 inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-extrabold backdrop-blur-md transition hover:scale-105 ${
        muted
          ? 'border-white/15 bg-pitch-950/85 text-white/55 hover:text-white/80'
          : 'border-gold-500/45 bg-pitch-900/90 text-gold-200 shadow-lg shadow-gold-500/15'
      }`}
    >
      {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
      <span className="hidden sm:inline">{muted ? 'صامت' : 'الصوت'}</span>
    </button>
  );
}
