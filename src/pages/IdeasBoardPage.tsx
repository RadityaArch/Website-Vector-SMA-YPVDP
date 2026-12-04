import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowBigDown,
  ArrowBigUp,
  Lightbulb,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { IdeaItem } from '../types.ts';
import { useEdit } from '../contexts/EditContext.tsx';
import { EditableText } from '../components/EditableText.tsx';
import { PageCanvasLayer } from '../components/PageCanvasLayer.tsx';
import { getRequiredCanvasHeightPx } from '../utils/snapLayout.ts';
import {
  createIdeaInFirestore,
  deleteIdeaFromFirestore,
  loadUserIdeaVotes,
  saveUserIdeaVote,
  subscribeIdeas,
  voteIdeaInFirestore,
  type IdeaVoteChoice,
} from '../utils/firestoreIdeas.ts';
import { computeVoteShare } from '../utils/media.ts';
import { getRetroAccent } from '../utils/theme.ts';

interface IdeasBoardPageProps {
  isGoogleAdmin?: boolean;
}

function formatIdeaDate(ms: number): string {
  if (!ms || Number.isNaN(ms)) return 'Baru saja';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(ms));
  } catch {
    return 'Baru saja';
  }
}

export function IdeasBoardPage({ isGoogleAdmin = false }: IdeasBoardPageProps) {
  const edit = useEdit();
  const canvasBlocks = (edit?.content.studio?.canvasBlocks ?? []).filter(
    (b) => b.page === 'ideas'
  );
  const canvasMinH = getRequiredCanvasHeightPx(canvasBlocks);

  const [ideas, setIdeas] = useState<IdeaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [boardError, setBoardError] = useState('');
  const [userVotes, setUserVotes] = useState<Record<string, 'up' | 'down'>>(() =>
    loadUserIdeaVotes()
  );
  const [votingIds, setVotingIds] = useState<Record<string, boolean>>({});

  const [modalOpen, setModalOpen] = useState(false);
  const [authorName, setAuthorName] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setLoading(true);
    setBoardError('');
    const unsub = subscribeIdeas(
      (nextIdeas) => {
        setIdeas(nextIdeas);
        setLoading(false);
      },
      (err) => {
        setBoardError(err.message);
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  const handleOpenModal = () => {
    setFormError('');
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    if (submitting) return;
    setModalOpen(false);
    setFormError('');
  };

  const handleSubmitIdea = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    const trimmedName = authorName.trim();
    const trimmedDesc = description.trim();
    if (!trimmedName) {
      setFormError('Masukkan nama Anda terlebih dahulu.');
      return;
    }
    if (trimmedDesc.length < 3) {
      setFormError('Deskripsi ide minimal terdiri dari 3 karakter.');
      return;
    }

    setSubmitting(true);
    try {
      await createIdeaInFirestore(trimmedName, trimmedDesc);
      setAuthorName('');
      setDescription('');
      setModalOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Gagal memposting ide ke papan.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleVote = async (idea: IdeaItem, targetVote: 'up' | 'down') => {
    if (votingIds[idea.id]) return;
    const currentVote: IdeaVoteChoice = userVotes[idea.id] ?? null;
    setVotingIds((prev) => ({ ...prev, [idea.id]: true }));
    setBoardError('');

    try {
      const res = await voteIdeaInFirestore(idea.id, currentVote, targetVote);
      const updatedMap = saveUserIdeaVote(idea.id, res.nextVote);
      setUserVotes({ ...updatedMap });
    } catch (err) {
      setBoardError(
        err instanceof Error ? err.message : 'Gagal memperbarui suara.'
      );
    } finally {
      setVotingIds((prev) => ({ ...prev, [idea.id]: false }));
    }
  };

  const handleDeleteIdea = async (id: string) => {
    setBoardError('');
    try {
      await deleteIdeaFromFirestore(id);
    } catch (err) {
      setBoardError(err instanceof Error ? err.message : 'Gagal menghapus ide.');
    }
  };

  return (
    <div
      className="relative py-10 sm:py-12"
      style={canvasMinH > 0 ? { minHeight: `${canvasMinH}px` } : undefined}
    >
      <PageCanvasLayer page="ideas" />

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-9">
        {/* Header Console Board of Ideas */}
        <header className="skeuo-card rounded-2xl p-7 sm:p-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="w-14 h-1.5 rounded-full retro-stripe-bar" aria-hidden="true" />
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#ea431c] dark:text-[#fb923c]">
              <Lightbulb className="w-4 h-4" aria-hidden="true" />
              <EditableText
                as="span"
                target={{
                  kind: 'pageText',
                  key: 'ideas.kicker',
                  label: 'Label Pengantar Board of Ideas',
                  fallback: 'Papan Gagasan Komunitas VECTOR',
                }}
                className="font-serif italic text-sm font-bold"
              />
            </div>
            <EditableText
              as="h1"
              target={{
                kind: 'pageText',
                key: 'ideas.title',
                label: 'Judul Utama Board of Ideas',
                fallback: 'Board of Ideas',
              }}
              className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0b1322] dark:text-[#f8fafc] leading-tight"
            />
            <EditableText
              as="p"
              target={{
                kind: 'pageText',
                key: 'ideas.subtitle',
                label: 'Subjudul Penjelasan Board of Ideas',
                multiline: true,
                fallback:
                  'Posting gagasan proyek langsung tanpa login. Suara terbanyak otomatis naik ke posisi teratas.',
              }}
              className="text-base text-[#334155] dark:text-[#cbd5e1] leading-relaxed"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="px-4 py-3 rounded-xl skeuo-well text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc] tabular-nums">
              {ideas.length} Gagasan
            </div>
            <button
              type="button"
              onClick={handleOpenModal}
              aria-label="Tambah ide baru"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-extrabold text-white skeuo-btn-coral whitespace-nowrap"
            >
              <Plus className="w-5 h-5" aria-hidden="true" />
              <EditableText
                nestedInInteractive
                target={{
                  kind: 'pageText',
                  key: 'ideas.addButton',
                  label: 'Tombol Tambah Ide',
                  fallback: 'Tambah Ide',
                }}
              />
            </button>
          </div>
        </header>

        {boardError && (
          <div
            role="alert"
            className="text-xs font-bold text-[#b91c1c] dark:text-[#fca5a5] bg-[#fef2f2] dark:bg-[#3b151a] border border-[#fecaca] dark:border-[#7f1d1d] rounded-xl px-4 py-3"
          >
            {boardError}
          </div>
        )}

        {loading && (
          <div className="py-16 text-center space-y-3">
            <div className="w-8 h-8 mx-auto rounded-full border-3 border-[#2563eb] border-t-transparent animate-spin" />
            <p className="text-sm font-semibold text-[#334155] dark:text-[#cbd5e1]">
              Memuat papan ide...
            </p>
          </div>
        )}

        {!loading && ideas.length === 0 && (
          <div className="skeuo-card rounded-2xl p-12 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-xl skeuo-well flex items-center justify-center text-[#ea431c] dark:text-[#fb923c]">
              <Plus className="w-7 h-7" aria-hidden="true" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <EditableText
                as="h2"
                target={{
                  kind: 'pageText',
                  key: 'ideas.emptyTitle',
                  label: 'Judul Saat Board Kosong',
                  fallback: 'Papan Ide Masih Kosong',
                }}
                className="text-xl font-extrabold text-[#0b1322] dark:text-[#f8fafc]"
              />
              <EditableText
                as="p"
                target={{
                  kind: 'pageText',
                  key: 'ideas.emptyBody',
                  label: 'Subjudul Saat Board Kosong',
                  multiline: true,
                  fallback:
                    'Klik tombol Tambah Ide untuk menuliskan nama dan gagasan proyek pertama Anda.',
                }}
                className="text-sm text-[#334155] dark:text-[#cbd5e1]"
              />
            </div>
            <button
              type="button"
              onClick={handleOpenModal}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-extrabold text-white skeuo-btn-coral"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Posting Ide Pertama
            </button>
          </div>
        )}

        {/* Grid Bulletin Board Skeuomorphic */}
        {!loading && ideas.length > 0 && (
          <div
            data-testid="ideas-bulletin-grid"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 items-stretch"
          >
            {ideas.map((idea, index) => {
              const myVote = userVotes[idea.id] ?? null;
              const isVoting = Boolean(votingIds[idea.id]);
              const isLeader = index === 0 && idea.upvotes > 0;
              const accent = getRetroAccent(index);
              const approvalPct = computeVoteShare(idea.upvotes, idea.downvotes);

              return (
                <article
                  key={idea.id}
                  data-testid="idea-card"
                  className={`skeuo-card skeuo-card-interactive rounded-2xl overflow-hidden flex flex-col justify-between ${
                    isLeader ? 'ring-1 ring-[#ea431c]/45 dark:ring-[#fb923c]/45' : ''
                  }`}
                >
                  <div className="flex-1 flex flex-col justify-between">
                    {/* Header Pin Socket */}
                    <div className="px-6 pt-5 pb-4 border-b border-slate-300/50 dark:border-white/10 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`inline-flex items-center justify-center w-9 h-8 rounded-lg text-xs font-extrabold shrink-0 tabular-nums ${
                            isLeader
                              ? 'skeuo-btn-coral text-white'
                              : 'skeuo-well text-[#1d4ed8] dark:text-[#60a5fa]'
                          }`}
                        >
                          #{index + 1}
                        </span>
                        <span className="text-sm font-extrabold text-[#0b1322] dark:text-[#f8fafc] truncate">
                          {idea.authorName}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-serif font-bold text-[#334155] dark:text-[#cbd5e1]">
                          {formatIdeaDate(idea.createdAtMs)}
                        </span>
                        {isGoogleAdmin && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteIdea(idea.id)}
                            aria-label={`Hapus ide dari ${idea.authorName}`}
                            className="p-1.5 rounded-lg text-[#b91c1c] dark:text-[#fca5a5] hover:bg-[#fef2f2] dark:hover:bg-[#3b151a]"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Isi Deskripsi Ide */}
                    <div className="p-6 flex-1">
                      <p className="text-sm sm:text-base font-medium text-[#0b1322] dark:text-[#f8fafc] leading-relaxed whitespace-pre-line break-words">
                        {idea.description}
                      </p>
                    </div>

                    {/* Recessed Skeuomorphic Approval Gauge Track (echoing reference track bar) */}
                    <div className="px-6 pb-4 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-bold text-[#334155] dark:text-[#cbd5e1] tabular-nums">
                        <EditableText
                          as="span"
                          target={{
                            kind: 'pageText',
                            key: 'ideas.supportLabel',
                            label: 'Label Dukungan Komunitas',
                            fallback: 'Dukungan Komunitas',
                          }}
                        />
                        <span>{approvalPct}%</span>
                      </div>
                      <div className="h-2.5 rounded-full skeuo-well p-0.5 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${approvalPct}%`,
                            backgroundColor: isLeader ? '#ea431c' : accent.barColor,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Tactile Vote Controls */}
                  <div className="px-6 py-4 border-t border-slate-300/50 dark:border-white/10 bg-[#e5ebf3]/55 dark:bg-[#0f1522]/75 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        disabled={isVoting}
                        onClick={() => void handleVote(idea, 'up')}
                        aria-pressed={myVote === 'up'}
                        aria-label={`Upvote ide ${idea.authorName} (${idea.upvotes})`}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold transition-all ${
                          myVote === 'up'
                            ? 'skeuo-btn-primary text-white'
                            : 'skeuo-btn-key text-[#1d4ed8] dark:text-[#60a5fa]'
                        } disabled:opacity-60`}
                      >
                        <ArrowBigUp
                          className={`w-4 h-4 ${myVote === 'up' ? 'fill-white' : ''}`}
                          aria-hidden="true"
                        />
                        <span className="tabular-nums">{idea.upvotes}</span>
                      </button>

                      <button
                        type="button"
                        disabled={isVoting}
                        onClick={() => void handleVote(idea, 'down')}
                        aria-pressed={myVote === 'down'}
                        aria-label={`Downvote ide ${idea.authorName} (${idea.downvotes})`}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold transition-all ${
                          myVote === 'down'
                            ? 'skeuo-btn-coral text-white'
                            : 'skeuo-btn-key text-[#334155] dark:text-[#cbd5e1] hover:text-[#ea431c]'
                        } disabled:opacity-60`}
                      >
                        <ArrowBigDown
                          className={`w-4 h-4 ${myVote === 'down' ? 'fill-white' : ''}`}
                          aria-hidden="true"
                        />
                        <span className="tabular-nums">{idea.downvotes}</span>
                      </button>
                    </div>

                    <span className="px-3 py-1.5 rounded-lg skeuo-well text-xs font-extrabold text-[#334155] dark:text-[#cbd5e1] tabular-nums">
                      Skor{' '}
                      <span
                        className={
                          idea.netScore > 0
                            ? 'text-[#1d4ed8] dark:text-[#60a5fa]'
                            : idea.netScore < 0
                              ? 'text-[#dc2626] dark:text-[#f87171]'
                              : 'text-[#0b1322] dark:text-[#f8fafc]'
                        }
                      >
                        {idea.netScore > 0 ? `+${idea.netScore}` : idea.netScore}
                      </span>
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Tambah Ide (+) */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-idea-modal-title"
          className="fixed inset-0 z-50 bg-[#070b14]/75 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg skeuo-card rounded-2xl overflow-hidden">
            <div className="oled-housing text-white px-6 py-4 flex items-center justify-between border-b border-white/10">
              <div className="space-y-0.5">
                <div className="text-[11px] font-serif italic text-[#fbbf24]">
                  Board of Ideas VECTOR
                </div>
                <h2 id="new-idea-modal-title" className="text-base font-extrabold">
                  Tambahkan Ide Baru
                </h2>
              </div>
              <button
                type="button"
                onClick={handleCloseModal}
                aria-label="Tutup form ide"
                className="w-9 h-9 rounded-xl flex items-center justify-center text-white/85 hover:text-white hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitIdea} className="p-6 space-y-4">
              {formError && (
                <div
                  role="alert"
                  className="text-xs font-bold text-[#b91c1c] dark:text-[#fca5a5] bg-[#fef2f2] dark:bg-[#3b151a] border border-[#fecaca] dark:border-[#7f1d1d] rounded-xl px-4 py-3"
                >
                  {formError}
                </div>
              )}

              <div>
                <label
                  htmlFor="idea-author-name"
                  className="block text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc] mb-1.5"
                >
                  Nama *
                </label>
                <input
                  id="idea-author-name"
                  type="text"
                  required
                  maxLength={80}
                  placeholder="Masukkan nama Anda"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl skeuo-well text-sm font-medium text-[#0b1322] dark:text-[#f8fafc] focus:outline-2 focus:outline-[#2563eb]"
                />
              </div>

              <div>
                <label
                  htmlFor="idea-description"
                  className="block text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc] mb-1.5"
                >
                  Deskripsi Ide *
                </label>
                <textarea
                  id="idea-description"
                  rows={4}
                  required
                  minLength={3}
                  maxLength={1200}
                  placeholder="Tuliskan ide proyek, eksperimen sensor, atau solusi teknologi yang ingin diusulkan..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl skeuo-well text-sm font-medium text-[#0b1322] dark:text-[#f8fafc] focus:outline-2 focus:outline-[#2563eb]"
                />
                <div className="mt-1.5 text-[11px] font-semibold text-[#334155] dark:text-[#cbd5e1] text-right tabular-nums">
                  {description.length}/1200 karakter
                </div>
              </div>

              <div className="pt-3 border-t border-slate-300/50 dark:border-white/10 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2.5 rounded-xl text-xs font-extrabold text-[#334155] dark:text-[#cbd5e1] skeuo-btn-key"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-extrabold text-white skeuo-btn-coral disabled:opacity-60"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  {submitting ? 'Memposting...' : 'Posting Ide'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
