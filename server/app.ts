import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  clearEditorSessionCookie,
  isRequestAuthenticated,
  requireEditorAuth,
  setEditorSessionCookie,
  verifyAccessPin,
} from './auth.ts';
import {
  deleteDocumentationById,
  deleteProjectById,
  isReadOnlyEnvironment,
  readSiteContent,
  ReadOnlyStorageError,
  saveUploadedImage,
  updateAboutConfig,
  updateLandingConfig,
  updateStudioConfig,
  upsertDocumentation,
  upsertProject,
} from './store.ts';
import type {
  AboutConfig,
  DocumentationItem,
  LandingConfig,
  ProjectItem,
  StudioConfig,
} from '../src/types.ts';
import { createSlug } from '../src/utils/media.ts';
import { sanitizeStudioPayload } from '../src/utils/firestoreValidation.ts';

function handleMutationError(res: Response, error: unknown, fallbackStatus = 500): void {
  if (error instanceof ReadOnlyStorageError) {
    res.status(error.statusCode).json({
      error: error.message,
      code: error.code,
      requiresDatabase: true,
    });
    return;
  }
  const message =
    error instanceof Error ? error.message : 'Terjadi kesalahan pada server.';
  res.status(fallbackStatus).json({ error: message });
}

export function createApiApp(): express.Express {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '10mb' }));

  app.use('/api', (_req, res, next) => {
    res.setHeader(
      'Cache-Control',
      'no-store, no-cache, must-revalidate, proxy-revalidate'
    );
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    next();
  });

  const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
  if (!isReadOnlyEnvironment()) {
    try {
      fs.mkdirSync(uploadsDir, { recursive: true });
    } catch {
      // Ignore directory creation errors on read-only filesystems
    }
  }
  if (fs.existsSync(uploadsDir)) {
    app.use('/uploads', express.static(uploadsDir));
  }

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      runtime: isReadOnlyEnvironment() ? 'vercel-serverless' : 'node-server',
      readOnlyStorage: isReadOnlyEnvironment(),
    });
  });

  app.get('/api/content', (_req, res) => {
    try {
      const content = readSiteContent();
      res.json(content);
    } catch (error) {
      handleMutationError(res, error, 500);
    }
  });

  app.get('/api/auth/session', (req, res) => {
    res.json({ authenticated: isRequestAuthenticated(req) });
  });

  app.post('/api/auth/login', (req, res) => {
    const pin = typeof req.body?.pin === 'string' ? req.body.pin : '';
    if (!verifyAccessPin(pin)) {
      res.status(401).json({ error: 'Kode akses salah. Silakan coba lagi.' });
      return;
    }
    const token = setEditorSessionCookie(req, res);
    res.json({ authenticated: true, token });
  });

  app.post('/api/auth/logout', (req, res) => {
    clearEditorSessionCookie(req, res);
    res.json({ authenticated: false });
  });

  app.put('/api/content/landing', requireEditorAuth, (req, res) => {
    const body = req.body as Partial<LandingConfig> | undefined;
    if (
      !body ||
      typeof body.heroHeadline !== 'string' ||
      typeof body.heroSubheadline !== 'string' ||
      typeof body.heroImageUrl !== 'string' ||
      !Array.isArray(body.previewPhotos)
    ) {
      res.status(400).json({ error: 'Data halaman Beranda tidak valid.' });
      return;
    }
    try {
      const current = readSiteContent().landing;
      const content = updateLandingConfig({
        heroKicker:
          typeof body.heroKicker === 'string'
            ? body.heroKicker.trim()
            : current.heroKicker,
        heroImageUrl: body.heroImageUrl.trim(),
        heroHeadline: body.heroHeadline.trim(),
        heroSubheadline: body.heroSubheadline.trim(),
        introSectionTitle:
          typeof body.introSectionTitle === 'string'
            ? body.introSectionTitle.trim()
            : current.introSectionTitle,
        introSectionBody:
          typeof body.introSectionBody === 'string'
            ? body.introSectionBody.trim()
            : current.introSectionBody,
        disciplines: Array.isArray(body.disciplines)
          ? body.disciplines.map((d, idx) => ({
              index: String(d.index || String(idx + 1).padStart(2, '0')).trim(),
              title: String(d.title || '').trim(),
              description: String(d.description || '').trim(),
            }))
          : current.disciplines,
        featuredProjectsTitle:
          typeof body.featuredProjectsTitle === 'string'
            ? body.featuredProjectsTitle.trim()
            : current.featuredProjectsTitle,
        featuredProjectsSubtitle:
          typeof body.featuredProjectsSubtitle === 'string'
            ? body.featuredProjectsSubtitle.trim()
            : current.featuredProjectsSubtitle,
        featuredDocsTitle:
          typeof body.featuredDocsTitle === 'string'
            ? body.featuredDocsTitle.trim()
            : current.featuredDocsTitle,
        featuredDocsSubtitle:
          typeof body.featuredDocsSubtitle === 'string'
            ? body.featuredDocsSubtitle.trim()
            : current.featuredDocsSubtitle,
        previewPhotos: body.previewPhotos.map((photo) => ({
          id: String(photo.id || `lp-${Date.now()}`),
          imageUrl: String(photo.imageUrl || ''),
          caption: String(photo.caption || ''),
          categoryLabel: String(photo.categoryLabel || 'Aktivitas'),
        })),
        ctaKicker:
          typeof body.ctaKicker === 'string'
            ? body.ctaKicker.trim()
            : current.ctaKicker,
        ctaTitle:
          typeof body.ctaTitle === 'string'
            ? body.ctaTitle.trim()
            : current.ctaTitle,
        ctaBody:
          typeof body.ctaBody === 'string'
            ? body.ctaBody.trim()
            : current.ctaBody,
      });
      res.json({ content });
    } catch (error) {
      handleMutationError(res, error);
    }
  });

  app.put('/api/content/about', requireEditorAuth, (req, res) => {
    const body = req.body as Partial<AboutConfig> | undefined;
    if (
      !body ||
      typeof body.introTitle !== 'string' ||
      !Array.isArray(body.possibilities) ||
      !Array.isArray(body.roadmapStages) ||
      !Array.isArray(body.oledScreens) ||
      !Array.isArray(body.workPrograms)
    ) {
      res.status(400).json({ error: 'Data halaman Tentang tidak valid.' });
      return;
    }
    try {
      const currentAbout = readSiteContent().about;
      const validPatterns = ['smiley', 'wink', 'robot', 'heart', 'wave'] as const;
      const content = updateAboutConfig({
        introTitle: body.introTitle.trim(),
        introParagraph1: String(body.introParagraph1 || '').trim(),
        introParagraph2: String(body.introParagraph2 || '').trim(),
        charterPeriodLabel: String(body.charterPeriodLabel || '').trim(),
        organizationName: String(body.organizationName || 'VECTOR').trim(),
        chairpersonName: String(body.chairpersonName || '').trim(),
        coreFocus: String(body.coreFocus || '').trim(),
        primaryPlatform: String(body.primaryPlatform || '').trim(),
        footerDescription:
          typeof body.footerDescription === 'string'
            ? body.footerDescription.trim()
            : currentAbout.footerDescription,
        possibilities: body.possibilities.map((item, idx) => ({
          id: String(item.id || `poss-${idx}-${Date.now()}`),
          title: String(item.title || '').trim(),
          summary: String(item.summary || '').trim(),
          focus: String(item.focus || '').trim(),
          hardware: String(item.hardware || '').trim(),
          imageUrl: typeof item.imageUrl === 'string' ? item.imageUrl.trim() : '',
        })),
        roadmapStages: body.roadmapStages.map((stage, idx) => ({
          stage: String(stage.stage || String(idx + 1).padStart(2, '0')).trim(),
          title: String(stage.title || '').trim(),
          duration: String(stage.duration || '').trim(),
          summary: String(stage.summary || '').trim(),
          topics: Array.isArray(stage.topics)
            ? stage.topics.map((t) => String(t).trim()).filter(Boolean)
            : [],
          imageUrl: typeof stage.imageUrl === 'string' ? stage.imageUrl.trim() : '',
        })),
        keychainTitle: String(body.keychainTitle || '').trim(),
        keychainDescription: String(body.keychainDescription || '').trim(),
        keychainProjectSlug: String(body.keychainProjectSlug || 'vector-identity-keychain').trim(),
        keychainImageUrl:
          typeof body.keychainImageUrl === 'string' ? body.keychainImageUrl.trim() : '',
        keychainMediaMode:
          body.keychainMediaMode === 'image' || body.keychainMediaMode === 'both'
            ? body.keychainMediaMode
            : 'oled',
        oledScreens: body.oledScreens.map((screen, idx) => ({
          label: String(screen.label || `Tampilan ${idx + 1}`).trim(),
          pattern: validPatterns.includes(screen.pattern)
            ? screen.pattern
            : validPatterns[idx % validPatterns.length],
        })),
        workPrograms: body.workPrograms.map((prog, idx) => ({
          number: String(prog.number || String(idx + 1).padStart(2, '0')).trim(),
          title: String(prog.title || '').trim(),
          period: String(prog.period || '').trim(),
          mentor: String(prog.mentor || '').trim(),
          objectives: String(prog.objectives || '').trim(),
          outcomes: String(prog.outcomes || '').trim(),
        })),
        workProgramPdfUrl: String(
          body.workProgramPdfUrl ||
            '/assets/aistudio/PROGRAM_KERJA_EKSTRAKURIKULER_VECTOR_PERIODE_2027_3091cc05.pdf'
        ).trim(),
      });
      res.json({ content });
    } catch (error) {
      handleMutationError(res, error);
    }
  });

  app.put('/api/content/studio', requireEditorAuth, (req, res) => {
    const body = req.body as Partial<StudioConfig> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Data konfigurasi Studio tidak valid.' });
      return;
    }
    try {
      const sanitized = sanitizeStudioPayload({
        pageTexts: body.pageTexts && typeof body.pageTexts === 'object' ? body.pageTexts : {},
        canvasBlocks: Array.isArray(body.canvasBlocks) ? body.canvasBlocks : [],
        projectCategories: Array.isArray(body.projectCategories)
          ? body.projectCategories
          : undefined,
        documentationCategories: Array.isArray(body.documentationCategories)
          ? body.documentationCategories
          : undefined,
        projectOrder: Array.isArray(body.projectOrder)
          ? body.projectOrder
          : undefined,
        documentationOrder: Array.isArray(body.documentationOrder)
          ? body.documentationOrder
          : undefined,
        homeCanvasSeeded: body.homeCanvasSeeded,
        aboutCanvasSeeded: body.aboutCanvasSeeded,
      });
      const content = updateStudioConfig(sanitized);
      res.json({ content });
    } catch (error) {
      handleMutationError(res, error);
    }
  });

  app.post('/api/projects', requireEditorAuth, (req, res) => {
    const body = req.body as Partial<ProjectItem> | undefined;
    if (!body || !body.title?.trim() || !body.shortDescription?.trim()) {
      res.status(400).json({ error: 'Project title and short description are required.' });
      return;
    }
    try {
      const id = body.id?.trim() || `proj-${Date.now()}`;
      const slug = body.slug?.trim() || `${createSlug(body.title)}-${id.slice(-4)}`;
      const project: ProjectItem = {
        id,
        slug,
        title: body.title.trim(),
        category: body.category || 'IoT & ESP32',
        year: body.year?.trim() || '2027',
        status: body.status?.trim() || 'Prototype',
        shortDescription: body.shortDescription.trim(),
        thumbnailUrl: body.thumbnailUrl?.trim() || '/images/project-oled-keychain.svg',
        overview: body.overview?.trim() || body.shortDescription.trim(),
        problemStatement: body.problemStatement?.trim() || '',
        objectives: Array.isArray(body.objectives) ? body.objectives.filter(Boolean) : [],
        howItWorks: body.howItWorks?.trim() || '',
        components: Array.isArray(body.components) ? body.components : [],
        developmentProcess: Array.isArray(body.developmentProcess)
          ? body.developmentProcess
          : [],
        galleryImages: Array.isArray(body.galleryImages)
          ? body.galleryImages.filter(Boolean)
          : [],
        videoUrl: body.videoUrl?.trim() || '',
        resultsOutcomes: body.resultsOutcomes?.trim() || '',
        featuredOnLanding: Boolean(body.featuredOnLanding),
      };
      const content = upsertProject(project);
      res.status(201).json({ content, project });
    } catch (error) {
      handleMutationError(res, error);
    }
  });

  app.put('/api/projects/:id', requireEditorAuth, (req, res) => {
    const { id } = req.params;
    const body = req.body as Partial<ProjectItem> | undefined;
    if (!body || !body.title?.trim() || !body.shortDescription?.trim()) {
      res.status(400).json({ error: 'Project title and short description are required.' });
      return;
    }
    try {
      const current = readSiteContent();
      const existing = current.projects.find((p) => p.id === id);
      if (!existing) {
        res.status(404).json({ error: 'Project not found.' });
        return;
      }
      const updated: ProjectItem = {
        ...existing,
        ...body,
        id: existing.id,
        slug: body.slug?.trim() || existing.slug,
        title: body.title.trim(),
        shortDescription: body.shortDescription.trim(),
      };
      const content = upsertProject(updated);
      res.json({ content, project: updated });
    } catch (error) {
      handleMutationError(res, error);
    }
  });

  app.delete('/api/projects/:id', requireEditorAuth, (req, res) => {
    const { id } = req.params;
    try {
      const { content, deleted } = deleteProjectById(id);
      if (!deleted) {
        res.status(404).json({ error: 'Project not found.' });
        return;
      }
      res.json({ content });
    } catch (error) {
      handleMutationError(res, error);
    }
  });

  app.post('/api/documentation', requireEditorAuth, (req, res) => {
    const body = req.body as Partial<DocumentationItem> | undefined;
    if (!body || !body.title?.trim()) {
      res.status(400).json({ error: 'Documentation title is required.' });
      return;
    }
    try {
      const item: DocumentationItem = {
        id: body.id?.trim() || `doc-${Date.now()}`,
        title: body.title.trim(),
        type: body.type || 'photo',
        category: body.category || 'Activity',
        date: body.date?.trim() || new Date().toISOString().slice(0, 10),
        description: body.description?.trim() || '',
        imageUrl: body.imageUrl?.trim() || '',
        externalUrl: body.externalUrl?.trim() || '',
        featuredOnLanding: Boolean(body.featuredOnLanding),
      };
      const content = upsertDocumentation(item);
      res.status(201).json({ content, item });
    } catch (error) {
      handleMutationError(res, error);
    }
  });

  app.put('/api/documentation/:id', requireEditorAuth, (req, res) => {
    const { id } = req.params;
    const body = req.body as Partial<DocumentationItem> | undefined;
    if (!body || !body.title?.trim()) {
      res.status(400).json({ error: 'Documentation title is required.' });
      return;
    }
    try {
      const current = readSiteContent();
      const existing = current.documentation.find((d) => d.id === id);
      if (!existing) {
        res.status(404).json({ error: 'Documentation item not found.' });
        return;
      }
      const updated: DocumentationItem = {
        ...existing,
        ...body,
        id: existing.id,
        title: body.title.trim(),
      };
      const content = upsertDocumentation(updated);
      res.json({ content, item: updated });
    } catch (error) {
      handleMutationError(res, error);
    }
  });

  app.delete('/api/documentation/:id', requireEditorAuth, (req, res) => {
    const { id } = req.params;
    try {
      const { content, deleted } = deleteDocumentationById(id);
      if (!deleted) {
        res.status(404).json({ error: 'Documentation item not found.' });
        return;
      }
      res.json({ content });
    } catch (error) {
      handleMutationError(res, error);
    }
  });

  app.post('/api/upload', requireEditorAuth, (req, res) => {
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const fileName = typeof req.body?.fileName === 'string' ? req.body.fileName : 'upload';
    try {
      const url = saveUploadedImage(dataUrl, fileName);
      res.status(201).json({ url });
    } catch (error) {
      if (error instanceof ReadOnlyStorageError) {
        handleMutationError(res, error);
        return;
      }
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Failed to upload image.',
      });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError) {
      res.status(400).json({ error: 'Format JSON tidak valid.' });
      return;
    }
    handleMutationError(res, err, 500);
  });

  return app;
}
