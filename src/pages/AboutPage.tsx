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

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-16 sm:space-y-20">
      {/* Navigasi Bagian Halaman */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label="Bagian halaman Tentang"
          className="flex items-center gap-1.5 p-1.5 rounded-xl clay-inset overflow-x-auto max-w-full"
        >
          {[
            { href: '#intro', label: '01. Pengenalan' },
            { href: '#possibilities', label: '02. Peluang Proyek' },
            { href: '#roadmap', label: '03. Peta Jalan Belajar' },
            { href: '#keychain', label: '04. Proyek Perdana' },
            { href: '#programs', label: '05. Program Kerja 2027' },
          ].map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="px-3.5 py-2 rounded-lg text-xs font-bold text-[#3f506b] dark:text-[#9aa8c4] hover:text-[#111827] dark:hover:text-[#f2efe4] hover:bg-white/80 dark:hover:bg-[#1e273d] whitespace-nowrap shrink-0 transition-colors"
            >
              {link.label}
            </a>
          ))}
        </nav>
        {isEditor && (
          <button
            type="button"
            onClick={() => onOpenEditor('about')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-[#2563eb] dark:text-[#93c5fd] btn-tactile-secondary whitespace-nowrap shrink-0"
          >
            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
            Edit Halaman Tentang
          </button>
        )}
      </div>

      {/* A. Pengenalan Organisasi */}
      <section
        id="intro"
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        <div className="lg:col-span-7 space-y-4">
          <div className="w-16 h-1.5 rounded-full retro-stripe-bar" aria-hidden="true" />
          <p className="font-serif italic text-sm font-bold text-[#2563eb] dark:text-[#60a5fa]">
            Profil Organisasi SMA YPVDP
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111827] dark:text-[#f2efe4] leading-tight">
            {about.introTitle}
          </h1>
          <p className="text-base text-[#4b5c78] dark:text-[#9aa8c4] leading-relaxed">
            {about.introParagraph1}
          </p>
          {about.introParagraph2 && (
            <p className="text-sm sm:text-base text-[#4b5c78] dark:text-[#9aa8c4] leading-relaxed">
              {about.introParagraph2}
            </p>
          )}
        </div>

        <div className="lg:col-span-5 clay-card rounded-2xl p-6 sm:p-7 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-extrabold text-[#111827] dark:text-[#f2efe4]">
              {about.charterPeriodLabel}
            </h2>
            <span className="w-12 h-1.5 rounded-full retro-stripe-bar shrink-0" aria-hidden="true" />
          </div>
          <dl className="divide-y divide-[#dde3ec] dark:divide-[#242e47] text-sm">
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#566782] dark:text-[#9aa8c4]">Ekstrakurikuler</dt>
              <dd className="font-bold text-[#111827] dark:text-[#f2efe4] text-right">
                {about.organizationName}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#566782] dark:text-[#9aa8c4]">Ketua Ekskul</dt>
              <dd className="font-bold text-[#111827] dark:text-[#f2efe4] text-right">
                {about.chairpersonName}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#566782] dark:text-[#9aa8c4]">Fokus Utama</dt>
              <dd className="font-bold text-[#111827] dark:text-[#f2efe4] text-right">
                {about.coreFocus}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#566782] dark:text-[#9aa8c4]">Platform Utama</dt>
              <dd className="font-bold text-[#111827] dark:text-[#f2efe4] text-right">
                {about.primaryPlatform}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* B. Peluang Proyek */}
      {about.possibilities.length > 0 && activePossibility && (
        <section id="possibilities" className="space-y-6">
          <div className="space-y-2 max-w-2xl">
            <p className="font-serif italic text-sm font-bold text-[#2563eb] dark:text-[#60a5fa]">
              Bidang Rekayasa Terapan
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-[#f2efe4]">
              Peluang & Contoh Proyek
            </h2>
            <p className="text-sm sm:text-base text-[#4b5c78] dark:text-[#9aa8c4] leading-relaxed">
              Jelajahi berbagai inovasi teknologi yang dirancang dan dirakit oleh
              anggota VECTOR di bidang robotika maupun penginderaan cerdas.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-5 space-y-3">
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
                        ? 'btn-tactile text-white'
                        : 'clay-card clay-card-interactive text-[#111827] dark:text-[#f2efe4]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="w-5 h-1.5 rounded-full shrink-0"
                        style={{
                          backgroundColor: active ? '#f5a623' : accent.barColor,
                        }}
                      />
                      <span className="text-sm font-bold">{item.title}</span>
                    </div>
                    <div
                      className={`text-xs mt-1.5 pl-7 ${
                        active
                          ? 'text-[#dbeafe]'
                          : 'text-[#566782] dark:text-[#9aa8c4]'
                      }`}
                    >
                      {item.focus}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7 clay-card rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <div className="w-14 h-1.5 rounded-full retro-stripe-bar" aria-hidden="true" />
                <div className="font-serif italic text-sm font-bold text-[#2563eb] dark:text-[#60a5fa]">
                  {activePossibility.focus}
                </div>
                <h3 className="text-2xl font-bold text-[#111827] dark:text-[#f2efe4]">
                  {activePossibility.title}
                </h3>
                <p className="text-sm sm:text-base text-[#4b5c78] dark:text-[#9aa8c4] leading-relaxed">
                  {activePossibility.summary}
                </p>
              </div>
              <div className="border-t border-[#dde3ec] dark:border-[#242e47] pt-4 space-y-1">
                <div className="text-xs font-bold text-[#4b5c78] dark:text-[#9aa8c4]">
                  Perangkat Keras Utama
                </div>
                <div className="font-serif text-sm font-semibold text-[#111827] dark:text-[#f2efe4]">
                  {activePossibility.hardware}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* C. Peta Jalan Belajar */}
      {about.roadmapStages.length > 0 && activeStage && (
        <section id="roadmap" className="space-y-6">
          <div className="space-y-2 max-w-2xl">
            <p className="font-serif italic text-sm font-bold text-[#2563eb] dark:text-[#60a5fa]">
              Perkembangan Kompetensi Terstruktur
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-[#f2efe4]">
              Peta Jalan Belajar
            </h2>
            <p className="text-sm sm:text-base text-[#4b5c78] dark:text-[#9aa8c4] leading-relaxed">
              Setiap anggota menempuh tahapan pembelajaran terstruktur, dari
              dasar elektronika hingga pengembangan dan peluncuran produk
              teknologi. Pilih tahap untuk melihat materinya.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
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
                      ? 'btn-tactile text-white'
                      : 'clay-card clay-card-interactive text-[#111827] dark:text-[#f2efe4]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="inline-block w-6 h-1.5 rounded-full mb-2"
                    style={{
                      backgroundColor: active ? '#f5a623' : accent.barColor,
                    }}
                  />
                  <div
                    className={`font-serif text-xs font-bold tabular-nums ${
                      active ? 'text-[#f2efe4]' : accent.textClass
                    }`}
                  >
                    Tahap {stage.stage}
                  </div>
                  <div className="text-xs sm:text-sm font-bold mt-1 leading-snug">
                    {stage.title}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="clay-card rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 space-y-2">
              <div
                className={`font-serif text-sm font-bold ${
                  getRetroAccent(safeStageIdx).textClass
                }`}
              >
                Tahap {activeStage.stage} · {activeStage.duration}
              </div>
              <h3 className="text-2xl font-bold text-[#111827] dark:text-[#f2efe4]">
                {activeStage.title}
              </h3>
              <p className="text-sm sm:text-base text-[#4b5c78] dark:text-[#9aa8c4] leading-relaxed">
                {activeStage.summary}
              </p>
            </div>
            <div className="lg:col-span-7 space-y-2.5">
              <div className="text-xs font-bold text-[#111827] dark:text-[#f2efe4]">
                Capaian Pembelajaran Utama
              </div>
              <ul className="divide-y divide-[#dde3ec] dark:divide-[#242e47] border-t border-[#dde3ec] dark:border-[#242e47]">
                {activeStage.topics.map((topic, idx) => (
                  <li
                    key={idx}
                    className="py-3 text-sm text-[#111827] dark:text-[#f2efe4] flex items-start gap-3"
                  >
                    <span className="font-serif text-xs font-bold text-[#2563eb] dark:text-[#60a5fa] mt-0.5 tabular-nums">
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

      {/* D. Proyek Pertama: Gantungan Kunci OLED 0,96" (Tampilan Piksel Non-Teks) */}
      <section
        id="keychain"
        className="clay-card rounded-2xl p-6 sm:p-9 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
      >
        <div className="lg:col-span-6 space-y-4">
          <div className="w-16 h-1.5 rounded-full retro-stripe-bar" aria-hidden="true" />
          <p className="font-serif italic text-sm font-bold text-[#2563eb] dark:text-[#60a5fa]">
            Proyek Pengenalan Pertama
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-[#f2efe4]">
            {about.keychainTitle}
          </h2>
          <p className="text-sm sm:text-base text-[#4b5c78] dark:text-[#9aa8c4] leading-relaxed">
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
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-bold text-white btn-tactile"
              >
                <span>Baca Spesifikasi Lengkap</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          )}
        </div>

        {/* Simulasi Interaktif Layar OLED 0,96" dalam Housing Claymorphic */}
        {about.oledScreens.length > 0 && activeOled && (
          <div className="lg:col-span-6 flex flex-col items-center">
            <div className="w-full max-w-sm oled-housing rounded-2xl p-5 sm:p-6 space-y-5 text-white">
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
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-[#111827] bg-[#f2efe4] hover:bg-white transition-all shadow-[0_4px_10px_rgba(0,0,0,0.35),inset_0_2px_4px_rgba(255,255,255,0.9)] active:translate-y-px whitespace-nowrap shrink-0"
                >
                  Ganti Tampilan
                </button>
                <span className="font-serif text-xs text-[#f5b82e] tabular-nums whitespace-nowrap shrink-0">
                  {safeOledIdx + 1}/{about.oledScreens.length} · {activeOled.label}
                </span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* E. Program Kerja Tahunan 2027 */}
      <section id="programs" className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="font-serif italic text-sm font-bold text-[#2563eb] dark:text-[#60a5fa]">
              Jadwal Resmi Periode 2027
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-[#f2efe4]">
              Program Kerja Tahunan 2027
            </h2>
            <p className="text-sm sm:text-base text-[#4b5c78] dark:text-[#9aa8c4] leading-relaxed">
              Program kerja resmi yang membimbing pelatihan teknis anggota,
              proyek inovasi kelompok, media sosial edukatif, serta web
              portofolio pribadi setiap anggota.
            </p>
          </div>
          {about.workProgramPdfUrl && (
            <a
              href={about.workProgramPdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-bold text-[#111827] dark:text-[#f2efe4] btn-tactile-secondary whitespace-nowrap shrink-0"
            >
              <FileText
                className="w-4 h-4 text-[#2563eb] dark:text-[#60a5fa]"
                aria-hidden="true"
              />
              <span>Dokumen PDF Resmi 2027</span>
            </a>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {about.workPrograms.map((prog, idx) => {
            const accent = getRetroAccent(idx);
            return (
              <div
                key={`${prog.number}-${idx}`}
                className="clay-card rounded-2xl p-6 sm:p-7 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-4 text-xs">
                    <div className="flex items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="w-6 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: accent.barColor }}
                      />
                      <span
                        className={`font-serif text-sm font-bold tabular-nums ${accent.textClass}`}
                      >
                        Program {prog.number}
                      </span>
                    </div>
                    <span className="font-bold text-[#111827] dark:text-[#f2efe4]">
                      {prog.period}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-[#111827] dark:text-[#f2efe4] leading-snug">
                    {prog.title}
                  </h3>
                  <div className="space-y-2 text-sm text-[#4b5c78] dark:text-[#9aa8c4] leading-relaxed">
                    <p>
                      <strong className="text-[#111827] dark:text-[#f2efe4] font-bold">
                        Tujuan:{' '}
                      </strong>
                      {prog.objectives}
                    </p>
                    <p>
                      <strong className="text-[#111827] dark:text-[#f2efe4] font-bold">
                        Sasaran:{' '}
                      </strong>
                      {prog.outcomes}
                    </p>
                  </div>
                </div>
                <div className="pt-3 border-t border-[#dde3ec] dark:border-[#242e47] text-xs text-[#566782] dark:text-[#9aa8c4]">
                  Pembina & Penanggung Jawab: {prog.mentor}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
