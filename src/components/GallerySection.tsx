import { useState } from 'react';
import {
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Film,
  Search,
  Trash2,
  UploadCloud,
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
  onDeleteFile: (id: string) => Promise<void>;
  onOpenUploadGallery: () => void;
}

export default function GallerySection({
  files,
  onPreviewFile,
  onDeleteFile,
  onOpenUploadGallery,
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
    <section id="galeri" className="border-t border-white/10 bg-[#0D1320] py-14 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-emerald-400">
              Galeri &amp; Arsip Media Otomatis
            </p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Galeri &amp; Semua Berkas
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-300">
              Seluruh foto dokumentasi, video pertandingan, dan dokumen yang telah diunggah
              terindeks otomatis dan dapat langsung dipratinjau atau diunduh.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenUploadGallery}
            className="inline-flex items-center gap-2 self-start sm:self-auto rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer min-h-[40px]"
          >
            <UploadCloud className="h-4 w-4" aria-hidden="true" />
            <span>Tambah ke Galeri</span>
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="mt-7 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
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
                className={`whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer min-h-[40px] ${
                  kindFilter === key
                    ? 'bg-emerald-500 text-slate-950 font-semibold'
                    : 'border border-white/10 bg-[#121826] text-slate-300 hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama berkas atau RW..."
              className="w-full rounded-lg border border-white/15 bg-[#121826] pl-9 pr-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none min-h-[42px]"
            />
          </div>
        </div>

        {/* Files Grid */}
        {filtered.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-white/10 bg-[#121826] p-10 text-center">
            <p className="text-sm font-semibold text-white">Tidak ada berkas yang cocok</p>
            <p className="mt-1 text-xs text-slate-400">
              Ubah filter pencarian atau unggah file baru untuk menampilkannya di sini.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((file) => {
              const downloadHref = file.url.startsWith('/uploads/')
                ? `${file.url}?download=1`
                : file.url;
              return (
                <div
                  key={file.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#121826] hover:border-emerald-400/40 transition-colors"
                >
                  {/* Visual Preview Area */}
                  <button
                    type="button"
                    onClick={() => onPreviewFile(file)}
                    className="relative aspect-[16/10] w-full overflow-hidden bg-[#090D16] text-left cursor-pointer"
                  >
                    {file.mediaKind === 'image' ? (
                      <img
                        src={file.url}
                        alt={file.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    ) : file.mediaKind === 'video' ? (
                      <div className="relative h-full w-full flex items-center justify-center bg-slate-950">
                        <video
                          src={file.url}
                          muted
                          playsInline
                          className="h-full w-full object-cover opacity-80"
                        />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-black/70 text-white border border-white/20">
                            <Film className="h-5 w-5" aria-hidden="true" />
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#0F172A] to-[#090D16] p-4">
                        {file.mediaKind === 'spreadsheet' ? (
                          <FileSpreadsheet className="h-10 w-10 text-emerald-400" aria-hidden="true" />
                        ) : (
                          <FileText className="h-10 w-10 text-rose-400" aria-hidden="true" />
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

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onPreviewFile(file)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/15 cursor-pointer min-h-[36px]"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Lihat</span>
                        </button>
                        <a
                          href={downloadHref}
                          download={file.originalName}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/5 min-h-[36px]"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Unduh</span>
                        </a>
                      </div>

                      {!file.isBuiltIn && (
                        <button
                          type="button"
                          onClick={() => void onDeleteFile(file.id)}
                          aria-label={`Hapus ${file.title}`}
                          className="inline-flex items-center justify-center rounded-lg p-2 text-slate-400 hover:bg-rose-500/10 hover:text-rose-300 transition-colors cursor-pointer min-h-[36px] min-w-[36px]"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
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
