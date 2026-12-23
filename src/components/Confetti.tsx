import { useEffect, useRef } from 'react';

export function Confetti({ show }: { show: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!show || !ref.current) return;
    const host = ref.current;
    const colors = ['#d4af37', '#f5d76e', '#1f8a52', '#34b06b', '#ffffff'];
    const pieces: HTMLSpanElement[] = [];
    for (let i = 0; i < 40; i++) {
      const el = document.createElement('span');
      el.className = 'confetti-piece';
      el.style.left = `${Math.random() * 100}vw`;
      el.style.background = colors[i % colors.length];
      el.style.animationDuration = `${2 + Math.random() * 2}s`;
      el.style.animationDelay = `${Math.random() * 0.6}s`;
      el.style.transform = `rotate(${Math.random() * 360}deg)`;
      host.appendChild(el);
      pieces.push(el);
    }
    const t = setTimeout(() => {
      pieces.forEach((p) => p.remove());
    }, 4600);
    return () => {
      clearTimeout(t);
      pieces.forEach((p) => p.remove());
    };
  }, [show]);
  if (!show) return null;
  return <div ref={ref} aria-hidden />;
}
