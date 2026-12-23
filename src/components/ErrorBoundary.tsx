import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled application error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="pitch-bg min-h-screen flex items-center justify-center px-4">
          <div className="card-surface w-full max-w-md rounded-3xl p-8 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-500/20 text-3xl" aria-hidden>
              ⚠️
            </div>
            <h1 className="font-display text-3xl text-white">حدث خطأ غير متوقع</h1>
            <p className="mt-3 text-sm text-white/60 leading-relaxed">
              تعذر تحميل أو حفظ البيانات الآن. تأكد من اتصالك بالإنترنت ثم أعد المحاولة.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-6 w-full rounded-2xl bg-gradient-to-l from-gold-500 to-gold-600 py-3 font-black text-pitch-950 transition hover:brightness-110"
            >
              إعادة تحميل الصفحة
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
