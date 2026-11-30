import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

function formatReadableError(rawMessage: string): string {
  try {
    const parsed = JSON.parse(rawMessage) as {
      error?: string;
      operationType?: string;
      path?: string;
    };
    if (parsed && typeof parsed === 'object' && parsed.error) {
      return `Operasi Firestore (${parsed.operationType || 'read'} pada ${parsed.path || 'dokumen'}) gagal: ${parsed.error}`;
    }
  } catch {
    // Plain error string
  }
  return rawMessage || 'Terjadi kesalahan pada aplikasi.';
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: formatReadableError(error.message),
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Uncaught application error:', error, errorInfo);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#f6f9fe] text-[#0a1d37] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#bfd1ea] rounded-[3px] p-6 space-y-4 shadow-sm">
            <div className="flex items-center gap-3 text-[#b91c1c]">
              <AlertTriangle className="w-6 h-6 shrink-0" aria-hidden="true" />
              <h1 className="text-lg font-bold">
                Terjadi Gangguan Koneksi atau Akses Data
              </h1>
            </div>
            <p className="text-sm text-[#334e73] leading-relaxed">
              {this.state.message}
            </p>
            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-[3px] text-xs font-semibold text-white bg-[#1d4ed8] hover:bg-[#1e40af]"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Muat Ulang Halaman
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
