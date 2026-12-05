interface VectorLoadingScreenProps {
  exiting?: boolean;
  label?: string;
}

const PIXEL_BAR_DELAYS = [
  '0ms',
  '120ms',
  '240ms',
  '360ms',
  '480ms',
  '360ms',
  '240ms',
  '120ms',
];

export function VectorLoadingScreen({
  exiting = false,
  label = 'Menyiapkan tampilan terbaru...',
}: VectorLoadingScreenProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Memuat VECTOR: ${label}`}
      data-testid="vector-loading-screen"
      data-state={exiting ? 'exiting' : 'loading'}
      className={`fixed inset-0 z-50 flex items-center justify-center px-6 bg-[#e5ebf3] dark:bg-[#111724] transition-[opacity,transform] duration-300 ease-out ${
        exiting ? 'opacity-0 scale-[0.985] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.14)_0%,rgba(56,189,248,0.06)_45%,transparent_72%)] dark:bg-[radial-gradient(circle,rgba(56,189,248,0.16)_0%,rgba(37,99,235,0.08)_46%,transparent_74%)]" />
      </div>

      <div className="relative z-10 w-full max-w-md flex flex-col items-center text-center space-y-6">
        <div className="relative w-full flex items-center justify-center">
          <svg
            aria-hidden="true"
            viewBox="0 0 360 150"
            className="w-full max-w-[360px] h-auto overflow-visible"
          >
            <g
              fill="none"
              strokeWidth="2.25"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="stroke-[#cbd5e1] dark:stroke-[#263248]"
            >
              <path d="M 10 42 H 62 L 82 58 H 104" />
              <path d="M 16 75 H 104" />
              <path d="M 10 108 H 62 L 82 92 H 104" />
              <path d="M 350 42 H 298 L 278 58 H 256" />
              <path d="M 344 75 H 256" />
              <path d="M 350 108 H 298 L 278 92 H 256" />
            </g>

            <g
              fill="none"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path
                d="M 10 42 H 62 L 82 58 H 104"
                stroke="#38BDF8"
                className="vector-trace-flow"
              />
              <path
                d="M 16 75 H 104"
                stroke="#2563EB"
                className="vector-trace-flow"
                style={{ animationDelay: '220ms' }}
              />
              <path
                d="M 10 108 H 62 L 82 92 H 104"
                stroke="#F59E0B"
                className="vector-trace-flow"
                style={{ animationDelay: '440ms' }}
              />
              <path
                d="M 350 42 H 298 L 278 58 H 256"
                stroke="#38BDF8"
                className="vector-trace-flow-reverse"
              />
              <path
                d="M 344 75 H 256"
                stroke="#2563EB"
                className="vector-trace-flow-reverse"
                style={{ animationDelay: '220ms' }}
              />
              <path
                d="M 350 108 H 298 L 278 92 H 256"
                stroke="#EA431C"
                className="vector-trace-flow-reverse"
                style={{ animationDelay: '440ms' }}
              />
            </g>

            <g className="fill-[#94a3b8] dark:fill-[#475569]">
              <circle cx="10" cy="42" r="3.2" />
              <circle cx="16" cy="75" r="3.2" />
              <circle cx="10" cy="108" r="3.2" />
              <circle cx="350" cy="42" r="3.2" />
              <circle cx="344" cy="75" r="3.2" />
              <circle cx="350" cy="108" r="3.2" />
            </g>
          </svg>

          <div className="absolute inset-0 flex items-center justify-center">
            <div className="oled-housing rounded-2xl p-2.5 w-[176px] sm:w-[190px] relative">
              <div
                aria-hidden="true"
                className="flex items-center justify-between px-1 pb-1.5"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#475569] shadow-inner" />
                <span className="w-8 h-1 rounded-full bg-[#334155]" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#475569] shadow-inner" />
              </div>

              <div className="oled-glass rounded-xl p-3 relative overflow-hidden">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-14 bg-gradient-to-r from-transparent via-[#38BDF8]/18 to-transparent vector-oled-scan"
                />

                <div
                  aria-hidden="true"
                  className="flex items-center justify-between mb-3"
                >
                  <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-[#FACC15]" />
                    <span className="w-1.5 h-1.5 bg-[#FACC15]" />
                    <span className="w-1.5 h-1.5 bg-[#FACC15]" />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="w-2.5 h-1.5 bg-[#FACC15]/55" />
                    <span className="w-5 h-1.5 bg-[#FACC15]" />
                  </div>
                </div>

                <div
                  aria-hidden="true"
                  className="h-12 flex items-end justify-center gap-1.5 px-2"
                >
                  {PIXEL_BAR_DELAYS.map((delay, idx) => (
                    <span
                      key={idx}
                      className="w-2.5 h-10 rounded-[2px] bg-[#38BDF8] shadow-[0_0_10px_rgba(56,189,248,0.45)] vector-signal-bar"
                      style={{ animationDelay: delay }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0b1322] dark:text-[#f8fafc]">
            VECTOR
          </p>
          <p className="font-serif italic text-xs sm:text-sm text-[#334155] dark:text-[#cbd5e1]">
            Vidatra Engineering, Coding, Technology of Robotics
          </p>
        </div>

        <div className="w-full max-w-[260px] space-y-2.5">
          <div className="skeuo-well h-2.5 rounded-full p-0.5 overflow-hidden relative">
            <div className="h-full w-full rounded-full retro-stripe-bar relative overflow-hidden">
              <div
                aria-hidden="true"
                className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/75 to-transparent vector-bar-sweep"
              />
            </div>
          </div>

          <p className="text-xs font-semibold text-[#334155] dark:text-[#cbd5e1]">
            {label}
          </p>
        </div>
      </div>
    </div>
  );
}
