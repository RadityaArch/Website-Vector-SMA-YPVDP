import { useCallback, useEffect, useState } from 'react';
import { Pencil, Settings2 } from 'lucide-react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import type { SiteContent } from './types.ts';
import { auth, googleProvider, testConnection } from './lib/firebase.ts';
import {
  fetchAuthSession,
  fetchSiteContent,
  fetchSiteContentFromApi,
  logoutEditor,
  syncCachedSiteContent,
} from './utils/api.ts';
import {
  ADMIN_EMAILS,
  ensureFirestoreSeeded,
  isAdminEmail,
  subscribeSiteContent,
} from './utils/firestoreContent.ts';
import { DEFAULT_SITE_CONTENT, normalizeSiteContent } from './utils/content.ts';
import { formatReadableClientError } from './utils/media.ts';
import { resolveRouteSeo } from './utils/seo.ts';
import { Navbar, type RoutePath } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { PinAuthModal } from './components/PinAuthModal.tsx';
import { EditorWorkspace, type EditorTab } from './components/EditorWorkspace.tsx';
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
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  const [isEditor, setIsEditor] = useState(false);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorTab, setEditorTab] = useState<EditorTab>('landing');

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
    const unsub = subscribeSiteContent(
      (nextContent) => {
        if (cancelled) return;
        syncCachedSiteContent(nextContent);
        setContent(nextContent);
        setLoadError('');
        setLoading(false);
      },
      () => {
        void fetchSiteContentFromApi()
          .then((fallbackContent) => {
            if (cancelled) return;
            syncCachedSiteContent(fallbackContent);
            setContent(fallbackContent);
            setLoadError('');
            setLoading(false);
          })
          .catch(() => {
            // Keep baseline hydrated content so crawlers and offline visitors still see the site
            if (!cancelled) {
              setLoading(false);
            }
          });
      }
    );
    return () => {
      cancelled = true;
      unsub();
    };
  }, [authReady]);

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

  const handlePencilClick = () => {
    if (isEditor) {
      setEditorTab('landing');
      setEditorOpen(true);
    } else {
      setPinModalOpen(true);
    }
  };

  const handleOpenEditorTab = (tab: EditorTab) => {
    if (!isEditor) {
      setPinModalOpen(true);
      return;
    }
    setEditorTab(tab);
    setEditorOpen(true);
  };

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
            : 'landing';
    setEditorTab(contextualTab);
    setEditorOpen(true);
  };

  const handleLogout = async () => {
    await logoutEditor().catch(() => undefined);
    setIsEditor(false);
    setEditorOpen(false);
  };

  const handleConnectGoogleAdmin = async () => {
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
  };

  const handleDisconnectGoogleAdmin = async () => {
    await signOut(auth);
  };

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

  return (
    <div className="min-h-screen flex flex-col bg-[#e5ebf3] dark:bg-[#111724] text-[#0b1322] dark:text-[#f8fafc] transition-colors duration-200">
      <Navbar
        currentPage={route.page}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onNavigate={navigate}
      />

      {isEditor && (
        <div className="px-4 sm:px-6 pt-24 pb-2">
          <div className="max-w-[1200px] mx-auto bg-[#0f213d] dark:bg-[#13213e] text-white border border-[#2c4a82] rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs shadow-md">
            <span className="font-semibold text-[#93c5fd]">
              Mode Editor Aktif —{' '}
              {isGoogleAdmin
                ? `Terhubung ke Firebase Firestore (${firebaseUser?.email})`
                : 'Hubungkan akun Google Admin di Panel Editor untuk menyimpan permanen ke cloud'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleOpenEditorTab('landing')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2563eb] hover:bg-[#3b82f6] font-semibold text-white transition-colors"
              >
                <Settings2 className="w-3.5 h-3.5" aria-hidden="true" />
                Buka Panel Editor
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 font-medium text-white transition-colors"
              >
                Keluar Editor
              </button>
            </div>
          </div>
        </div>
      )}

      <main className={`flex-1 ${route.page === 'home' || isEditor ? '' : 'pt-22 sm:pt-24'}`}>
        {loading && (
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-28 text-center space-y-3">
            <div className="w-9 h-9 mx-auto rounded-full border-3 border-[#2563eb] border-t-transparent animate-spin" />
            <p className="text-sm font-semibold text-[#334155] dark:text-[#cbd5e1]">
              Memuat pusat digital VECTOR...
            </p>
          </div>
        )}

        {!loading && loadError && (
          <div className="max-w-lg mx-auto px-4 py-20">
            <div className="clay-card rounded-2xl p-8 text-center space-y-4">
              <h1 className="text-xl font-bold text-[#111827] dark:text-[#f2efe4]">
                Gagal Memuat Konten
              </h1>
              <p className="text-sm text-[#4b5c78] dark:text-[#9aa8c4]">
                {loadError}
              </p>
              <button
                type="button"
                onClick={() => void loadFallbackFetch()}
                className="px-5 py-2.5 rounded-xl text-xs font-bold text-white btn-tactile"
              >
                Coba Lagi
              </button>
            </div>
          </div>
        )}

        {!loading && !loadError && content && (
          <>
            {route.page === 'home' && (
              <HomePage
                content={content}
                isEditor={isEditor}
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
          </>
        )}
      </main>

      <Footer
        onNavigate={navigate}
        organizationName={content?.about.organizationName}
        chairpersonName={content?.about.chairpersonName}
        footerDescription={content?.about.footerDescription}
        workProgramPdfUrl={content?.about.workProgramPdfUrl}
      />

      {/* Tombol editor sudut kanan bawah */}
      <button
        type="button"
        onClick={handlePencilClick}
        aria-label={isEditor ? 'Buka Ruang Editor' : 'Buka Mode Editor'}
        title={isEditor ? 'Buka Ruang Editor' : 'Mode Editor'}
        className={`fixed bottom-4 right-4 z-40 w-11 h-11 rounded-xl flex items-center justify-center transition-transform duration-150 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb] ${
          isEditor
            ? 'btn-tactile text-white'
            : 'btn-tactile-secondary text-[#4b5c78] dark:text-[#9aa8c4] hover:text-[#1d4ed8] dark:hover:text-[#33c7f2]'
        }`}
      >
        <Pencil className="w-4 h-4" aria-hidden="true" />
      </button>

      <PinAuthModal
        open={pinModalOpen}
        onClose={() => setPinModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />

      {editorOpen && isEditor && content && (
        <EditorWorkspace
          open={editorOpen}
          initialTab={editorTab}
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
        />
      )}
    </div>
  );
}
