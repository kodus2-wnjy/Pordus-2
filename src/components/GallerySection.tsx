import { useState } from 'react';
import {
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Film,
  Search,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  FileRecord,
  MediaKind,
  formatFileSize,
  formatShortDate,
} from '../types';

interface GallerySectionProps {
  files: FileRecord[];
  onPreviewFile: (file: FileRecord) => void;
}

export default function GallerySection({
  files,
  onPreviewFile,
}: GallerySectionProps) {
  const [kindFilter, setKindFilter] = useState<'semua' | MediaKind>('semua');
  const [query, setQuery] = useState('');

  const filtered = files.filter((file) => {
    const matchesKind =
      kindFilter === 'semua' ||
      file.mediaKind === kindFilter ||
      (kindFilter === 'document' &&
        (file.mediaKind === 'document' || file.mediaKind === 'spreadsheet'));
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      file.title.toLowerCase().includes(q) ||
      file.originalName.toLowerCase().includes(q) ||
      (file.rw || '').toLowerCase().includes(q) ||
      CATEGORY_LABELS[file.category].toLowerCase().includes(q);
    return matchesKind && matchesQuery;
  });

  return (
    <section id="galeri" className="border-t border-white/10 py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div>
          <p className="text-xs font-medium text-blue-400">
            Galeri &amp; Arsip Media Otomatis
          </p>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white text-balance">
            Galeri &amp; Semua Berkas
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-300">
            Seluruh foto dokumentasi, video pertandingan, dan dokumen yang telah diunggah panitia
            melalui menu Admin terindeks otomatis dan dapat langsung dipratinjau atau diunduh.
          </p>
        </div>

        {/* Filter & Search Bar */}
        <div className="mt-6 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 snap-x">
            {(
              [
                ['semua', `Semua (${files.length})`],
                ['image', 'Gambar & Foto'],
                ['video', 'Video'],
                ['pdf', 'PDF'],
                ['document', 'Dokumen & Tabel'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setKindFilter(key)}
                className={`snap-start whitespace-nowrap shrink-0 rounded-xl px-4 py-2 text-xs font-medium transition-colors cursor-pointer min-h-[44px] ${
                  kindFilter === key
                    ? 'bg-blue-600 text-white font-semibold'
                    : 'border border-white/10 bg-[#0E1628] text-slate-300 hover:bg-[#142038]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama berkas atau RW..."
              className="w-full rounded-xl border border-white/15 bg-[#0E1628] pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-400 focus:outline-none min-h-[44px]"
            />
          </div>
        </div>

        {/* Files Grid */}
        {filtered.length === 0 ? (
          <div className="mt-7 rounded-2xl border border-dashed border-white/10 bg-[#0E1628] p-10 text-center">
            <p className="text-sm font-semibold text-white">Tidak ada berkas yang cocok</p>
            <p className="mt-1 text-xs text-slate-400">
              Ubah filter pencarian atau unggah file baru untuk menampilkannya di sini.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
            {filtered.map((file) => {
              const downloadHref = file.url.startsWith('/uploads/')
                ? `${file.url}?download=1`
                : file.url;
              return (
                <div
                  key={file.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0E1628] hover:border-blue-400/45 transition-colors"
                >
                  {/* Visual Preview Area */}
                  <button
                    type="button"
                    onClick={() => onPreviewFile(file)}
                    className="relative aspect-[16/10] w-full overflow-hidden bg-[#090F1D] text-left cursor-pointer"
                  >
                    {file.mediaKind === 'image' ? (
                      <img
                        src={file.url}
                        alt={file.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    ) : file.mediaKind === 'video' ? (
                      <div className="relative h-full w-full flex items-center justify-center bg-[#070B14]">
                        <video
                          src={file.url}
                          muted
                          playsInline
                          className="h-full w-full object-cover opacity-80"
                        />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-600/85 text-white border border-white/20">
                            <Film className="h-5 w-5" aria-hidden="true" />
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#0F1B33] to-[#090F1D] p-4">
                        {file.mediaKind === 'spreadsheet' ? (
                          <FileSpreadsheet className="h-10 w-10 text-sky-400" aria-hidden="true" />
                        ) : (
                          <FileText className="h-10 w-10 text-blue-400" aria-hidden="true" />
                        )}
                        <span className="font-mono text-xs text-slate-300 uppercase">
                          {file.originalName.split('.').pop() || file.mediaKind}
                        </span>
                      </div>
                    )}
                  </button>

                  {/* Metadata & Actions */}
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <h3 className="truncate font-display text-base font-semibold text-white">
                        {file.title}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
                        <span>{CATEGORY_LABELS[file.category]}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{formatFileSize(file.size)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatShortDate(file.createdAt)}</span>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-2 sm:flex items-center gap-2 border-t border-white/10 pt-3">
                      <button
                        type="button"
                        onClick={() => onPreviewFile(file)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600/20 border border-blue-400/25 px-3 py-2 text-xs font-semibold text-blue-200 hover:bg-blue-600/30 cursor-pointer min-h-[42px]"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Lihat</span>
                      </button>
                      <a
                        href={downloadHref}
                        download={file.originalName}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 min-h-[42px]"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Unduh</span>
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
