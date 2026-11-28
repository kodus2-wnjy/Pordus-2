interface AboutAndSportsProps {
  onSelectSportBranch: (branchFilter: string) => void;
}

const VALUE_ITEMS = [
  {
    number: '01.',
    title: 'Sportivitas & Integritas',
    body: 'Menjunjung tinggi sportivitas, kejujuran kompetisi, serta respek antar atlet dan wasit setiap laga.',
    footer: 'PORDUS II WANAJAYA',
  },
  {
    number: '02.',
    title: 'Silaturahmi 12 RW',
    body: 'Mempererat tali persaudaraan dan kebersamaan seluruh warga masyarakat Dusun II Wanajaya, Cibitung.',
    footer: 'PORDUS II WANAJAYA',
  },
  {
    number: '03.',
    title: 'Bibit Unggul Olahraga',
    body: 'Mencari dan mengembangkan potensi atlet berbakat lokal menuju jenjang turnamen tingkat kecamatan & kabupaten.',
    footer: 'PORDUS II WANAJAYA',
  },
];

const SPORTS = [
  {
    id: 'badminton',
    label: 'Bulu Tangkis Putra & Putri',
    filterTarget: 'Bulu Tangkis Putra',
    icon: (
      <svg viewBox="0 0 64 64" className="h-12 w-12 sm:h-14 sm:w-14 text-blue-400" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <ellipse cx="24" cy="22" rx="11" ry="14" transform="rotate(-35 24 22)" />
        <path d="M32 30 L48 48" />
        <path d="M46 46 L50 50" strokeWidth="3.5" />
        <path d="M18 16 L30 28 M24 12 L24 32 M14 22 L34 22" opacity="0.55" />
        <path d="M44 16 L52 12 L50 22 Z" />
        <circle cx="44" cy="18" r="2.2" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: 'volleyball',
    label: 'Bola Voli Putra & Putri',
    filterTarget: 'Voli Putra',
    icon: (
      <svg viewBox="0 0 64 64" className="h-12 w-12 sm:h-14 sm:w-14 text-sky-400" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="32" cy="32" r="18" />
        <path d="M16 25 C24 28, 30 34, 32 50" />
        <path d="M48 25 C40 28, 34 34, 32 50" />
        <path d="M22 17 C30 24, 34 24, 42 17" />
        <path d="M15 36 C25 32, 39 32, 49 36" opacity="0.7" />
      </svg>
    ),
  },
  {
    id: 'tabletennis',
    label: 'Tenis Meja',
    filterTarget: 'Tenis Meja',
    icon: (
      <svg viewBox="0 0 64 64" className="h-12 w-12 sm:h-14 sm:w-14 text-blue-300" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="27" cy="27" r="14" />
        <path d="M37 37 L48 49" strokeWidth="4" />
        <path d="M16 33 L33 16" opacity="0.5" />
        <circle cx="48" cy="20" r="4" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: 'futsal',
    label: 'Futsal Anak',
    filterTarget: 'Futsal Anak',
    icon: (
      <svg viewBox="0 0 64 64" className="h-12 w-12 sm:h-14 sm:w-14 text-sky-300" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="32" cy="32" r="18" />
        <polygon points="32,23 39,28 36,36 28,36 25,28" />
        <path d="M32 14 L32 23 M48 26 L39 28 M42 46 L36 36 M22 46 L28 36 M16 26 L25 28" />
      </svg>
    ),
  },
];

export default function AboutAndSports({ onSelectSportBranch }: AboutAndSportsProps) {
  return (
    <>
      {/* Tentang Acara */}
      <section id="tentang" className="border-t border-white/10 bg-[#0A101E] py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-medium text-blue-400">
              Membangun Sportivitas &amp; Kebersamaan Warga Dusun II
            </p>
            <h2 className="mt-1.5 font-display text-2xl sm:text-4xl font-bold tracking-tight text-white text-balance">
              Tentang Acara
            </h2>
          </div>

          <div className="mt-6 sm:mt-8 rounded-2xl border border-white/10 bg-[#0E1628] p-5 sm:p-8">
            <p className="mx-auto max-w-3xl text-center text-sm sm:text-base text-slate-200 leading-relaxed">
              <strong className="font-semibold text-white">PORDUS II WANAJAYA</strong> adalah ajang
              turnamen olahraga tahunan yang mempertemukan para atlet dan warga dari 12 Rukun Warga
              (RW) di lingkungan Dusun II Wanajaya. Untuk pelaksanaan tahun ke-IV bertempat di{' '}
              <strong className="font-semibold text-white">RW 017 Pesona Gading Cibitung</strong>.
              Acara ini bertujuan mempererat tali silaturahmi, menumbuhkan semangat sportivitas,
              serta mencari bibit unggul olahraga di tingkat dusun.
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-t border-white/10 pt-4 text-xs text-slate-400">
              <span>Desa Wanajaya, Kecamatan Cibitung, Bekasi</span>
              <span aria-hidden="true">·</span>
              <span>Edisi ke-IV Tahun 2026</span>
              <span aria-hidden="true">·</span>
              <span>Melalui Olahraga, Jalin Tali Silaturahmi</span>
            </div>
          </div>

          <div className="mt-4 sm:mt-5 grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4">
            {VALUE_ITEMS.map((item) => (
              <div
                key={item.number}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0E1628] p-5 sm:p-6"
              >
                <div>
                  <span className="font-mono text-xs font-semibold text-blue-400 tabular-nums">
                    {item.number}
                  </span>
                  <h3 className="mt-1.5 font-display text-lg font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-300 leading-relaxed">{item.body}</p>
                </div>
                <p className="mt-5 border-t border-white/10 pt-3 text-xs font-medium text-slate-400">
                  {item.footer}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Cabang Lomba */}
      <section className="border-t border-white/10 py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center">
            <p className="text-xs font-medium text-blue-400">
              Cabang Olahraga yang Dipertandingkan
            </p>
            <h2 className="mt-1.5 font-display text-2xl sm:text-4xl font-bold tracking-tight text-white text-balance">
              Cabang Lomba
            </h2>
          </div>

          <div className="mt-6 sm:mt-8 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {SPORTS.map((sport) => (
              <button
                key={sport.id}
                type="button"
                onClick={() => {
                  onSelectSportBranch(sport.filterTarget);
                  document.getElementById('peserta')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="group flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0E1628] p-4 sm:p-6 text-center hover:border-blue-400/50 hover:bg-[#131F38] active:scale-[0.98] transition-all cursor-pointer min-h-[148px] sm:min-h-[168px]"
              >
                <div className="mb-3 sm:mb-4 flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-2xl bg-[#070B14] border border-blue-400/15 group-hover:scale-105 transition-transform">
                  {sport.icon}
                </div>
                <span className="font-display text-xs sm:text-base font-semibold text-white group-hover:text-blue-300 transition-colors leading-snug">
                  {sport.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
