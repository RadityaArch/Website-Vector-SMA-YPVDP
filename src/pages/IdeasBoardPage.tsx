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
import {
  createIdeaInFirestore,
  deleteIdeaFromFirestore,
  loadUserIdeaVotes,
  saveUserIdeaVote,
  subscribeIdeas,
  voteIdeaInFirestore,
  type IdeaVoteChoice,
} from '../utils/firestoreIdeas.ts';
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
    <div className="py-10 sm:py-12">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-8">
        {/* Header Board of Ideas */}
        <header className="clay-card rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="w-16 h-1.5 rounded-full retro-stripe-bar" aria-hidden="true" />
            <div className="flex items-center gap-2 text-xs font-bold text-[#1d4ed8] dark:text-[#33c7f2]">
              <Lightbulb className="w-4 h-4 text-[#f5a623]" aria-hidden="true" />
              <span className="font-serif italic text-sm font-normal">
                Papan Gagasan Terbuka Komunitas VECTOR SMA YPVDP
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111827] dark:text-[#f2efe4]">
              Board of Ideas
            </h1>
            <p className="text-sm sm:text-base text-[#4b5c78] dark:text-[#9aa8c4] leading-relaxed">
              Kirimkan gagasan proyek IoT, elektronika, coding, atau robotika
              langsung ke papan buletin tanpa perlu login. Berikan upvote atau
              downvote—ide dengan upvote terbanyak otomatis naik ke urutan teratas.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleOpenModal}
              aria-label="Tambah ide baru"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white btn-tactile whitespace-nowrap"
            >
              <Plus className="w-5 h-5" aria-hidden="true" />
              <span>Tambah Ide</span>
            </button>
          </div>
        </header>

        {/* Bar Info Urutan & Jumlah */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-2 text-xs text-[#4b5c78] dark:text-[#9aa8c4]">
          <span>
            Menampilkan{' '}
            <strong className="text-[#111827] dark:text-[#f2efe4] tabular-nums">
              {ideas.length}
            </strong>{' '}
            ide di papan buletin
          </span>
          <span className="font-semibold text-[#1d4ed8] dark:text-[#33c7f2]">
            Urutan: Upvote Terbanyak ke Terendah
          </span>
        </div>

        {boardError && (
          <div
            role="alert"
            className="text-xs font-semibold text-[#b91c1c] dark:text-[#fca5a5] bg-[#fef2f2] dark:bg-[#3b151a] border border-[#fecaca] dark:border-[#7f1d1d] rounded-xl px-4 py-3"
          >
            {boardError}
          </div>
        )}

        {loading && (
          <div className="py-16 text-center space-y-3">
            <div className="w-8 h-8 mx-auto rounded-full border-3 border-[#2563eb] border-t-transparent animate-spin" />
            <p className="text-sm text-[#4b5c78] dark:text-[#9aa8c4]">
              Memuat papan ide...
            </p>
          </div>
        )}

        {!loading && ideas.length === 0 && (
          <div className="clay-card rounded-2xl p-12 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-xl clay-inset flex items-center justify-center text-[#1d4ed8] dark:text-[#33c7f2]">
              <Plus className="w-7 h-7" aria-hidden="true" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="text-lg font-bold text-[#111827] dark:text-[#f2efe4]">
                Papan Ide Masih Kosong
              </h2>
              <p className="text-sm text-[#4b5c78] dark:text-[#9aa8c4]">
                Jadilah yang pertama menempelkan gagasan di Board of Ideas VECTOR.
                Klik tombol + untuk menambahkan nama dan deskripsi ide Anda.
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpenModal}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-bold text-white btn-tactile"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Posting Ide Pertama
            </button>
          </div>
        )}

        {/* Grid Bulletin Board */}
        {!loading && ideas.length > 0 && (
          <div
            data-testid="ideas-bulletin-grid"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch"
          >
            {ideas.map((idea, index) => {
              const myVote = userVotes[idea.id] ?? null;
              const isVoting = Boolean(votingIds[idea.id]);
              const isTopThree = index < 3 && idea.upvotes > 0;
              const accent = getRetroAccent(index);

              return (
                <article
                  key={idea.id}
                  data-testid="idea-card"
                  className={`clay-card clay-card-interactive rounded-2xl overflow-hidden flex flex-col justify-between ${
                    isTopThree ? 'ring-1 ring-[#f5a623]/45 dark:ring-[#f5a623]/40' : ''
                  }`}
                >
                  <div className="flex-1">
                    {/* Header Pin Buletin */}
                    <div className="px-5 pt-4 pb-3 border-b border-[#e2e7ef] dark:border-[#242e47] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`inline-flex items-center justify-center px-2.5 py-0.5 rounded-lg text-[11px] font-bold shrink-0 tabular-nums ${
                            index === 0 && idea.upvotes > 0
                              ? 'btn-tactile text-white'
                              : 'clay-inset text-[#1d4ed8] dark:text-[#33c7f2]'
                          }`}
                        >
                          #{index + 1}
                        </span>
                        <span className="text-xs font-bold text-[#111827] dark:text-[#f2efe4] truncate">
                          {idea.authorName}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          aria-hidden="true"
                          className="w-4 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: accent.barColor }}
                        />
                        <span className="text-[11px] font-serif italic text-[#5b6d8a] dark:text-[#8696b5]">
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
                    <div className="p-5">
                      <p className="text-sm text-[#1e293b] dark:text-[#e6e1d3] leading-relaxed whitespace-pre-line break-words">
                        {idea.description}
                      </p>
                    </div>
                  </div>

                  {/* Bilah Voting Upvote & Downvote */}
                  <div className="px-5 py-3.5 border-t border-[#e2e7ef] dark:border-[#242e47] bg-[#f1efe8]/70 dark:bg-[#101524]/75 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isVoting}
                        onClick={() => void handleVote(idea, 'up')}
                        aria-pressed={myVote === 'up'}
                        aria-label={`Upvote ide ${idea.authorName} (${idea.upvotes})`}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                          myVote === 'up'
                            ? 'btn-tactile text-white'
                            : 'btn-tactile-secondary text-[#1d4ed8] dark:text-[#33c7f2]'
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
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                          myVote === 'down'
                            ? 'bg-[#e0242d] text-white shadow-md'
                            : 'btn-tactile-secondary text-[#4b5c78] dark:text-[#9aa8c4] hover:text-[#e0242d]'
                        } disabled:opacity-60`}
                      >
                        <ArrowBigDown
                          className={`w-4 h-4 ${myVote === 'down' ? 'fill-white' : ''}`}
                          aria-hidden="true"
                        />
                        <span className="tabular-nums">{idea.downvotes}</span>
                      </button>
                    </div>

                    <span className="text-[11px] font-bold text-[#5b6d8a] dark:text-[#8696b5] tabular-nums">
                      Skor:{' '}
                      <span
                        className={
                          idea.netScore > 0
                            ? 'text-[#1d4ed8] dark:text-[#33c7f2]'
                            : idea.netScore < 0
                              ? 'text-[#e0242d] dark:text-[#f87171]'
                              : 'text-[#334155] dark:text-[#cbd5e1]'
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
          className="fixed inset-0 z-50 bg-[#070b14]/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg clay-card rounded-2xl overflow-hidden">
            <div className="bg-[#0e1526] text-[#f2efe4] px-6 py-4 flex items-center justify-between border-b border-[#242e47]">
              <div className="space-y-0.5">
                <div className="text-[11px] font-serif italic text-[#f5b82e]">
                  Board of Ideas VECTOR
                </div>
                <h2 id="new-idea-modal-title" className="text-base font-bold">
                  Tambahkan Ide Baru
                </h2>
              </div>
              <button
                type="button"
                onClick={handleCloseModal}
                aria-label="Tutup form ide"
                className="w-9 h-9 rounded-xl flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitIdea} className="p-6 space-y-4">
              {formError && (
                <div
                  role="alert"
                  className="text-xs font-semibold text-[#b91c1c] dark:text-[#fca5a5] bg-[#fef2f2] dark:bg-[#3b151a] border border-[#fecaca] dark:border-[#7f1d1d] rounded-xl px-4 py-3"
                >
                  {formError}
                </div>
              )}

              <div>
                <label
                  htmlFor="idea-author-name"
                  className="block text-xs font-bold text-[#1e3a8a] dark:text-[#33c7f2] mb-1.5"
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
                  className="w-full px-4 py-2.5 rounded-xl clay-inset text-sm text-[#111827] dark:text-[#f2efe4] focus:outline-2 focus:outline-[#2563eb]"
                />
              </div>

              <div>
                <label
                  htmlFor="idea-description"
                  className="block text-xs font-bold text-[#1e3a8a] dark:text-[#33c7f2] mb-1.5"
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
                  className="w-full px-4 py-2.5 rounded-xl clay-inset text-sm text-[#111827] dark:text-[#f2efe4] focus:outline-2 focus:outline-[#2563eb]"
                />
                <div className="mt-1.5 text-[11px] text-[#5b6d8a] dark:text-[#8696b5] text-right tabular-nums">
                  {description.length}/1200 karakter
                </div>
              </div>

              <div className="pt-3 border-t border-[#e2e7ef] dark:border-[#242e47] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-[#4b5c78] dark:text-[#cbd5e1] btn-tactile-secondary"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold text-white btn-tactile disabled:opacity-60"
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
