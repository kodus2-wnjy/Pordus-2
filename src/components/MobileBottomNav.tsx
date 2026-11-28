import { CalendarDays, Home, Image, Trophy } from 'lucide-react';

const MOBILE_TABS = [
  { href: '#beranda', label: 'Beranda', Icon: Home },
  { href: '#jadwal', label: 'Jadwal', Icon: CalendarDays },
  { href: '#grup', label: 'Klasemen', Icon: Trophy },
  { href: '#galeri', label: 'Galeri', Icon: Image },
] as const;

export default function MobileBottomNav() {
  return (
    <nav
      aria-label="Navigasi cepat seluler"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-white/10 bg-[#070B14]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-4 h-14 items-center">
        {MOBILE_TABS.map(({ href, label, Icon }) => (
          <a
            key={href}
            href={href}
            className="flex flex-col items-center justify-center gap-0.5 min-h-[44px] text-slate-300 hover:text-blue-400 active:text-blue-400 transition-colors"
          >
            <Icon className="h-5 w-5 text-blue-400" aria-hidden="true" />
            <span className="text-[11px] font-medium tracking-tight">{label}</span>
          </a>
        ))}
      </div>
    </nav>
  );
}
