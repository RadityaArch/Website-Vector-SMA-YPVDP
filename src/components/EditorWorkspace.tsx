import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  Cloud,
  Download,
  FileText,
  FileUp,
  FolderKanban,
  Home,
  ImagePlus,
  LayoutGrid,
  LogOut,
  MousePointerClick,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { EditorTab } from '../contexts/EditContext.tsx';
import type {
  CategoryOption,
  DocumentationCategory,
  DocumentationItem,
  DocumentationType,
  LandingConfig,
  PageKey,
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
  saveStudioConfig,
  updateDocumentation,
  updateProject,
  uploadImageFile,
} from '../utils/api.ts';
import { DEFAULT_STUDIO_CONFIG } from '../utils/content.ts';
import { ADMIN_EMAILS } from '../utils/firestoreContent.ts';
import {
  buildCategoryOptionId,
  DEFAULT_DOC_CATEGORIES,
  DEFAULT_PROJECT_CATEGORIES,
  formatDocCategory,
  formatProjectCategory,
} from '../utils/labels.ts';
import {
  formatReadableClientError,
  moveItemInOrder,
  sortItemsByOrder,
} from '../utils/media.ts';
import { AboutEditorTab } from './AboutEditorTab.tsx';
import { AllTextsEditorTab } from './AllTextsEditorTab.tsx';
import { CanvasBlocksEditorTab } from './CanvasBlocksEditorTab.tsx';
import { SmartImage } from './SmartImage.tsx';

export type { EditorTab };

interface EditorWorkspaceProps {
  open: boolean;
  initialTab?: EditorTab;
  activeRoutePage?: PageKey | null;
  content: SiteContent;
  firebaseUser?: User | null;
  isGoogleAdmin?: boolean;
  onConnectGoogleAdmin?: () => Promise<void>;
  onDisconnectGoogleAdmin?: () => Promise<void>;
  onClose: () => void;
  onContentUpdated: (next: SiteContent) => void;
  onLogout: () => void;
  onEnableInlineEdit: () => void;
  onOpenInteractiveCanvas: (page: PageKey) => void;
}

const NAV_TABS: Array<{
  id: EditorTab;
  label: string;
  subtitle: string;
  icon: typeof Home;
}> = [
  {
    id: 'all-texts',
    label: 'Semua Teks',
    subtitle: 'Cari & ubah label situs',
    icon: Type,
  },
  {
    id: 'canvas',
    label: 'Kanvas & Gambar',
    subtitle: 'Tata letak grid snap 24-kolom',
    icon: LayoutGrid,
  },
  {
    id: 'landing',
    label: 'Halaman Beranda',
    subtitle: 'Hero, pilar, & sorotan',
    icon: Home,
  },
  {
    id: 'projects',
    label: 'Proyek',
    subtitle: 'Daftar karya & detail teknis',
    icon: FolderKanban,
  },
  {
    id: 'documentation',
    label: 'Dokumentasi',
    subtitle: 'Foto, YouTube, & Instagram',
    icon: BookOpen,
  },
  {
    id: 'about',
    label: 'Halaman Tentang',
    subtitle: 'Profil, OLED, & Proker 2027',
    icon: FileText,
  },
];

const inputClass =
  'w-full px-3.5 py-2.5 rounded-xl skeuo-well text-sm font-medium text-[#0b1322] dark:text-[#f8fafc] placeholder:text-[#64748b] dark:placeholder:text-[#94a3b8] focus:outline-2 focus:outline-[#2563eb]';
const labelClass =
  'block text-xs font-extrabold text-[#1e3a8a] dark:text-[#93c5fd] mb-1.5';

