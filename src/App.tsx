import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import type { PageKey, SiteContent, StudioConfig } from './types.ts';
import { auth, googleProvider, testConnection } from './lib/firebase.ts';
import {
  fetchAuthSession,
  fetchServerHealth,
  fetchSiteContent,
  fetchSiteContentFromApi,
  logoutEditor,
  saveAboutConfig,
  saveLandingConfig,
  saveStudioConfig,
  syncCachedSiteContent,
  uploadImageFile,
} from './utils/api.ts';
import {
  ADMIN_EMAILS,
  ensureFirestoreSeeded,
  isAdminEmail,
  subscribeSiteContent,
} from './utils/firestoreContent.ts';
import {
  DEFAULT_PAGE_TEXTS,
  DEFAULT_SITE_CONTENT,
  DEFAULT_STUDIO_CONFIG,
  normalizeSiteContent,
} from './utils/content.ts';
import { formatReadableClientError } from './utils/media.ts';
import { resolveRouteSeo } from './utils/seo.ts';
import {
  EditContext,
  type EditableTarget,
  type EditContextValue,
} from './contexts/EditContext.tsx';
import { Navbar, type RoutePath } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { PinAuthModal } from './components/PinAuthModal.tsx';
import { EditorWorkspace, type EditorTab } from './components/EditorWorkspace.tsx';
import { EditorDock } from './components/EditorDock.tsx';
import { InlineEditModal } from './components/InlineEditModal.tsx';
import { VectorLoadingScreen } from './components/VectorLoadingScreen.tsx';
import {
  resolveBootStatusLabel,
  shouldPreferApiFallbackOnUnseededFirestore,
  shouldRenderSiteContent,
  shouldShowBootLoader,
} from './utils/bootSync.ts';
import {
  resolveInitialTheme,
  THEME_STORAGE_KEY,
  toggleThemeMode,
  type ThemeMode,
} from './utils/theme.ts';
import { HomePage } from './pages/HomePage.tsx';
import { ProjectsPage } from './pages/ProjectsPage.tsx';
import { ProjectDetailPage } from './pages/ProjectDetailPage.tsx';
import { IdeasBoardPage } from './pages/IdeasBoardPage.tsx';
import { DocumentationPage } from './pages/DocumentationPage.tsx';
import { AboutPage } from './pages/AboutPage.tsx';

function parseRoute(pathname: string): RoutePath {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { page: 'home' };
  if (clean === '/projects') return { page: 'projects' };
  if (clean.startsWith('/projects/')) {
    const slug = decodeURIComponent(clean.slice('/projects/'.length));
    return { page: 'project-detail', slug };
  }
  if (clean === '/ideas') return { page: 'ideas' };
  if (clean === '/documentation') return { page: 'documentation' };
  if (clean === '/about') return { page: 'about' };
  return { page: 'home' };
}

