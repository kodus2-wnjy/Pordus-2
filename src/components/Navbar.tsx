import { Shield } from 'lucide-react';

interface NavbarProps {
  onOpenAdmin: () => void;
  isAdmin?: boolean;
  adminUsername?: string | null;
}

const NAV_LINKS = [
  { href: '#beranda', label: 'Beranda' },
  { href: '#peserta', label: 'Peserta' },
  { href: '#peraturan', label: 'Peraturan' },
  { href: '#jadwal', label: 'Jadwal & Hasil' },
  { href: '#grup', label: 'Klasemen' },
];

export default function Navbar({ onOpenAdmin, isAdmin = false, adminUsername }: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#070B14]/92 backdrop-blur-md">
      <div className="mx-auto flex h-14 sm:h-16 max-w-6xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#beranda"
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-sm sm:text-base font-bold tracking-tight text-white focus-visible:outline-2 focus-visible:outline-blue-400 rounded-md min-h-[44px]"
        >
          <img
            src="/src/assets/images/pordus_emblem_badge_1795838362413.jpg"
            alt="Logo PORDUS II Wanajaya"
            referrerPolicy="no-referrer"
            className="h-8 w-8 rounded-lg object-cover border border-blue-400/30"
          />
          <span className="font-display tracking-tight">PORDUS II WANAJAYA</span>
        </a>

        {/* Zone 2: Clean single-line desktop nav links */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="whitespace-nowrap shrink-0 py-1.5 hover:text-blue-400 transition-colors underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-blue-400 rounded"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-blue-500 active:scale-[0.99] transition-all whitespace-nowrap shrink-0 min-h-[40px] sm:min-h-[42px] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          >
            <Shield className="h-4 w-4" aria-hidden="true" />
            <span className="max-w-[130px] truncate">
              {isAdmin && adminUsername ? `Admin · ${adminUsername}` : 'Admin'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
