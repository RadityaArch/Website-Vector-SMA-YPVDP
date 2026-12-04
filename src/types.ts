export type ProjectCategory = string;

export interface ProjectComponent {
  name: string;
  role: string;
}

export interface ProjectStep {
  step: string;
  detail: string;
}

export interface ProjectItem {
  id: string;
  slug: string;
  title: string;
  category: ProjectCategory;
  year: string;
  status: string;
  shortDescription: string;
  thumbnailUrl: string;
  overview: string;
  problemStatement: string;
  objectives: string[];
  howItWorks: string;
  components: ProjectComponent[];
  developmentProcess: ProjectStep[];
  galleryImages: string[];
  videoUrl: string;
  resultsOutcomes: string;
  featuredOnLanding: boolean;
}

export type DocumentationType = 'photo' | 'youtube' | 'instagram';

export type DocumentationCategory = string;

export interface CategoryOption {
  id: string;
  label: string;
}

export interface DocumentationItem {
  id: string;
  title: string;
  type: DocumentationType;
  category: DocumentationCategory;
  date: string;
  description: string;
  imageUrl: string;
  externalUrl: string;
  featuredOnLanding: boolean;
}

export interface LandingPreviewPhoto {
  id: string;
  imageUrl: string;
  caption: string;
  categoryLabel: string;
}

export interface LandingDiscipline {
  index: string;
  title: string;
  description: string;
}

export interface LandingConfig {
  heroKicker: string;
  heroImageUrl: string;
  heroHeadline: string;
  heroSubheadline: string;
  introSectionTitle: string;
  introSectionBody: string;
  disciplines: LandingDiscipline[];
  featuredProjectsTitle: string;
  featuredProjectsSubtitle: string;
  featuredDocsTitle: string;
  featuredDocsSubtitle: string;
  previewPhotos: LandingPreviewPhoto[];
  ctaKicker: string;
  ctaTitle: string;
  ctaBody: string;
}

export interface AboutPossibility {
  id: string;
  title: string;
  summary: string;
  focus: string;
  hardware: string;
  imageUrl?: string;
}

export interface AboutRoadmapStage {
  stage: string;
  title: string;
  duration: string;
  summary: string;
  topics: string[];
  imageUrl?: string;
}

export type OledPatternType = 'smiley' | 'wink' | 'robot' | 'heart' | 'wave';

export interface AboutOledScreen {
  label: string;
  pattern: OledPatternType;
}

export interface AboutWorkProgram {
  number: string;
  title: string;
  period: string;
  mentor: string;
  objectives: string;
  outcomes: string;
}

export type KeychainMediaMode = 'oled' | 'image' | 'both';

export interface AboutConfig {
  introTitle: string;
  introParagraph1: string;
  introParagraph2: string;
  charterPeriodLabel: string;
  organizationName: string;
  chairpersonName: string;
  coreFocus: string;
  primaryPlatform: string;
  footerDescription: string;
  possibilities: AboutPossibility[];
  roadmapStages: AboutRoadmapStage[];
  keychainTitle: string;
  keychainDescription: string;
  keychainProjectSlug: string;
  keychainImageUrl?: string;
  keychainMediaMode?: KeychainMediaMode;
  oledScreens: AboutOledScreen[];
  workPrograms: AboutWorkProgram[];
  workProgramPdfUrl: string;
}

export type PageKey = 'home' | 'projects' | 'ideas' | 'documentation' | 'about';

export type CanvasBlockType =
  | 'text'
  | 'image'
  | 'intro-widget'
  | 'projects-widget'
  | 'docs-widget'
  | 'about-intro-widget'
  | 'about-possibilities-widget'
  | 'about-roadmap-widget'
  | 'about-keychain-widget'
  | 'about-programs-widget';

export type CanvasBlockVariant = 'card' | 'well' | 'oled' | 'minimal';

export type CanvasBlockAlign = 'left' | 'center' | 'right';

export type CanvasFontSize = 'sm' | 'base' | 'lg' | 'xl' | '2xl';

export type CanvasButtonVariant = 'primary' | 'coral' | 'light';

export type CanvasButtonLayout = 'right' | 'bottom';

export type CanvasImagePosition = 'top' | 'left' | 'right';

export interface CanvasBlock {
  id: string;
  page: PageKey;
  type: CanvasBlockType;
  xPct: number;
  yPx: number;
  wPct: number;
  hPx: number;
  zIndex: number;
  text: string;
  kicker?: string;
  subtitle?: string;
  textAlign: CanvasBlockAlign;
  fontSize: CanvasFontSize;
  variant: CanvasBlockVariant;
  imageUrl: string;
  imagePosition?: CanvasImagePosition;
  caption?: string;
  aspectLock?: boolean;
  buttonEnabled?: boolean;
  buttonText?: string;
  buttonHref?: string;
  buttonVariant?: CanvasButtonVariant;
  buttonLayout?: CanvasButtonLayout;
  filterCategory?: string;
  maxItems?: number;
  includePreviewPhotos?: boolean;
  showHeaderButton?: boolean;
}

export interface StudioConfig {
  pageTexts: Record<string, string>;
  canvasBlocks: CanvasBlock[];
  projectCategories?: CategoryOption[];
  documentationCategories?: CategoryOption[];
  projectOrder?: string[];
  documentationOrder?: string[];
  homeCanvasSeeded?: boolean;
  aboutCanvasSeeded?: boolean;
}

export interface SiteContent {
  landing: LandingConfig;
  projects: ProjectItem[];
  documentation: DocumentationItem[];
  about: AboutConfig;
  studio?: StudioConfig;
}

export interface IdeaItem {
  id: string;
  authorName: string;
  description: string;
  upvotes: number;
  downvotes: number;
  netScore: number;
  createdAtMs: number;
}
