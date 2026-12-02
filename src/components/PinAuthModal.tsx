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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a1d37]/60 dark:bg-black/75 backdrop-blur-md p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xs clay-card rounded-2xl p-5 space-y-3.5"
      >
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup"
            className="w-9 h-9 rounded-xl clay-inset flex items-center justify-center text-[#456084] dark:text-[#9aa8c4] hover:text-[#111827] dark:hover:text-[#f2efe4] transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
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
              className={`w-full h-14 px-4 rounded-xl clay-inset font-sans text-xl tracking-[0.3em] text-[#111827] dark:text-[#f2efe4] focus:outline-2 ${
                hasError
                  ? 'border border-[#e0242d] bg-[#fef2f2] dark:bg-[#450a0a]/60 focus:outline-[#e0242d]'
                  : 'focus:outline-[#2563eb] dark:focus:outline-[#33c7f2]'
              }`}
            />
          </div>

          <div
            className="clay-inset rounded-xl p-2.5 grid grid-cols-3 gap-2.5 select-none"
            aria-label="Papan angka"
          >
            {KEYPAD_DIGITS.map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleAppend(digit)}
                className="h-12 rounded-xl pin-key font-sans text-sm font-extrabold text-[#111827] dark:text-[#f2efe4] tabular-nums"
              >
                {digit}
              </button>
            ))}

            <button
              type="button"
              onClick={handleBackspace}
              aria-label="Hapus satu angka"
              className="h-12 rounded-xl pin-key flex items-center justify-center text-[#4b5c78] dark:text-[#9aa8c4]"
            >
              <Delete className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => handleAppend('0')}
              className="h-12 rounded-xl pin-key font-sans text-sm font-extrabold text-[#111827] dark:text-[#f2efe4] tabular-nums"
            >
              0
            </button>

            <button
              type="submit"
              disabled={submitting}
              aria-label="Masuk"
              className="h-12 rounded-xl btn-tactile flex items-center justify-center text-white disabled:opacity-60"
            >
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
