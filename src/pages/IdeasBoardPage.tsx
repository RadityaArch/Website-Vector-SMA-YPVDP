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
    <div className="py-12 md:py-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 space-y-8">
        {/* Header Board of Ideas */}
        <header className="surface-card rounded-[3px] p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-6 border-t-4 border-t-[#1d4ed8]">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1d4ed8]">
              <Lightbulb className="w-4 h-4" aria-hidden="true" />
              <span className="font-serif italic text-sm font-normal">
                Papan Gagasan Terbuka Komunitas VECTOR
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0a1d37]">
              Board of Ideas
            </h1>
            <p className="text-sm sm:text-base text-[#456084] leading-relaxed">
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
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-[3px] text-sm font-semibold text-white btn-tactile"
            >
              <Plus className="w-5 h-5" aria-hidden="true" />
              <span>Tambah Ide</span>
            </button>
          </div>
        </header>

        {/* Bar Info Urutan & Jumlah */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d4e1f3] pb-3 text-xs text-[#456084]">
          <span>
            Menampilkan <strong className="text-[#0a1d37]">{ideas.length}</strong>{' '}
            ide di papan buletin
          </span>
          <span className="font-medium text-[#1e3a8a]">
            Urutan: Upvote Terbanyak ke Terendah
          </span>
        </div>

        {boardError && (
          <div
            role="alert"
            className="text-xs font-semibold text-[#b91c1c] bg-[#fef2f2] border border-[#fecaca] border-l-4 border-l-[#b91c1c] rounded-[2px] px-4 py-3"
          >
            {boardError}
          </div>
        )}

        {loading && (
          <div className="py-16 text-center space-y-3">
            <div className="w-7 h-7 mx-auto rounded-[2px] border-2 border-[#1d4ed8] border-t-transparent animate-spin" />
            <p className="text-sm text-[#456084]">Memuat papan ide...</p>
          </div>
        )}

        {!loading && ideas.length === 0 && (
          <div className="bg-white border border-dashed border-[#bfd1ea] rounded-[3px] p-12 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-[3px] bg-[#eff6ff] border border-[#bfdbfe] flex items-center justify-center text-[#1d4ed8]">
              <Plus className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="text-lg font-bold text-[#0a1d37]">
                Papan Ide Masih Kosong
              </h2>
              <p className="text-sm text-[#456084]">
                Jadilah yang pertama menempelkan gagasan di Board of Ideas VECTOR.
                Klik tombol + untuk menambahkan nama dan deskripsi ide Anda.
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpenModal}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[3px] text-xs font-semibold text-white btn-tactile"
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
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch"
          >
            {ideas.map((idea, index) => {
              const myVote = userVotes[idea.id] ?? null;
              const isVoting = Boolean(votingIds[idea.id]);
              const isTopThree = index < 3 && idea.upvotes > 0;

              return (
                <article
                  key={idea.id}
                  data-testid="idea-card"
                  className={`bg-white border rounded-[3px] flex flex-col justify-between transition-shadow duration-150 ${
                    isTopThree
                      ? 'border-[#93c5fd] shadow-[0_3px_0_0_#dbeafe]'
                      : 'border-[#d4e1f3] shadow-[0_2px_0_0_#e6eef9]'
                  }`}
                >
                  <div>
                    {/* Header Pin Buletin */}
                    <div
                      className={`px-4 py-2.5 border-b flex items-center justify-between gap-2 ${
                        isTopThree
                          ? 'bg-[#eff6ff] border-[#bfdbfe]'
                          : 'bg-[#f8fbff] border-[#e4eefb]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`inline-flex items-center justify-center px-2 py-0.5 rounded-[2px] text-[11px] font-bold shrink-0 ${
                            index === 0 && idea.upvotes > 0
                              ? 'bg-[#1d4ed8] text-white'
                              : 'bg-white border border-[#bfd1ea] text-[#1e3a8a]'
                          }`}
                        >
                          #{index + 1}
                        </span>
                        <span className="text-xs font-bold text-[#0a1d37] truncate">
                          {idea.authorName}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] font-serif italic text-[#5d7699]">
                          {formatIdeaDate(idea.createdAtMs)}
                        </span>
                        {isGoogleAdmin && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteIdea(idea.id)}
                            aria-label={`Hapus ide dari ${idea.authorName}`}
                            className="p-1 rounded-[2px] text-[#b91c1c] hover:bg-[#fef2f2]"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Isi Deskripsi Ide */}
                    <div className="p-4 sm:p-5">
                      <p className="text-sm text-[#173052] leading-relaxed whitespace-pre-line break-words">
                        {idea.description}
                      </p>
                    </div>
                  </div>

                  {/* Bilah Voting Upvote & Downvote */}
                  <div className="px-4 py-3 border-t border-[#e4eefb] bg-[#fafcff] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isVoting}
                        onClick={() => void handleVote(idea, 'up')}
                        aria-pressed={myVote === 'up'}
                        aria-label={`Upvote ide ${idea.authorName} (${idea.upvotes})`}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] text-xs font-semibold border transition-colors ${
                          myVote === 'up'
                            ? 'bg-[#1d4ed8] text-white border-[#1d4ed8]'
                            : 'bg-white text-[#1e3a8a] border-[#bfd1ea] hover:bg-[#eff6ff]'
                        } disabled:opacity-60`}
                      >
                        <ArrowBigUp
                          className={`w-4 h-4 ${myVote === 'up' ? 'fill-white' : ''}`}
                          aria-hidden="true"
                        />
                        <span>{idea.upvotes}</span>
                      </button>

                      <button
                        type="button"
                        disabled={isVoting}
                        onClick={() => void handleVote(idea, 'down')}
                        aria-pressed={myVote === 'down'}
                        aria-label={`Downvote ide ${idea.authorName} (${idea.downvotes})`}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[2px] text-xs font-semibold border transition-colors ${
                          myVote === 'down'
                            ? 'bg-[#b91c1c] text-white border-[#b91c1c]'
                            : 'bg-white text-[#456084] border-[#d4e1f3] hover:text-[#b91c1c] hover:border-[#fecaca] hover:bg-[#fef2f2]'
                        } disabled:opacity-60`}
                      >
                        <ArrowBigDown
                          className={`w-4 h-4 ${myVote === 'down' ? 'fill-white' : ''}`}
                          aria-hidden="true"
                        />
                        <span>{idea.downvotes}</span>
                      </button>
                    </div>

                    <span className="text-[11px] font-semibold text-[#5d7699]">
                      Skor:{' '}
                      <span
                        className={
                          idea.netScore > 0
                            ? 'text-[#1d4ed8]'
                            : idea.netScore < 0
                              ? 'text-[#b91c1c]'
                              : 'text-[#334e73]'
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
          className="fixed inset-0 z-50 bg-[#0a1d37]/55 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg bg-white border border-[#bfd1ea] rounded-[3px] shadow-2xl overflow-hidden">
            <div className="bg-[#0a1d37] text-white px-5 py-4 flex items-center justify-between border-b border-[#1e3a8a]">
              <div>
                <div className="text-[11px] font-serif italic text-[#93c5fd]">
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
                className="w-8 h-8 rounded-[2px] flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitIdea} className="p-5 space-y-4">
              {formError && (
                <div
                  role="alert"
                  className="text-xs font-semibold text-[#b91c1c] bg-[#fef2f2] border border-[#fecaca] border-l-4 border-l-[#b91c1c] rounded-[2px] px-3.5 py-2.5"
                >
                  {formError}
                </div>
              )}

              <div>
                <label
                  htmlFor="idea-author-name"
                  className="block text-xs font-semibold text-[#1e3a8a] mb-1.5"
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
                  className="w-full px-3 py-2 rounded-[2px] border border-[#bfd1ea] bg-white text-sm text-[#0a1d37] focus:border-[#1d4ed8] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="idea-description"
                  className="block text-xs font-semibold text-[#1e3a8a] mb-1.5"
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
                  className="w-full px-3 py-2 rounded-[2px] border border-[#bfd1ea] bg-white text-sm text-[#0a1d37] focus:border-[#1d4ed8] focus:outline-none"
                />
                <div className="mt-1 text-[11px] text-[#5d7699] text-right">
                  {description.length}/1200 karakter
                </div>
              </div>

              <div className="pt-2 border-t border-[#e4eefb] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 rounded-[2px] text-xs font-semibold text-[#334e73] btn-tactile-secondary"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[2px] text-xs font-semibold text-white btn-tactile disabled:opacity-60"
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