function createEmptyProjectDraft(
  defaultCategory: ProjectCategory = 'IoT & ESP32'
): ProjectItem {
  return {
    id: '',
    slug: '',
    title: '',
    category: defaultCategory,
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

function createEmptyDocDraft(
  defaultCategory: DocumentationCategory = 'Activity'
): DocumentationItem {
  return {
    id: '',
    title: '',
    type: 'photo',
    category: defaultCategory,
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
  activeRoutePage,
  content,
  firebaseUser,
  isGoogleAdmin = false,
  onConnectGoogleAdmin,
  onDisconnectGoogleAdmin,
  onClose,
  onContentUpdated,
  onLogout,
  onEnableInlineEdit,
  onOpenInteractiveCanvas,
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

  const studio = content.studio ?? DEFAULT_STUDIO_CONFIG;
  const projectCategories = studio.projectCategories ?? DEFAULT_PROJECT_CATEGORIES;
  const docCategories = studio.documentationCategories ?? DEFAULT_DOC_CATEGORIES;
  const orderedProjects = sortItemsByOrder(content.projects, studio.projectOrder);
  const orderedDocs = sortItemsByOrder(content.documentation, studio.documentationOrder);

  const [selectedProjectId, setSelectedProjectId] = useState<string>('new');
  const [projectDraft, setProjectDraft] = useState<ProjectItem>(() =>
    createEmptyProjectDraft(projectCategories[0]?.id || 'IoT & ESP32')
  );

  const [selectedDocId, setSelectedDocId] = useState<string>('new');
  const [docDraft, setDocDraft] = useState<DocumentationItem>(() =>
    createEmptyDocDraft(docCategories[0]?.id || 'Activity')
  );

  const [newProjectCatLabel, setNewProjectCatLabel] = useState('');
  const [projCatDrafts, setProjCatDrafts] = useState<CategoryOption[]>(() =>
    structuredClone(projectCategories)
  );
  const [newDocCatLabel, setNewDocCatLabel] = useState('');
  const [docCatDrafts, setDocCatDrafts] = useState<CategoryOption[]>(() =>
    structuredClone(docCategories)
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
    setProjCatDrafts(structuredClone(content.studio?.projectCategories ?? DEFAULT_PROJECT_CATEGORIES));
    setDocCatDrafts(structuredClone(content.studio?.documentationCategories ?? DEFAULT_DOC_CATEGORIES));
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

  const canUploadDirectly = isGoogleAdmin || !readOnlyStorage;

  const notify = (msg: string) => {
    setErrorMsg('');
    setStatusMsg(msg);
  };

  const fail = (err: unknown) => {
    setStatusMsg('');
    setErrorMsg(formatReadableClientError(err, 'Operasi gagal dijalankan.'));
  };

  const handleAddProjectCategory = async () => {
    const label = newProjectCatLabel.trim();
    if (!label) {
      setErrorMsg('Masukkan nama kategori proyek baru terlebih dahulu.');
      return;
    }
    setBusy(true);
    try {
      const id = buildCategoryOptionId(label, projectCategories);
      const nextCats = [...projectCategories, { id, label }];
      const res = await saveStudioConfig({
        ...studio,
        projectCategories: nextCats,
      });
      onContentUpdated(res.content);
      setNewProjectCatLabel('');
      notify(`Kategori proyek "${label}" berhasil ditambahkan.`);
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProjectCategoryLabels = async () => {
    const cleaned = projCatDrafts
      .map((c) => ({ id: c.id, label: c.label.trim() || c.id }))
      .filter((c) => c.id);
    setBusy(true);
    try {
      const res = await saveStudioConfig({
        ...studio,
        projectCategories: cleaned,
      });
      onContentUpdated(res.content);
      notify('Label kategori proyek berhasil diperbarui.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteProjectCategory = async (catId: string) => {
    setBusy(true);
    try {
      const nextCats = projectCategories.filter((c) => c.id !== catId);
      const res = await saveStudioConfig({
        ...studio,
        projectCategories: nextCats,
      });
      onContentUpdated(res.content);
      notify(
        'Kategori dihapus. Proyek di dalamnya tetap tersimpan di "Semua Proyek" dan dapat dipindahkan kategorinya.'
      );
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleReorderProject = async (projectId: string, direction: 'up' | 'down') => {
    const currentIds = orderedProjects.map((p) => p.id);
    const nextOrder = moveItemInOrder(currentIds, projectId, direction);
    setBusy(true);
    try {
      const res = await saveStudioConfig({
        ...studio,
        projectOrder: nextOrder,
      });
      onContentUpdated(res.content);
      notify('Urutan proyek diperbarui.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleAddDocCategory = async () => {
    const label = newDocCatLabel.trim();
    if (!label) {
      setErrorMsg('Masukkan nama kategori dokumentasi baru terlebih dahulu.');
      return;
    }
    setBusy(true);
    try {
      const id = buildCategoryOptionId(label, docCategories);
      const nextCats = [...docCategories, { id, label }];
      const res = await saveStudioConfig({
        ...studio,
        documentationCategories: nextCats,
      });
      onContentUpdated(res.content);
      setNewDocCatLabel('');
      notify(`Kategori dokumentasi "${label}" berhasil ditambahkan.`);
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveDocCategoryLabels = async () => {
    const cleaned = docCatDrafts
      .map((c) => ({ id: c.id, label: c.label.trim() || c.id }))
      .filter((c) => c.id);
    setBusy(true);
    try {
      const res = await saveStudioConfig({
        ...studio,
        documentationCategories: cleaned,
      });
      onContentUpdated(res.content);
      notify('Label kategori dokumentasi berhasil diperbarui.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteDocCategory = async (catId: string) => {
    setBusy(true);
    try {
      const nextCats = docCategories.filter((c) => c.id !== catId);
      const res = await saveStudioConfig({
        ...studio,
        documentationCategories: nextCats,
      });
      onContentUpdated(res.content);
      notify(
        'Kategori dihapus. Entri dokumentasi tetap tersimpan di "Semua Entri" dan dapat dipindahkan kategorinya.'
      );
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleReorderDoc = async (docId: string, direction: 'up' | 'down') => {
    const currentIds = orderedDocs.map((d) => d.id);
    const nextOrder = moveItemInOrder(currentIds, docId, direction);
    setBusy(true);
    try {
      const res = await saveStudioConfig({
        ...studio,
        documentationOrder: nextOrder,
      });
      onContentUpdated(res.content);
      notify('Urutan dokumentasi diperbarui.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleConnectGoogle = async () => {
    if (!onConnectGoogleAdmin) return;
    setBusy(true);
    setErrorMsg('');
    try {
      await onConnectGoogleAdmin();
      notify(
        'Akun Google Admin terhubung. Pengeditan sekarang tersimpan ke Firebase Firestore.'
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
      notify('Cadangan JSON berhasil dipulihkan dan disimpan.');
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
    setStatusMsg('Mengompresi dan mengunggah gambar...');
    try {
      const url = await uploadImageFile(file);
      onUrl(url);
      notify(
        'Gambar berhasil diunggah. Klik tombol Simpan untuk menerapkan perubahan.'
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
      notify('Seluruh teks dan gambar Beranda berhasil disimpan.');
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
      'Foto pratinjau ditambahkan ke draf. Klik "Simpan Halaman Beranda" untuk menyimpan.'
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
      setProjectDraft(
        createEmptyProjectDraft(projectCategories[0]?.id || 'IoT & ESP32')
      );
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
      notify(`Proyek "${res.project.title}" berhasil disimpan.`);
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
      setProjectDraft(
        createEmptyProjectDraft(projectCategories[0]?.id || 'IoT & ESP32')
      );
      notify('Proyek berhasil dihapus.');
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
      setDocDraft(createEmptyDocDraft(docCategories[0]?.id || 'Activity'));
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
      notify(`Entri dokumentasi "${res.item.title}" berhasil disimpan.`);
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
      setDocDraft(createEmptyDocDraft(docCategories[0]?.id || 'Activity'));
      notify('Entri dokumentasi berhasil dihapus.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const activeNavMeta = NAV_TABS.find((t) => t.id === activeTab);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cms-workspace-title"
      className="fixed inset-0 z-50 bg-[#070b14]/75 flex items-center justify-center p-2 sm:p-5"
    >
      <div className="w-full max-w-[1240px] h-[94vh] sm:h-[88vh] bg-[#e5ebf3] dark:bg-[#111724] rounded-2xl overflow-hidden border border-white/60 dark:border-white/10 shadow-2xl flex flex-col">
        <div className="h-1.5 w-full retro-stripe-bar shrink-0" aria-hidden="true" />

        {/* Header Studio Console */}
        <header className="shrink-0 oled-housing text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-white/10">
          <div className="min-w-0">
            <div className="text-[11px] font-serif italic text-[#fbbf24]">
              Studio Editor VECTOR · SMA YPVDP
            </div>
            <h2
              id="cms-workspace-title"
              className="text-base sm:text-lg font-extrabold text-white truncate"
            >
              {activeNavMeta?.label || 'Panel Studio'} — Kelola Teks, Kanvas, &amp; Media
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isGoogleAdmin ? (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-xs font-bold text-[#6ee7b7]">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline truncate max-w-[190px]">
                  {firebaseUser?.email}
                </span>
                {onDisconnectGoogleAdmin && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleDisconnectGoogle}
                    className="underline hover:text-white ml-1"
                  >
                    Putus
                  </button>
                )}
              </div>
            ) : (
              onConnectGoogleAdmin && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleConnectGoogle}
                  title={`Hubungkan Google Admin (${ADMIN_EMAILS.join(' / ')})`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold text-white skeuo-btn-primary whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Hubungkan Google</span>
                </button>
              )
            )}

            <button
              type="button"
              onClick={handleExportBackup}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white bg-white/10 hover:bg-white/20 border border-white/15 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Ekspor
            </button>
            <label className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white bg-white/10 hover:bg-white/20 border border-white/15 cursor-pointer whitespace-nowrap shrink-0">
              <FileUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Impor</span>
              <input
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={handleImportBackup}
              />
            </label>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white bg-white/10 hover:bg-white/20 border border-white/15 whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Kunci</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup panel studio"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white/80 hover:text-white hover:bg-white/15 transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Tab Navigasi Seluler/Tablet (<lg) */}
        <nav
          aria-label="Menu tab editor seluler"
          className="lg:hidden shrink-0 bg-[#eef2f8] dark:bg-[#141b2b] border-b border-slate-300/60 dark:border-white/10 px-4 py-2.5 flex items-center gap-2 overflow-x-auto"
        >
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setStatusMsg('');
                  setErrorMsg('');
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 transition-all ${
                  active
                    ? 'skeuo-btn-primary text-white'
                    : 'skeuo-btn-key text-[#334155] dark:text-[#cbd5e1]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Tubuh Studio 2-Kolom */}
        <div className="flex-1 min-h-0 flex overflow-hidden">
          {/* Rail Navigasi Kiri Desktop (>=lg) */}
          <aside className="hidden lg:flex w-64 shrink-0 flex-col justify-between bg-[#dce3ee]/60 dark:bg-[#0d121d] border-r border-slate-300/60 dark:border-white/10 p-4 overflow-y-auto">
            <div className="space-y-2">
              <div className="px-2 pb-1 text-[11px] font-extrabold tracking-wide text-[#334155] dark:text-[#94a3b8]">
                Area Pengeditan
              </div>
              {NAV_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.id);
                      setStatusMsg('');
                      setErrorMsg('');
                    }}
                    className={`w-full text-left px-3.5 py-3 rounded-xl flex items-start gap-3 transition-all ${
                      active
                        ? 'skeuo-btn-primary text-white'
                        : 'skeuo-card skeuo-card-interactive text-[#0b1322] dark:text-[#f8fafc]'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 mt-0.5 shrink-0 ${
                        active ? 'text-white' : 'text-[#1d4ed8] dark:text-[#60a5fa]'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold leading-snug truncate">
                        {tab.label}
                      </div>
                      <div
                        className={`text-[11px] mt-0.5 truncate ${
                          active
                            ? 'text-[#dbeafe]'
                            : 'text-[#334155] dark:text-[#cbd5e1]'
                        }`}
                      >
                        {tab.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-4 mt-4 border-t border-slate-300/60 dark:border-white/10 space-y-2">
              <div className="px-1 text-[11px] font-extrabold text-[#334155] dark:text-[#94a3b8]">
                Aksi Cepat di Layar
              </div>
              <button
                type="button"
                onClick={onEnableInlineEdit}
                className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-extrabold text-white skeuo-btn-coral"
              >
                <MousePointerClick className="w-3.5 h-3.5" aria-hidden="true" />
                Edit Teks di Layar
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenInteractiveCanvas(activeRoutePage || 'home')
                }
                className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc] skeuo-btn-key"
              >
                <LayoutGrid className="w-3.5 h-3.5 text-[#1d4ed8]" aria-hidden="true" />
                Buka Kanvas Snap
              </button>
            </div>
          </aside>

          {/* Area Konten Utama */}
          <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
            {/* Bilah Notifikasi Pinned */}
            {(statusMsg || errorMsg) && (
              <div className="shrink-0 px-5 py-2.5 bg-[#eef2f8] dark:bg-[#141b2b] border-b border-slate-300/60 dark:border-white/10 space-y-2">
                {statusMsg && (
                  <div
                    role="status"
                    className="flex items-center justify-between gap-2 text-xs font-bold text-[#1e40af] dark:text-[#93c5fd] bg-[#eff6ff] dark:bg-[#172a4a] border border-[#bfdbfe] dark:border-[#2a4576] rounded-xl px-3.5 py-2.5"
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
                    className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#b91c1c] dark:text-[#fca5a5] bg-[#fef2f2] dark:bg-[#3b151a] border border-[#fecaca] dark:border-[#7f1d1d] rounded-xl px-3.5 py-2.5"
                  >
                    <span>{errorMsg}</span>
                    <div className="flex items-center gap-2">
                      {!isGoogleAdmin && onConnectGoogleAdmin && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={handleConnectGoogle}
                          className="px-3 py-1 rounded-lg text-[11px] font-bold text-white skeuo-btn-primary shrink-0"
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

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {readOnlyStorage && !isGoogleAdmin && (
                <div
                  role="note"
                  className="text-xs text-[#1e3a8a] dark:text-[#bfdbfe] bg-[#eff6ff] dark:bg-[#172a4a] border border-[#bfdbfe] dark:border-[#2a4576] rounded-xl px-4 py-3 leading-relaxed"
                >
                  <strong className="font-bold">
                    Mode Serverless Baca-Saja:
                  </strong>{' '}
                  Untuk menyimpan perubahan secara permanen di server produksi,
                  hubungkan akun <strong>Google Admin</strong> di header atau
                  ekspor salinan JSON.
                </div>
              )}

              {/* TAB: SEMUA TEKS */}
              {activeTab === 'all-texts' && (
                <AllTextsEditorTab
                  content={content}
                  busy={busy}
                  setBusy={setBusy}
                  onNotify={notify}
                  onFail={fail}
                  onContentUpdated={onContentUpdated}
                  onEnableInlineEdit={onEnableInlineEdit}
                />
              )}

              {/* TAB: KANVAS & GAMBAR */}
              {activeTab === 'canvas' && (
                <CanvasBlocksEditorTab
                  content={content}
                  activeRoutePage={activeRoutePage}
                  busy={busy}
                  setBusy={setBusy}
                  canUploadDirectly={canUploadDirectly}
                  onConnectGoogle={onConnectGoogleAdmin ? handleConnectGoogle : undefined}
                  onUploadFile={uploadImageFile}
                  onNotify={notify}
                  onFail={fail}
                  onContentUpdated={onContentUpdated}
                  onOpenInteractiveCanvas={onOpenInteractiveCanvas}
                />
              )}

              {/* TAB: HALAMAN BERANDA */}
              {activeTab === 'landing' && (
                <form onSubmit={handleSaveLanding} className="space-y-6 pb-20">
                  <section className="skeuo-card rounded-2xl p-5 space-y-4">
                    <div className="border-b border-slate-300/60 dark:border-white/10 pb-3">
                      <h3 className="text-base font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
                        Bagian Atas (Hero) &amp; Gambar Utama
                      </h3>
                      <p className="text-xs text-[#334155] dark:text-[#cbd5e1] mt-0.5">
                        Mengubah label pengantar, judul utama, ringkasan, serta
                        gambar latar hero beranda.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-3 border-t border-slate-300/60 dark:border-white/10">
                      <div className="md:col-span-4 aspect-[16/10] skeuo-well rounded-xl p-1 overflow-hidden">
                        <SmartImage
                          src={landingDraft.heroImageUrl}
                          alt="Pratinjau gambar utama hero"
                          className="w-full h-full object-cover rounded-lg"
                        />
                      </div>
                      <div className="md:col-span-8 space-y-2">
                        <label htmlFor="hero-image-input" className={labelClass}>
                          URL Gambar Hero atau Unggah Foto Baru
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
                          {canUploadDirectly ? (
                            <label
                              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc] skeuo-btn-key cursor-pointer whitespace-nowrap shrink-0 ${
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
                              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-extrabold text-white skeuo-btn-primary whitespace-nowrap shrink-0 disabled:opacity-60"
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
                  <section className="skeuo-card rounded-2xl p-5 space-y-4">
                    <div className="border-b border-slate-300/60 dark:border-white/10 pb-3">
                      <h3 className="text-base font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
                        Bagian Pengenalan &amp; Bidang Fokus
                      </h3>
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

                    <div className="pt-2 border-t border-slate-300/60 dark:border-white/10 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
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
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc] skeuo-btn-key"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          Tambah Bidang
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {landingDraft.disciplines.map((disc, idx) => (
                          <div
                            key={idx}
                            className="p-3.5 rounded-2xl skeuo-well space-y-2.5"
                          >
                            <div className="grid grid-cols-12 gap-2 items-end">
                              <div className="col-span-3">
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
                              <div className="col-span-7">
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
                              <div className="col-span-2 flex justify-end">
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
                                Penjelasan Singkat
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

                  {/* Judul Bagian Beranda & Banner CTA */}
                  <section className="skeuo-card rounded-2xl p-5 space-y-4">
                    <div className="border-b border-slate-300/60 dark:border-white/10 pb-3">
                      <h3 className="text-base font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
                        Judul Bagian Beranda &amp; Banner Ajakan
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
                  <section className="skeuo-card rounded-2xl p-5 space-y-4">
                    <div className="border-b border-slate-300/60 dark:border-white/10 pb-3">
                      <h3 className="text-base font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
                        Foto Pratinjau Beranda ({landingDraft.previewPhotos.length})
                      </h3>
                    </div>

                    <div className="space-y-3">
                      {landingDraft.previewPhotos.map((photo, index) => (
                        <div
                          key={photo.id}
                          className="p-3.5 rounded-2xl skeuo-well grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
                        >
                          <div className="md:col-span-3 aspect-[4/3] rounded-xl overflow-hidden bg-white dark:bg-[#0f1422]">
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
                            {canUploadDirectly ? (
                              <label
                                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold text-[#1d4ed8] dark:text-[#60a5fa] skeuo-btn-key cursor-pointer ${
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
                                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold text-white skeuo-btn-primary disabled:opacity-60"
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
                              className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl text-xs font-extrabold text-[#b91c1c] dark:text-[#fca5a5] border border-[#fecaca] dark:border-[#7f1d1d] bg-[#fef2f2] dark:bg-[#3b151a]"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              Hapus
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Tambah Foto Pratinjau Baru */}
                    <div className="skeuo-well rounded-2xl p-4 space-y-3">
                      <div className="text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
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
                            {canUploadDirectly ? (
                              <label
                                aria-label="Unggah foto pratinjau baru"
                                className={`p-2.5 rounded-xl skeuo-btn-key cursor-pointer shrink-0 ${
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
                                className="p-2.5 rounded-xl skeuo-btn-primary text-white shrink-0 disabled:opacity-60"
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
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc] skeuo-btn-key"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        Tambahkan Foto ke Beranda
                      </button>
                    </div>
                  </section>

                  {/* Pilihan Proyek & Aktivitas yang Tampil di Beranda */}
                  <section className="skeuo-card rounded-2xl p-5 space-y-4">
                    <div className="border-b border-slate-300/60 dark:border-white/10 pb-3">
                      <h3 className="text-base font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
                        Proyek &amp; Aktivitas Pilihan di Beranda
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div className="space-y-2">
                        <h4 className="text-xs font-extrabold text-[#1e3a8a] dark:text-[#93c5fd]">
                          Proyek Pilihan
                        </h4>
                        <div className="divide-y divide-slate-300/50 dark:divide-white/10 skeuo-well rounded-2xl overflow-hidden">
                          {orderedProjects.map((proj) => (
                            <label
                              key={proj.id}
                              className="flex items-center justify-between gap-3 px-3.5 py-2.5 cursor-pointer hover:bg-white/40 dark:hover:bg-white/5 transition-colors"
                            >
                              <span className="text-xs font-semibold text-[#0b1322] dark:text-[#f8fafc] truncate">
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
                        <h4 className="text-xs font-extrabold text-[#1e3a8a] dark:text-[#93c5fd]">
                          Dokumentasi &amp; Aktivitas Pilihan
                        </h4>
                        <div className="divide-y divide-slate-300/50 dark:divide-white/10 skeuo-well rounded-2xl overflow-hidden">
                          {orderedDocs.map((doc) => (
                            <label
                              key={doc.id}
                              className="flex items-center justify-between gap-3 px-3.5 py-2.5 cursor-pointer hover:bg-white/40 dark:hover:bg-white/5 transition-colors"
                            >
                              <span className="text-xs font-semibold text-[#0b1322] dark:text-[#f8fafc] truncate">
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

                  <div className="sticky bottom-0 z-20 -mx-5 sm:-mx-7 -mb-5 sm:-mb-7 px-5 sm:px-7 py-3.5 bg-[#e5ebf3] dark:bg-[#111724] border-t border-slate-300/80 dark:border-white/10 shadow-[0_-8px_20px_rgba(11,19,34,0.08)] dark:shadow-[0_-8px_20px_rgba(0,0,0,0.4)] flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-[#334155] dark:text-[#cbd5e1]">
                      Semua teks dan gambar Beranda disimpan permanen.
                    </span>
                    <button
                      type="submit"
                      disabled={busy}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-extrabold text-white skeuo-btn-primary disabled:opacity-60"
                    >
                      <Save className="w-3.5 h-3.5" aria-hidden="true" />
                      {busy ? 'Menyimpan...' : 'Simpan Halaman Beranda'}
                    </button>
                  </div>
                </form>
              )}

              {/* TAB: PROYEK (MASTER-DETAIL SPLIT PANE) */}
              {activeTab === 'projects' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start pb-20">
                  {/* Kolom Master: Kelola Kategori + Daftar Proyek */}
                  <div className="lg:col-span-4 space-y-4">
                    {/* Kelola Kategori Proyek */}
                    <section className="skeuo-card rounded-2xl p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
                          Kategori Tab Proyek ({projectCategories.length})
                        </h3>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={handleSaveProjectCategoryLabels}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold text-white skeuo-btn-primary disabled:opacity-50"
                        >
                          <Save className="w-3 h-3" aria-hidden="true" />
                          Simpan Label
                        </button>
                      </div>
                      <p className="text-[11px] text-[#334155] dark:text-[#cbd5e1] leading-snug">
                        Menghapus kategori tidak menghapus proyek—item tetap tampil di &quot;Semua Proyek&quot; dan bisa dipindahkan kategorinya.
                      </p>

                      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                        {projCatDrafts.map((cat, idx) => (
                          <div key={cat.id} className="flex items-center gap-1.5">
                            <input
                              type="text"
                              aria-label={`Nama kategori proyek ${cat.label}`}
                              value={cat.label}
                              onChange={(e) => {
                                const next = [...projCatDrafts];
                                next[idx] = { ...cat, label: e.target.value };
                                setProjCatDrafts(next);
                              }}
                              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg skeuo-well text-xs font-bold text-[#0b1322] dark:text-[#f8fafc]"
                            />
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleDeleteProjectCategory(cat.id)}
                              aria-label={`Hapus kategori ${cat.label}`}
                              title={`Hapus kategori ${cat.label}`}
                              className="p-1.5 rounded-lg text-[#b91c1c] dark:text-[#fca5a5] bg-[#fef2f2] dark:bg-[#3b151a] border border-[#fecaca] dark:border-[#7f1d1d] shrink-0 disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        ))}
                      </div>

                      <div className="flex items-center gap-1.5 pt-1 border-t border-slate-300/60 dark:border-white/10">
                        <input
                          type="text"
                          placeholder="Kategori baru (mis. AI Vision)"
                          value={newProjectCatLabel}
                          onChange={(e) => setNewProjectCatLabel(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddProjectCategory();
                            }
                          }}
                          className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg skeuo-well text-xs font-medium text-[#0b1322] dark:text-[#f8fafc]"
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={handleAddProjectCategory}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc] skeuo-btn-key shrink-0 disabled:opacity-50"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          Tambah
                        </button>
                      </div>
                    </section>

                    {/* Daftar Proyek + Urutan */}
                    <div className="skeuo-card rounded-2xl p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
                          Daftar &amp; Urutan Proyek ({orderedProjects.length})
                        </h3>
                        <button
                          type="button"
                          onClick={() => selectProjectForEdit('new')}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all ${
                            selectedProjectId === 'new'
                              ? 'skeuo-btn-coral text-white'
                              : 'skeuo-btn-key text-[#0b1322] dark:text-[#f8fafc]'
                          }`}
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          Proyek Baru
                        </button>
                      </div>

                      <div className="space-y-2 max-h-[380px] lg:max-h-[48vh] overflow-y-auto pr-1">
                        {orderedProjects.map((p, idx) => {
                          const active = selectedProjectId === p.id;
                          return (
                            <div
                              key={p.id}
                              className={`p-2 rounded-xl flex items-center gap-2 transition-all ${
                                active
                                  ? 'skeuo-btn-primary text-white'
                                  : 'skeuo-well text-[#0b1322] dark:text-[#f8fafc]'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => selectProjectForEdit(p.id)}
                                className="flex-1 min-w-0 text-left flex items-center gap-2.5 p-1 rounded-lg"
                              >
                                <div className="w-11 h-9 rounded-lg overflow-hidden shrink-0 bg-white dark:bg-[#0f1422]">
                                  <SmartImage
                                    src={p.thumbnailUrl}
                                    alt=""
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="text-xs font-extrabold truncate">
                                    {p.title}
                                  </div>
                                  <div
                                    className={`text-[11px] truncate ${
                                      active
                                        ? 'text-[#dbeafe]'
                                        : 'text-[#334155] dark:text-[#cbd5e1]'
                                    }`}
                                  >
                                    {formatProjectCategory(p.category, projectCategories)} · {p.year}
                                  </div>
                                </div>
                              </button>
                              <div className="flex flex-col gap-1 shrink-0">
                                <button
                                  type="button"
                                  disabled={busy || idx === 0}
                                  onClick={() => handleReorderProject(p.id, 'up')}
                                  aria-label={`Naikkan urutan ${p.title}`}
                                  title="Naikkan urutan"
                                  className="w-6 h-6 rounded-md bg-white/80 dark:bg-black/30 text-[#0b1322] dark:text-white flex items-center justify-center disabled:opacity-35"
                                >
                                  <ArrowUp className="w-3 h-3" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  disabled={busy || idx === orderedProjects.length - 1}
                                  onClick={() => handleReorderProject(p.id, 'down')}
                                  aria-label={`Turunkan urutan ${p.title}`}
                                  title="Turunkan urutan"
                                  className="w-6 h-6 rounded-md bg-white/80 dark:bg-black/30 text-[#0b1322] dark:text-white flex items-center justify-center disabled:opacity-35"
                                >
                                  <ArrowDown className="w-3 h-3" aria-hidden="true" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Kolom Detail: Formulir Proyek */}
                  <form
                    onSubmit={handleSaveProject}
                    className="lg:col-span-8 skeuo-card rounded-2xl p-5 space-y-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-300/60 dark:border-white/10 pb-3">
                      <h3 className="text-base font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
                        {selectedProjectId === 'new'
                          ? 'Buat Proyek Baru'
                          : `Mengedit Proyek: ${projectDraft.title}`}
                      </h3>
                      {selectedProjectId !== 'new' && (
                        <button
                          type="button"
                          onClick={() => handleDeleteProject(selectedProjectId)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-extrabold text-[#b91c1c] dark:text-[#fca5a5] bg-[#fef2f2] dark:bg-[#3b151a] border border-[#fecaca] dark:border-[#7f1d1d]"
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
                          {!projectCategories.some((c) => c.id === projectDraft.category) && (
                            <option value={projectDraft.category}>
                              {formatProjectCategory(projectDraft.category, projectCategories)} (Kategori lama - pindahkan)
                            </option>
                          )}
                          {projectCategories.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                              {cat.label}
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

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-3 border-t border-slate-300/60 dark:border-white/10">
                      <div className="md:col-span-4 aspect-[16/10] skeuo-well rounded-xl p-1 overflow-hidden">
                        <SmartImage
                          src={projectDraft.thumbnailUrl}
                          alt={projectDraft.title || 'Sampul proyek'}
                          className="w-full h-full object-cover rounded-lg"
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
                          {canUploadDirectly ? (
                            <label
                              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc] skeuo-btn-key cursor-pointer shrink-0 ${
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
                              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-extrabold text-white skeuo-btn-primary shrink-0 disabled:opacity-60"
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
                    <div className="pt-3 border-t border-slate-300/60 dark:border-white/10 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
                          Komponen &amp; Teknologi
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
                          className="text-xs font-extrabold text-[#1d4ed8] dark:text-[#60a5fa] hover:underline"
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
                              className="sm:col-span-1 text-xs font-bold text-[#b91c1c] hover:underline"
                            >
                              Hapus
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Tahapan Proses Pengembangan */}
                    <div className="pt-3 border-t border-slate-300/60 dark:border-white/10 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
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
                          className="text-xs font-extrabold text-[#1d4ed8] dark:text-[#60a5fa] hover:underline"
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
                              className="sm:col-span-1 text-xs font-bold text-[#b91c1c] hover:underline"
                            >
                              Hapus
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Galeri & Video */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-300/60 dark:border-white/10">
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label htmlFor="proj-gallery" className={labelClass}>
                            URL Gambar Galeri (satu per baris)
                          </label>
                          {canUploadDirectly ? (
                            <label
                              className={`text-xs font-extrabold text-[#1d4ed8] dark:text-[#60a5fa] cursor-pointer hover:underline ${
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
                              className="text-xs font-extrabold text-[#1d4ed8] dark:text-[#60a5fa] hover:underline disabled:opacity-60"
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
                        Hasil &amp; Capaian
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

                    <label className="inline-flex items-center gap-2 text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc] cursor-pointer">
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

                    <div className="sticky bottom-0 z-20 -mx-5 -mb-5 px-5 py-3.5 rounded-b-2xl bg-[#eef2f7] dark:bg-[#182032] border-t border-slate-300/80 dark:border-white/10 shadow-[0_-6px_16px_rgba(11,19,34,0.06)] dark:shadow-[0_-6px_16px_rgba(0,0,0,0.35)] flex justify-end">
                      <button
                        type="submit"
                        disabled={busy}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-extrabold text-white skeuo-btn-primary disabled:opacity-60"
                      >
                        <Save className="w-3.5 h-3.5" aria-hidden="true" />
                        {busy ? 'Menyimpan...' : 'Simpan Proyek'}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* TAB: DOKUMENTASI (MASTER-DETAIL SPLIT PANE) */}
              {activeTab === 'documentation' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start pb-20">
                  {/* Kolom Master: Kelola Kategori + Daftar Dokumentasi */}
                  <div className="lg:col-span-4 space-y-4">
                    <section className="skeuo-card rounded-2xl p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
                          Kategori Tab Dokumentasi ({docCategories.length})
                        </h3>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={handleSaveDocCategoryLabels}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold text-white skeuo-btn-primary disabled:opacity-50"
                        >
                          <Save className="w-3 h-3" aria-hidden="true" />
                          Simpan Label
                        </button>
                      </div>
                      <p className="text-[11px] text-[#334155] dark:text-[#cbd5e1] leading-snug">
                        Menghapus kategori tidak menghapus entri—item tetap ada di &quot;Semua Entri&quot; dan bisa dipindahkan kategorinya.
                      </p>

                      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                        {docCatDrafts.map((cat, idx) => (
                          <div key={cat.id} className="flex items-center gap-1.5">
                            <input
                              type="text"
                              aria-label={`Nama kategori dokumentasi ${cat.label}`}
                              value={cat.label}
                              onChange={(e) => {
                                const next = [...docCatDrafts];
                                next[idx] = { ...cat, label: e.target.value };
                                setDocCatDrafts(next);
                              }}
                              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg skeuo-well text-xs font-bold text-[#0b1322] dark:text-[#f8fafc]"
                            />
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleDeleteDocCategory(cat.id)}
                              aria-label={`Hapus kategori ${cat.label}`}
                              title={`Hapus kategori ${cat.label}`}
                              className="p-1.5 rounded-lg text-[#b91c1c] dark:text-[#fca5a5] bg-[#fef2f2] dark:bg-[#3b151a] border border-[#fecaca] dark:border-[#7f1d1d] shrink-0 disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        ))}
                      </div>

                      <div className="flex items-center gap-1.5 pt-1 border-t border-slate-300/60 dark:border-white/10">
                        <input
                          type="text"
                          placeholder="Kategori baru (mis. Lomba)"
                          value={newDocCatLabel}
                          onChange={(e) => setNewDocCatLabel(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddDocCategory();
                            }
                          }}
                          className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg skeuo-well text-xs font-medium text-[#0b1322] dark:text-[#f8fafc]"
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={handleAddDocCategory}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc] skeuo-btn-key shrink-0 disabled:opacity-50"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          Tambah
                        </button>
                      </div>
                    </section>

                    <div className="skeuo-card rounded-2xl p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
                          Daftar &amp; Urutan Dokumentasi ({orderedDocs.length})
                        </h3>
                        <button
                          type="button"
                          onClick={() => selectDocForEdit('new')}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all ${
                            selectedDocId === 'new'
                              ? 'skeuo-btn-coral text-white'
                              : 'skeuo-btn-key text-[#0b1322] dark:text-[#f8fafc]'
                          }`}
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          Entri Baru
                        </button>
                      </div>

                      <div className="space-y-2 max-h-[380px] lg:max-h-[48vh] overflow-y-auto pr-1">
                        {orderedDocs.map((doc, idx) => {
                          const active = selectedDocId === doc.id;
                          return (
                            <div
                              key={doc.id}
                              className={`p-2 rounded-xl flex items-center gap-2 transition-all ${
                                active
                                  ? 'skeuo-btn-primary text-white'
                                  : 'skeuo-well text-[#0b1322] dark:text-[#f8fafc]'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => selectDocForEdit(doc.id)}
                                className="flex-1 min-w-0 text-left flex items-center gap-2.5 p-1 rounded-lg"
                              >
                                <div className="w-11 h-9 rounded-lg overflow-hidden shrink-0 bg-white dark:bg-[#0f1422]">
                                  <SmartImage
                                    src={doc.imageUrl || '/images/doc-workshop-esp32.svg'}
                                    alt=""
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="text-xs font-extrabold truncate">
                                    {doc.title}
                                  </div>
                                  <div
                                    className={`text-[11px] truncate ${
                                      active
                                        ? 'text-[#dbeafe]'
                                        : 'text-[#334155] dark:text-[#cbd5e1]'
                                    }`}
                                  >
                                    {formatDocCategory(doc.category, docCategories)} · {doc.date}
                                  </div>
                                </div>
                              </button>
                              <div className="flex flex-col gap-1 shrink-0">
                                <button
                                  type="button"
                                  disabled={busy || idx === 0}
                                  onClick={() => handleReorderDoc(doc.id, 'up')}
                                  aria-label={`Naikkan urutan ${doc.title}`}
                                  title="Naikkan urutan"
                                  className="w-6 h-6 rounded-md bg-white/80 dark:bg-black/30 text-[#0b1322] dark:text-white flex items-center justify-center disabled:opacity-35"
                                >
                                  <ArrowUp className="w-3 h-3" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  disabled={busy || idx === orderedDocs.length - 1}
                                  onClick={() => handleReorderDoc(doc.id, 'down')}
                                  aria-label={`Turunkan urutan ${doc.title}`}
                                  title="Turunkan urutan"
                                  className="w-6 h-6 rounded-md bg-white/80 dark:bg-black/30 text-[#0b1322] dark:text-white flex items-center justify-center disabled:opacity-35"
                                >
                                  <ArrowDown className="w-3 h-3" aria-hidden="true" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Kolom Detail: Formulir Dokumentasi */}
                  <form
                    onSubmit={handleSaveDoc}
                    className="lg:col-span-8 skeuo-card rounded-2xl p-5 space-y-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-300/60 dark:border-white/10 pb-3">
                      <h3 className="text-base font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
                        {selectedDocId === 'new'
                          ? 'Tambah Entri Dokumentasi'
                          : `Mengedit Dokumentasi: ${docDraft.title}`}
                      </h3>
                      {selectedDocId !== 'new' && (
                        <button
                          type="button"
                          onClick={() => handleDeleteDoc(selectedDocId)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-extrabold text-[#b91c1c] dark:text-[#fca5a5] bg-[#fef2f2] dark:bg-[#3b151a] border border-[#fecaca] dark:border-[#7f1d1d]"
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
                          {!docCategories.some((c) => c.id === docDraft.category) && (
                            <option value={docDraft.category}>
                              {formatDocCategory(docDraft.category, docCategories)} (Kategori lama - pindahkan)
                            </option>
                          )}
                          {docCategories.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                              {cat.label}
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

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-3 border-t border-slate-300/60 dark:border-white/10">
                      <div className="md:col-span-4 aspect-[16/10] skeuo-well rounded-xl p-1 overflow-hidden">
                        <SmartImage
                          src={docDraft.imageUrl}
                          alt={docDraft.title || 'Sampul dokumentasi'}
                          className="w-full h-full object-cover rounded-lg"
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
                              setDocDraft({
                                ...docDraft,
                                imageUrl: e.target.value,
                              })
                            }
                            className={inputClass}
                          />
                          {canUploadDirectly ? (
                            <label
                              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc] skeuo-btn-key cursor-pointer shrink-0 ${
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
                                    setDocDraft((prev) => ({
                                      ...prev,
                                      imageUrl: url,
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
                              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-extrabold text-white skeuo-btn-primary shrink-0 disabled:opacity-60"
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
                          setDocDraft({
                            ...docDraft,
                            description: e.target.value,
                          })
                        }
                        className={inputClass}
                      />
                    </div>

                    <label className="inline-flex items-center gap-2 text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc] cursor-pointer">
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

                    <div className="sticky bottom-0 z-20 -mx-5 -mb-5 px-5 py-3.5 rounded-b-2xl bg-[#eef2f7] dark:bg-[#182032] border-t border-slate-300/80 dark:border-white/10 shadow-[0_-6px_16px_rgba(11,19,34,0.06)] dark:shadow-[0_-6px_16px_rgba(0,0,0,0.35)] flex justify-end">
                      <button
                        type="submit"
                        disabled={busy}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-extrabold text-white skeuo-btn-primary disabled:opacity-60"
                      >
                        <Save className="w-3.5 h-3.5" aria-hidden="true" />
                        {busy ? 'Menyimpan...' : 'Simpan Dokumentasi'}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* TAB: HALAMAN TENTANG */}
              {activeTab === 'about' && (
                <AboutEditorTab
                  initialAbout={content.about}
                  busy={busy}
                  setBusy={setBusy}
                  canUploadDirectly={canUploadDirectly}
                  onConnectGoogle={onConnectGoogleAdmin ? handleConnectGoogle : undefined}
                  onUploadFile={uploadImageFile}
                  onNotify={notify}
                  onFail={fail}
                  onContentUpdated={onContentUpdated}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
