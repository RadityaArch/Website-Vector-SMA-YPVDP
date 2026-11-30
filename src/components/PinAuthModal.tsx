import { useState, type FormEvent } from 'react';
import { ArrowRight, Delete, X } from 'lucide-react';
import { loginEditorPin } from '../utils/api.ts';

interface PinAuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: () => void;
}

const KEYPAD_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function PinAuthModal({
  open,
  onClose,
  onAuthenticated,
}: PinAuthModalProps) {
  const [pin, setPin] = useState('');
  const [hasError, setHasError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleClose = () => {
    setPin('');
    setHasError(false);
    onClose();
  };

  const handleAppend = (digit: string) => {
    setHasError(false);
    setPin((prev) => (prev.length < 16 ? prev + digit : prev));
  };

  const handleBackspace = () => {
    setHasError(false);
    setPin((prev) => prev.slice(0, -1));
  };

  const handleSubmit = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!pin.trim()) {
      setHasError(true);
      return;
    }
    setSubmitting(true);
    setHasError(false);
    try {
      const result = await loginEditorPin(pin);
      if (result.authenticated) {
        setPin('');
        onAuthenticated();
      } else {
        setHasError(true);
      }
    } catch {
      setHasError(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Input PIN"
      onClick={handleClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a1d37]/55 backdrop-blur-[2px] p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xs surface-elevated rounded-[3px] p-4 space-y-3"
      >
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup"
            className="w-7 h-7 rounded-[2px] flex items-center justify-center text-[#5d7699] hover:text-[#0a1d37] hover:bg-[#ebf2fc] transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <input
              id="editor-pin-input"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              autoFocus
              aria-label="Input angka"
              aria-invalid={hasError}
              value={pin}
              onChange={(e) => {
                setHasError(false);
                setPin(e.target.value.replace(/[^0-9]/g, ''));
              }}
              className={`w-full h-12 px-3.5 rounded-[2px] bezel-recessed font-sans text-lg tracking-[0.28em] text-[#0a1d37] focus:outline-2 ${
                hasError
                  ? 'border border-[#dc2626] bg-[#fef2f2] focus:outline-[#dc2626]'
                  : 'focus:outline-[#1d4ed8]'
              }`}
            />
          </div>

          <div
            className="bezel-recessed rounded-[2px] p-2 grid grid-cols-3 gap-2 select-none"
            aria-label="Papan angka"
          >
            {KEYPAD_DIGITS.map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleAppend(digit)}
                className="h-11 rounded-[2px] pin-key font-sans text-sm font-semibold text-[#0a1d37] tabular-nums"
              >
                {digit}
              </button>
            ))}

            <button
              type="button"
              onClick={handleBackspace}
              aria-label="Hapus satu angka"
              className="h-11 rounded-[2px] pin-key flex items-center justify-center text-[#456084]"
            >
              <Delete className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => handleAppend('0')}
              className="h-11 rounded-[2px] pin-key font-sans text-sm font-semibold text-[#0a1d37] tabular-nums"
            >
              0
            </button>

            <button
              type="submit"
              disabled={submitting}
              aria-label="Masuk"
              className="h-11 rounded-[2px] btn-tactile flex items-center justify-center text-white disabled:opacity-60"
            >
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
