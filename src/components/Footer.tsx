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
      <div className="max-w-[1200px] mx-auto clay-card rounded-2xl">
        <div className="px-6 sm:px-10 py-11">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-6 space-y-3">
              <div className="w-16 h-1.5 rounded-full retro-stripe-bar" aria-hidden="true" />
              <div className="text-lg font-extrabold tracking-tight text-[#111827] dark:text-[#f2efe4]">
                {organizationName} · SMA YPVDP
              </div>
              <p className="text-sm text-[#4b5c78] dark:text-[#9aa8c4] max-w-md leading-relaxed">
                {footerDescription}
              </p>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <h2 className="text-xs font-bold text-[#111827] dark:text-[#f2efe4]">
                Navigasi
              </h2>
              <ul className="space-y-2 text-sm text-[#4b5c78] dark:text-[#9aa8c4]">
                <li>
                  <a
                    href="/"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/');
                    }}
                    className="hover:text-[#1d4ed8] dark:hover:text-[#33c7f2] transition-colors"
                  >
                    Beranda
                  </a>
                </li>
                <li>
                  <a
                    href="/projects"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/projects');
                    }}
                    className="hover:text-[#1d4ed8] dark:hover:text-[#33c7f2] transition-colors"
                  >
                    Proyek
                  </a>
                </li>
                <li>
                  <a
                    href="/ideas"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/ideas');
                    }}
                    className="font-bold text-[#be7405] dark:text-[#f5b82e] hover:underline"
                  >
                    Board of Ideas
                  </a>
                </li>
                <li>
                  <a
                    href="/documentation"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/documentation');
                    }}
                    className="hover:text-[#1d4ed8] dark:hover:text-[#33c7f2] transition-colors"
                  >
                    Dokumentasi
                  </a>
                </li>
                <li>
                  <a
                    href="/about"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/about');
                    }}
                    className="hover:text-[#1d4ed8] dark:hover:text-[#33c7f2] transition-colors"
                  >
                    Tentang {organizationName}
                  </a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <h2 className="text-xs font-bold text-[#111827] dark:text-[#f2efe4]">
                Periode 2027
              </h2>
              <p className="text-sm text-[#4b5c78] dark:text-[#9aa8c4]">
                Ketua Ekskul: {chairpersonName}
              </p>
              {workProgramPdfUrl && (
                <a
                  href={workProgramPdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block text-sm font-semibold text-[#1d4ed8] dark:text-[#33c7f2] hover:underline"
                >
                  Dokumen Program Kerja (PDF)
                </a>
              )}
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-[#d8dfe9] dark:border-[#242e47] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#5b6d8a] dark:text-[#8696b5]">
            <span className="font-serif">
              {organizationName} · Vidatra Engineering, Coding, Technology of Robotics
            </span>
            <span>SMA YPVDP · Periode 2027</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
