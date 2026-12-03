import { useState } from 'react';
import { ArrowRight, FileText, Pencil } from 'lucide-react';
import type { AboutConfig } from '../types.ts';
import { getRetroAccent } from '../utils/theme.ts';
import { OledPixelDisplay } from '../components/OledPixelDisplay.tsx';

interface AboutPageProps {
  about: AboutConfig;
  isEditor: boolean;
  onNavigate: (path: string) => void;
  onOpenEditor: (tab: 'about') => void;
}

export function AboutPage({
  about,
  isEditor,
  onNavigate,
  onOpenEditor,
}: AboutPageProps) {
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

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-16 sm:space-y-20">
      {/* Navigasi Bagian Halaman dalam Recessed Track */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label="Bagian halaman Tentang"
          className="flex items-center gap-1.5 p-1.5 rounded-xl skeuo-well overflow-x-auto max-w-full"
        >
          {[
            { href: '#intro', label: '01. Pengenalan' },
            { href: '#possibilities', label: '02. Peluang Proyek' },
            { href: '#roadmap', label: '03. Peta Jalan' },
            { href: '#keychain', label: '04. Proyek Perdana' },
            { href: '#programs', label: '05. Program Kerja 2027' },
          ].map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="px-3.5 py-2 rounded-lg text-xs font-extrabold text-[#334155] dark:text-[#cbd5e1] hover:text-[#0b1322] dark:hover:text-white hover:bg-white/75 dark:hover:bg-[#1f293d] whitespace-nowrap shrink-0 transition-colors"
            >
              {link.label}
            </a>
          ))}
        </nav>
        {isEditor && (
          <button
            type="button"
            onClick={() => onOpenEditor('about')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold text-[#1d4ed8] dark:text-[#60a5fa] skeuo-btn-key whitespace-nowrap shrink-0"
          >
            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
            Edit Halaman Tentang
          </button>
        )}
      </div>

      {/* A. Pengenalan Organisasi + Plakat Spesifikasi */}
      <section
        id="intro"
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start scroll-mt-24"
      >
        <div className="lg:col-span-7 space-y-4">
          <div className="w-14 h-1.5 rounded-full retro-stripe-bar" aria-hidden="true" />
          <p className="font-serif italic text-sm font-bold text-[#1d4ed8] dark:text-[#60a5fa]">
            Profil Organisasi SMA YPVDP
          </p>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0b1322] dark:text-[#f8fafc] leading-tight">
            {about.introTitle}
          </h1>
          <p className="text-base text-[#334155] dark:text-[#cbd5e1] leading-relaxed">
            {about.introParagraph1}
          </p>
          {about.introParagraph2 && (
            <p className="text-sm sm:text-base text-[#334155] dark:text-[#cbd5e1] leading-relaxed">
              {about.introParagraph2}
            </p>
          )}
        </div>

        <div className="lg:col-span-5 skeuo-card rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
              {about.charterPeriodLabel}
            </h2>
            <span className="w-10 h-1.5 rounded-full retro-stripe-bar shrink-0" aria-hidden="true" />
          </div>
          <dl className="space-y-2.5 text-sm">
            {[
              { label: 'Ekstrakurikuler', value: about.organizationName },
              { label: 'Ketua Ekskul', value: about.chairpersonName },
              { label: 'Fokus Utama', value: about.coreFocus },
              { label: 'Platform Utama', value: about.primaryPlatform },
            ].map((row) => (
              <div
                key={row.label}
                className="px-4 py-3 rounded-xl skeuo-well flex justify-between gap-4"
              >
                <dt className="text-[#334155] dark:text-[#cbd5e1] font-medium whitespace-nowrap shrink-0">
                  {row.label}
                </dt>
                <dd className="font-extrabold text-[#0b1322] dark:text-[#f8fafc] text-right">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* B. Peluang Proyek */}
      {about.possibilities.length > 0 && activePossibility && (
        <section id="possibilities" className="space-y-7 scroll-mt-24">
          <div className="space-y-2 max-w-2xl">
            <p className="font-serif italic text-sm font-bold text-[#1d4ed8] dark:text-[#60a5fa]">
              Bidang Rekayasa Terapan
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0b1322] dark:text-[#f8fafc]">
              Peluang &amp; Contoh Proyek
            </h2>
            <p className="text-base text-[#334155] dark:text-[#cbd5e1] leading-relaxed">
              Pilih bidang di sebelah kiri untuk meninjau inovasi dan perangkat
              keras utamanya.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
            <div className="lg:col-span-5 space-y-3">
              {about.possibilities.map((item, idx) => {
                const active = item.id === activePossibility.id;
                const accent = getRetroAccent(idx);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedPossibility(item.id)}
                    className={`w-full text-left p-4.5 rounded-xl transition-all ${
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

            <div className="lg:col-span-7 skeuo-card rounded-2xl p-7 sm:p-9 flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <div className="w-12 h-1.5 rounded-full retro-stripe-bar" aria-hidden="true" />
                <div className="font-serif italic text-sm font-bold text-[#1d4ed8] dark:text-[#60a5fa]">
                  {activePossibility.focus}
                </div>
                <h3 className="text-2xl sm:text-3xl font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
                  {activePossibility.title}
                </h3>
                <p className="text-base text-[#334155] dark:text-[#cbd5e1] leading-relaxed">
                  {activePossibility.summary}
                </p>
              </div>
              <div className="px-4 py-3.5 rounded-xl skeuo-well space-y-1">
                <div className="text-xs font-extrabold text-[#334155] dark:text-[#cbd5e1]">
                  Perangkat Keras Utama
                </div>
                <div className="font-serif text-sm font-bold text-[#0b1322] dark:text-[#f8fafc]">
                  {activePossibility.hardware}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* C. Peta Jalan Belajar */}
      {about.roadmapStages.length > 0 && activeStage && (
        <section id="roadmap" className="space-y-7 scroll-mt-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="font-serif italic text-sm font-bold text-[#1d4ed8] dark:text-[#60a5fa]">
                Perkembangan Kompetensi Terstruktur
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0b1322] dark:text-[#f8fafc]">
                Peta Jalan Belajar
              </h2>
            </div>
            <div className="w-full sm:w-56 space-y-1.5">
              <div className="flex justify-between text-xs font-extrabold text-[#334155] dark:text-[#cbd5e1] tabular-nums">
                <span>Tahap Terpilih</span>
                <span>
                  {safeStageIdx + 1}/{about.roadmapStages.length}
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

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
            {about.roadmapStages.map((stage, idx) => {
              const active = safeStageIdx === idx;
              const accent = getRetroAccent(idx);
              return (
                <button
                  key={`${stage.stage}-${idx}`}
                  type="button"
                  onClick={() => setSelectedStage(idx)}
                  className={`p-4.5 rounded-xl text-left transition-all ${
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

          <div className="skeuo-card rounded-2xl p-7 sm:p-9 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-2.5">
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
            <div className="lg:col-span-7 space-y-3">
              <div className="text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
                Capaian Pembelajaran Utama
              </div>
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
          </div>
        </section>
      )}

      {/* D. Proyek Pertama: Gantungan Kunci OLED 0,96" */}
      <section
        id="keychain"
        className="skeuo-card rounded-2xl p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center scroll-mt-24"
      >
        <div className="lg:col-span-6 space-y-4">
          <div className="w-14 h-1.5 rounded-full retro-stripe-bar" aria-hidden="true" />
          <p className="font-serif italic text-sm font-bold text-[#1d4ed8] dark:text-[#60a5fa]">
            Proyek Pengenalan Pertama
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0b1322] dark:text-[#f8fafc]">
            {about.keychainTitle}
          </h2>
          <p className="text-sm sm:text-base text-[#334155] dark:text-[#cbd5e1] leading-relaxed">
            {about.keychainDescription}
          </p>
          {about.keychainProjectSlug && (
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href={`/projects/${about.keychainProjectSlug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/projects/${about.keychainProjectSlug}`);
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-extrabold text-white skeuo-btn-primary"
              >
                <span>Baca Spesifikasi Lengkap</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          )}
        </div>

        {/* Simulasi Interaktif Layar OLED 0,96" dalam Housing Skeuomorphic */}
        {about.oledScreens.length > 0 && activeOled && (
          <div className="lg:col-span-6 flex flex-col items-center">
            <div className="w-full max-w-sm oled-housing rounded-2xl p-6 space-y-5 text-white">
              <div className="flex items-center justify-between text-[11px] font-serif tracking-wider text-[#93c5fd]">
                <span>OLED 0.96&quot; SSD1306</span>
                <span>GND · VCC · SCL · SDA</span>
              </div>

              <div className="oled-glass rounded-xl p-4 flex items-center justify-center">
                <OledPixelDisplay pattern={activeOled.pattern} />
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    setOledMode((prev) => (prev + 1) % about.oledScreens.length)
                  }
                  className="px-4 py-2.5 rounded-xl text-xs font-extrabold text-white skeuo-btn-coral whitespace-nowrap shrink-0"
                >
                  Ganti Tampilan
                </button>
                <span className="font-serif text-xs font-bold text-[#fbbf24] tabular-nums whitespace-nowrap shrink-0">
                  {safeOledIdx + 1}/{about.oledScreens.length} · {activeOled.label}
                </span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* E. Program Kerja Tahunan 2027 */}
      <section id="programs" className="space-y-8 scroll-mt-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="font-serif italic text-sm font-bold text-[#1d4ed8] dark:text-[#60a5fa]">
              Jadwal Resmi Periode 2027
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0b1322] dark:text-[#f8fafc]">
              Program Kerja Tahunan 2027
            </h2>
          </div>
          {about.workProgramPdfUrl && (
            <a
              href={about.workProgramPdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc] skeuo-btn-key whitespace-nowrap shrink-0"
            >
              <FileText
                className="w-4 h-4 text-[#1d4ed8] dark:text-[#60a5fa]"
                aria-hidden="true"
              />
              <span>Dokumen PDF Resmi 2027</span>
            </a>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
          {about.workPrograms.map((prog, idx) => {
            const accent = getRetroAccent(idx);
            return (
              <div
                key={`${prog.number}-${idx}`}
                className="skeuo-card rounded-2xl p-6 sm:p-8 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3.5">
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
                  <div className="space-y-2.5 text-sm text-[#334155] dark:text-[#cbd5e1] leading-relaxed">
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
    </div>
  );
}
