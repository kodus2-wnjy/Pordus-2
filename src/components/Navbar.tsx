import { useState } from 'react';
import { Menu, Shield, X } from 'lucide-react';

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
  { href: '#grup', label: 'Group & Klasemen' },
  { href: '#galeri', label: 'Galeri' },
];

export default function Navbar({ onOpenAdmin, isAdmin = false, adminUsername }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#070B14]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
        {/* Zone 1: Brand Wordmark (Single line, no subtitle clutter) */}
        <a
          href="#beranda"
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-base font-bold tracking-tight text-white focus-visible:outline-2 focus-visible:outline-blue-400 rounded-md"
        >
          <img
            src="/src/assets/images/pordus_emblem_badge_1795838362413.jpg"
            alt="Logo PORDUS II Wanajaya"
            referrerPolicy="no-referrer"
            className="h-8 w-8 rounded-lg object-cover border border-white/15"
          />
          <span className="font-display tracking-tight">PORDUS II WANAJAYA</span>
        </a>

        {/* Zone 2: Concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="whitespace-nowrap shrink-0 py-1 hover:text-blue-400 transition-colors underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-blue-400 rounded"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Drawer Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 hover:bg-emerald-400 active:scale-[0.99] transition-all whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
          >
            <Shield className="h-4 w-4" aria-hidden="true" />
            <span>{isAdmin && adminUsername ? `Admin · ${adminUsername}` : 'Admin'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileOpen}
            className="inline-flex md:hidden items-center justify-center rounded-lg border border-white/10 bg-white/5 p-2.5 text-slate-200 hover:bg-white/10 min-h-[44px] min-w-[44px] cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-white/10 bg-[#0A101D] px-4 py-3">
          <nav className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="flex items-center rounded-lg px-3 py-3 text-sm font-medium text-slate-200 hover:bg-white/5 hover:text-white min-h-[44px]"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
