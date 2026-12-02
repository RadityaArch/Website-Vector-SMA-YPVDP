import { ArrowLeft, Pencil } from 'lucide-react';
import type { ProjectItem } from '../types.ts';
import { formatProjectCategory } from '../utils/labels.ts';
import { getYouTubeEmbedUrl } from '../utils/media.ts';
import { SmartImage } from '../components/SmartImage.tsx';

interface ProjectDetailPageProps {
  project: ProjectItem | undefined;
  isEditor: boolean;
  onNavigate: (path: string) => void;
  onOpenEditor: (tab: 'projects') => void;
}

export function ProjectDetailPage({
  project,
  isEditor,
  onNavigate,
  onOpenEditor,
}: ProjectDetailPageProps) {
  if (!project) {
    return (
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-20">
        <div className="clay-card rounded-2xl p-10 text-center space-y-4">
          <h1 className="text-2xl font-bold text-[#111827] dark:text-[#f2efe4]">
            Proyek Tidak Ditemukan
          </h1>
          <p className="text-sm text-[#4b5c78] dark:text-[#9aa8c4]">
            Proyek yang diminta tidak ditemukan atau mungkin telah dihapus.
          </p>
          <a
            href="/projects"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/projects');
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white btn-tactile"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Kembali ke Daftar Proyek
          </a>
        </div>
      </div>
    );
  }

  const embedUrl = project.videoUrl ? getYouTubeEmbedUrl(project.videoUrl) : null;

  return (
    <article className="max-w-[1100px] mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div className="flex items-center justify-between gap-4">
        <a
          href="/projects"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/projects');
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-[#2563eb] dark:text-[#93c5fd] btn-tactile-secondary"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Kembali ke Semua Proyek</span>
        </a>
        {isEditor && (
          <button
            type="button"
            onClick={() => onOpenEditor('projects')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-[#2563eb] dark:text-[#93c5fd] btn-tactile-secondary whitespace-nowrap shrink-0"
          >
            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
            Edit Proyek
          </button>
        )}
      </div>

      {/* Header + Visual Utama */}
      <header className="clay-card rounded-2xl p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <div className="w-16 h-1.5 rounded-full retro-stripe-bar" aria-hidden="true" />
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#566782] dark:text-[#9aa8c4]">
              <span className="font-bold text-[#2563eb] dark:text-[#60a5fa]">
                {formatProjectCategory(project.category)}
              </span>
              <span aria-hidden="true">·</span>
              <span>{project.status}</span>
              <span aria-hidden="true">·</span>
              <span className="font-serif tabular-nums">{project.year}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111827] dark:text-[#f2efe4] leading-tight">
              {project.title}
            </h1>
            <p className="text-base text-[#4b5c78] dark:text-[#9aa8c4] leading-relaxed">
              {project.overview || project.shortDescription}
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl p-2 clay-inset">
              <div className="aspect-[4/3] rounded-xl overflow-hidden bg-white dark:bg-[#0f1422]">
                <SmartImage
                  src={project.thumbnailUrl}
                  alt={project.title}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Rumusan Masalah & Tujuan */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="clay-card rounded-2xl p-6 sm:p-8 space-y-3">
          <h2 className="text-xl font-bold text-[#111827] dark:text-[#f2efe4]">
            Rumusan Masalah
          </h2>
          <p className="text-sm sm:text-base text-[#4b5c78] dark:text-[#9aa8c4] leading-relaxed">
            {project.problemStatement ||
              'Dirancang untuk menyelesaikan tantangan rekayasa praktis melalui perangkat keras modular dan perancangan firmware yang terstruktur.'}
          </p>
        </div>

        <div className="clay-card rounded-2xl p-6 sm:p-8 space-y-3">
          <h2 className="text-xl font-bold text-[#111827] dark:text-[#f2efe4]">
            Tujuan
          </h2>
          {project.objectives.length > 0 ? (
            <ul className="space-y-2.5 text-sm sm:text-base text-[#4b5c78] dark:text-[#9aa8c4]">
              {project.objectives.map((obj, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="font-serif text-sm font-bold text-[#2563eb] dark:text-[#60a5fa] mt-0.5 tabular-nums">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <span className="leading-relaxed">{obj}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#566782] dark:text-[#9aa8c4]">
              Membangun prototipe rekayasa yang terdokumentasi dan teruji.
            </p>
          )}
        </div>
      </section>

      {/* Cara Kerja Proyek */}
      <section className="clay-card rounded-2xl p-6 sm:p-8 space-y-3">
        <h2 className="text-xl font-bold text-[#111827] dark:text-[#f2efe4]">
          Cara Kerja Proyek
        </h2>
        <p className="text-sm sm:text-base text-[#4b5c78] dark:text-[#9aa8c4] leading-relaxed max-w-3xl">
          {project.howItWorks || project.shortDescription}
        </p>
      </section>

      {/* Komponen & Teknologi + Proses Pengembangan */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 space-y-4">
          <h2 className="text-xl font-bold text-[#111827] dark:text-[#f2efe4]">
            Komponen & Teknologi yang Digunakan
          </h2>
          {project.components.length > 0 ? (
            <div className="clay-card rounded-2xl overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#dde3ec] dark:border-[#242e47] bg-[#eef2f8] dark:bg-[#192136] text-xs font-bold text-[#4b5c78] dark:text-[#9aa8c4]">
                    <th className="py-3.5 px-5">Komponen / Teknologi</th>
                    <th className="py-3.5 px-5">Fungsi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dde3ec] dark:divide-[#242e47] text-sm">
                  {project.components.map((comp, idx) => (
                    <tr key={idx}>
                      <td className="py-3.5 px-5 font-semibold text-[#111827] dark:text-[#f2efe4]">
                        {comp.name}
                      </td>
                      <td className="py-3.5 px-5 text-[#4b5c78] dark:text-[#9aa8c4]">
                        {comp.role}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-[#566782] dark:text-[#9aa8c4]">
              Daftar komponen sedang dalam tahap dokumentasi.
            </p>
          )}
        </div>

        <div className="lg:col-span-6 space-y-4">
          <h2 className="text-xl font-bold text-[#111827] dark:text-[#f2efe4]">
            Proses Pengembangan
          </h2>
          {project.developmentProcess.length > 0 ? (
            <div className="clay-card rounded-2xl divide-y divide-[#dde3ec] dark:divide-[#242e47]">
              {project.developmentProcess.map((proc, idx) => (
                <div key={idx} className="p-5 space-y-1">
                  <h3 className="text-sm font-bold text-[#2563eb] dark:text-[#60a5fa]">
                    {proc.step}
                  </h3>
                  <p className="text-sm text-[#4b5c78] dark:text-[#9aa8c4] leading-relaxed">
                    {proc.detail}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#566782] dark:text-[#9aa8c4]">
              Pembuatan prototipe bertahap dan pengujian di meja lab.
            </p>
          )}
        </div>
      </section>

      {/* Galeri & Video */}
      {(project.galleryImages.length > 0 || embedUrl || project.videoUrl) && (
        <section className="space-y-5 pt-4">
          <h2 className="text-xl font-bold text-[#111827] dark:text-[#f2efe4]">
            Media & Galeri Proyek
          </h2>

          {embedUrl && (
            <div className="aspect-video rounded-2xl overflow-hidden clay-card bg-[#0a0d16]">
              <iframe
                src={embedUrl}
                title={`Video ${project.title}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
              />
            </div>
          )}

          {!embedUrl && project.videoUrl && (
            <a
              href={project.videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-[#111827] dark:text-[#f2efe4] btn-tactile-secondary"
            >
              Tonton Video Proyek
            </a>
          )}

          {project.galleryImages.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {project.galleryImages.map((img, idx) => (
                <div
                  key={idx}
                  className="clay-card rounded-2xl p-2.5"
                >
                  <div className="aspect-[4/3] rounded-xl overflow-hidden clay-inset">
                    <SmartImage
                      src={img}
                      alt={`${project.title} galeri ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Hasil & Capaian */}
      <section className="clay-soft rounded-2xl p-6 sm:p-8 space-y-3">
        <div className="w-14 h-1.5 rounded-full retro-stripe-bar" aria-hidden="true" />
        <h2 className="text-xl font-bold text-[#111827] dark:text-[#f2efe4]">
          Hasil & Capaian
        </h2>
        <p className="text-sm sm:text-base text-[#3f506b] dark:text-[#cbd5e6] leading-relaxed max-w-3xl">
          {project.resultsOutcomes ||
            'Berhasil mendemonstrasikan tujuan fungsional utama selama pengujian anggota di laboratorium.'}
        </p>
      </section>
    </article>
  );
}
