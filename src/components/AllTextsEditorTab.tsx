import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { MousePointerClick, RotateCcw, Save, Search } from 'lucide-react';
import type { SiteContent } from '../types.ts';
import { saveStudioConfig } from '../utils/api.ts';
import {
  DEFAULT_PAGE_TEXTS,
  DEFAULT_STUDIO_CONFIG,
  PAGE_TEXT_CATALOG,
  type PageTextDescriptor,
} from '../utils/content.ts';

interface AllTextsEditorTabProps {
  content: SiteContent;
  busy: boolean;
  setBusy: (busy: boolean) => void;
  onNotify: (msg: string) => void;
  onFail: (err: unknown) => void;
  onContentUpdated: (next: SiteContent) => void;
  onEnableInlineEdit: () => void;
}

type PageFilter = 'Semua' | PageTextDescriptor['pageLabel'];

const PAGE_FILTERS: PageFilter[] = [
  'Semua',
  'Navigasi',
  'Beranda',
  'Proyek',
  'Detail Proyek',
  'Board of Ideas',
  'Dokumentasi',
  'Tentang',
  'Footer',
];

const inputClass =
  'w-full px-3.5 py-2.5 rounded-xl skeuo-well text-sm font-medium text-[#0b1322] dark:text-[#f8fafc] placeholder:text-[#64748b] dark:placeholder:text-[#94a3b8] focus:outline-2 focus:outline-[#2563eb]';

