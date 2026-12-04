import { useEffect, useState, type FormEvent } from 'react';
import { Cloud, RotateCcw, Save, X } from 'lucide-react';
import { useEdit } from '../contexts/EditContext.tsx';
import { formatReadableClientError } from '../utils/media.ts';

export function InlineEditModal() {
  const edit = useEdit();
  const target = edit?.activeInlineTarget ?? null;

  const [value, setValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!edit || !target) return;
    setValue(edit.resolveTargetValue(target));
    setErrorMsg('');
    setSaving(false);
  }, [edit, target]);

  if (!edit || !target) return null;

  const isMultiline = 'multiline' in target && Boolean(target.multiline);
  const defaultValue = edit.resolveTargetDefaultValue(target);
  const canReset = Boolean(defaultValue) && value !== defaultValue;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    try {
      await edit.saveInlineTarget(target, value);
      edit.closeInlineEdit();
    } catch (err) {
      setErrorMsg(
        formatReadableClientError(err, 'Gagal menyimpan perubahan teks.')
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConnectAndRetry = async () => {
    setSaving(true);
    setErrorMsg('');
    try {
      await edit.connectGoogleAdmin();
    } catch (err) {
      setErrorMsg(
        formatReadableClientError(err, 'Gagal menghubungkan akun Google Admin.')
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="inline-edit-modal-title"
      className="fixed inset-0 z-50 bg-[#070b14]/75 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-xl skeuo-card rounded-2xl overflow-hidden">
        <div className="h-1.5 w-full retro-stripe-bar" aria-hidden="true" />
        <header className="oled-housing text-white px-6 py-4 flex items-center justify-between gap-4 border-b border-white/10">
          <div className="min-w-0">
            <div className="text-[11px] font-serif italic text-[#fbbf24]">
              Edit Teks Langsung
            </div>
            <h2
              id="inline-edit-modal-title"
              className="text-base font-extrabold truncate"
            >
              {target.label}
            </h2>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => edit.closeInlineEdit()}
            aria-label="Tutup dialog edit teks"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {edit.readOnlyStorage && !edit.isGoogleAdmin && (
            <div
              role="note"
              className="text-xs font-medium text-[#1e3a8a] dark:text-[#bfdbfe] bg-[#eff6ff] dark:bg-[#172a4a] border border-[#bfdbfe] dark:border-[#2a4576] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2"
            >
              <span>
                Server read-only aktif. Hubungkan Google Admin untuk menyimpan ke
                Firebase Firestore.
              </span>
              <button
                type="button"
                disabled={saving}
                onClick={handleConnectAndRetry}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-extrabold text-white skeuo-btn-primary shrink-0"
              >
                <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                Hubungkan Google
              </button>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="text-xs font-bold text-[#b91c1c] dark:text-[#fca5a5] bg-[#fef2f2] dark:bg-[#3b151a] border border-[#fecaca] dark:border-[#7f1d1d] rounded-xl px-4 py-3"
            >
              {errorMsg}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-2 gap-2">
              <label
                htmlFor="inline-edit-input"
                className="text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc]"
              >
                Nilai Teks
              </label>
              <span className="text-[11px] font-semibold text-[#334155] dark:text-[#cbd5e1] tabular-nums">
                {value.length} karakter
              </span>
            </div>

            {isMultiline ? (
              <textarea
                id="inline-edit-input"
                rows={5}
                autoFocus
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="w-full px-4 py-3 rounded-xl skeuo-well text-sm font-medium text-[#0b1322] dark:text-[#f8fafc] focus:outline-2 focus:outline-[#2563eb]"
              />
            ) : (
              <input
                id="inline-edit-input"
                type="text"
                autoFocus
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="w-full px-4 py-3 rounded-xl skeuo-well text-sm font-medium text-[#0b1322] dark:text-[#f8fafc] focus:outline-2 focus:outline-[#2563eb]"
              />
            )}
          </div>

          <div className="pt-3 border-t border-slate-300/50 dark:border-white/10 flex flex-wrap items-center justify-between gap-2.5">
            {canReset ? (
              <button
                type="button"
                disabled={saving}
                onClick={() => setValue(defaultValue)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-extrabold text-[#334155] dark:text-[#cbd5e1] skeuo-btn-key"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset Bawaan
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={saving}
                onClick={() => edit.closeInlineEdit()}
                className="px-4 py-2.5 rounded-xl text-xs font-extrabold text-[#334155] dark:text-[#cbd5e1] skeuo-btn-key"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-extrabold text-white skeuo-btn-coral disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
