import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '@/lib/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 right-4 z-50 inline-flex items-center gap-2 rounded-2xl border border-amber-400/50 bg-amber-950/90 px-4 py-2 text-xs font-bold text-amber-200 shadow-xl backdrop-blur-md"
    >
      <WifiOff className="h-4 w-4 shrink-0 text-amber-300" />
      <span>وضع عدم الاتصال — يتم استخدام النسخة المحفوظة</span>
    </div>
  );
}