export default function App() {
  const [route, setRoute] = useState<RoutePath>(() =>
    parseRoute(window.location.pathname)
  );
  const [content, setContent] = useState<SiteContent>(() =>
    normalizeSiteContent(DEFAULT_SITE_CONTENT)
  );
  const [initialContentSynced, setInitialContentSynced] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [bootOverlayVisible, setBootOverlayVisible] = useState(true);

  const [isEditor, setIsEditor] = useState(false);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorTab, setEditorTab] = useState<EditorTab>('landing');
  const [inlineEditMode, setInlineEditMode] = useState(false);
  const [canvasEditPage, setCanvasEditPage] = useState<PageKey | null>(null);
  const [activeInlineTarget, setActiveInlineTarget] =
    useState<EditableTarget | null>(null);
  const [readOnlyStorage, setReadOnlyStorage] = useState(false);

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [theme, setTheme] = useState<ThemeMode>(() => {
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    } catch {
      stored = null;
    }
    const systemDark =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches);
    return resolveInitialTheme(stored, systemDark);
  });

  const isGoogleAdmin = Boolean(
    firebaseUser?.emailVerified && isAdminEmail(firebaseUser?.email)
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const handleSystemChange = (event: MediaQueryListEvent) => {
      try {
        const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
        if (stored === 'light' || stored === 'dark') return;
      } catch {
        // Ignore storage read errors
      }
      setTheme(event.matches ? 'dark' : 'light');
    };
    mq.addEventListener('change', handleSystemChange);
    return () => mq.removeEventListener('change', handleSystemChange);
  }, []);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = toggleThemeMode(prev);
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  }, []);

  useEffect(() => {
    void testConnection();
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    fetchAuthSession()
      .then((sessionData) => setIsEditor(sessionData.authenticated))
      .catch(() => setIsEditor(false));
    return () => unsubAuth();
  }, []);

  const loadFallbackFetch = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const siteData = await fetchSiteContent();
      syncCachedSiteContent(siteData);
      setContent(siteData);
      setInitialContentSynced(true);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Gagal memuat konten situs web.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;
    let unsubFirestore: (() => void) | null = null;
    const syncFallbackTimer = window.setTimeout(() => {
      if (!cancelled) {
        setInitialContentSynced(true);
      }
    }, 10000);

    const initContentSync = async () => {
      let isLocalWritable = false;
      try {
        const health = await fetchServerHealth();
        if (!cancelled) {
          setReadOnlyStorage(Boolean(health.readOnlyStorage));
        }
        isLocalWritable = Boolean(health.ok && !health.readOnlyStorage);
      } catch {
        isLocalWritable = false;
      }

      if (cancelled) return;

      if (isLocalWritable && !isGoogleAdmin) {
        try {
          const localContent = await fetchSiteContentFromApi();
          if (!cancelled) {
            syncCachedSiteContent(localContent);
            setContent(localContent);
            setLoadError('');
            setLoading(false);
            setInitialContentSynced(true);
          }
          return;
        } catch {
          // Fall through to Firestore subscription if local API read fails
        }
      }

      unsubFirestore = subscribeSiteContent(
        (nextContent, isSeeded) => {
          if (cancelled) return;
          if (shouldPreferApiFallbackOnUnseededFirestore(isSeeded)) {
            void fetchSiteContentFromApi()
              .then((fallbackContent) => {
                if (cancelled) return;
                syncCachedSiteContent(fallbackContent);
                setContent(fallbackContent);
                setLoadError('');
                setLoading(false);
                setInitialContentSynced(true);
              })
              .catch(() => {
                if (cancelled) return;
                syncCachedSiteContent(nextContent);
                setContent(nextContent);
                setLoadError('');
                setLoading(false);
                setInitialContentSynced(true);
              });
            return;
          }
          syncCachedSiteContent(nextContent);
          setContent(nextContent);
          setLoadError('');
          setLoading(false);
          setInitialContentSynced(true);
        },
        () => {
          void fetchSiteContentFromApi()
            .then((fallbackContent) => {
              if (cancelled) return;
              syncCachedSiteContent(fallbackContent);
              setContent(fallbackContent);
              setLoadError('');
              setLoading(false);
              setInitialContentSynced(true);
            })
            .catch(() => {
              // Keep baseline hydrated content so crawlers and offline visitors still see the site
              if (!cancelled) {
                setLoading(false);
                setInitialContentSynced(true);
              }
            });
        }
      );
    };

    void initContentSync();

    return () => {
      cancelled = true;
      window.clearTimeout(syncFallbackTimer);
      unsubFirestore?.();
    };
  }, [authReady, isGoogleAdmin]);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(parseRoute(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((targetPath: string) => {
    const [pathOnly, hashPart] = targetPath.split('#');
    const normalized = pathOnly || '/';
    if (
      window.location.pathname !== normalized ||
      window.location.hash !== (hashPart ? `#${hashPart}` : '')
    ) {
      window.history.pushState({}, '', targetPath);
    }
    setRoute(parseRoute(normalized));

    if (hashPart) {
      requestAnimationFrame(() => {
        const el = document.getElementById(hashPart);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      });
    } else {
      window.scrollTo({ top: 0 });
    }
  }, []);

  const handleOpenEditorTab = useCallback(
    (tab: EditorTab) => {
      if (!isEditor) {
        setPinModalOpen(true);
        return;
      }
      setEditorTab(tab);
      setEditorOpen(true);
    },
    [isEditor]
  );

  const handleAuthenticated = () => {
    setIsEditor(true);
    setPinModalOpen(false);
    const contextualTab: EditorTab =
      route.page === 'about'
        ? 'about'
        : route.page === 'documentation'
          ? 'documentation'
          : route.page === 'projects' || route.page === 'project-detail'
            ? 'projects'
            : route.page === 'ideas'
              ? 'all-texts'
              : 'landing';
    setEditorTab(contextualTab);
    setEditorOpen(true);
  };

  const handleLogout = useCallback(async () => {
    await logoutEditor().catch(() => undefined);
    setIsEditor(false);
    setEditorOpen(false);
    setInlineEditMode(false);
    setCanvasEditPage(null);
    setActiveInlineTarget(null);
  }, []);

  const handleConnectGoogleAdmin = useCallback(async () => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (!cred.user.emailVerified || !isAdminEmail(cred.user.email)) {
        await signOut(auth).catch(() => undefined);
        throw new Error(
          `Akun ${cred.user.email || 'ini'} tidak terdaftar sebagai administrator (${ADMIN_EMAILS.join(' atau ')}).`
        );
      }
      await ensureFirestoreSeeded(content || undefined);
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/unauthorized-domain') {
        const host = window.location.hostname;
        throw new Error(
          `Domain "${host}" belum diizinkan untuk login Google Firebase. Tambahkan "${host}" ke Firebase Console -> Authentication -> Settings -> Authorized domains.`
        );
      }
      if (code === 'auth/popup-blocked') {
        throw new Error(
          'Jendela popup login Google diblokir oleh peramban. Izinkan pop-up untuk situs ini lalu klik "Hubungkan Google Admin" kembali.'
        );
      }
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        throw new Error(
          'Login Google dibatalkan sebelum selesai. Silakan coba lagi untuk menghubungkan akun Admin.'
        );
      }
      throw new Error(formatReadableClientError(err, 'Gagal menghubungkan akun Google Admin.'));
    }
  }, [content]);

  const handleDisconnectGoogleAdmin = async () => {
    await signOut(auth);
  };

  const activePage: PageKey | null =
    route.page === 'project-detail' ? null : route.page;

  const getText = useCallback(
    (key: string, overrideFallback?: string) => {
      const stored = content.studio?.pageTexts?.[key];
      if (typeof stored === 'string' && stored.length > 0) {
        return stored;
      }
      return overrideFallback ?? DEFAULT_PAGE_TEXTS[key] ?? '';
    },
    [content]
  );

  const resolveTargetValue = useCallback(
    (target: EditableTarget): string => {
      if (target.kind === 'pageText') {
        return getText(target.key, target.fallback);
      }
      if (target.kind === 'landing') {
        const val = content.landing[target.field];
        if (
          target.field === 'heroHeadline' &&
          (!val.trim() ||
            val.trim() ===
              'Merancang Masa Depan Lewat Kode, Rangkaian, dan Robotika.')
        ) {
          return 'VECTOR';
        }
        return val ?? '';
      }
      if (target.kind === 'landingDiscipline') {
        return content.landing.disciplines[target.index]?.[target.field] ?? '';
      }
      if (target.kind === 'landingPhoto') {
        const photo = content.landing.previewPhotos.find(
          (p) => p.id === target.id
        );
        return photo?.[target.field] ?? '';
      }
      if (target.kind === 'about') {
        return content.about[target.field] ?? '';
      }
      return '';
    },
    [content, getText]
  );

  const resolveTargetDefaultValue = useCallback(
    (target: EditableTarget): string => {
      if (target.kind === 'pageText') {
        return DEFAULT_PAGE_TEXTS[target.key] ?? target.fallback ?? '';
      }
      if (target.kind === 'landing') {
        return DEFAULT_SITE_CONTENT.landing[target.field] ?? '';
      }
      if (target.kind === 'landingDiscipline') {
        return (
          DEFAULT_SITE_CONTENT.landing.disciplines[target.index]?.[
            target.field
          ] ?? ''
        );
      }
      if (target.kind === 'landingPhoto') {
        const photo = DEFAULT_SITE_CONTENT.landing.previewPhotos.find(
          (p) => p.id === target.id
        );
        return photo?.[target.field] ?? '';
      }
      if (target.kind === 'about') {
        return DEFAULT_SITE_CONTENT.about[target.field] ?? '';
      }
      return '';
    },
    []
  );

  const persistStudioConfig = useCallback(
    async (nextStudio: StudioConfig) => {
      const merged: StudioConfig = {
        ...DEFAULT_STUDIO_CONFIG,
        ...(content.studio ?? {}),
        ...nextStudio,
      };
      const res = await saveStudioConfig(merged);
      syncCachedSiteContent(res.content);
      setContent(res.content);
    },
    [content.studio]
  );

  const updateStudioConfig = useCallback(
    async (patch: Partial<StudioConfig>) => {
      const baseStudio = content.studio ?? DEFAULT_STUDIO_CONFIG;
      await persistStudioConfig({
        ...baseStudio,
        ...patch,
      });
    },
    [content.studio, persistStudioConfig]
  );

  const saveInlineTarget = useCallback(
    async (target: EditableTarget, nextValue: string) => {
      if (target.kind === 'pageText') {
        const baseStudio = content.studio ?? DEFAULT_STUDIO_CONFIG;
        const nextStudio: StudioConfig = {
          ...baseStudio,
          pageTexts: {
            ...baseStudio.pageTexts,
            [target.key]: nextValue,
          },
        };
        await persistStudioConfig(nextStudio);
        return;
      }

      if (target.kind === 'landing') {
        const nextLanding = {
          ...content.landing,
          [target.field]: nextValue,
        };
        const res = await saveLandingConfig(nextLanding);
        syncCachedSiteContent(res.content);
        setContent(res.content);
        return;
      }

      if (target.kind === 'landingDiscipline') {
        const nextDisciplines = content.landing.disciplines.map((item, idx) =>
          idx === target.index ? { ...item, [target.field]: nextValue } : item
        );
        const res = await saveLandingConfig({
          ...content.landing,
          disciplines: nextDisciplines,
        });
        syncCachedSiteContent(res.content);
        setContent(res.content);
        return;
      }

      if (target.kind === 'landingPhoto') {
        const nextPhotos = content.landing.previewPhotos.map((item) =>
          item.id === target.id ? { ...item, [target.field]: nextValue } : item
        );
        const res = await saveLandingConfig({
          ...content.landing,
          previewPhotos: nextPhotos,
        });
        syncCachedSiteContent(res.content);
        setContent(res.content);
        return;
      }

      if (target.kind === 'about') {
        const res = await saveAboutConfig({
          ...content.about,
          [target.field]: nextValue,
        });
        syncCachedSiteContent(res.content);
        setContent(res.content);
      }
    },
    [content, persistStudioConfig]
  );

  const editContextValue = useMemo<EditContextValue>(
    () => ({
      isEditor,
      inlineEditMode,
      setInlineEditMode,
      canvasEditPage,
      setCanvasEditPage,
      activePage,
      content,
      isGoogleAdmin,
      readOnlyStorage,
      canUploadDirectly: isGoogleAdmin || !readOnlyStorage,
      activeInlineTarget,
      getText,
      resolveTargetValue,
      resolveTargetDefaultValue,
      beginInlineEdit: (target) => setActiveInlineTarget(target),
      closeInlineEdit: () => setActiveInlineTarget(null),
      saveInlineTarget,
      persistStudioConfig,
      updateStudioConfig,
      navigate,
      openStudioTab: handleOpenEditorTab,
      openPinModal: () => setPinModalOpen(true),
      logoutEditor: handleLogout,
      connectGoogleAdmin: handleConnectGoogleAdmin,
      uploadMediaFile: uploadImageFile,
    }),
    [
      activeInlineTarget,
      activePage,
      canvasEditPage,
      content,
      getText,
      handleConnectGoogleAdmin,
      handleLogout,
      handleOpenEditorTab,
      inlineEditMode,
      isEditor,
      isGoogleAdmin,
      navigate,
      persistStudioConfig,
      readOnlyStorage,
      resolveTargetDefaultValue,
      resolveTargetValue,
      saveInlineTarget,
      updateStudioConfig,
    ]
  );

  const activeProject =
    route.page === 'project-detail' && content
      ? content.projects.find(
          (p) => p.slug === route.slug || p.id === route.slug
        )
      : undefined;

  useEffect(() => {
    const seo = resolveRouteSeo(
      route,
      content,
      activeProject,
      typeof window !== 'undefined' ? window.location.origin : undefined
    );
    document.title = seo.title;

    const upsertMeta = (
      attr: 'name' | 'property',
      key: string,
      value: string
    ) => {
      let el = document.querySelector<HTMLMetaElement>(
        `meta[${attr}="${key}"]`
      );
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', value);
    };

    upsertMeta('name', 'description', seo.description);
    upsertMeta('property', 'og:title', seo.title);
    upsertMeta('property', 'og:description', seo.description);
    upsertMeta('property', 'og:type', seo.ogType);
    upsertMeta('property', 'og:url', seo.canonicalUrl);
    upsertMeta('property', 'og:image', seo.ogImageUrl);
    upsertMeta('name', 'twitter:title', seo.title);
    upsertMeta('name', 'twitter:description', seo.description);
    upsertMeta('name', 'twitter:image', seo.ogImageUrl);

    let canonicalEl = document.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]'
    );
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.setAttribute('href', seo.canonicalUrl);

    let jsonLdEl = document.getElementById('vector-jsonld');
    if (!jsonLdEl) {
      jsonLdEl = document.createElement('script');
      jsonLdEl.id = 'vector-jsonld';
      jsonLdEl.setAttribute('type', 'application/ld+json');
      document.head.appendChild(jsonLdEl);
    }
    jsonLdEl.textContent = JSON.stringify(seo.structuredData);
  }, [route, content, activeProject]);

  const showBootLoader = shouldShowBootLoader({
    initialContentSynced,
    loading,
    loadError,
  });

  const canRenderSiteContent = shouldRenderSiteContent({
    initialContentSynced,
    loading,
    loadError,
    hasContent: Boolean(content),
  });

  useEffect(() => {
    if (showBootLoader) {
      setBootOverlayVisible(true);
      return;
    }
    const timer = window.setTimeout(() => {
      setBootOverlayVisible(false);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [showBootLoader]);

  const bootStatusLabel = resolveBootStatusLabel({ loading });

  return (
    <EditContext.Provider value={editContextValue}>
      <div className="min-h-screen flex flex-col bg-[#e5ebf3] dark:bg-[#111724] text-[#0b1322] dark:text-[#f8fafc] transition-colors duration-200">
        {bootOverlayVisible && (
          <VectorLoadingScreen
            exiting={!showBootLoader}
            label={bootStatusLabel}
          />
        )}

        {canRenderSiteContent && (
          <>
            <Navbar
              currentPage={route.page}
              theme={theme}
              onToggleTheme={handleToggleTheme}
              onNavigate={navigate}
            />

            <main className={`flex-1 ${route.page === 'home' ? '' : 'pt-22 sm:pt-24'}`}>
              {route.page === 'home' && (
                <HomePage
                  content={content}
                  isEditor={isEditor}
                  isHeroSyncing={false}
                  onNavigate={navigate}
                  onOpenEditor={handleOpenEditorTab}
                />
              )}
              {route.page === 'projects' && (
                <ProjectsPage
                  projects={content.projects}
                  isEditor={isEditor}
                  onNavigate={navigate}
                  onOpenEditor={handleOpenEditorTab}
                />
              )}
              {route.page === 'project-detail' && (
                <ProjectDetailPage
                  project={activeProject}
                  isEditor={isEditor}
                  onNavigate={navigate}
                  onOpenEditor={handleOpenEditorTab}
                />
              )}
              {route.page === 'ideas' && (
                <IdeasBoardPage isGoogleAdmin={isGoogleAdmin} />
              )}
              {route.page === 'documentation' && (
                <DocumentationPage
                  documentation={content.documentation}
                  isEditor={isEditor}
                  onOpenEditor={handleOpenEditorTab}
                />
              )}
              {route.page === 'about' && (
                <AboutPage
                  about={content.about}
                  isEditor={isEditor}
                  onNavigate={navigate}
                  onOpenEditor={handleOpenEditorTab}
                />
              )}
            </main>

            <Footer
              onNavigate={navigate}
              organizationName={content?.about.organizationName}
              chairpersonName={content?.about.chairpersonName}
              footerDescription={content?.about.footerDescription}
              workProgramPdfUrl={content?.about.workProgramPdfUrl}
            />

            <EditorDock />
            <InlineEditModal />
          </>
        )}

        {!showBootLoader && loadError && (
          <main className="flex-1 flex items-center justify-center px-4 py-20">
            <div className="max-w-lg w-full">
              <div className="skeuo-card rounded-2xl p-8 text-center space-y-4">
                <h1 className="text-xl font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
                  Gagal Memuat Konten
                </h1>
                <p className="text-sm text-[#334155] dark:text-[#cbd5e1]">
                  {loadError}
                </p>
                <button
                  type="button"
                  onClick={() => void loadFallbackFetch()}
                  className="px-5 py-2.5 rounded-xl text-xs font-extrabold text-white skeuo-btn-primary"
                >
                  Coba Lagi
                </button>
              </div>
            </div>
          </main>
        )}

        <PinAuthModal
          open={pinModalOpen}
          onClose={() => setPinModalOpen(false)}
          onAuthenticated={handleAuthenticated}
        />

        {canRenderSiteContent && editorOpen && isEditor && content && (
          <EditorWorkspace
            open={editorOpen}
            initialTab={editorTab}
            activeRoutePage={activePage}
            content={content}
            firebaseUser={firebaseUser}
            isGoogleAdmin={isGoogleAdmin}
            onConnectGoogleAdmin={handleConnectGoogleAdmin}
            onDisconnectGoogleAdmin={handleDisconnectGoogleAdmin}
            onClose={() => setEditorOpen(false)}
            onContentUpdated={(next) => {
              syncCachedSiteContent(next);
              setContent(next);
            }}
            onLogout={handleLogout}
            onEnableInlineEdit={() => {
              setEditorOpen(false);
              setCanvasEditPage(null);
              setInlineEditMode(true);
            }}
            onOpenInteractiveCanvas={(targetPage) => {
              setEditorOpen(false);
              setInlineEditMode(false);
              const targetPath = targetPage === 'home' ? '/' : `/${targetPage}`;
              if (activePage !== targetPage) {
                navigate(targetPath);
              }
              setCanvasEditPage(targetPage);
            }}
          />
        )}
      </div>
    </EditContext.Provider>
  );
}
