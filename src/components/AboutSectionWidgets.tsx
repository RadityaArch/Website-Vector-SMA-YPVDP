import { useEffect, useState } from 'react';
import { ArrowRight, FileText } from 'lucide-react';
import type { CanvasBlock, SiteContent } from '../types.ts';
import type { EditableAboutField } from '../contexts/EditContext.tsx';
import { getRetroAccent } from '../utils/theme.ts';
import { EditableText } from './EditableText.tsx';
import { OledPixelDisplay } from './OledPixelDisplay.tsx';
import { SmartImage } from './SmartImage.tsx';

interface AboutWidgetProps {
  block: CanvasBlock;
  content: SiteContent;
  isCanvasEditing: boolean;
  isMobile: boolean;
  onNavigate: (path: string) => void;
}

function useIsDesktopViewport(): boolean {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(min-width: 768px)').matches
      : true
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 768px)');
    const handleChange = () => setIsDesktop(mq.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  return isDesktop;
}

export function AboutSectionWidget({
  block,
  content,
  isCanvasEditing,
  isMobile,
  onNavigate,
}: AboutWidgetProps) {
  const { about } = content;
  const isDesktopViewport = useIsDesktopViewport();
  const anchorActiveOnThisBranch = isMobile
    ? !isDesktopViewport
    : isDesktopViewport;

  const [selectedPossibility, setSelectedPossibility] = useState(
    about.possibilities[0]?.id || ''
  );
  const [selectedStage, setSelectedStage] = useState(0);
  const [oledMode, setOledMode] = useState(0);

  const activePossibility =
    about.possibilities.find((p) => p.id === selectedPossibility) ||
    about.possibilities[0];
  const safeStageIdx =
    selectedStage < about.roadmapStages.length ? selectedStage : 0;
  const activeStage = about.roadmapStages[safeStageIdx];
  const safeOledIdx = oledMode < about.oledScreens.length ? oledMode : 0;
  const activeOled = about.oledScreens[safeOledIdx];
  const stageProgressPct =
    about.roadmapStages.length > 0
      ? Math.round(((safeStageIdx + 1) / about.roadmapStages.length) * 100)
      : 0;

  const isOledVariant = block.variant === 'oled';
  const headingColor = isOledVariant
    ? 'text-white'
    : 'text-[#0b1322] dark:text-[#f8fafc]';
  const bodyColor = isOledVariant
    ? 'text-[#cbd5e1]'
    : 'text-[#334155] dark:text-[#cbd5e1]';
  const kickerColor = isOledVariant
    ? 'text-[#fbbf24]'
    : 'text-[#1d4ed8] dark:text-[#60a5fa]';
  const containerBase = `w-full h-full scroll-mt-24 ${
    isMobile ? '' : 'overflow-y-auto'
  } ${block.variant === 'minimal' ? 'py-1' : 'p-6 sm:p-8'}`;

  const handleLinkClick = (e: React.MouseEvent, href: string) => {
    if (isCanvasEditing) {
      e.preventDefault();
      return;
    }
    if (/^https?:\/\//i.test(href)) {
      return;
    }
    e.preventDefault();
    onNavigate(href);
  };

  if (block.type === 'about-intro-widget') {
    const isWide = isMobile || block.wPct >= 75;
    return (
      <section
        id={anchorActiveOnThisBranch ? 'intro' : undefined}
        data-about-anchor="intro"
        className={containerBase}
      >
        <div
          className={`grid grid-cols-1 ${
            isWide ? 'lg:grid-cols-12 gap-8 lg:gap-10' : 'gap-6'
          } items-start`}
        >
          <div className={`${isWide ? 'lg:col-span-7' : ''} space-y-4`}>
            <div
              className="w-14 h-1.5 rounded-full retro-stripe-bar"
              aria-hidden="true"
            />
            <EditableText
              as="p"
              target={{
                kind: 'pageText',
                key: 'about.profileKicker',
                label: 'Label Atas Profil Organisasi',
                fallback: 'Profil Organisasi SMA YPVDP',
              }}
              className={`font-serif italic text-sm font-bold ${kickerColor}`}
            />
            <EditableText
              as="h1"
              target={{
                kind: 'about',
                field: 'introTitle',
                label: 'Judul Utama Halaman Tentang',
              }}
              fallback={about.introTitle}
              className={`text-3xl sm:text-5xl font-extrabold tracking-tight ${headingColor} leading-tight`}
            />
            <EditableText
              as="p"
              target={{
                kind: 'about',
                field: 'introParagraph1',
                label: 'Paragraf Pengenalan 1',
                multiline: true,
              }}
              fallback={about.introParagraph1}
              className={`text-base ${bodyColor} leading-relaxed`}
            />
            {about.introParagraph2 && (
              <EditableText
                as="p"
                target={{
                  kind: 'about',
                  field: 'introParagraph2',
                  label: 'Paragraf Pengenalan 2',
                  multiline: true,
                }}
                fallback={about.introParagraph2}
                className={`text-sm sm:text-base ${bodyColor} leading-relaxed`}
              />
            )}
          </div>

          <div
            className={`${
              isWide ? 'lg:col-span-5' : ''
            } skeuo-card rounded-2xl p-6 sm:p-8 space-y-5 text-[#0b1322] dark:text-[#f8fafc]`}
          >
            <div className="flex items-center justify-between gap-3">
              <EditableText
                as="h2"
                target={{
                  kind: 'about',
                  field: 'charterPeriodLabel',
                  label: 'Judul Plakat Periode Organisasi',
                }}
                fallback={about.charterPeriodLabel}
                className="text-sm font-extrabold text-[#0b1322] dark:text-[#f8fafc]"
              />
              <span
                className="w-10 h-1.5 rounded-full retro-stripe-bar shrink-0"
                aria-hidden="true"
              />
            </div>
            <dl className="space-y-2.5 text-sm">
              {(
                [
                  {
                    labelKey: 'about.specLabelOrg',
                    defaultLabel: 'Ekstrakurikuler',
                    field: 'organizationName' as EditableAboutField,
                    fieldLabel: 'Nama Ekstrakurikuler',
                    value: about.organizationName,
                  },
                  {
                    labelKey: 'about.specLabelChair',
                    defaultLabel: 'Ketua Ekskul',
                    field: 'chairpersonName' as EditableAboutField,
                    fieldLabel: 'Nama Ketua Ekskul',
                    value: about.chairpersonName,
                  },
                  {
                    labelKey: 'about.specLabelFocus',
                    defaultLabel: 'Fokus Utama',
                    field: 'coreFocus' as EditableAboutField,
                    fieldLabel: 'Fokus Utama',
                    value: about.coreFocus,
                  },
                  {
                    labelKey: 'about.specLabelPlatform',
                    defaultLabel: 'Platform Utama',
                    field: 'primaryPlatform' as EditableAboutField,
                    fieldLabel: 'Platform Utama',
                    value: about.primaryPlatform,
                  },
                ]
              ).map((row) => (
                <div
                  key={row.labelKey}
                  className="px-4 py-3 rounded-xl skeuo-well flex justify-between gap-4"
                >
                  <dt className="text-[#334155] dark:text-[#cbd5e1] font-medium whitespace-nowrap shrink-0">
                    <EditableText
                      as="span"
                      target={{
                        kind: 'pageText',
                        key: row.labelKey,
                        label: `Label ${row.defaultLabel}`,
                        fallback: row.defaultLabel,
                      }}
                    />
                  </dt>
                  <dd className="font-extrabold text-[#0b1322] dark:text-[#f8fafc] text-right">
                    <EditableText
                      as="span"
                      target={{
                        kind: 'about',
                        field: row.field,
                        label: row.fieldLabel,
                      }}
                      fallback={row.value}
                    />
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>
    );
  }

  if (block.type === 'about-possibilities-widget') {
    const isWide = isMobile || block.wPct >= 75;
    const possibilityImage = activePossibility?.imageUrl?.trim() || '';

    return (
      <section
        id={anchorActiveOnThisBranch ? 'possibilities' : undefined}
        data-about-anchor="possibilities"
        className={`${containerBase} space-y-6`}
      >
        <div className="space-y-2 max-w-2xl">
          <EditableText
            as="p"
            target={{
              kind: 'pageText',
              key: 'about.possibilitiesKicker',
              label: 'Kicker Peluang Proyek',
              fallback: 'Bidang Rekayasa Terapan',
            }}
            className={`font-serif italic text-sm font-bold ${kickerColor}`}
          />
          <EditableText
            as="h2"
            target={{
              kind: 'pageText',
              key: 'about.possibilitiesTitle',
              label: 'Judul Peluang Proyek',
              fallback: 'Peluang & Contoh Proyek',
            }}
            className={`text-3xl sm:text-4xl font-extrabold tracking-tight ${headingColor}`}
          />
          <EditableText
            as="p"
            target={{
              kind: 'pageText',
              key: 'about.possibilitiesSubtitle',
              label: 'Subjudul Peluang Proyek',
              multiline: true,
              fallback:
                'Pilih bidang di sebelah kiri untuk meninjau inovasi dan perangkat keras utamanya.',
            }}
            className={`text-base ${bodyColor} leading-relaxed`}
          />
        </div>

        {about.possibilities.length > 0 && activePossibility ? (
          <div
            className={`grid grid-cols-1 ${
              isWide ? 'lg:grid-cols-12 gap-7' : 'gap-5'
            } items-stretch`}
          >
            <div className={`${isWide ? 'lg:col-span-5' : ''} space-y-3`}>
              {about.possibilities.map((item, idx) => {
                const active = item.id === activePossibility.id;
                const accent = getRetroAccent(idx);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedPossibility(item.id)}
                    className={`w-full text-left p-4 rounded-xl transition-all ${
                      active
                        ? 'skeuo-btn-primary text-white'
                        : 'skeuo-card skeuo-card-interactive text-[#0b1322] dark:text-[#f8fafc]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{
                          backgroundColor: active ? '#fbbf24' : accent.barColor,
                        }}
                      />
                      <span className="text-sm font-extrabold">{item.title}</span>
                    </div>
                    <div
                      className={`text-xs font-medium mt-1.5 pl-5.5 ${
                        active
                          ? 'text-[#dbeafe]'
                          : 'text-[#334155] dark:text-[#cbd5e1]'
                      }`}
                    >
                      {item.focus}
                    </div>
                  </button>
                );
              })}
            </div>

            <div
              className={`${
                isWide ? 'lg:col-span-7' : ''
              } skeuo-card rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-5 text-[#0b1322] dark:text-[#f8fafc]`}
            >
              <div className="space-y-4">
                <div className="space-y-3">
                  <div
                    className="w-12 h-1.5 rounded-full retro-stripe-bar"
                    aria-hidden="true"
                  />
                  <div className="font-serif italic text-sm font-bold text-[#1d4ed8] dark:text-[#60a5fa]">
                    {activePossibility.focus}
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
                    {activePossibility.title}
                  </h3>
                  <p className="text-sm sm:text-base text-[#334155] dark:text-[#cbd5e1] leading-relaxed">
                    {activePossibility.summary}
                  </p>
                </div>

                {possibilityImage && (
                  <div className="w-full rounded-2xl skeuo-well p-2 overflow-hidden shadow-inner">
                    <div className="w-full aspect-[16/9] sm:aspect-[21/9] min-h-[220px] sm:min-h-[280px] max-h-[380px] rounded-xl overflow-hidden bg-slate-900/5 dark:bg-black/20">
                      <SmartImage
                        src={possibilityImage}
                        alt={activePossibility.title}
                        className="w-full h-full object-cover rounded-lg"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="px-4 py-3.5 rounded-xl skeuo-well space-y-1">
                <EditableText
                  as="div"
                  target={{
                    kind: 'pageText',
                    key: 'about.hardwareLabel',
                    label: 'Label Perangkat Keras Utama',
                    fallback: 'Perangkat Keras Utama',
                  }}
                  className="text-xs font-extrabold text-[#334155] dark:text-[#cbd5e1]"
                />
                <div className="font-serif text-sm font-bold text-[#0b1322] dark:text-[#f8fafc]">
                  {activePossibility.hardware}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="skeuo-well rounded-2xl p-6 text-center text-xs font-bold text-[#334155] dark:text-[#cbd5e1]">
            Belum ada contoh peluang proyek. Tambahkan melalui Editor Halaman Tentang.
          </div>
        )}
      </section>
    );
  }

  if (block.type === 'about-roadmap-widget') {
    const isWide = isMobile || block.wPct >= 75;
    const stageImage = activeStage?.imageUrl?.trim() || '';

    return (
      <section
        id={anchorActiveOnThisBranch ? 'roadmap' : undefined}
        data-about-anchor="roadmap"
        className={`${containerBase} space-y-6`}
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <EditableText
              as="p"
              target={{
                kind: 'pageText',
                key: 'about.roadmapKicker',
                label: 'Kicker Peta Jalan',
                fallback: 'Perkembangan Kompetensi Terstruktur',
              }}
              className={`font-serif italic text-sm font-bold ${kickerColor}`}
            />
            <EditableText
              as="h2"
              target={{
                kind: 'pageText',
                key: 'about.roadmapTitle',
                label: 'Judul Peta Jalan',
                fallback: 'Peta Jalan Belajar',
              }}
              className={`text-3xl sm:text-4xl font-extrabold tracking-tight ${headingColor}`}
            />
          </div>
          <div className="w-full sm:w-56 space-y-1.5">
            <div
              className={`flex justify-between text-xs font-extrabold ${bodyColor} tabular-nums`}
            >
              <EditableText
                as="span"
                target={{
                  kind: 'pageText',
                  key: 'about.roadmapProgressLabel',
                  label: 'Label Tahap Terpilih',
                  fallback: 'Tahap Terpilih',
                }}
              />
              <span>
                {about.roadmapStages.length > 0 ? safeStageIdx + 1 : 0}/
                {about.roadmapStages.length}
              </span>
            </div>
            <div className="h-2.5 rounded-full skeuo-well p-0.5 overflow-hidden">
              <div
                className="h-full rounded-full retro-stripe-bar transition-all duration-300"
                style={{ width: `${stageProgressPct}%` }}
              />
            </div>
          </div>
        </div>

        {about.roadmapStages.length > 0 && activeStage ? (
          <>
            <div
              className={`grid ${
                isWide
                  ? 'grid-cols-2 sm:grid-cols-5'
                  : 'grid-cols-1 sm:grid-cols-2'
              } gap-3.5`}
            >
              {about.roadmapStages.map((stage, idx) => {
                const active = safeStageIdx === idx;
                const accent = getRetroAccent(idx);
                return (
                  <button
                    key={`${stage.stage}-${idx}`}
                    type="button"
                    onClick={() => setSelectedStage(idx)}
                    className={`p-4 rounded-xl text-left transition-all ${
                      active
                        ? 'skeuo-btn-primary text-white'
                        : 'skeuo-card skeuo-card-interactive text-[#0b1322] dark:text-[#f8fafc]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className={`font-serif text-xs font-bold tabular-nums ${
                          active ? 'text-[#dbeafe]' : accent.textClass
                        }`}
                      >
                        Tahap {stage.stage}
                      </span>
                      <span
                        aria-hidden="true"
                        className="w-2 h-2 rounded-full"
                        style={{
                          backgroundColor: active ? '#fbbf24' : accent.barColor,
                        }}
                      />
                    </div>
                    <div className="text-xs sm:text-sm font-extrabold leading-snug">
                      {stage.title}
                    </div>
                  </button>
                );
              })}
            </div>

            <div
              className={`skeuo-card rounded-2xl p-6 sm:p-8 grid grid-cols-1 ${
                stageImage && isWide
                  ? 'lg:grid-cols-12 gap-8 items-center'
                  : isWide
                    ? 'lg:grid-cols-12 gap-7 items-start'
                    : 'gap-6'
              } text-[#0b1322] dark:text-[#f8fafc]`}
            >
              {stageImage ? (
                <>
                  <div
                    className={`${
                      isWide ? 'lg:col-span-6' : ''
                    } space-y-4 ${isWide ? '' : 'order-1'}`}
                  >
                    <div className="space-y-2">
                      <div
                        className={`font-serif text-sm font-bold ${
                          getRetroAccent(safeStageIdx).textClass
                        }`}
                      >
                        Tahap {activeStage.stage} · {activeStage.duration}
                      </div>
                      <h3 className="text-2xl sm:text-3xl font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
                        {activeStage.title}
                      </h3>
                      <p className="text-sm sm:text-base text-[#334155] dark:text-[#cbd5e1] leading-relaxed">
                        {activeStage.summary}
                      </p>
                    </div>

                    <div className="space-y-2.5 pt-1">
                      <EditableText
                        as="div"
                        target={{
                          kind: 'pageText',
                          key: 'about.roadmapOutcomesTitle',
                          label: 'Judul Daftar Capaian Pembelajaran',
                          fallback: 'Capaian Pembelajaran Utama',
                        }}
                        className="text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc]"
                      />
                      <ul className="space-y-2">
                        {activeStage.topics.map((topic, idx) => (
                          <li
                            key={idx}
                            className="px-3.5 py-2.5 rounded-xl skeuo-well text-xs sm:text-sm font-medium text-[#0b1322] dark:text-[#f8fafc] flex items-center gap-3"
                          >
                            <span className="font-serif text-xs font-bold text-[#1d4ed8] dark:text-[#60a5fa] tabular-nums shrink-0">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="leading-snug">{topic}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div
                    className={`${
                      isWide ? 'lg:col-span-6' : ''
                    } ${isWide ? '' : 'order-2'}`}
                  >
                    <div className="w-full aspect-[4/3] sm:aspect-[16/11] min-h-[260px] sm:min-h-[320px] max-h-[440px] rounded-2xl skeuo-well p-2 overflow-hidden shadow-inner flex flex-col justify-center bg-slate-900/5 dark:bg-black/20">
                      <SmartImage
                        src={stageImage}
                        alt={`Tahap ${activeStage.stage}: ${activeStage.title}`}
                        className="w-full h-full object-cover rounded-xl"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className={`${isWide ? 'lg:col-span-5' : ''} space-y-3`}>
                    <div
                      className={`font-serif text-sm font-bold ${
                        getRetroAccent(safeStageIdx).textClass
                      }`}
                    >
                      Tahap {activeStage.stage} · {activeStage.duration}
                    </div>
                    <h3 className="text-2xl font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
                      {activeStage.title}
                    </h3>
                    <p className="text-sm sm:text-base text-[#334155] dark:text-[#cbd5e1] leading-relaxed">
                      {activeStage.summary}
                    </p>
                  </div>

                  <div className={`${isWide ? 'lg:col-span-7' : ''} space-y-3`}>
                    <EditableText
                      as="div"
                      target={{
                        kind: 'pageText',
                        key: 'about.roadmapOutcomesTitle',
                        label: 'Judul Daftar Capaian Pembelajaran',
                        fallback: 'Capaian Pembelajaran Utama',
                      }}
                      className="text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc]"
                    />
                    <ul className="space-y-2.5">
                      {activeStage.topics.map((topic, idx) => (
                        <li
                          key={idx}
                          className="px-4 py-3 rounded-xl skeuo-well text-sm font-medium text-[#0b1322] dark:text-[#f8fafc] flex items-center gap-3"
                        >
                          <span className="font-serif text-xs font-bold text-[#1d4ed8] dark:text-[#60a5fa] tabular-nums shrink-0">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span>{topic}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              )}
            </div>
          </>
        ) : (
          <div className="skeuo-well rounded-2xl p-6 text-center text-xs font-bold text-[#334155] dark:text-[#cbd5e1]">
            Belum ada tahap Peta Jalan. Tambahkan melalui Editor Halaman Tentang.
          </div>
        )}
      </section>
    );
  }

  if (block.type === 'about-keychain-widget') {
    const isWide = isMobile || block.wPct >= 75;
    const mediaMode = about.keychainMediaMode || 'oled';
    const keychainPhoto = about.keychainImageUrl?.trim() || '';
    const showOled =
      (mediaMode === 'oled' || mediaMode === 'both') &&
      about.oledScreens.length > 0 &&
      Boolean(activeOled);
    const showImage = mediaMode === 'image' || mediaMode === 'both';

    return (
      <section
        id={anchorActiveOnThisBranch ? 'keychain' : undefined}
        data-about-anchor="keychain"
        className={`w-full h-full scroll-mt-24 ${
          isMobile ? '' : 'overflow-y-auto'
        } ${
          block.variant === 'minimal'
            ? 'skeuo-card rounded-2xl p-6 sm:p-9 text-[#0b1322] dark:text-[#f8fafc]'
            : 'p-6 sm:p-8'
        } grid grid-cols-1 ${
          isWide ? 'lg:grid-cols-12 gap-7' : 'gap-6'
        } items-center`}
      >
        <div
          className={`${
            isWide
              ? mediaMode === 'both'
                ? 'lg:col-span-5'
                : 'lg:col-span-6'
              : ''
          } space-y-4`}
        >
          <div
            className="w-14 h-1.5 rounded-full retro-stripe-bar"
            aria-hidden="true"
          />
          <EditableText
            as="p"
            target={{
              kind: 'pageText',
              key: 'about.keychainKicker',
              label: 'Kicker Proyek Perdana',
              fallback: 'Proyek Pengenalan Pertama',
            }}
            className={`font-serif italic text-sm font-bold ${
              block.variant === 'oled'
                ? 'text-[#fbbf24]'
                : 'text-[#1d4ed8] dark:text-[#60a5fa]'
            }`}
          />
          <EditableText
            as="h2"
            target={{
              kind: 'about',
              field: 'keychainTitle',
              label: 'Judul Proyek Gantungan Kunci OLED',
            }}
            fallback={about.keychainTitle}
            className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${
              block.variant === 'oled'
                ? 'text-white'
                : 'text-[#0b1322] dark:text-[#f8fafc]'
            }`}
          />
          <EditableText
            as="p"
            target={{
              kind: 'about',
              field: 'keychainDescription',
              label: 'Deskripsi Proyek Gantungan Kunci OLED',
              multiline: true,
            }}
            fallback={about.keychainDescription}
            className={`text-sm sm:text-base leading-relaxed ${
              block.variant === 'oled'
                ? 'text-[#cbd5e1]'
                : 'text-[#334155] dark:text-[#cbd5e1]'
            }`}
          />
          {about.keychainProjectSlug && (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={`/projects/${about.keychainProjectSlug}`}
                onClick={(e) =>
                  handleLinkClick(e, `/projects/${about.keychainProjectSlug}`)
                }
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-extrabold text-white skeuo-btn-primary"
              >
                <EditableText
                  nestedInInteractive
                  target={{
                    kind: 'pageText',
                    key: 'about.keychainSpecBtn',
                    label: 'Tombol Spesifikasi Lengkap OLED',
                    fallback: 'Baca Spesifikasi Lengkap',
                  }}
                />
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          )}
        </div>

        <div
          className={`${
            isWide
              ? mediaMode === 'both'
                ? 'lg:col-span-7'
                : 'lg:col-span-6'
              : ''
          } flex flex-col items-center justify-center`}
        >
          <div
            className={`w-full ${
              mediaMode === 'both'
                ? 'grid grid-cols-1 sm:grid-cols-2 gap-4 items-center'
                : 'flex flex-col items-center'
            }`}
          >
            {showImage && (
              <div
                className={`w-full ${
                  mediaMode === 'image' ? 'max-w-md' : ''
                }`}
              >
                {keychainPhoto ? (
                  <div className="aspect-[4/3] max-h-72 rounded-2xl skeuo-well p-1.5 overflow-hidden">
                    <SmartImage
                      src={keychainPhoto}
                      alt={about.keychainTitle || 'Foto Proyek Perdana VECTOR'}
                      className="w-full h-full object-cover rounded-xl"
                    />
                  </div>
                ) : (
                  <div className="aspect-[4/3] max-h-64 rounded-2xl skeuo-well p-6 flex items-center justify-center text-center text-xs font-bold text-[#334155] dark:text-[#cbd5e1]">
                    Belum ada foto Proyek Perdana. Unggah atau tempel URL foto di
                    Edit Halaman Tentang.
                  </div>
                )}
              </div>
            )}

            {showOled && activeOled && (
              <div
                className={`w-full ${
                  mediaMode === 'both' ? '' : 'max-w-sm'
                } oled-housing rounded-2xl p-5 sm:p-6 space-y-4 text-white`}
              >
                <div className="flex items-center justify-between text-[11px] font-serif tracking-wider text-[#93c5fd]">
                  <span>OLED 0.96&quot; SSD1306</span>
                  <span>GND · VCC · SCL · SDA</span>
                </div>

                <div className="oled-glass rounded-xl p-3.5 flex items-center justify-center">
                  <OledPixelDisplay pattern={activeOled.pattern} />
                </div>

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() =>
                      setOledMode((prev) => (prev + 1) % about.oledScreens.length)
                    }
                    className="px-3.5 py-2 rounded-xl text-xs font-extrabold text-white skeuo-btn-coral whitespace-nowrap shrink-0"
                  >
                    <EditableText
                      nestedInInteractive
                      target={{
                        kind: 'pageText',
                        key: 'about.keychainSwitchBtn',
                        label: 'Tombol Ganti Tampilan OLED',
                        fallback: 'Ganti Tampilan',
                      }}
                    />
                  </button>
                  <span className="font-serif text-xs font-bold text-[#fbbf24] tabular-nums whitespace-nowrap shrink-0">
                    {safeOledIdx + 1}/{about.oledScreens.length} ·{' '}
                    {activeOled.label}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  // Default: 'about-programs-widget'
  const gridCols =
    isMobile || block.wPct >= 60 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1';

  return (
    <section
      id={anchorActiveOnThisBranch ? 'programs' : undefined}
      data-about-anchor="programs"
      className={`${containerBase} space-y-7`}
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <EditableText
            as="p"
            target={{
              kind: 'pageText',
              key: 'about.programsKicker',
              label: 'Kicker Program Kerja',
              fallback: 'Jadwal Resmi Periode 2027',
            }}
            className={`font-serif italic text-sm font-bold ${kickerColor}`}
          />
          <EditableText
            as="h2"
            target={{
              kind: 'pageText',
              key: 'about.programsTitle',
              label: 'Judul Program Kerja',
              fallback: 'Program Kerja Tahunan 2027',
            }}
            className={`text-3xl sm:text-4xl font-extrabold tracking-tight ${headingColor}`}
          />
        </div>
        {about.workProgramPdfUrl && (
          <a
            href={about.workProgramPdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              if (isCanvasEditing) e.preventDefault();
            }}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc] skeuo-btn-key whitespace-nowrap shrink-0"
          >
            <FileText
              className="w-4 h-4 text-[#1d4ed8] dark:text-[#60a5fa]"
              aria-hidden="true"
            />
            <EditableText
              nestedInInteractive
              target={{
                kind: 'pageText',
                key: 'about.programsPdfBtn',
                label: 'Tombol PDF Resmi 2027',
                fallback: 'Dokumen PDF Resmi 2027',
              }}
            />
          </a>
        )}
      </div>

      <div className={`grid ${gridCols} gap-6`}>
        {about.workPrograms.map((prog, idx) => {
          const accent = getRetroAccent(idx);
          return (
            <div
              key={`${prog.number}-${idx}`}
              className="skeuo-card rounded-2xl p-6 sm:p-7 space-y-4 flex flex-col justify-between text-[#0b1322] dark:text-[#f8fafc]"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-4 text-xs">
                  <span
                    className={`px-3 py-1 rounded-lg skeuo-well font-serif text-xs font-bold tabular-nums ${accent.textClass}`}
                  >
                    Program {prog.number}
                  </span>
                  <span className="font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
                    {prog.period}
                  </span>
                </div>
                <h3 className="text-xl font-extrabold text-[#0b1322] dark:text-[#f8fafc] leading-snug">
                  {prog.title}
                </h3>
                <div className="space-y-2 text-sm text-[#334155] dark:text-[#cbd5e1] leading-relaxed">
                  <p>
                    <strong className="text-[#0b1322] dark:text-white font-extrabold">
                      Tujuan:{' '}
                    </strong>
                    {prog.objectives}
                  </p>
                  <p>
                    <strong className="text-[#0b1322] dark:text-white font-extrabold">
                      Sasaran:{' '}
                    </strong>
                    {prog.outcomes}
                  </p>
                </div>
              </div>
              <div className="pt-3 border-t border-slate-300/50 dark:border-white/10 text-xs font-bold text-[#334155] dark:text-[#cbd5e1]">
                Pembina &amp; Penanggung Jawab: {prog.mentor}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