export function AllTextsEditorTab({
  content,
  busy,
  setBusy,
  onNotify,
  onFail,
  onContentUpdated,
  onEnableInlineEdit,
}: AllTextsEditorTabProps) {
  const studio = content.studio ?? DEFAULT_STUDIO_CONFIG;
  const [pageTextsDraft, setPageTextsDraft] = useState<Record<string, string>>(
    () => ({ ...DEFAULT_PAGE_TEXTS, ...studio.pageTexts })
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<PageFilter>('Semua');

  useEffect(() => {
    setPageTextsDraft({
      ...DEFAULT_PAGE_TEXTS,
      ...(content.studio?.pageTexts || {}),
    });
  }, [content.studio?.pageTexts]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PAGE_TEXT_CATALOG.filter((entry) => {
      if (activeFilter !== 'Semua' && entry.pageLabel !== activeFilter) {
        return false;
      }
      if (!q) return true;
      const currentVal = (pageTextsDraft[entry.key] ?? entry.defaultValue).toLowerCase();
      return (
        entry.label.toLowerCase().includes(q) ||
        entry.sectionLabel.toLowerCase().includes(q) ||
        entry.pageLabel.toLowerCase().includes(q) ||
        entry.key.toLowerCase().includes(q) ||
        currentVal.includes(q)
      );
    });
  }, [activeFilter, pageTextsDraft, searchQuery]);

  const modifiedCount = useMemo(
    () =>
      PAGE_TEXT_CATALOG.filter(
        (entry) =>
          (pageTextsDraft[entry.key] ?? entry.defaultValue) !==
          (studio.pageTexts[entry.key] ?? entry.defaultValue)
      ).length,
    [pageTextsDraft, studio.pageTexts]
  );

  const handleSaveAll = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await saveStudioConfig({
        ...studio,
        pageTexts: pageTextsDraft,
      });
      onContentUpdated(res.content);
      onNotify('Seluruh teks antarmuka situs berhasil disimpan.');
    } catch (err) {
      onFail(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSaveAll} className="space-y-5 pb-20">
      {/* Banner Klik-Edit Langsung di Layar */}
      <div className="skeuo-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 max-w-xl">
          <h3 className="text-base font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
            Semua Teks Halaman &amp; Navigasi ({PAGE_TEXT_CATALOG.length} Elemen)
          </h3>
          <p className="text-xs sm:text-sm text-[#334155] dark:text-[#cbd5e1] leading-relaxed">
            Ubah setiap judul, tombol, label, dan teks navigasi dari daftar di
            bawah, atau aktifkan klik-edit langsung di atas halaman situs.
          </p>
        </div>
        <button
          type="button"
          onClick={onEnableInlineEdit}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold text-white skeuo-btn-coral whitespace-nowrap shrink-0"
        >
          <MousePointerClick className="w-4 h-4" aria-hidden="true" />
          Klik-Edit Langsung di Halaman
        </button>
      </div>

      {/* Pencarian & Filter Halaman */}
      <div className="skeuo-card rounded-2xl p-4 space-y-3.5">
        <div className="relative">
          <Search
            className="w-4 h-4 text-[#64748b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Cari teks situs"
            placeholder="Cari label tombol, judul halaman, atau isi teks..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`${inputClass} pl-10`}
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PAGE_FILTERS.map((filter) => {
            const active = activeFilter === filter;
            return (
              <button
                key={filter}
                type="button"
                onClick={() => setActiveFilter(filter)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 transition-all ${
                  active
                    ? 'skeuo-btn-primary text-white'
                    : 'skeuo-btn-key text-[#334155] dark:text-[#cbd5e1]'
                }`}
              >
                {filter}
              </button>
            );
          })}
        </div>
      </div>

      {/* Daftar Entri Teks */}
      {filteredEntries.length === 0 ? (
        <div className="skeuo-card rounded-2xl p-10 text-center space-y-2">
          <p className="text-sm font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
            Tidak ada teks yang cocok dengan pencarian Anda.
          </p>
          <p className="text-xs text-[#334155] dark:text-[#cbd5e1]">
            Coba ubah kata kunci pencarian atau pilih filter &ldquo;Semua&rdquo;.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredEntries.map((entry) => {
            const val = pageTextsDraft[entry.key] ?? entry.defaultValue;
            const isOverridden = val !== entry.defaultValue;

            return (
              <div
                key={entry.key}
                className="skeuo-card rounded-2xl p-4 space-y-2.5 flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold text-[#1d4ed8] dark:text-[#60a5fa]">
                      {entry.pageLabel} · {entry.sectionLabel}
                    </div>
                    <label
                      htmlFor={`alltext-${entry.key}`}
                      className="text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc]"
                    >
                      {entry.label}
                    </label>
                  </div>
                  {isOverridden && (
                    <button
                      type="button"
                      onClick={() =>
                        setPageTextsDraft((prev) => ({
                          ...prev,
                          [entry.key]: entry.defaultValue,
                        }))
                      }
                      title="Kembalikan ke teks bawaan"
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold text-[#334155] dark:text-[#cbd5e1] skeuo-btn-key shrink-0"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      Reset
                    </button>
                  )}
                </div>

                {entry.multiline ? (
                  <textarea
                    id={`alltext-${entry.key}`}
                    rows={3}
                    value={val}
                    onChange={(e) =>
                      setPageTextsDraft((prev) => ({
                        ...prev,
                        [entry.key]: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                ) : (
                  <input
                    id={`alltext-${entry.key}`}
                    type="text"
                    value={val}
                    onChange={(e) =>
                      setPageTextsDraft((prev) => ({
                        ...prev,
                        [entry.key]: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Bilah Simpan Tetap */}
      <div className="sticky bottom-0 z-20 -mx-5 sm:-mx-7 -mb-5 sm:-mb-7 px-5 sm:px-7 py-3.5 bg-[#e5ebf3] dark:bg-[#111724] border-t border-slate-300/80 dark:border-white/10 shadow-[0_-8px_20px_rgba(11,19,34,0.08)] dark:shadow-[0_-8px_20px_rgba(0,0,0,0.4)] flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-semibold text-[#334155] dark:text-[#cbd5e1] tabular-nums">
          {modifiedCount > 0
            ? `${modifiedCount} perubahan teks belum disimpan.`
            : `Menampilkan ${filteredEntries.length} dari ${PAGE_TEXT_CATALOG.length} elemen teks.`}
        </span>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-extrabold text-white skeuo-btn-primary disabled:opacity-60"
        >
          <Save className="w-3.5 h-3.5" aria-hidden="true" />
          {busy ? 'Menyimpan...' : 'Simpan Semua Teks'}
        </button>
      </div>
    </form>
  );
}
