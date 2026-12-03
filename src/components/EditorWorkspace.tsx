import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Check,
  Cloud,
  Download,
  FileUp,
  ImagePlus,
  LogOut,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  DocumentationCategory,
  DocumentationItem,
  DocumentationType,
  LandingConfig,
  ProjectCategory,
  ProjectItem,
  SiteContent,
} from '../types.ts';
import {
  createDocumentation,
  createProject,
  deleteDocumentation,
  deleteProject,
  fetchServerHealth,
  importBackupSiteContent,
  saveLandingConfig,
  updateDocumentation,
  updateProject,
  uploadImageFile,
} from '../utils/api.ts';
import { ADMIN_EMAILS } from '../utils/firestoreContent.ts';
import { formatDocCategory, formatProjectCategory } from '../utils/labels.ts';
import { formatReadableClientError } from '../utils/media.ts';
import { AboutEditorTab } from './AboutEditorTab.tsx';
import { SmartImage } from './SmartImage.tsx';

export type EditorTab = 'landing' | 'projects' | 'documentation' | 'about';

interface EditorWorkspaceProps {
  open: boolean;
  initialTab?: EditorTab;
  content: SiteContent;
  firebaseUser?: User | null;
  isGoogleAdmin?: boolean;
  onConnectGoogleAdmin?: () => Promise<void>;
  onDisconnectGoogleAdmin?: () => Promise<void>;
  onClose: () => void;
  onContentUpdated: (next: SiteContent) => void;
  onLogout: () => void;
}

const PROJECT_CATEGORIES: ProjectCategory[] = [
  'IoT & ESP32',
  'Robotics',
  'Electronics',
  'Embedded Systems',
];

const DOC_CATEGORIES: DocumentationCategory[] = [
  'Activity',
  'Workshop',
  'Event',
  'Development',
];

const inputClass =
  'w-full px-3.5 py-2.5 rounded-xl clay-inset text-sm text-[#111827] dark:text-[#f2efe4] placeholder:text-[#6e85a6] dark:placeholder:text-[#7c94b8] focus:border-[#2563eb] dark:focus:border-[#60a5fa] focus:outline-none';
const labelClass =
  'block text-xs font-bold text-[#1e3a8a] dark:text-[#93c5fd] mb-1.5';

function createEmptyProjectDraft(): ProjectItem {
  return {
    id: '',
    slug: '',
    title: '',
    category: 'IoT & ESP32',
    year: '2027',
    status: 'Prototipe',
    shortDescription: '',
    thumbnailUrl: '/images/project-oled-keychain.svg',
    overview: '',
    problemStatement: '',
    objectives: [''],
    howItWorks: '',
    components: [{ name: '', role: '' }],
    developmentProcess: [{ step: '01. Riset & Perancangan', detail: '' }],
    galleryImages: [],
    videoUrl: '',
    resultsOutcomes: '',
    featuredOnLanding: false,
  };
}

function createEmptyDocDraft(): DocumentationItem {
  return {
    id: '',
    title: '',
    type: 'photo',
    category: 'Activity',
    date: new Date().toISOString().slice(0, 10),
    description: '',
    imageUrl: '/images/doc-workshop-esp32.svg',
    externalUrl: '',
    featuredOnLanding: false,
  };
}

