import { ArrowLeft, Pencil } from 'lucide-react';
import type { ProjectItem } from '../types.ts';
import { formatProjectCategory } from '../utils/labels.ts';
import { getYouTubeEmbedUrl } from '../utils/media.ts';
import { EditableText } from '../components/EditableText.tsx';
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
        <div className="skeuo-card rounded-2xl p-10 text-center space-y-4">
          <h1 className="text-2xl font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
            Proyek Tidak Ditemukan
          </h1>
          <p className="text-sm text-[#334155] dark:text-[#cbd5e1]">
            Proyek yang diminta tidak ditemukan atau mungkin telah dihapus.
          </p>
          <a
            href="/projects"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/projects');
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-extrabold text-white skeuo-btn-primary"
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
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold text-[#1d4ed8] dark:text-[#60a5fa] skeuo-btn-key"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <EditableText
            nestedInInteractive
            target={{
              kind: 'pageText',
              key: 'projectDetail.backBtn',
              label: 'Tombol Kembali Detail Proyek',
              fallback: 'Kembali ke Semua Proyek',
            }}
          />
        </a>
        {isEditor && (
          <button
            type="button"
            onClick={() => onOpenEditor('projects')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold text-[#1d4ed8] dark:text-[#60a5fa] skeuo-btn-key whitespace-nowrap shrink-0"
          >
            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
            Edit Proyek
          </button>
        )}
      </div>

      {/* Header + Visual Utama */}
      <header className="skeuo-card rounded-2xl p-7 sm:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <div className="w-14 h-1.5 rounded-full retro-stripe-bar" aria-hidden="true" />
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#334155] dark:text-[#cbd5e1]">
              <span className="font-extrabold text-[#1d4ed8] dark:text-[#60a5fa]">
                {formatProjectCategory(project.category)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold">{project.status}</span>
              <span aria-hidden="true">·</span>
              <span className="font-serif font-bold tabular-nums">{project.year}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0b1322] dark:text-[#f8fafc] leading-tight">
              {project.title}
            </h1>
            <p className="text-base text-[#334155] dark:text-[#cbd5e1] leading-relaxed">
              {project.overview || project.shortDescription}
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl p-2 skeuo-well">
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
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-7">
        <div className="skeuo-card rounded-2xl p-7 sm:p-8 space-y-3">
          <EditableText
            as="h2"
            target={{
              kind: 'pageText',
              key: 'projectDetail.problemTitle',
              label: 'Judul Rumusan Masalah Detail Proyek',
              fallback: 'Rumusan Masalah',
            }}
            className="text-xl font-extrabold text-[#0b1322] dark:text-[#f8fafc] block"
          />
          <p className="text-sm sm:text-base text-[#334155] dark:text-[#cbd5e1] leading-relaxed">
            {project.problemStatement ||
              'Dirancang untuk menyelesaikan tantangan rekayasa praktis melalui perangkat keras modular dan perancangan firmware yang terstruktur.'}
          </p>
        </div>

        <div className="skeuo-card rounded-2xl p-7 sm:p-8 space-y-3.5">
          <EditableText
            as="h2"
            target={{
              kind: 'pageText',
              key: 'projectDetail.objectivesTitle',
              label: 'Judul Tujuan Detail Proyek',
              fallback: 'Tujuan',
            }}
            className="text-xl font-extrabold text-[#0b1322] dark:text-[#f8fafc] block"
          />
          {project.objectives.length > 0 ? (
            <ul className="space-y-3 text-sm sm:text-base text-[#334155] dark:text-[#cbd5e1]">
              {project.objectives.map((obj, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="w-7 h-7 rounded-lg skeuo-well flex items-center justify-center font-serif text-xs font-bold text-[#1d4ed8] dark:text-[#60a5fa] shrink-0 tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="leading-relaxed pt-0.5">{obj}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#334155] dark:text-[#cbd5e1]">
              Membangun prototipe rekayasa yang terdokumentasi dan teruji.
            </p>
          )}
        </div>
      </section>

      {/* Cara Kerja Proyek */}
      <section className="skeuo-card rounded-2xl p-7 sm:p-8 space-y-3">
        <EditableText
          as="h2"
          target={{
            kind: 'pageText',
            key: 'projectDetail.howItWorksTitle',
            label: 'Judul Cara Kerja Detail Proyek',
            fallback: 'Cara Kerja Proyek',
          }}
          className="text-xl font-extrabold text-[#0b1322] dark:text-[#f8fafc] block"
        />
        <p className="text-sm sm:text-base text-[#334155] dark:text-[#cbd5e1] leading-relaxed max-w-3xl">
          {project.howItWorks || project.shortDescription}
        </p>
      </section>

      {/* Komponen & Teknologi + Proses Pengembangan */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-7">
        <div className="lg:col-span-6 space-y-4">
          <EditableText
            as="h2"
            target={{
              kind: 'pageText',
              key: 'projectDetail.componentsTitle',
              label: 'Judul Komponen Detail Proyek',
              fallback: 'Komponen & Teknologi',
            }}
            className="text-xl font-extrabold text-[#0b1322] dark:text-[#f8fafc] block"
          />
          {project.components.length > 0 ? (
            <div className="skeuo-card rounded-2xl overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-300/60 dark:border-white/10 bg-[#dce3ee]/60 dark:bg-[#131927] text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc]">
                    <th className="py-3.5 px-5">
                      <EditableText
                        target={{
                          kind: 'pageText',
                          key: 'projectDetail.colComponent',
                          label: 'Header Kolom Komponen',
                          fallback: 'Komponen',
                        }}
                      />
                    </th>
                    <th className="py-3.5 px-5">
                      <EditableText
                        target={{
                          kind: 'pageText',
                          key: 'projectDetail.colRole',
                          label: 'Header Kolom Fungsi',
                          fallback: 'Fungsi',
                        }}
                      />
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300/50 dark:divide-white/10 text-sm">
                  {project.components.map((comp, idx) => (
                    <tr key={idx}>
                      <td className="py-3.5 px-5 font-bold text-[#0b1322] dark:text-[#f8fafc]">
                        {comp.name}
                      </td>
                      <td className="py-3.5 px-5 text-[#334155] dark:text-[#cbd5e1]">
                        {comp.role}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-[#334155] dark:text-[#cbd5e1]">
              Daftar komponen sedang dalam tahap dokumentasi.
            </p>
          )}
        </div>

        <div className="lg:col-span-6 space-y-4">
          <EditableText
            as="h2"
            target={{
              kind: 'pageText',
              key: 'projectDetail.processTitle',
              label: 'Judul Proses Pengembangan Detail Proyek',
              fallback: 'Proses Pengembangan',
            }}
            className="text-xl font-extrabold text-[#0b1322] dark:text-[#f8fafc] block"
          />
          {project.developmentProcess.length > 0 ? (
            <div className="skeuo-card rounded-2xl divide-y divide-slate-300/50 dark:divide-white/10">
              {project.developmentProcess.map((proc, idx) => (
                <div key={idx} className="p-5 space-y-1">
                  <h3 className="text-sm font-extrabold text-[#1d4ed8] dark:text-[#60a5fa]">
                    {proc.step}
                  </h3>
                  <p className="text-sm text-[#334155] dark:text-[#cbd5e1] leading-relaxed">
                    {proc.detail}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#334155] dark:text-[#cbd5e1]">
              Pembuatan prototipe bertahap dan pengujian di meja lab.
            </p>
          )}
        </div>
      </section>

      {/* Galeri & Video */}
      {(project.galleryImages.length > 0 || embedUrl || project.videoUrl) && (
        <section className="space-y-5 pt-4">
          <EditableText
            as="h2"
            target={{
              kind: 'pageText',
              key: 'projectDetail.galleryTitle',
              label: 'Judul Media & Galeri Detail Proyek',
              fallback: 'Media & Galeri Proyek',
            }}
            className="text-xl font-extrabold text-[#0b1322] dark:text-[#f8fafc] block"
          />

          {embedUrl && (
            <div className="aspect-video rounded-2xl overflow-hidden skeuo-card bg-[#0a0d16]">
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
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-extrabold text-[#0b1322] dark:text-[#f8fafc] skeuo-btn-key"
            >
              Tonton Video Proyek
            </a>
          )}

          {project.galleryImages.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-7">
              {project.galleryImages.map((img, idx) => (
                <div key={idx} className="skeuo-card rounded-2xl p-3">
                  <div className="aspect-[4/3] rounded-xl overflow-hidden skeuo-well p-1.5">
                    <div className="w-full h-full rounded-lg overflow-hidden">
                      <SmartImage
                        src={img}
                        alt={`${project.title} galeri ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Hasil & Capaian */}
      <section className="skeuo-soft rounded-2xl p-7 sm:p-9 space-y-3">
        <div className="w-14 h-1.5 rounded-full retro-stripe-bar" aria-hidden="true" />
        <EditableText
          as="h2"
          target={{
            kind: 'pageText',
            key: 'projectDetail.resultsTitle',
            label: 'Judul Hasil & Capaian Detail Proyek',
            fallback: 'Hasil & Capaian',
          }}
          className="text-xl font-extrabold text-[#0b1322] dark:text-[#f8fafc] block"
        />
        <p className="text-sm sm:text-base text-[#334155] dark:text-[#cbd5e1] leading-relaxed max-w-3xl">
          {project.resultsOutcomes ||
            'Berhasil mendemonstrasikan tujuan fungsional utama selama pengujian anggota di laboratorium.'}
        </p>
      </section>
    </article>
  );
}
