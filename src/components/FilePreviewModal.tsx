import { useEffect, useState } from 'react';
import { Download, ExternalLink, FileText, Star, Trash2, X } from 'lucide-react';
import { CATEGORY_LABELS, FileRecord, formatFileSize, formatShortDate } from '../types';

interface FilePreviewModalProps {
  file: FileRecord | null;
  isAdmin?: boolean;
  onClose: () => void;
  onDelete: (id: string) => Promise<void>;
  onSetHero: (file: FileRecord) => Promise<void>;
}

function parseCsvRows(text: string): string[][] {
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .slice(0, 50)
    .map((line) => line.split(/[,;]\s*/));
}

export default function FilePreviewModal({
  file,
  isAdmin = false,
  onClose,
  onDelete,
  onSetHero,
}: FilePreviewModalProps) {
  const [textContent, setTextContent] = useState<string | null>(null);
  const [loadingText, setLoadingText] = useState(false);
  const [busyAction, setBusyAction] = useState(false);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (file) {
      window.addEventListener('keydown', handleKey);
    }
    return () => window.removeEventListener('keydown', handleKey);
  }, [file, onClose]);

  useEffect(() => {
    if (!file) {
      setTextContent(null);
      return;
    }
    const lower = file.originalName.toLowerCase();
    const isTextReadable =
      lower.endsWith('.csv') ||
      lower.endsWith('.txt') ||
      lower.endsWith('.json') ||
      file.mimeType.startsWith('text/');

    if (!isTextReadable) {
      setTextContent(null);
      return;
    }

    let cancelled = false;
    setLoadingText(true);
    fetch(file.url)
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error('Gagal memuat isi file'))))
      .then((txt) => {
        if (!cancelled) setTextContent(txt);
      })
      .catch(() => {
        if (!cancelled) setTextContent(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingText(false);
      });

    return () => {
      cancelled = true;
    };
  }, [file]);

  if (!file) return null;

  const isCsv = file.originalName.toLowerCase().endsWith('.csv');
  const csvRows = isCsv && textContent ? parseCsvRows(textContent) : null;
  const canSetHero = file.mediaKind === 'image' || file.mediaKind === 'video';
  const downloadHref = file.url.startsWith('/uploads/')
    ? `${file.url}?download=1`
    : file.url;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Pratinjau ${file.title}`}
      onClick={onClose}
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl border border-white/15 bg-[#0E1628] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile drag handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1">
          <span className="h-1 w-10 rounded-full bg-white/20" aria-hidden="true" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-4 py-3.5 sm:px-6">
          <div className="min-w-0">
            <h3 className="truncate font-display text-lg font-semibold text-white">
              {file.title}
            </h3>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
              <span>{CATEGORY_LABELS[file.category]}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{formatFileSize(file.size)}</span>
              <span aria-hidden="true">·</span>
              <span>{formatShortDate(file.createdAt)}</span>
              {file.rw && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{file.rw}</span>
                </>
              )}
              {file.sportBranch && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{file.sportBranch}</span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Media / Document Viewer */}
        <div className="flex-1 overflow-auto bg-[#070B14] p-3 sm:p-6">
          {file.mediaKind === 'image' && (
            <div className="flex items-center justify-center">
              <img
                src={file.url}
                alt={file.title}
                referrerPolicy="no-referrer"
                className="max-h-[65vh] w-auto rounded-xl object-contain"
              />
            </div>
          )}

          {file.mediaKind === 'video' && (
            <div className="flex items-center justify-center">
              <video
                src={file.url}
                controls
                autoPlay
                playsInline
                className="max-h-[65vh] w-full rounded-xl bg-black"
              />
            </div>
          )}

          {file.mediaKind === 'pdf' && (
            <div className="flex flex-col gap-3">
              <iframe
                src={file.url}
                title={file.title}
                className="h-[62vh] w-full rounded-xl border border-white/10 bg-white"
              />
              <p className="text-xs text-slate-400 text-center">
                Jika pratinjau PDF tidak muncul di browser seluler Anda, gunakan tombol Buka Penuh atau Unduh di bawah.
              </p>
            </div>
          )}

          {(file.mediaKind === 'spreadsheet' || file.mediaKind === 'document') && (
            <div className="rounded-xl border border-white/10 bg-[#0E1525] p-4 sm:p-6">
              {loadingText ? (
                <p className="text-sm text-slate-400">Memuat isi berkas...</p>
              ) : csvRows && csvRows.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-white/10 text-slate-300">
                        {csvRows[0].map((col, idx) => (
                          <th key={idx} className="px-3 py-2 font-semibold whitespace-nowrap">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 text-slate-300">
                      {csvRows.slice(1).map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="px-3 py-2 whitespace-nowrap tabular-nums">
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : textContent !== null ? (
                <pre className="max-h-[55vh] overflow-auto whitespace-pre-wrap font-mono text-xs text-slate-200 leading-relaxed">
                  {textContent}
                </pre>
              ) : (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <FileText className="h-12 w-12 text-blue-400" aria-hidden="true" />
                  <p className="mt-3 text-base font-semibold text-white">{file.originalName}</p>
                  <p className="mt-1 max-w-md text-xs text-slate-400">
                    Format dokumen ini siap diunduh atau dibuka menggunakan aplikasi perangkat Anda.
                  </p>
                </div>
              )}
            </div>
          )}

          {file.description && (
            <p className="mt-4 text-sm text-slate-300 leading-relaxed">{file.description}</p>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-white/10 bg-[#0A101E] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <a
              href={downloadHref}
              download={file.originalName}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-blue-500 transition-colors min-h-[44px]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Unduh</span>
            </a>

            <a
              href={file.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-xs sm:text-sm font-medium text-slate-200 hover:bg-white/10 transition-colors min-h-[44px]"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span>Buka Tab Baru</span>
            </a>

            {isAdmin && canSetHero && !file.isHeroActive && (
              <button
                type="button"
                disabled={busyAction}
                onClick={async () => {
                  setBusyAction(true);
                  await onSetHero(file);
                  setBusyAction(false);
                }}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg border border-blue-500/30 bg-blue-500/10 px-4 py-2.5 text-xs sm:text-sm font-medium text-blue-300 hover:bg-blue-500/20 transition-colors min-h-[44px] cursor-pointer disabled:opacity-50"
              >
                <Star className="h-4 w-4" aria-hidden="true" />
                <span>Jadikan Banner Utama</span>
              </button>
            )}
          </div>

          {isAdmin && !file.isBuiltIn && (
            <button
              type="button"
              disabled={busyAction}
              onClick={async () => {
                setBusyAction(true);
                await onDelete(file.id);
                setBusyAction(false);
                onClose();
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs sm:text-sm font-medium text-rose-300 hover:bg-rose-500/20 transition-colors min-h-[44px] cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Hapus File</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