export function EditorWorkspace({
  open,
  initialTab = 'landing',
  content,
  firebaseUser,
  isGoogleAdmin = false,
  onConnectGoogleAdmin,
  onDisconnectGoogleAdmin,
  onClose,
  onContentUpdated,
  onLogout,
}: EditorWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<EditorTab>(initialTab);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [readOnlyStorage, setReadOnlyStorage] = useState(false);

  const [landingDraft, setLandingDraft] = useState<LandingConfig>(() =>
    structuredClone(content.landing)
  );
  const [newPhotoCaption, setNewPhotoCaption] = useState('');
  const [newPhotoLabel, setNewPhotoLabel] = useState('Aktivitas');
  const [newPhotoUrl, setNewPhotoUrl] = useState(
    '/images/doc-workshop-esp32.svg'
  );

  const [selectedProjectId, setSelectedProjectId] = useState<string>('new');
  const [projectDraft, setProjectDraft] = useState<ProjectItem>(() =>
    createEmptyProjectDraft()
  );

  const [selectedDocId, setSelectedDocId] = useState<string>('new');
  const [docDraft, setDocDraft] = useState<DocumentationItem>(() =>
    createEmptyDocDraft()
  );

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  useEffect(() => {
    if (!open) return;
    fetchServerHealth()
      .then((health) => setReadOnlyStorage(Boolean(health.readOnlyStorage)))
      .catch(() => undefined);
  }, [open]);

  useEffect(() => {
    setLandingDraft(structuredClone(content.landing));
    if (selectedProjectId !== 'new') {
      const updatedProj = content.projects.find(
        (p) => p.id === selectedProjectId
      );
      if (updatedProj) {
        setProjectDraft(structuredClone(updatedProj));
      }
    }
    if (selectedDocId !== 'new') {
      const updatedDoc = content.documentation.find(
        (d) => d.id === selectedDocId
      );
      if (updatedDoc) {
        setDocDraft(structuredClone(updatedDoc));
      }
    }
  }, [content, selectedProjectId, selectedDocId]);

  if (!open) return null;

  const notify = (msg: string) => {
    setErrorMsg('');
    setStatusMsg(msg);
  };

  const fail = (err: unknown) => {
    setStatusMsg('');
    setErrorMsg(formatReadableClientError(err, 'Operasi gagal dijalankan.'));
  };

  const handleConnectGoogle = async () => {
    if (!onConnectGoogleAdmin) return;
    setBusy(true);
    setErrorMsg('');
    try {
      await onConnectGoogleAdmin();
      notify(
        'Akun Google Admin terhubung. Seluruh pengeditan sekarang tersinkronisasi permanen ke Firebase Firestore.'
      );
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleDisconnectGoogle = async () => {
    if (!onDisconnectGoogleAdmin) return;
    setBusy(true);
    setErrorMsg('');
    try {
      await onDisconnectGoogleAdmin();
      notify('Sesi Google Admin diputus.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleExportBackup = () => {
    const payload = JSON.stringify(content, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `vector-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    notify('Berkas cadangan JSON berhasil diunduh.');
  };

  const handleImportBackup = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setErrorMsg('');
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as SiteContent;
      const saved = await importBackupSiteContent(parsed);
      onContentUpdated(saved);
      notify(
        'Cadangan JSON berhasil dipulihkan dan disimpan permanen ke Firebase Firestore.'
      );
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleImageUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    onUrl: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('Mengompresi dan mengunggah gambar ke Firebase Firestore...');
    try {
      const url = await uploadImageFile(file);
      onUrl(url);
      notify(
        'Gambar berhasil diunggah ke Firebase Firestore. Klik tombol Simpan di bawah untuk menerapkannya.'
      );
    } catch (err) {
      fail(err);
    } finally {
      setUploadingImage(false);
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleSaveLanding = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await saveLandingConfig(landingDraft);
      onContentUpdated(res.content);
      notify('Seluruh teks dan gambar Beranda berhasil disimpan secara permanen ke Firebase Firestore.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleAddLandingPhoto = () => {
    if (!newPhotoUrl.trim() || !newPhotoCaption.trim()) {
      setErrorMsg('Isi keterangan dan pilih gambar untuk foto pratinjau.');
      return;
    }
    const nextPhotos = [
      ...landingDraft.previewPhotos,
      {
        id: `lp-${Date.now()}`,
        imageUrl: newPhotoUrl.trim(),
        caption: newPhotoCaption.trim(),
        categoryLabel: newPhotoLabel.trim() || 'Aktivitas',
      },
    ];
    setLandingDraft({ ...landingDraft, previewPhotos: nextPhotos });
    setNewPhotoCaption('');
    notify(
      'Foto pratinjau ditambahkan ke draf. Klik "Simpan Halaman Beranda" untuk menyimpan permanen.'
    );
  };

  const handleToggleProjectFeatured = async (proj: ProjectItem) => {
    setBusy(true);
    try {
      const res = await updateProject({
        ...proj,
        featuredOnLanding: !proj.featuredOnLanding,
      });
      onContentUpdated(res.content);
      notify(`Tampilan beranda untuk "${proj.title}" diperbarui.`);
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleDocFeatured = async (doc: DocumentationItem) => {
    setBusy(true);
    try {
      const res = await updateDocumentation({
        ...doc,
        featuredOnLanding: !doc.featuredOnLanding,
      });
      onContentUpdated(res.content);
      notify(`Tampilan beranda untuk "${doc.title}" diperbarui.`);
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const selectProjectForEdit = (id: string) => {
    setSelectedProjectId(id);
    setErrorMsg('');
    setStatusMsg('');
    if (id === 'new') {
      setProjectDraft(createEmptyProjectDraft());
      return;
    }
    const found = content.projects.find((p) => p.id === id);
    if (found) {
      setProjectDraft(structuredClone(found));
    }
  };

  const handleSaveProject = async (e: FormEvent) => {
    e.preventDefault();
    if (!projectDraft.title.trim() || !projectDraft.shortDescription.trim()) {
      setErrorMsg('Judul proyek dan deskripsi singkat wajib diisi.');
      return;
    }
    setBusy(true);
    try {
      const cleanProject: ProjectItem = {
        ...projectDraft,
        objectives: projectDraft.objectives.map((s) => s.trim()).filter(Boolean),
        components: projectDraft.components.filter((c) => c.name.trim()),
        developmentProcess: projectDraft.developmentProcess.filter((s) =>
          s.step.trim()
        ),
        galleryImages: projectDraft.galleryImages.filter(Boolean),
      };
      const res =
        selectedProjectId === 'new'
          ? await createProject(cleanProject)
          : await updateProject(cleanProject);
      onContentUpdated(res.content);
      setSelectedProjectId(res.project.id);
      setProjectDraft(structuredClone(res.project));
      notify(
        `Proyek "${res.project.title}" berhasil disimpan secara permanen.`
      );
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteProject = async (id: string) => {
    setBusy(true);
    try {
      const res = await deleteProject(id);
      onContentUpdated(res.content);
      setSelectedProjectId('new');
      setProjectDraft(createEmptyProjectDraft());
      notify('Proyek berhasil dihapus dari penyimpanan.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const selectDocForEdit = (id: string) => {
    setSelectedDocId(id);
    setErrorMsg('');
    setStatusMsg('');
    if (id === 'new') {
      setDocDraft(createEmptyDocDraft());
      return;
    }
    const found = content.documentation.find((d) => d.id === id);
    if (found) {
      setDocDraft(structuredClone(found));
    }
  };

  const handleSaveDoc = async (e: FormEvent) => {
    e.preventDefault();
    if (!docDraft.title.trim()) {
      setErrorMsg('Judul dokumentasi wajib diisi.');
      return;
    }
    if (
      (docDraft.type === 'youtube' || docDraft.type === 'instagram') &&
      !docDraft.externalUrl.trim()
    ) {
      setErrorMsg('Masukkan tautan URL untuk entri YouTube atau Instagram.');
      return;
    }
    setBusy(true);
    try {
      const res =
        selectedDocId === 'new'
          ? await createDocumentation(docDraft)
          : await updateDocumentation(docDraft);
      onContentUpdated(res.content);
      setSelectedDocId(res.item.id);
      setDocDraft(structuredClone(res.item));
      notify(
        `Entri dokumentasi "${res.item.title}" berhasil disimpan secara permanen.`
      );
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteDoc = async (id: string) => {
    setBusy(true);
    try {
      const res = await deleteDocumentation(id);
      onContentUpdated(res.content);
      setSelectedDocId('new');
      setDocDraft(createEmptyDocDraft());
      notify('Entri dokumentasi berhasil dihapus.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cms-workspace-title"
      className="fixed inset-0 z-50 bg-[#0a1d37]/60 dark:bg-black/75 backdrop-blur-md flex justify-end"
    >
      <div className="w-full max-w-4xl bg-[#eef2f7] dark:bg-[#0a0d16] h-full overflow-hidden border-l border-[#d4e1f3] dark:border-[#242e47] shadow-2xl flex flex-col">
        <div className="h-1.5 w-full retro-stripe-bar shrink-0" aria-hidden="true" />
        {/* Header Workspace */}
        <header className="shrink-0 bg-[#0a1d37] dark:bg-[#081020] text-white px-5 py-4 flex flex-wrap items-center justify-between gap-4 border-b border-[#1e3a8a]/50">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#93c5fd]">
              Ruang Pengeditan Konten VECTOR
            </div>
            <h2 id="cms-workspace-title" className="text-lg font-extrabold text-white">
              Editor Teks & Media Permanen
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-white/12 hover:bg-white/20 border border-white/20 whitespace-nowrap shrink-0 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              Kunci Editor
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup ruang editor"
              className="w-9 h-9 rounded-2xl flex items-center justify-center text-white/80 hover:text-white hover:bg-white/15 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Tab Navigasi Utama Editor */}
        <nav
          aria-label="Menu tab editor"
          className="shrink-0 bg-white/85 dark:bg-[#101c34] border-b border-[#d4e1f3] dark:border-[#1e3154] px-5 py-2 flex items-center gap-2 overflow-x-auto"
        >
          {(
            [
              { id: 'landing', label: '1. Beranda' },
              { id: 'projects', label: '2. Proyek' },
              { id: 'documentation', label: '3. Dokumentasi' },
              { id: 'about', label: '4. Halaman Tentang' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setStatusMsg('');
                setErrorMsg('');
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                activeTab === tab.id
                  ? 'btn-tactile text-white'
                  : 'text-[#456084] dark:text-[#9fb7db] hover:text-[#0a1d37] dark:hover:text-white hover:bg-[#e8f0fc] dark:hover:bg-[#192847]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Bilah Sinkronisasi Firebase Firestore & Cadangan JSON */}
        <div className="shrink-0 bg-[#f7faff] dark:bg-[#13213c] border-b border-[#d4e1f3] dark:border-[#1e3154] px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            {isGoogleAdmin ? (
              <>
                <span className="inline-flex items-center gap-1.5 font-bold text-[#065f46] dark:text-[#6ee7b7]">
                  <ShieldCheck className="w-4 h-4 text-[#059669] dark:text-[#34d399]" aria-hidden="true" />
                  <span>
                    Firebase Firestore Aktif ({firebaseUser?.email})
                  </span>
                </span>
                {onDisconnectGoogleAdmin && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleDisconnectGoogle}
                    className="px-3 py-1.5 rounded-2xl btn-tactile-secondary text-[11px] font-bold text-[#334e73] dark:text-[#dce8fb] hover:text-[#0a1d37]"
                  >
                    Putuskan Google
                  </button>
                )}
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#1e3a8a] dark:text-[#93c5fd]">
                  <Cloud className="w-4 h-4 text-[#1d4ed8] dark:text-[#60a5fa]" aria-hidden="true" />
                  <span>
                    Hubungkan Google Admin ({ADMIN_EMAILS.join(' / ')}) untuk menyimpan ke Firebase Firestore
                  </span>
                </span>
                {onConnectGoogleAdmin && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleConnectGoogle}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-white btn-tactile disabled:opacity-60"
                  >
                    Hubungkan Google Admin
                  </button>
                )}
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportBackup}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl btn-tactile-secondary text-[11px] font-bold text-[#0a1d37] dark:text-white"
            >
              <Download className="w-3.5 h-3.5 text-[#1d4ed8] dark:text-[#60a5fa]" aria-hidden="true" />
              Ekspor (.json)
            </button>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl btn-tactile-secondary text-[11px] font-bold text-[#0a1d37] dark:text-white cursor-pointer">
              <FileUp className="w-3.5 h-3.5 text-[#1d4ed8] dark:text-[#60a5fa]" aria-hidden="true" />
              <span>Impor (.json)</span>
              <input
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={handleImportBackup}
              />
            </label>
          </div>
        </div>

        {/* Bilah Notifikasi Pinned (Selalu Terlihat Saat Scroll) */}
        {(statusMsg || errorMsg) && (
          <div className="shrink-0 px-5 py-2.5 bg-white/95 dark:bg-[#0e1526] border-b border-[#d4e1f3] dark:border-[#242e47] space-y-2">
            {statusMsg && (
              <div
                role="status"
                className="flex items-center justify-between gap-2 text-xs font-bold text-[#1e40af] dark:text-[#93c5fd] bg-[#eff6ff] dark:bg-[#172a4a] border border-[#bfdbfe] dark:border-[#2a4576] rounded-xl px-3.5 py-2.5 shadow-xs"
              >
                <span className="inline-flex items-center gap-2">
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{statusMsg}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setStatusMsg('')}
                  aria-label="Tutup pesan status"
                  className="p-0.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            {errorMsg && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#b91c1c] dark:text-[#fca5a5] bg-[#fef2f2] dark:bg-[#450a0a]/60 border border-[#fecaca] dark:border-[#7f1d1d] rounded-xl px-3.5 py-2.5 shadow-xs"
              >
                <span>{errorMsg}</span>
                <div className="flex items-center gap-2">
                  {!isGoogleAdmin && onConnectGoogleAdmin && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleConnectGoogle}
                      className="px-3 py-1 rounded-lg text-[11px] font-bold text-white btn-tactile shrink-0"
                    >
                      Hubungkan Google Admin
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setErrorMsg('')}
                    aria-label="Tutup pesan galat"
                    className="p-0.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="p-5 space-y-5 flex-1 overflow-y-auto">
          {readOnlyStorage && !isGoogleAdmin && (
            <div
              role="note"
              className="text-xs text-[#1e3a8a] dark:text-[#bfdbfe] bg-[#eff6ff] dark:bg-[#172a4a] border border-[#bfdbfe] dark:border-[#2a4576] rounded-xl px-4 py-3 leading-relaxed shadow-sm"
            >
              <strong className="font-bold">
                Mode Serverless Vercel (Sistem Berkas Baca-Saja):
              </strong>{' '}
              Penyimpanan file JSON lokal di server bersifat read-only. Untuk
              menyimpan perubahan teks, proyek, dokumentasi, dan gambar secara
              permanen, klik <strong>Hubungkan Google Admin</strong> di atas
              agar data tersimpan ke database <strong>Firebase Firestore</strong>
              , atau unduh salinan lewat tombol <strong>Ekspor (.json)</strong>.
            </div>
          )}

          {/* TAB 1: HALAMAN BERANDA */}
          {activeTab === 'landing' && (
            <form onSubmit={handleSaveLanding} className="space-y-6 pb-20">
              {/* Hero & Visual Utama */}
              <section className="clay-card rounded-2xl p-5 space-y-4">
                <div className="border-b border-[#d4e1f3] dark:border-[#1e3154] pb-3">
                  <h3 className="text-base font-bold text-[#0a1d37] dark:text-white">
                    Bagian Atas (Hero) & Gambar Utama
                  </h3>
                  <p className="text-xs text-[#5d7699] dark:text-[#93abd0] mt-0.5">
                    Mengubah label pengantar, judul utama, ringkasan, serta gambar
                    hero di halaman depan.
                  </p>
                </div>

                <div>
                  <label htmlFor="hero-kicker-input" className={labelClass}>
                    Label Pengantar Atas (Kicker)
                  </label>
                  <input
                    id="hero-kicker-input"
                    type="text"
                    value={landingDraft.heroKicker}
                    onChange={(e) =>
                      setLandingDraft({
                        ...landingDraft,
                        heroKicker: e.target.value,
                      })
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="hero-headline-input" className={labelClass}>
                    Judul Utama Hero
                  </label>
                  <input
                    id="hero-headline-input"
                    type="text"
                    value={landingDraft.heroHeadline}
                    onChange={(e) =>
                      setLandingDraft({
                        ...landingDraft,
                        heroHeadline: e.target.value,
                      })
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="hero-subheadline-input" className={labelClass}>
                    Paragraf Pengantar Hero
                  </label>
                  <textarea
                    id="hero-subheadline-input"
                    rows={3}
                    value={landingDraft.heroSubheadline}
                    onChange={(e) =>
                      setLandingDraft({
                        ...landingDraft,
                        heroSubheadline: e.target.value,
                      })
                    }
                    className={inputClass}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-2 border-t border-[#d4e1f3] dark:border-[#1e3154]">
                  <div className="md:col-span-4 aspect-[16/10] clay-inset rounded-2xl overflow-hidden">
                    <SmartImage
                      src={landingDraft.heroImageUrl}
                      alt="Pratinjau gambar utama hero"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="md:col-span-8 space-y-2">
                    <label htmlFor="hero-image-input" className={labelClass}>
                      URL Gambar Hero atau Unggah Berkas Baru
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id="hero-image-input"
                        type="text"
                        value={landingDraft.heroImageUrl}
                        onChange={(e) =>
                          setLandingDraft({
                            ...landingDraft,
                            heroImageUrl: e.target.value,
                          })
                        }
                        className={inputClass}
                      />
                      {isGoogleAdmin ? (
                        <label
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-[#0a1d37] dark:text-white btn-tactile-secondary cursor-pointer whitespace-nowrap shrink-0 ${
                            busy ? 'opacity-60 pointer-events-none' : ''
                          }`}
                        >
                          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{uploadingImage ? 'Mengunggah...' : 'Unggah'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={busy}
                            className="sr-only"
                            onChange={(e) =>
                              handleImageUpload(e, (url) =>
                                setLandingDraft((prev) => ({
                                  ...prev,
                                  heroImageUrl: url,
                                }))
                              )
                            }
                          />
                        </label>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={handleConnectGoogle}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-white btn-tactile whitespace-nowrap shrink-0 disabled:opacity-60"
                        >
                          <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Login Google &amp; Unggah</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </section>

              {/* Pengenalan & 4 Bidang Inti */}
              <section className="clay-card rounded-2xl p-5 space-y-4">
                <div className="border-b border-[#d4e1f3] dark:border-[#1e3154] pb-3">
                  <h3 className="text-base font-bold text-[#0a1d37] dark:text-white">
                    Bagian Pengenalan & Bidang Fokus (4 Pilar)
                  </h3>
                  <p className="text-xs text-[#5d7699] dark:text-[#93abd0] mt-0.5">
                    Mengatur penjelasan apa itu VECTOR dan 4 kolom bidang inti.
                  </p>
                </div>

                <div>
                  <label htmlFor="intro-section-title" className={labelClass}>
                    Judul Bagian Pengenalan
                  </label>
                  <input
                    id="intro-section-title"
                    type="text"
                    value={landingDraft.introSectionTitle}
                    onChange={(e) =>
                      setLandingDraft({
                        ...landingDraft,
                        introSectionTitle: e.target.value,
                      })
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="intro-section-body" className={labelClass}>
                    Teks Penjelasan Pengenalan
                  </label>
                  <textarea
                    id="intro-section-body"
                    rows={3}
                    value={landingDraft.introSectionBody}
                    onChange={(e) =>
                      setLandingDraft({
                        ...landingDraft,
                        introSectionBody: e.target.value,
                      })
                    }
                    className={inputClass}
                  />
                </div>

                <div className="pt-2 border-t border-[#d4e1f3] dark:border-[#1e3154] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#0a1d37] dark:text-[#dce8fb]">
                      Daftar Bidang Fokus ({landingDraft.disciplines.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setLandingDraft({
                          ...landingDraft,
                          disciplines: [
                            ...landingDraft.disciplines,
                            {
                              index: String(
                                landingDraft.disciplines.length + 1
                              ).padStart(2, '0'),
                              title: 'Bidang Baru',
                              description: '',
                            },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold text-[#0a1d37] dark:text-white btn-tactile-secondary"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      Tambah Bidang
                    </button>
                  </div>

                  <div className="space-y-3">
                    {landingDraft.disciplines.map((disc, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-2xl bg-[#f7faff] dark:bg-[#13213c] border border-[#dce7f5] dark:border-[#24385f] space-y-2.5"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                          <div className="sm:col-span-2">
                            <label
                              htmlFor={`disc-idx-${idx}`}
                              className={labelClass}
                            >
                              Nomor
                            </label>
                            <input
                              id={`disc-idx-${idx}`}
                              type="text"
                              value={disc.index}
                              onChange={(e) => {
                                const next = [...landingDraft.disciplines];
                                next[idx] = { ...disc, index: e.target.value };
                                setLandingDraft({
                                  ...landingDraft,
                                  disciplines: next,
                                });
                              }}
                              className={inputClass}
                            />
                          </div>
                          <div className="sm:col-span-9">
                            <label
                              htmlFor={`disc-title-${idx}`}
                              className={labelClass}
                            >
                              Nama Bidang
                            </label>
                            <input
                              id={`disc-title-${idx}`}
                              type="text"
                              value={disc.title}
                              onChange={(e) => {
                                const next = [...landingDraft.disciplines];
                                next[idx] = { ...disc, title: e.target.value };
                                setLandingDraft({
                                  ...landingDraft,
                                  disciplines: next,
                                });
                              }}
                              className={inputClass}
                            />
                          </div>
                          <div className="sm:col-span-1 flex justify-end">
                            <button
                              type="button"
                              onClick={() =>
                                setLandingDraft({
                                  ...landingDraft,
                                  disciplines: landingDraft.disciplines.filter(
                                    (_, i) => i !== idx
                                  ),
                                })
                              }
                              aria-label={`Hapus bidang ${disc.title}`}
                              className="p-2 rounded-lg text-[#b91c1c] hover:bg-[#fef2f2]"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                        <div>
                          <label
                            htmlFor={`disc-desc-${idx}`}
                            className={labelClass}
                          >
                            Penjelasan Singkat Bidang
                          </label>
                          <textarea
                            id={`disc-desc-${idx}`}
                            rows={2}
                            value={disc.description}
                            onChange={(e) => {
                              const next = [...landingDraft.disciplines];
                              next[idx] = {
                                ...disc,
                                description: e.target.value,
                              };
                              setLandingDraft({
                                ...landingDraft,
                                disciplines: next,
                              });
                            }}
                            className={inputClass}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {/* Judul Bagian Proyek, Dokumentasi, & Banner Ajakan Bawah */}
              <section className="clay-card rounded-2xl p-5 space-y-4">
                <div className="border-b border-[#d4e1f3] dark:border-[#1e3154] pb-3">
                  <h3 className="text-base font-bold text-[#0a1d37] dark:text-white">
                    Judul Bagian Beranda & Banner Ajakan (CTA)
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="feat-proj-title" className={labelClass}>
                      Judul Bagian Proyek Pilihan
                    </label>
                    <input
                      id="feat-proj-title"
                      type="text"
                      value={landingDraft.featuredProjectsTitle}
                      onChange={(e) =>
                        setLandingDraft({
                          ...landingDraft,
                          featuredProjectsTitle: e.target.value,
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="feat-proj-sub" className={labelClass}>
                      Subjudul Bagian Proyek Pilihan
                    </label>
                    <input
                      id="feat-proj-sub"
                      type="text"
                      value={landingDraft.featuredProjectsSubtitle}
                      onChange={(e) =>
                        setLandingDraft({
                          ...landingDraft,
                          featuredProjectsSubtitle: e.target.value,
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="feat-docs-title" className={labelClass}>
                      Judul Bagian Dokumentasi Terkini
                    </label>
                    <input
                      id="feat-docs-title"
                      type="text"
                      value={landingDraft.featuredDocsTitle}
                      onChange={(e) =>
                        setLandingDraft({
                          ...landingDraft,
                          featuredDocsTitle: e.target.value,
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="feat-docs-sub" className={labelClass}>
                      Subjudul Bagian Dokumentasi Terkini
                    </label>
                    <input
                      id="feat-docs-sub"
                      type="text"
                      value={landingDraft.featuredDocsSubtitle}
                      onChange={(e) =>
                        setLandingDraft({
                          ...landingDraft,
                          featuredDocsSubtitle: e.target.value,
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-[#e4eefb] grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="cta-kicker" className={labelClass}>
                      Label Kecil Banner Bawah
                    </label>
                    <input
                      id="cta-kicker"
                      type="text"
                      value={landingDraft.ctaKicker}
                      onChange={(e) =>
                        setLandingDraft({
                          ...landingDraft,
                          ctaKicker: e.target.value,
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="cta-title" className={labelClass}>
                      Judul Banner Ajakan Bawah
                    </label>
                    <input
                      id="cta-title"
                      type="text"
                      value={landingDraft.ctaTitle}
                      onChange={(e) =>
                        setLandingDraft({
                          ...landingDraft,
                          ctaTitle: e.target.value,
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label htmlFor="cta-body" className={labelClass}>
                      Paragraf Banner Ajakan Bawah
                    </label>
                    <textarea
                      id="cta-body"
                      rows={2}
                      value={landingDraft.ctaBody}
                      onChange={(e) =>
                        setLandingDraft({
                          ...landingDraft,
                          ctaBody: e.target.value,
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                </div>
              </section>

              {/* Foto Pratinjau Beranda */}
              <section className="clay-card rounded-2xl p-5 space-y-4">
                <div className="border-b border-[#d4e1f3] dark:border-[#1e3154] pb-3">
                  <h3 className="text-base font-bold text-[#0a1d37] dark:text-white">
                    Foto Pratinjau Beranda ({landingDraft.previewPhotos.length})
                  </h3>
                </div>

                <div className="space-y-3">
                  {landingDraft.previewPhotos.map((photo, index) => (
                    <div
                      key={photo.id}
                      className="p-3.5 rounded-2xl bg-[#f7faff] dark:bg-[#13213c] border border-[#dce7f5] dark:border-[#24385f] grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
                    >
                      <div className="md:col-span-3 aspect-[4/3] clay-inset rounded-2xl overflow-hidden">
                        <SmartImage
                          src={photo.imageUrl}
                          alt={photo.caption}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="md:col-span-6 space-y-2">
                        <div>
                          <label
                            htmlFor={`lp-cap-${index}`}
                            className={labelClass}
                          >
                            Keterangan Foto #{index + 1}
                          </label>
                          <input
                            id={`lp-cap-${index}`}
                            type="text"
                            value={photo.caption}
                            onChange={(e) => {
                              const next = [...landingDraft.previewPhotos];
                              next[index] = {
                                ...photo,
                                caption: e.target.value,
                              };
                              setLandingDraft({
                                ...landingDraft,
                                previewPhotos: next,
                              });
                            }}
                            className={inputClass}
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div>
                            <label
                              htmlFor={`lp-lbl-${index}`}
                              className={labelClass}
                            >
                              Label Kategori
                            </label>
                            <input
                              id={`lp-lbl-${index}`}
                              type="text"
                              value={photo.categoryLabel}
                              onChange={(e) => {
                                const next = [...landingDraft.previewPhotos];
                                next[index] = {
                                  ...photo,
                                  categoryLabel: e.target.value,
                                };
                                setLandingDraft({
                                  ...landingDraft,
                                  previewPhotos: next,
                                });
                              }}
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label
                              htmlFor={`lp-url-${index}`}
                              className={labelClass}
                            >
                              URL Gambar
                            </label>
                            <input
                              id={`lp-url-${index}`}
                              type="text"
                              value={photo.imageUrl}
                              onChange={(e) => {
                                const next = [...landingDraft.previewPhotos];
                                next[index] = {
                                  ...photo,
                                  imageUrl: e.target.value,
                                };
                                setLandingDraft({
                                  ...landingDraft,
                                  previewPhotos: next,
                                });
                              }}
                              className={inputClass}
                            />
                          </div>
                        </div>
                      </div>
                      <div className="md:col-span-3 flex flex-wrap md:flex-col gap-2 items-stretch">
                        {isGoogleAdmin ? (
                          <label
                            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-[#1d4ed8] dark:text-[#60a5fa] btn-tactile-secondary cursor-pointer ${
                              busy ? 'opacity-60 pointer-events-none' : ''
                            }`}
                          >
                            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {uploadingImage ? 'Mengunggah...' : 'Ganti Gambar'}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              disabled={busy}
                              className="sr-only"
                              onChange={(e) =>
                                handleImageUpload(e, (url) =>
                                  setLandingDraft((prev) => ({
                                    ...prev,
                                    previewPhotos: prev.previewPhotos.map((p) =>
                                      p.id === photo.id
                                        ? { ...p, imageUrl: url }
                                        : p
                                    ),
                                  }))
                                )
                              }
                            />
                          </label>
                        ) : (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={handleConnectGoogle}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white btn-tactile disabled:opacity-60"
                          >
                            <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Login Google</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            const next = landingDraft.previewPhotos.filter(
                              (p) => p.id !== photo.id
                            );
                            setLandingDraft({
                              ...landingDraft,
                              previewPhotos: next,
                            });
                          }}
                          className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl text-xs font-bold text-[#b91c1c] dark:text-[#fca5a5] border border-[#fecaca] dark:border-[#7f1d1d] bg-[#fef2f2] dark:bg-[#450a0a]/60 hover:bg-[#fee2e2] dark:hover:bg-[#450a0a]"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Hapus
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Tambah Foto Pratinjau Baru */}
                <div className="clay-inset rounded-2xl p-4 space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#0a1d37] dark:text-[#dce8fb]">
                    Tambah Foto Pratinjau Baru
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label htmlFor="new-lp-cap" className={labelClass}>
                        Keterangan Foto
                      </label>
                      <input
                        id="new-lp-cap"
                        type="text"
                        placeholder="Keterangan singkat"
                        value={newPhotoCaption}
                        onChange={(e) => setNewPhotoCaption(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="new-lp-lbl" className={labelClass}>
                        Label Kategori
                      </label>
                      <input
                        id="new-lp-lbl"
                        type="text"
                        placeholder="mis. Workshop"
                        value={newPhotoLabel}
                        onChange={(e) => setNewPhotoLabel(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="new-lp-url" className={labelClass}>
                        URL atau Unggah Gambar
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          id="new-lp-url"
                          type="text"
                          value={newPhotoUrl}
                          onChange={(e) => setNewPhotoUrl(e.target.value)}
                          className={inputClass}
                        />
                        {isGoogleAdmin ? (
                          <label
                            aria-label="Unggah foto pratinjau baru"
                            className={`p-2.5 rounded-xl btn-tactile-secondary cursor-pointer shrink-0 ${
                              busy ? 'opacity-60 pointer-events-none' : ''
                            }`}
                          >
                            <ImagePlus className="w-4 h-4 text-[#1d4ed8] dark:text-[#60a5fa]" />
                            <input
                              type="file"
                              accept="image/*"
                              disabled={busy}
                              className="sr-only"
                              onChange={(e) =>
                                handleImageUpload(e, (url) => setNewPhotoUrl(url))
                              }
                            />
                          </label>
                        ) : (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={handleConnectGoogle}
                            aria-label="Hubungkan Google Admin untuk mengunggah foto"
                            title="Hubungkan Google Admin untuk mengunggah foto"
                            className="p-2.5 rounded-xl btn-tactile text-white shrink-0 disabled:opacity-60"
                          >
                            <Cloud className="w-4 h-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddLandingPhoto}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-[#0a1d37] dark:text-white btn-tactile-secondary"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Tambahkan Foto ke Beranda
                  </button>
                </div>
              </section>

              {/* Pilihan Proyek & Aktivitas yang Tampil di Beranda */}
              <section className="clay-card rounded-2xl p-5 space-y-4">
                <div className="border-b border-[#d4e1f3] dark:border-[#1e3154] pb-3">
                  <h3 className="text-base font-bold text-[#0a1d37] dark:text-white">
                    Proyek & Aktivitas Pilihan di Beranda
                  </h3>
                  <p className="text-xs text-[#5d7699] dark:text-[#93abd0] mt-0.5">
                    Centang item yang ingin langsung muncul di halaman depan.
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-[#1e3a8a] dark:text-[#93c5fd]">
                      Proyek Pilihan
                    </h4>
                    <div className="divide-y divide-[#dce7f5] dark:divide-[#24385f] border border-[#dce7f5] dark:border-[#24385f] rounded-2xl overflow-hidden">
                      {content.projects.map((proj) => (
                        <label
                          key={proj.id}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-white/80 dark:bg-[#13213c] hover:bg-[#eff6ff] dark:hover:bg-[#192847] cursor-pointer transition-colors"
                        >
                          <span className="text-xs font-semibold text-[#0a1d37] dark:text-[#dce8fb] truncate">
                            {proj.title}
                          </span>
                          <input
                            type="checkbox"
                            checked={proj.featuredOnLanding}
                            onChange={() => handleToggleProjectFeatured(proj)}
                            className="w-4 h-4 accent-[#1d4ed8]"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-[#1e3a8a] dark:text-[#93c5fd]">
                      Dokumentasi & Aktivitas Pilihan
                    </h4>
                    <div className="divide-y divide-[#dce7f5] dark:divide-[#24385f] border border-[#dce7f5] dark:border-[#24385f] rounded-2xl overflow-hidden">
                      {content.documentation.map((doc) => (
                        <label
                          key={doc.id}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-white/80 dark:bg-[#13213c] hover:bg-[#eff6ff] dark:hover:bg-[#192847] cursor-pointer transition-colors"
                        >
                          <span className="text-xs font-semibold text-[#0a1d37] dark:text-[#dce8fb] truncate">
                            {doc.title}
                          </span>
                          <input
                            type="checkbox"
                            checked={doc.featuredOnLanding}
                            onChange={() => handleToggleDocFeatured(doc)}
                            className="w-4 h-4 accent-[#1d4ed8]"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </section>

              {/* Bilah Simpan Tetap Beranda */}
              <div className="sticky bottom-0 z-10 -mx-5 px-5 py-3.5 bg-white/95 dark:bg-[#101c34]/95 backdrop-blur-md border-t border-[#d4e1f3] dark:border-[#1e3154] flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#456084] dark:text-[#9fb7db]">
                  Semua teks dan gambar Beranda ditulis permanen ke Firebase Firestore.
                </span>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white btn-tactile disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  {busy ? 'Menyimpan...' : 'Simpan Halaman Beranda'}
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: PROYEK */}
          {activeTab === 'projects' && (
            <div className="space-y-5 pb-20">
              <div className="clay-card rounded-2xl p-4 space-y-2.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#5d7699] dark:text-[#93abd0]">
                  Pilih Proyek untuk Diedit atau Buat Baru
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => selectProjectForEdit('new')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                      selectedProjectId === 'new'
                        ? 'btn-tactile text-white'
                        : 'btn-tactile-secondary text-[#0a1d37] dark:text-white'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Proyek Baru
                  </button>
                  {content.projects.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => selectProjectForEdit(p.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold truncate max-w-[220px] transition-all ${
                        selectedProjectId === p.id
                          ? 'bg-[#0a1d37] dark:bg-[#2563eb] text-white shadow-md'
                          : 'btn-tactile-secondary text-[#334e73] dark:text-[#cbdcf7] hover:text-[#0a1d37] dark:hover:text-white'
                      }`}
                    >
                      {p.title}
                    </button>
                  ))}
                </div>
              </div>

              <form
                onSubmit={handleSaveProject}
                className="clay-card rounded-2xl p-5 space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#d4e1f3] dark:border-[#1e3154] pb-3">
                  <h3 className="text-base font-bold text-[#0a1d37] dark:text-white">
                    {selectedProjectId === 'new'
                      ? 'Buat Proyek Baru'
                      : `Mengedit Proyek: ${projectDraft.title}`}
                  </h3>
                  {selectedProjectId !== 'new' && (
                    <button
                      type="button"
                      onClick={() => handleDeleteProject(selectedProjectId)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold text-[#b91c1c] dark:text-[#fca5a5] bg-[#fef2f2] dark:bg-[#450a0a]/60 border border-[#fecaca] dark:border-[#7f1d1d]"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Hapus Proyek
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="proj-title" className={labelClass}>
                      Judul Proyek *
                    </label>
                    <input
                      id="proj-title"
                      type="text"
                      required
                      value={projectDraft.title}
                      onChange={(e) =>
                        setProjectDraft({
                          ...projectDraft,
                          title: e.target.value,
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="proj-category" className={labelClass}>
                      Kategori
                    </label>
                    <select
                      id="proj-category"
                      value={projectDraft.category}
                      onChange={(e) =>
                        setProjectDraft({
                          ...projectDraft,
                          category: e.target.value as ProjectCategory,
                        })
                      }
                      className={inputClass}
                    >
                      {PROJECT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {formatProjectCategory(cat)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="proj-year" className={labelClass}>
                      Tahun
                    </label>
                    <input
                      id="proj-year"
                      type="text"
                      value={projectDraft.year}
                      onChange={(e) =>
                        setProjectDraft({
                          ...projectDraft,
                          year: e.target.value,
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="proj-status" className={labelClass}>
                      Status Pengembangan
                    </label>
                    <input
                      id="proj-status"
                      type="text"
                      value={projectDraft.status}
                      onChange={(e) =>
                        setProjectDraft({
                          ...projectDraft,
                          status: e.target.value,
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-3 border-t border-[#d4e1f3] dark:border-[#1e3154]">
                  <div className="md:col-span-4 aspect-[16/10] clay-inset rounded-2xl overflow-hidden">
                    <SmartImage
                      src={projectDraft.thumbnailUrl}
                      alt={projectDraft.title || 'Sampul proyek'}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="md:col-span-8">
                    <label htmlFor="proj-thumb" className={labelClass}>
                      URL Gambar Sampul atau Unggah Berkas
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id="proj-thumb"
                        type="text"
                        value={projectDraft.thumbnailUrl}
                        onChange={(e) =>
                          setProjectDraft({
                            ...projectDraft,
                            thumbnailUrl: e.target.value,
                          })
                        }
                        className={inputClass}
                      />
                      {isGoogleAdmin ? (
                        <label
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-[#0a1d37] dark:text-white btn-tactile-secondary cursor-pointer shrink-0 ${
                            busy ? 'opacity-60 pointer-events-none' : ''
                          }`}
                        >
                          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{uploadingImage ? 'Mengunggah...' : 'Unggah'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={busy}
                            className="sr-only"
                            onChange={(e) =>
                              handleImageUpload(e, (url) =>
                                setProjectDraft((prev) => ({
                                  ...prev,
                                  thumbnailUrl: url,
                                }))
                              )
                            }
                          />
                        </label>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={handleConnectGoogle}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-white btn-tactile shrink-0 disabled:opacity-60"
                        >
                          <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Login Google &amp; Unggah</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="proj-short" className={labelClass}>
                    Deskripsi Singkat Kartu *
                  </label>
                  <textarea
                    id="proj-short"
                    rows={2}
                    required
                    value={projectDraft.shortDescription}
                    onChange={(e) =>
                      setProjectDraft({
                        ...projectDraft,
                        shortDescription: e.target.value,
                      })
                    }
                    className={inputClass}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="proj-overview" className={labelClass}>
                      Ringkasan Lengkap Proyek
                    </label>
                    <textarea
                      id="proj-overview"
                      rows={3}
                      value={projectDraft.overview}
                      onChange={(e) =>
                        setProjectDraft({
                          ...projectDraft,
                          overview: e.target.value,
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="proj-problem" className={labelClass}>
                      Rumusan Masalah
                    </label>
                    <textarea
                      id="proj-problem"
                      rows={3}
                      value={projectDraft.problemStatement}
                      onChange={(e) =>
                        setProjectDraft({
                          ...projectDraft,
                          problemStatement: e.target.value,
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="proj-objectives" className={labelClass}>
                    Tujuan Proyek (satu poin per baris)
                  </label>
                  <textarea
                    id="proj-objectives"
                    rows={3}
                    value={projectDraft.objectives.join('\n')}
                    onChange={(e) =>
                      setProjectDraft({
                        ...projectDraft,
                        objectives: e.target.value.split('\n'),
                      })
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="proj-works" className={labelClass}>
                    Cara Kerja Proyek
                  </label>
                  <textarea
                    id="proj-works"
                    rows={3}
                    value={projectDraft.howItWorks}
                    onChange={(e) =>
                      setProjectDraft({
                        ...projectDraft,
                        howItWorks: e.target.value,
                      })
                    }
                    className={inputClass}
                  />
                </div>

                {/* Komponen & Teknologi */}
                <div className="pt-3 border-t border-[#d4e1f3] dark:border-[#1e3154] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#0a1d37] dark:text-[#dce8fb]">
                      Komponen & Teknologi
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setProjectDraft({
                          ...projectDraft,
                          components: [
                            ...projectDraft.components,
                            { name: '', role: '' },
                          ],
                        })
                      }
                      className="text-xs font-bold text-[#1d4ed8] dark:text-[#60a5fa] hover:underline"
                    >
                      + Tambah Komponen
                    </button>
                  </div>
                  <div className="space-y-2">
                    {projectDraft.components.map((comp, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-1 sm:grid-cols-11 gap-2 items-center"
                      >
                        <input
                          type="text"
                          aria-label={`Nama komponen ${idx + 1}`}
                          placeholder="Nama Komponen / Teknologi"
                          value={comp.name}
                          onChange={(e) => {
                            const next = [...projectDraft.components];
                            next[idx] = { ...comp, name: e.target.value };
                            setProjectDraft({
                              ...projectDraft,
                              components: next,
                            });
                          }}
                          className={`sm:col-span-5 ${inputClass}`}
                        />
                        <input
                          type="text"
                          aria-label={`Fungsi komponen ${idx + 1}`}
                          placeholder="Fungsi / Spesifikasi"
                          value={comp.role}
                          onChange={(e) => {
                            const next = [...projectDraft.components];
                            next[idx] = { ...comp, role: e.target.value };
                            setProjectDraft({
                              ...projectDraft,
                              components: next,
                            });
                          }}
                          className={`sm:col-span-5 ${inputClass}`}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setProjectDraft({
                              ...projectDraft,
                              components: projectDraft.components.filter(
                                (_, i) => i !== idx
                              ),
                            })
                          }
                          aria-label={`Hapus komponen ${idx + 1}`}
                          className="sm:col-span-1 text-xs font-semibold text-[#b91c1c] hover:underline"
                        >
                          Hapus
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Tahapan Proses Pengembangan */}
                <div className="pt-3 border-t border-[#d4e1f3] dark:border-[#1e3154] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#0a1d37] dark:text-[#dce8fb]">
                      Tahapan Proses Pengembangan
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setProjectDraft({
                          ...projectDraft,
                          developmentProcess: [
                            ...projectDraft.developmentProcess,
                            { step: '', detail: '' },
                          ],
                        })
                      }
                      className="text-xs font-bold text-[#1d4ed8] dark:text-[#60a5fa] hover:underline"
                    >
                      + Tambah Tahap
                    </button>
                  </div>
                  <div className="space-y-2">
                    {projectDraft.developmentProcess.map((proc, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-1 sm:grid-cols-11 gap-2 items-center"
                      >
                        <input
                          type="text"
                          aria-label={`Nama tahap ${idx + 1}`}
                          placeholder="Nama tahap"
                          value={proc.step}
                          onChange={(e) => {
                            const next = [...projectDraft.developmentProcess];
                            next[idx] = { ...proc, step: e.target.value };
                            setProjectDraft({
                              ...projectDraft,
                              developmentProcess: next,
                            });
                          }}
                          className={`sm:col-span-5 ${inputClass}`}
                        />
                        <input
                          type="text"
                          aria-label={`Rincian tahap ${idx + 1}`}
                          placeholder="Rincian proses"
                          value={proc.detail}
                          onChange={(e) => {
                            const next = [...projectDraft.developmentProcess];
                            next[idx] = { ...proc, detail: e.target.value };
                            setProjectDraft({
                              ...projectDraft,
                              developmentProcess: next,
                            });
                          }}
                          className={`sm:col-span-5 ${inputClass}`}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setProjectDraft({
                              ...projectDraft,
                              developmentProcess:
                                projectDraft.developmentProcess.filter(
                                  (_, i) => i !== idx
                                ),
                            })
                          }
                          aria-label={`Hapus tahap ${idx + 1}`}
                          className="sm:col-span-1 text-xs font-semibold text-[#b91c1c] hover:underline"
                        >
                          Hapus
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Galeri & Video */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[#d4e1f3] dark:border-[#1e3154]">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label htmlFor="proj-gallery" className="text-xs font-bold text-[#1e3a8a] dark:text-[#93c5fd]">
                        URL Gambar Galeri (satu per baris)
                      </label>
                      {isGoogleAdmin ? (
                        <label
                          className={`text-xs font-bold text-[#1d4ed8] dark:text-[#60a5fa] cursor-pointer hover:underline ${
                            busy ? 'opacity-60 pointer-events-none' : ''
                          }`}
                        >
                          {uploadingImage ? 'Mengunggah...' : '+ Unggah Gambar'}
                          <input
                            type="file"
                            accept="image/*"
                            disabled={busy}
                            className="sr-only"
                            onChange={(e) =>
                              handleImageUpload(e, (url) =>
                                setProjectDraft((prev) => ({
                                  ...prev,
                                  galleryImages: [
                                    ...prev.galleryImages.filter(Boolean),
                                    url,
                                  ],
                                }))
                              )
                            }
                          />
                        </label>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={handleConnectGoogle}
                          className="text-xs font-bold text-[#1d4ed8] dark:text-[#60a5fa] hover:underline disabled:opacity-60"
                        >
                          Login Google untuk Unggah
                        </button>
                      )}
                    </div>
                    <textarea
                      id="proj-gallery"
                      rows={2}
                      value={projectDraft.galleryImages.join('\n')}
                      onChange={(e) =>
                        setProjectDraft({
                          ...projectDraft,
                          galleryImages: e.target.value.split('\n'),
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="proj-video" className={labelClass}>
                      URL Video Proyek (YouTube opsional)
                    </label>
                    <input
                      id="proj-video"
                      type="url"
                      placeholder="https://www.youtube.com/watch?v=..."
                      value={projectDraft.videoUrl}
                      onChange={(e) =>
                        setProjectDraft({
                          ...projectDraft,
                          videoUrl: e.target.value,
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="proj-results" className={labelClass}>
                    Hasil & Capaian
                  </label>
                  <textarea
                    id="proj-results"
                    rows={2}
                    value={projectDraft.resultsOutcomes}
                    onChange={(e) =>
                      setProjectDraft({
                        ...projectDraft,
                        resultsOutcomes: e.target.value,
                      })
                    }
                    className={inputClass}
                  />
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-bold text-[#0a1d37] dark:text-[#dce8fb] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={projectDraft.featuredOnLanding}
                    onChange={(e) =>
                      setProjectDraft({
                        ...projectDraft,
                        featuredOnLanding: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-[#1d4ed8]"
                  />
                  Tampilkan proyek ini di halaman beranda
                </label>

                <div className="sticky bottom-0 z-10 -mx-5 -mb-5 px-5 py-3.5 rounded-b-2xl bg-white/95 dark:bg-[#101c34]/95 backdrop-blur-md border-t border-[#d4e1f3] dark:border-[#1e3154] flex justify-end">
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white btn-tactile disabled:opacity-60"
                  >
                    <Save className="w-3.5 h-3.5" aria-hidden="true" />
                    {busy ? 'Menyimpan...' : 'Simpan Proyek'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 3: DOKUMENTASI */}
          {activeTab === 'documentation' && (
            <div className="space-y-5 pb-20">
              <div className="clay-card rounded-2xl p-4 space-y-2.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#5d7699] dark:text-[#93abd0]">
                  Pilih Entri Dokumentasi atau Tambah Baru
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => selectDocForEdit('new')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                      selectedDocId === 'new'
                        ? 'btn-tactile text-white'
                        : 'btn-tactile-secondary text-[#0a1d37] dark:text-white'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Entri Baru
                  </button>
                  {content.documentation.map((doc) => (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => selectDocForEdit(doc.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold truncate max-w-[220px] transition-all ${
                        selectedDocId === doc.id
                          ? 'bg-[#0a1d37] dark:bg-[#2563eb] text-white shadow-md'
                          : 'btn-tactile-secondary text-[#334e73] dark:text-[#cbdcf7] hover:text-[#0a1d37] dark:hover:text-white'
                      }`}
                    >
                      {doc.title}
                    </button>
                  ))}
                </div>
              </div>

              <form
                onSubmit={handleSaveDoc}
                className="clay-card rounded-2xl p-5 space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#d4e1f3] dark:border-[#1e3154] pb-3">
                  <h3 className="text-base font-bold text-[#0a1d37] dark:text-white">
                    {selectedDocId === 'new'
                      ? 'Tambah Entri Dokumentasi'
                      : `Mengedit Dokumentasi: ${docDraft.title}`}
                  </h3>
                  {selectedDocId !== 'new' && (
                    <button
                      type="button"
                      onClick={() => handleDeleteDoc(selectedDocId)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold text-[#b91c1c] dark:text-[#fca5a5] bg-[#fef2f2] dark:bg-[#450a0a]/60 border border-[#fecaca] dark:border-[#7f1d1d]"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Hapus Entri
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="doc-title" className={labelClass}>
                      Judul *
                    </label>
                    <input
                      id="doc-title"
                      type="text"
                      required
                      value={docDraft.title}
                      onChange={(e) =>
                        setDocDraft({ ...docDraft, title: e.target.value })
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="doc-type" className={labelClass}>
                      Jenis Media
                    </label>
                    <select
                      id="doc-type"
                      value={docDraft.type}
                      onChange={(e) =>
                        setDocDraft({
                          ...docDraft,
                          type: e.target.value as DocumentationType,
                        })
                      }
                      className={inputClass}
                    >
                      <option value="photo">Foto</option>
                      <option value="youtube">Tautan Video YouTube</option>
                      <option value="instagram">
                        Tautan Video / Pos Instagram
                      </option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="doc-category" className={labelClass}>
                      Kategori
                    </label>
                    <select
                      id="doc-category"
                      value={docDraft.category}
                      onChange={(e) =>
                        setDocDraft({
                          ...docDraft,
                          category: e.target.value as DocumentationCategory,
                        })
                      }
                      className={inputClass}
                    >
                      {DOC_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {formatDocCategory(cat)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="doc-date" className={labelClass}>
                      Tanggal
                    </label>
                    <input
                      id="doc-date"
                      type="date"
                      value={docDraft.date}
                      onChange={(e) =>
                        setDocDraft({ ...docDraft, date: e.target.value })
                      }
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-3 border-t border-[#d4e1f3] dark:border-[#1e3154]">
                  <div className="md:col-span-4 aspect-[16/10] clay-inset rounded-2xl overflow-hidden">
                    <SmartImage
                      src={docDraft.imageUrl}
                      alt={docDraft.title || 'Sampul dokumentasi'}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="md:col-span-8">
                    <label htmlFor="doc-image" className={labelClass}>
                      URL Foto / Sampul atau Unggah Berkas
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id="doc-image"
                        type="text"
                        value={docDraft.imageUrl}
                        onChange={(e) =>
                          setDocDraft({ ...docDraft, imageUrl: e.target.value })
                        }
                        className={inputClass}
                      />
                      {isGoogleAdmin ? (
                        <label
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-[#0a1d37] dark:text-white btn-tactile-secondary cursor-pointer shrink-0 ${
                            busy ? 'opacity-60 pointer-events-none' : ''
                          }`}
                        >
                          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {uploadingImage ? 'Mengunggah...' : 'Unggah Foto'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={busy}
                            className="sr-only"
                            onChange={(e) =>
                              handleImageUpload(e, (url) =>
                                setDocDraft((prev) => ({ ...prev, imageUrl: url }))
                              )
                            }
                          />
                        </label>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={handleConnectGoogle}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-white btn-tactile shrink-0 disabled:opacity-60"
                        >
                          <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Login Google &amp; Unggah</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {(docDraft.type === 'youtube' ||
                  docDraft.type === 'instagram') && (
                  <div>
                    <label htmlFor="doc-external-url" className={labelClass}>
                      {docDraft.type === 'youtube'
                        ? 'URL Video YouTube *'
                        : 'URL Pos atau Reel Instagram *'}
                    </label>
                    <input
                      id="doc-external-url"
                      type="url"
                      required
                      placeholder={
                        docDraft.type === 'youtube'
                          ? 'https://www.youtube.com/watch?v=...'
                          : 'https://www.instagram.com/p/...'
                      }
                      value={docDraft.externalUrl}
                      onChange={(e) =>
                        setDocDraft({
                          ...docDraft,
                          externalUrl: e.target.value,
                        })
                      }
                      className={inputClass}
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="doc-description" className={labelClass}>
                    Deskripsi
                  </label>
                  <textarea
                    id="doc-description"
                    rows={3}
                    value={docDraft.description}
                    onChange={(e) =>
                      setDocDraft({ ...docDraft, description: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-bold text-[#0a1d37] dark:text-[#dce8fb] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={docDraft.featuredOnLanding}
                    onChange={(e) =>
                      setDocDraft({
                        ...docDraft,
                        featuredOnLanding: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-[#1d4ed8]"
                  />
                  Tampilkan di halaman beranda
                </label>

                <div className="sticky bottom-0 z-10 -mx-5 -mb-5 px-5 py-3.5 rounded-b-2xl bg-white/95 dark:bg-[#101c34]/95 backdrop-blur-md border-t border-[#d4e1f3] dark:border-[#1e3154] flex justify-end">
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white btn-tactile disabled:opacity-60"
                  >
                    <Save className="w-3.5 h-3.5" aria-hidden="true" />
                    {busy ? 'Menyimpan...' : 'Simpan Dokumentasi'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 4: HALAMAN TENTANG */}
          {activeTab === 'about' && (
            <AboutEditorTab
              initialAbout={content.about}
              busy={busy}
              setBusy={setBusy}
              onNotify={notify}
              onFail={fail}
              onContentUpdated={onContentUpdated}
            />
          )}
        </div>
      </div>
    </div>
  );
}
