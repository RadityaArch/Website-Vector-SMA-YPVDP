import { ArrowRight } from 'lucide-react';
import type {
  CanvasBlock,
  CanvasButtonVariant,
  CanvasFontSize,
  SiteContent,
} from '../types.ts';
import { DEFAULT_STUDIO_CONFIG } from '../utils/content.ts';
import { formatDocCategory, formatProjectCategory } from '../utils/labels.ts';
import {
  filterDocumentation,
  filterProjectsByCategory,
  sortItemsByOrder,
} from '../utils/media.ts';
import { getRetroAccent } from '../utils/theme.ts';
import { AboutSectionWidget } from './AboutSectionWidgets.tsx';
import { SmartImage } from './SmartImage.tsx';

interface CanvasWidgetContentProps {
  block: CanvasBlock;
  content: SiteContent;
  isCanvasEditing: boolean;
  isMobile?: boolean;
  onNavigate: (path: string) => void;
}

const FONT_SIZE_CLASSES: Record<CanvasFontSize, string> = {
  sm: 'text-sm',
  base: 'text-base',
  lg: 'text-lg',
  xl: 'text-2xl sm:text-3xl',
  '2xl': 'text-2xl sm:text-4xl',
};

function getButtonVariantClass(
  buttonVariant: CanvasButtonVariant | undefined,
  blockVariant: CanvasBlock['variant']
): string {
  if (buttonVariant === 'coral') {
    return 'skeuo-btn-coral text-white';
  }
  if (buttonVariant === 'light' || blockVariant === 'oled') {
    return 'text-[#0b1322] bg-[#f5f8fc] hover:bg-white border border-white/90 shadow-[0_8px_18px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,1)] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5';
  }
  return 'skeuo-btn-primary text-white';
}

function getWidgetGridColsClass(wPct: number, isMobile: boolean): string {
  if (isMobile) return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';
  if (wPct >= 66) return 'grid-cols-3';
  if (wPct >= 40) return 'grid-cols-2';
  return 'grid-cols-1';
}

