import { ArrowRight, Play, Shield } from 'lucide-react';
import { FileRecord } from '../types';

interface HeroSectionProps {
  heroFile: FileRecord | undefined;
  onOpenAdmin: () => void;
  onPreviewHero: (file: FileRecord) => void;
}

const KPI_ITEMS = [
  {
    kicker: 'Wilayah Dusun 2',
    value: '12 RW',
    note: 'Peserta POR Dusun II Wanajaya',
  },
  {
    kicker: 'Cabang Olahraga',
    value: '4 Cabor',
    note: 'Bulu Tangkis, Voli, Tenis Meja & Futsal Anak',
  },
  {
    kicker: 'Peserta Turnamen',
    value: '200+ Atlet',
    note: 'Kontingen Putra, Putri & Kategori Anak',
  },
  {
    kicker: 'Gelar Kehormatan',
    value: 'Piala Bergilir',
    note: 'Kadus 2 Wanajaya, Cibitung',
  },
];

export default function HeroSection({
  heroFile,
  onOpenAdmin,
  onPreviewHero,
}: HeroSectionProps) {
  const heroImageUrl =
    heroFile?.url || '/src/assets/images/hero_pordus_stadium_1795838363319.jpg';

  return (
    <section id="beranda" className="relative pt-10 pb-14 sm:pt-14 sm:pb-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <div className="mb-5 h-20 w-20 sm:h-24 sm:w-24 overflow-hidden rounded-2xl border border-blue-500/30 bg-[#0E1525] shadow-lg">
            <img
              src="/src/assets/images/pordus_emblem_badge_1795838362413.jpg"
              alt="Lambang Resmi PORDUS 2 Wanajaya"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>

          <h1
            className="font-display font-bold tracking-tight text-white text-balance"
            style={{ fontSize: 'clamp(2.15rem, 4.5vw, 3.75rem)', lineHeight: 1.08 }}
          >
            PORDUS 2 WANAJAYA KE-IV 2026
          </h1>

          <p className="mt-3 max-w-2xl text-base sm:text-lg text-slate-300 leading-relaxed">
            Turnamen Olahraga Antar RW Dusun II Wanajaya 2026 — Portal informasi pertandingan,
            dokumentasi kontingen, serta tampilan berkas otomatis.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#jadwal"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
            >
              <span>Jadwal</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href="#jadwal"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
            >
              <span>Hasil Pertandingan</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Dominant 16:9 Hero Media Showcase */}
        <div className="mt-10 overflow-hidden rounded-2xl border border-blue-500/20 bg-[#0E1525]">
          <div className="relative aspect-[16/9] w-full bg-[#0A101D]">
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
                alt={heroFile?.title || 'Suasana Turnamen PORDUS 2 Wanajaya'}
                referrerPolicy="no-referrer"
                onClick={() => heroFile && onPreviewHero(heroFile)}
                className={`h-full w-full object-cover ${heroFile ? 'cursor-pointer' : ''}`}
              />
            )}

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070B14]/90 via-transparent to-[#070B14]/35" />

            <div className="absolute top-3 right-3 sm:top-4 sm:right-4 flex items-center gap-2">
              {heroFile && (
                <button
                  type="button"
                  onClick={() => onPreviewHero(heroFile)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950/75 backdrop-blur-md border border-white/15 px-3 py-2 text-xs font-medium text-white hover:bg-slate-900 transition-colors cursor-pointer min-h-[40px]"
                >
                  {heroFile.mediaKind === 'video' ? (
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : null}
                  <span>Lihat Penuh</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/95 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-white transition-colors cursor-pointer min-h-[40px]"
              >
                <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Admin</span>
              </button>
            </div>

            <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6">
              <p className="text-xs text-blue-300">
                {heroFile?.location || 'RW 017 Pesona Gading Cibitung'}
                <span aria-hidden="true"> · </span>
                <span>Desa Wanajaya, Bekasi</span>
              </p>
              <p className="mt-1 text-base sm:text-xl font-semibold text-white">
                {heroFile?.title || 'Pembukaan Turnamen PORDUS II Wanajaya Ke-IV 2026'}
              </p>
            </div>
          </div>
        </div>

        {/* Full-width 4-Column KPI Strip */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {KPI_ITEMS.map((item) => (
            <div
              key={item.kicker}
              className="rounded-xl border border-white/10 bg-[#0E1525] p-5"
            >
              <p className="text-xs font-medium text-blue-400">{item.kicker}</p>
              <p className="mt-1.5 font-display text-2xl font-bold tracking-tight text-white tabular-nums">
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
