import { EditableText } from './EditableText.tsx';

interface FooterProps {
  onNavigate: (path: string) => void;
  organizationName?: string;
  chairpersonName?: string;
  footerDescription?: string;
  workProgramPdfUrl?: string;
}

export function Footer({
  onNavigate,
  organizationName = 'VECTOR',
  chairpersonName = 'Radithya Archietilla',
  footerDescription = 'Vidatra Engineering, Coding, Technology of Robotics. Organisasi ekstrakurikuler siswa SMA YPVDP yang mengembangkan keterampilan praktis di bidang elektronika, pemrograman tertanam, inovasi IoT, dan robotika.',
  workProgramPdfUrl = '/assets/aistudio/PROGRAM_KERJA_EKSTRAKURIKULER_VECTOR_PERIODE_2027_3091cc05.pdf',
}: FooterProps) {
  return (
    <footer className="mt-20 px-4 sm:px-6 pb-8">
      <div className="max-w-[1200px] mx-auto skeuo-card rounded-2xl">
        <div className="px-6 sm:px-10 py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
            <div className="md:col-span-6 space-y-3.5">
              <div className="w-14 h-1.5 rounded-full retro-stripe-bar" aria-hidden="true" />
              <div className="text-xl font-extrabold tracking-tight text-[#0b1322] dark:text-[#f8fafc]">
                <EditableText
                  target={{
                    kind: 'about',
                    field: 'organizationName',
                    label: 'Nama Organisasi',
                  }}
                  fallback={organizationName}
                />{' '}
                ·{' '}
                <EditableText
                  target={{
                    kind: 'pageText',
                    key: 'home.heroSubTitle',
                    label: 'Label Sekolah',
                    fallback: 'SMA YPVDP',
                  }}
                />
              </div>
              <EditableText
                as="p"
                target={{
                  kind: 'about',
                  field: 'footerDescription',
                  label: 'Deskripsi Organisasi di Footer',
                  multiline: true,
                }}
                fallback={footerDescription}
                className="text-sm text-[#334155] dark:text-[#cbd5e1] max-w-md leading-relaxed block"
              />
            </div>

            <div className="md:col-span-3 space-y-3">
              <h2 className="text-xs font-extrabold tracking-wide text-[#0b1322] dark:text-[#f8fafc]">
                <EditableText
                  target={{
                    kind: 'pageText',
                    key: 'footer.navTitle',
                    label: 'Judul Kolom Navigasi Footer',
                    fallback: 'Navigasi',
                  }}
                />
              </h2>
              <ul className="space-y-2.5 text-sm font-medium text-[#334155] dark:text-[#cbd5e1]">
                <li>
                  <a
                    href="/"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/');
                    }}
                    className="hover:text-[#1d4ed8] dark:hover:text-[#60a5fa] transition-colors"
                  >
                    <EditableText
                      nestedInInteractive
                      target={{
                        kind: 'pageText',
                        key: 'nav.home',
                        label: 'Tautan Beranda',
                        fallback: 'Beranda',
                      }}
                    />
                  </a>
                </li>
                <li>
                  <a
                    href="/projects"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/projects');
                    }}
                    className="hover:text-[#1d4ed8] dark:hover:text-[#60a5fa] transition-colors"
                  >
                    <EditableText
                      nestedInInteractive
                      target={{
                        kind: 'pageText',
                        key: 'nav.projects',
                        label: 'Tautan Proyek',
                        fallback: 'Proyek',
                      }}
                    />
                  </a>
                </li>
                <li>
                  <a
                    href="/ideas"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/ideas');
                    }}
                    className="font-bold text-[#cb3110] dark:text-[#fb923c] hover:underline"
                  >
                    <EditableText
                      nestedInInteractive
                      target={{
                        kind: 'pageText',
                        key: 'nav.ideas',
                        label: 'Tautan Board of Ideas',
                        fallback: 'Board of Ideas',
                      }}
                    />
                  </a>
                </li>
                <li>
                  <a
                    href="/documentation"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/documentation');
                    }}
                    className="hover:text-[#1d4ed8] dark:hover:text-[#60a5fa] transition-colors"
                  >
                    <EditableText
                      nestedInInteractive
                      target={{
                        kind: 'pageText',
                        key: 'nav.documentation',
                        label: 'Tautan Dokumentasi',
                        fallback: 'Dokumentasi',
                      }}
                    />
                  </a>
                </li>
                <li>
                  <a
                    href="/about"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/about');
                    }}
                    className="hover:text-[#1d4ed8] dark:hover:text-[#60a5fa] transition-colors"
                  >
                    <EditableText
                      nestedInInteractive
                      target={{
                        kind: 'pageText',
                        key: 'nav.about',
                        label: 'Tautan Tentang',
                        fallback: 'Tentang',
                      }}
                    />{' '}
                    {organizationName}
                  </a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-3">
              <h2 className="text-xs font-extrabold tracking-wide text-[#0b1322] dark:text-[#f8fafc]">
                <EditableText
                  target={{
                    kind: 'pageText',
                    key: 'footer.periodTitle',
                    label: 'Judul Kolom Periode Footer',
                    fallback: 'Periode 2027',
                  }}
                />
              </h2>
              <p className="text-sm font-medium text-[#334155] dark:text-[#cbd5e1]">
                <EditableText
                  target={{
                    kind: 'pageText',
                    key: 'footer.chairLabel',
                    label: 'Label Ketua Ekskul Footer',
                    fallback: 'Ketua Ekskul:',
                  }}
                />{' '}
                <EditableText
                  as="span"
                  target={{
                    kind: 'about',
                    field: 'chairpersonName',
                    label: 'Nama Ketua Ekskul',
                  }}
                  fallback={chairpersonName}
                  className="font-bold text-[#0b1322] dark:text-white"
                />
              </p>
              {workProgramPdfUrl && (
                <a
                  href={workProgramPdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center px-3.5 py-2 rounded-xl text-xs font-bold text-[#1d4ed8] dark:text-[#60a5fa] skeuo-btn-key"
                >
                  <EditableText
                    nestedInInteractive
                    target={{
                      kind: 'pageText',
                      key: 'footer.pdfBtn',
                      label: 'Tombol PDF Footer',
                      fallback: 'Dokumen Program Kerja (PDF)',
                    }}
                  />
                </a>
              )}
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-slate-300/60 dark:border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs font-medium text-[#334155] dark:text-[#cbd5e1]">
            <span className="font-serif">
              {organizationName} · Vidatra Engineering, Coding, Technology of Robotics
            </span>
            <EditableText
              target={{
                kind: 'pageText',
                key: 'footer.bottomRight',
                label: 'Teks Bawah Kanan Footer',
                fallback: 'SMA YPVDP · Periode 2027',
              }}
            />
          </div>
        </div>
      </div>
    </footer>
  );
}