export function CanvasWidgetContent({
  block,
  content,
  isCanvasEditing,
  isMobile = false,
  onNavigate,
}: CanvasWidgetContentProps) {
  const studio = content.studio ?? DEFAULT_STUDIO_CONFIG;
  const { landing } = content;

  const handleLinkClick = (
    e: React.MouseEvent,
    href: string | undefined
  ) => {
    if (isCanvasEditing) {
      e.preventDefault();
      return;
    }
    if (!href) return;
    if (/^https?:\/\//i.test(href)) {
      return;
    }
    e.preventDefault();
    onNavigate(href);
  };

  if (block.type === 'image') {
    return (
      <figure
        className={`w-full h-full flex flex-col ${isMobile ? '' : 'p-2.5 overflow-hidden'}`}
      >
        <div
          className={`${
            isMobile ? 'aspect-[4/3]' : 'flex-1 min-h-0'
          } rounded-xl overflow-hidden skeuo-well p-1`}
        >
          <SmartImage
            src={block.imageUrl || '/images/doc-workshop-esp32.svg'}
            alt={block.caption || block.text || 'Visual kanvas'}
            className="w-full h-full object-cover rounded-lg select-none pointer-events-none"
          />
        </div>
        {block.caption && (
          <figcaption
            className={`pt-2 px-1 text-xs font-bold truncate ${
              block.variant === 'oled'
                ? 'text-[#cbd5e1]'
                : 'text-[#334155] dark:text-[#cbd5e1]'
            }`}
          >
            {block.caption}
          </figcaption>
        )}
      </figure>
    );
  }

  if (block.type === 'intro-widget') {
    const title = block.text || landing.introSectionTitle;
    const body = block.subtitle || landing.introSectionBody;
    const isWide = isMobile || block.wPct >= 75;
    const disciplinesCols =
      !isMobile && block.wPct < 42 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2';
    const ctaHref = block.buttonHref || '/about#roadmap';
    const ctaText = block.buttonText || 'Peta Jalan Belajar 5 Tahap';

    return (
      <div
        id={
          !isMobile && block.id === 'home-sec-intro' ? 'intro-section' : undefined
        }
        className={`w-full h-full scroll-mt-24 ${
          isMobile ? '' : 'overflow-y-auto'
        } ${
          block.variant === 'minimal'
            ? 'skeuo-card rounded-2xl p-6 sm:p-10'
            : 'p-6 sm:p-8'
        }`}
      >
        <div
          className={`grid grid-cols-1 ${
            isWide ? 'lg:grid-cols-12 gap-8 lg:gap-10' : 'gap-6'
          } items-start`}
        >
          <div className={`${isWide ? 'lg:col-span-5' : ''} space-y-4`}>
            <div
              aria-hidden="true"
              className="w-14 h-1.5 rounded-full retro-stripe-bar"
            />
            <h2
              className={`font-extrabold tracking-tight leading-tight ${
                block.variant === 'oled'
                  ? 'text-white'
                  : 'text-[#0b1322] dark:text-[#f8fafc]'
              } text-2xl sm:text-4xl`}
            >
              {title}
            </h2>
            {body && (
              <p
                className={`text-sm sm:text-base leading-relaxed ${
                  block.variant === 'oled'
                    ? 'text-[#cbd5e1]'
                    : 'text-[#334155] dark:text-[#cbd5e1]'
                }`}
              >
                {body}
              </p>
            )}
            {block.buttonEnabled !== false && ctaText && (
              <div className="pt-1">
                <a
                  href={ctaHref}
                  onClick={(e) => handleLinkClick(e, ctaHref)}
                  target={/^https?:\/\//i.test(ctaHref) ? '_blank' : undefined}
                  rel={
                    /^https?:\/\//i.test(ctaHref)
                      ? 'noopener noreferrer'
                      : undefined
                  }
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-extrabold text-[#1d4ed8] dark:text-[#60a5fa] skeuo-btn-key"
                >
                  <span>{ctaText}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            )}
          </div>

          <div className={`${isWide ? 'lg:col-span-7' : ''} grid ${disciplinesCols} gap-5`}>
            {landing.disciplines.map((item, idx) => {
              const accent = getRetroAccent(idx);
              return (
                <div
                  key={`${item.index}-${idx}`}
                  className="skeuo-soft skeuo-card-interactive rounded-2xl p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={`w-10 h-10 rounded-xl skeuo-well flex items-center justify-center font-serif text-sm font-bold tabular-nums ${accent.textClass}`}
                    >
                      {item.index}
                    </span>
                    <span
                      aria-hidden="true"
                      className="w-2.5 h-2.5 rounded-full shadow-inner"
                      style={{ backgroundColor: accent.barColor }}
                    />
                  </div>
                  <h3 className="text-base sm:text-lg font-extrabold text-[#0b1322] dark:text-[#f8fafc] leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#334155] dark:text-[#cbd5e1] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (block.type === 'projects-widget') {
    const ordered = sortItemsByOrder(content.projects, studio.projectOrder);
    const filterKey = block.filterCategory || 'Featured';
    let filtered = filterProjectsByCategory(ordered, filterKey);
    if (filterKey === 'Featured' && filtered.length === 0) {
      filtered = ordered;
    }
    const maxItems = block.maxItems || 3;
    const displayed = filtered.slice(0, maxItems);

    const title = block.text || landing.featuredProjectsTitle || 'Proyek Pilihan';
    const subtitle = block.subtitle || landing.featuredProjectsSubtitle;
    const headerHref = block.buttonHref || '/projects';
    const headerBtnText = block.buttonText || 'Semua Proyek';
    const gridCols = getWidgetGridColsClass(block.wPct, isMobile);

    return (
      <div
        className={`w-full h-full ${isMobile ? '' : 'overflow-y-auto'} ${
          block.variant === 'minimal' ? 'py-2' : 'p-5 sm:p-7'
        } space-y-6`}
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h2
              className={`text-2xl sm:text-4xl font-extrabold tracking-tight ${
                block.variant === 'oled'
                  ? 'text-white'
                  : 'text-[#0b1322] dark:text-[#f8fafc]'
              }`}
            >
              {title}
            </h2>
            {subtitle && (
              <p
                className={`text-sm sm:text-base max-w-xl ${
                  block.variant === 'oled'
                    ? 'text-[#cbd5e1]'
                    : 'text-[#334155] dark:text-[#cbd5e1]'
                }`}
              >
                {subtitle}
              </p>
            )}
          </div>
          {block.showHeaderButton !== false && headerBtnText && (
            <a
              href={headerHref}
              onClick={(e) => handleLinkClick(e, headerHref)}
              target={/^https?:\/\//i.test(headerHref) ? '_blank' : undefined}
              rel={
                /^https?:\/\//i.test(headerHref)
                  ? 'noopener noreferrer'
                  : undefined
              }
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-extrabold text-[#1d4ed8] dark:text-[#60a5fa] skeuo-btn-key whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <span>{headerBtnText}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          )}
        </div>

        {displayed.length === 0 ? (
          <div className="skeuo-well rounded-2xl p-6 text-center text-xs font-bold text-[#334155] dark:text-[#cbd5e1]">
            Belum ada proyek pada filter ini.
          </div>
        ) : (
          <div className={`grid ${gridCols} gap-6`}>
            {displayed.map((project, idx) => {
              const accent = getRetroAccent(idx);
              return (
                <a
                  key={project.id}
                  href={`/projects/${project.slug}`}
                  onClick={(e) => handleLinkClick(e, `/projects/${project.slug}`)}
                  className="group skeuo-card skeuo-card-interactive rounded-2xl p-4 flex flex-col"
                >
                  <div className="aspect-[4/3] rounded-xl skeuo-well p-1.5 overflow-hidden">
                    <div className="w-full h-full rounded-lg overflow-hidden">
                      <SmartImage
                        src={project.thumbnailUrl}
                        alt={project.title}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>
                  </div>
                  <div className="p-3 pt-4 flex-1 flex flex-col justify-between space-y-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 text-xs text-[#334155] dark:text-[#cbd5e1]">
                        <span className={`font-extrabold ${accent.textClass}`}>
                          {formatProjectCategory(
                            project.category,
                            studio.projectCategories
                          )}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-serif font-bold tabular-nums">
                          {project.year}
                        </span>
                      </div>
                      <h3 className="text-base sm:text-lg font-extrabold text-[#0b1322] dark:text-[#f8fafc] group-hover:text-[#1d4ed8] dark:group-hover:text-[#60a5fa] transition-colors leading-snug">
                        {project.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#334155] dark:text-[#cbd5e1] leading-relaxed line-clamp-2">
                        {project.shortDescription}
                      </p>
                    </div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1d4ed8] dark:text-[#60a5fa]">
                      <span>Detail Proyek</span>
                      <ArrowRight
                        className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </a>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (block.type === 'docs-widget') {
    const orderedDocs = sortItemsByOrder(
      content.documentation,
      studio.documentationOrder
    );
    const filterKey = block.filterCategory || 'Featured';
    let filteredDocs = filterDocumentation(orderedDocs, filterKey);
    if (filterKey === 'Featured' && filteredDocs.length === 0) {
      filteredDocs = orderedDocs;
    }
    const maxItems = block.maxItems || 3;
    const displayedDocs = filteredDocs.slice(0, maxItems);
    const showPhotos = Boolean(block.includePreviewPhotos) && landing.previewPhotos.length > 0;

    const title =
      block.text || landing.featuredDocsTitle || 'Dokumentasi Aktivitas & Workshop';
    const subtitle = block.subtitle || landing.featuredDocsSubtitle;
    const headerHref = block.buttonHref || '/documentation';
    const headerBtnText = block.buttonText || 'Buka Arsip';
    const gridCols = getWidgetGridColsClass(block.wPct, isMobile);

    return (
      <div
        className={`w-full h-full ${isMobile ? '' : 'overflow-y-auto'} ${
          block.variant === 'minimal' ? 'py-2' : 'p-5 sm:p-7'
        } space-y-6`}
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h2
              className={`text-2xl sm:text-4xl font-extrabold tracking-tight ${
                block.variant === 'oled'
                  ? 'text-white'
                  : 'text-[#0b1322] dark:text-[#f8fafc]'
              }`}
            >
              {title}
            </h2>
            {subtitle && (
              <p
                className={`text-sm sm:text-base max-w-xl ${
                  block.variant === 'oled'
                    ? 'text-[#cbd5e1]'
                    : 'text-[#334155] dark:text-[#cbd5e1]'
                }`}
              >
                {subtitle}
              </p>
            )}
          </div>
          {block.showHeaderButton !== false && headerBtnText && (
            <a
              href={headerHref}
              onClick={(e) => handleLinkClick(e, headerHref)}
              target={/^https?:\/\//i.test(headerHref) ? '_blank' : undefined}
              rel={
                /^https?:\/\//i.test(headerHref)
                  ? 'noopener noreferrer'
                  : undefined
              }
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-extrabold text-[#1d4ed8] dark:text-[#60a5fa] skeuo-btn-key whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <span>{headerBtnText}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          )}
        </div>

        {showPhotos && (
          <div className={`grid ${gridCols} gap-6`}>
            {landing.previewPhotos.map((photo, idx) => {
              const accent = getRetroAccent(idx + 1);
              return (
                <figure
                  key={photo.id}
                  className="skeuo-card skeuo-card-interactive rounded-2xl p-4"
                >
                  <div className="aspect-[4/3] rounded-xl skeuo-well p-1.5 overflow-hidden">
                    <div className="w-full h-full rounded-lg overflow-hidden">
                      <SmartImage
                        src={photo.imageUrl}
                        alt={photo.caption}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                  <figcaption className="p-3 pt-4 space-y-1">
                    <span className={`block text-xs font-extrabold ${accent.textClass}`}>
                      {photo.categoryLabel}
                    </span>
                    <div className="text-sm sm:text-base font-extrabold text-[#0b1322] dark:text-[#f8fafc] leading-snug">
                      {photo.caption}
                    </div>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        )}

        {displayedDocs.length > 0 && (
          <div className={`grid ${gridCols} gap-6`}>
            {displayedDocs.map((doc, idx) => {
              const accent = getRetroAccent(idx + 2);
              return (
                <a
                  key={doc.id}
                  href="/documentation"
                  onClick={(e) => handleLinkClick(e, '/documentation')}
                  className="skeuo-soft skeuo-card-interactive rounded-2xl p-5 space-y-2"
                >
                  <div className="flex items-center gap-2 text-xs text-[#334155] dark:text-[#cbd5e1]">
                    <span className={`font-extrabold ${accent.textClass}`}>
                      {formatDocCategory(
                        doc.category,
                        studio.documentationCategories
                      )}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-serif font-bold tabular-nums">{doc.date}</span>
                  </div>
                  <h3 className="text-base font-extrabold text-[#0b1322] dark:text-[#f8fafc] leading-snug">
                    {doc.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#334155] dark:text-[#cbd5e1] line-clamp-2 leading-relaxed">
                    {doc.description}
                  </p>
                </a>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (
    block.type === 'about-intro-widget' ||
    block.type === 'about-possibilities-widget' ||
    block.type === 'about-roadmap-widget' ||
    block.type === 'about-keychain-widget' ||
    block.type === 'about-programs-widget'
  ) {
    return (
      <AboutSectionWidget
        block={block}
        content={content}
        isCanvasEditing={isCanvasEditing}
        isMobile={isMobile}
        onNavigate={onNavigate}
      />
    );
  }

  // Default: 'text' block (with optional kicker, image Top/Left/Right & optional CTA Button)
  const alignClass =
    block.textAlign === 'center'
      ? 'text-center items-center'
      : block.textAlign === 'right'
        ? 'text-right items-end'
        : 'text-left items-start';
  const hasInlineImage = Boolean(block.imageUrl && block.imageUrl.trim());
  const imagePos = block.imagePosition || 'top';
  const showSideImage =
    hasInlineImage &&
    (imagePos === 'left' || imagePos === 'right') &&
    (isMobile || block.wPct >= 38);
  const showRightSplit =
    Boolean(block.buttonEnabled) &&
    block.buttonLayout === 'right' &&
    (isMobile || (showSideImage ? block.wPct >= 70 : block.wPct >= 55));
  const btnHref = block.buttonHref || '/projects';
  const btnLabel = block.buttonText || 'Jelajahi';
  const btnClass = getButtonVariantClass(block.buttonVariant, block.variant);

  const inlineImageNode = hasInlineImage ? (
    <div
      className={
        showSideImage
          ? `w-full ${
              isMobile
                ? 'sm:w-44 md:w-52'
                : block.wPct >= 75
                  ? 'md:w-56'
                  : 'md:w-40'
            } aspect-[4/3] shrink-0 rounded-xl overflow-hidden skeuo-well p-1 ${
              imagePos === 'right' ? 'md:order-2 sm:order-2' : 'md:order-1 sm:order-1'
            }`
          : `w-full max-w-md ${
              block.textAlign === 'center'
                ? 'mx-auto'
                : block.textAlign === 'right'
                  ? 'ml-auto'
                  : ''
            } aspect-[16/9] max-h-44 rounded-xl overflow-hidden skeuo-well p-1 shrink-0`
      }
    >
      <SmartImage
        src={block.imageUrl.trim()}
        alt={block.caption || block.text || 'Ilustrasi blok kanvas'}
        className="w-full h-full object-cover rounded-lg select-none pointer-events-none"
      />
    </div>
  ) : null;

  return (
    <div
      className={`w-full h-full ${isMobile ? 'p-6 sm:p-8' : 'p-6 sm:p-9 overflow-y-auto'} flex flex-col justify-center`}
    >
      <div
        className={`w-full flex ${
          showSideImage
            ? 'flex-col sm:flex-row sm:items-center gap-5'
            : 'flex-col gap-4'
        }`}
      >
        {hasInlineImage && inlineImageNode}

        <div
          className={`flex-1 min-w-0 flex ${
            showSideImage && imagePos === 'right'
              ? 'sm:order-1 md:order-1'
              : showSideImage
                ? 'sm:order-2 md:order-2'
                : ''
          } ${
            showRightSplit
              ? 'flex-col lg:flex-row lg:items-center justify-between gap-5'
              : `flex-col gap-4 ${alignClass}`
          }`}
        >
          <div
            className={`space-y-2.5 flex-1 min-w-0 flex flex-col ${
              showRightSplit ? 'items-start text-left' : alignClass
            }`}
          >
            {(block.kicker || block.variant === 'oled') && (
              <div
                className="w-12 h-1.5 rounded-full retro-stripe-bar"
                aria-hidden="true"
              />
            )}
            {block.kicker && (
              <p
                className={`font-serif italic text-xs sm:text-sm font-bold ${
                  block.variant === 'oled'
                    ? 'text-[#fbbf24]'
                    : 'text-[#1d4ed8] dark:text-[#60a5fa]'
                }`}
              >
                {block.kicker}
              </p>
            )}
            <div
              className={`font-extrabold leading-tight tracking-tight break-words ${
                FONT_SIZE_CLASSES[block.fontSize]
              }`}
            >
              {block.text || 'Teks Kosong'}
            </div>
            {block.subtitle && (
              <p
                className={`text-xs sm:text-base leading-relaxed break-words max-w-2xl ${
                  block.variant === 'oled'
                    ? 'text-[#cbd5e1]'
                    : 'text-[#334155] dark:text-[#cbd5e1]'
                }`}
              >
                {block.subtitle}
              </p>
            )}
          </div>

          {block.buttonEnabled && btnLabel && (
            <div className="shrink-0">
              <a
                href={btnHref}
                onClick={(e) => handleLinkClick(e, btnHref)}
                target={/^https?:\/\//i.test(btnHref) ? '_blank' : undefined}
                rel={
                  /^https?:\/\//i.test(btnHref)
                    ? 'noopener noreferrer'
                    : undefined
                }
                className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs sm:text-sm font-extrabold whitespace-nowrap ${btnClass}`}
              >
                <span>{btnLabel}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
