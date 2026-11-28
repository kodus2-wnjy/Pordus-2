import { ArrowRight, Play } from 'lucide-react';
import { FileRecord } from '../types';

interface HeroSectionProps {
  heroFile: FileRecord | undefined;
  onPreviewHero: (file: FileRecord) => void;
}

const KPI_ITEMS = [
  {
    kicker: 'Wilayah Dusun II',
    value: '12 RW',
    note: 'Peserta POR Dusun II Wanajaya',
  },
  {
    kicker: 'Cabang Olahraga',
    value: '4 Cabor',
    note: 'Bulu Tangkis, Voli, Tenis Meja & Futsal',
  },
  {
    kicker: 'Peserta Turnamen',
    value: '200+ Atlet',
    note: 'Kontingen Putra, Putri & Kategori Anak',
  },
  {
    kicker: 'Gelar Kehormatan',
    value: 'Piala Bergilir',
    note: 'Kadus II Wanajaya, Cibitung',
  },
];

export default function HeroSection({ heroFile, onPreviewHero }: HeroSectionProps) {
  const heroImageUrl =
    heroFile?.url || '/src/assets/images/hero_pordus_stadium_1795838363319.jpg';

  return (
    <section
      id="beranda"
      className="relative overflow-hidden bg-gradient-to-b from-[#0A1326] via-[#070B14] to-[#070B14] pt-7 pb-10 sm:pt-12 sm:pb-14"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <div className="mb-4 h-16 w-16 sm:h-20 sm:w-20 overflow-hidden rounded-2xl border border-blue-400/35 bg-[#0E1628]">
            <img
              src="/src/assets/images/pordus_emblem_badge_1795838362413.jpg"
              alt="Lambang Resmi PORDUS II Wanajaya"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>

          <p className="text-xs font-medium text-blue-400 tracking-wide">
            RW 017 Pesona Gading Cibitung · Desa Wanajaya, Bekasi
          </p>

          <h1
            className="mt-2 font-display font-bold tracking-tight text-white text-balance"
            style={{ fontSize: 'clamp(1.85rem, 4.4vw, 3.5rem)', lineHeight: 1.08 }}
          >
            PORDUS II Wanajaya Ke-IV 2026
          </h1>

          <p className="mt-3 max-w-xl text-sm sm:text-base text-slate-300 leading-relaxed">
            Portal resmi Turnamen Olahraga Antar RW Dusun II Wanajaya. Pantau jadwal laga, skor
            terkini, klasemen grup, peraturan teknis, dan galeri dokumentasi langsung dari ponsel.
          </p>

          <div className="mt-5 flex w-full sm:w-auto flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 sm:gap-3">
            <a
              href="#jadwal"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-500 active:scale-[0.99] transition-all whitespace-nowrap shrink-0 min-h-[46px]"
            >
              <span>Lihat Jadwal &amp; Hasil</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href="#grup"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0E1628] px-6 py-3 text-sm font-semibold text-slate-100 hover:bg-[#142038] hover:border-blue-400/40 transition-colors whitespace-nowrap shrink-0 min-h-[46px]"
            >
              <span>Group &amp; Klasemen</span>
            </a>
          </div>
        </div>

        {/* Dominant 16:9 Hero Media Showcase */}
        <div className="mt-7 sm:mt-10 overflow-hidden rounded-2xl border border-blue-500/20 bg-[#0E1628]">
          <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full bg-[#090F1D]">
            {heroFile?.mediaKind === 'video' ? (
              <video
                src={heroFile.url}
                controls
                playsInline
                className="h-full w-full object-cover"
              />
            ) : (
              <img
                src={heroImageUrl}
                alt={heroFile?.title || 'Suasana Turnamen PORDUS II Wanajaya'}
                referrerPolicy="no-referrer"
                onClick={() => heroFile && onPreviewHero(heroFile)}
                className={`h-full w-full object-cover ${heroFile ? 'cursor-pointer' : ''}`}
              />
            )}

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070B14]/92 via-[#070B14]/25 to-transparent" />

            {heroFile && (
              <div className="absolute top-3 right-3 sm:top-4 sm:right-4">
                <button
                  type="button"
                  onClick={() => onPreviewHero(heroFile)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#070B14]/80 backdrop-blur-md border border-white/15 px-3.5 py-2 text-xs font-medium text-white hover:bg-[#0E1628] transition-colors cursor-pointer min-h-[42px]"
                >
                  {heroFile.mediaKind === 'video' ? (
                    <Play className="h-3.5 w-3.5 text-blue-400" aria-hidden="true" />
                  ) : null}
                  <span>Lihat Penuh</span>
                </button>
              </div>
            )}

            <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6">
              <p className="text-xs text-sky-300">
                {heroFile?.location || 'RW 017 Pesona Gading Cibitung'}
                <span aria-hidden="true"> · </span>
                <span>Desa Wanajaya, Bekasi</span>
              </p>
              <p className="mt-1 text-sm sm:text-xl font-semibold text-white leading-snug">
                {heroFile?.title || 'Pembukaan Turnamen PORDUS II Wanajaya Ke-IV 2026'}
              </p>
            </div>
          </div>
        </div>

        {/* Full-width 2x2 Mobile / 4-Column Desktop KPI Strip */}
        <div className="mt-4 sm:mt-5 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {KPI_ITEMS.map((item) => (
            <div
              key={item.kicker}
              className="rounded-2xl border border-white/10 bg-[#0E1628] p-4 sm:p-5"
            >
              <p className="text-xs font-medium text-blue-400">{item.kicker}</p>
              <p className="mt-1 font-display text-xl sm:text-2xl font-bold tracking-tight text-white tabular-nums">
                {item.value}
              </p>
              <p className="mt-1 text-xs text-slate-400 leading-relaxed">{item.note}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
