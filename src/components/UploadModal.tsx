import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, UploadCloud, X } from 'lucide-react';
import {
  FileRecord,
  RW_OPTIONS,
  SPORT_BRANCHES,
  UploadCategoryChoice,
} from '../types';

interface UploadModalProps {
  open: boolean;
  initialCategory: UploadCategoryChoice;
  initialSportBranch?: string;
  onClose: () => void;
  onUploadComplete: (uploaded: FileRecord[]) => void;
}

export default function UploadModal({
  open,
  initialCategory,
  initialSportBranch,
  onClose,
  onUploadComplete,
}: UploadModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<UploadCategoryChoice>(initialCategory);
  const [customTitle, setCustomTitle] = useState('');
  const [sportBranch, setSportBranch] = useState<string>(initialSportBranch || SPORT_BRANCHES[0]);
  const [rw, setRw] = useState<string>('RW 015');
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setSelectedCategory(initialCategory);
      if (initialSportBranch && initialSportBranch !== 'Semua') {
        setSportBranch(initialSportBranch);
      }
      setErrorMsg(null);
      setSuccessMsg(null);
    }
  }, [open, initialCategory, initialSportBranch]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (open) window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  async function handleFilesUpload(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;

    setUploading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const formData = new FormData();
      formData.append('category', selectedCategory);
      if (customTitle.trim()) formData.append('title', customTitle.trim());
      if (selectedCategory === 'peserta') {
        formData.append('sportBranch', sportBranch);
        formData.append('rw', rw);
      }

      Array.from(fileList).forEach((file) => {
        formData.append('files', file);
      });

      const res = await fetch('/api/files', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mengunggah berkas.');
      }

      const uploaded: FileRecord[] = data.files || [];
      onUploadComplete(uploaded);
      setCustomTitle('');
      setSuccessMsg(
        `${uploaded.length} berkas berhasil diunggah dan otomatis ditampilkan.`
      );
      if (inputRef.current) inputRef.current.value = '';
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Terjadi kesalahan saat mengunggah.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Unggah File"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-blue-500/20 bg-[#0E1525] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-white">Unggah Berkas</h3>
            <p className="text-xs text-slate-400">
              File yang diunggah akan otomatis tampil di bagian terkait.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela unggah"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="modal-upload-category"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Tujuan Penampilan Otomatis
              </label>
              <select
                id="modal-upload-category"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value as UploadCategoryChoice)}
                className="w-full rounded-lg border border-white/15 bg-[#070B14] px-3 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none min-h-[44px]"
              >
                <option value="auto">Deteksi Otomatis (Berdasarkan Tipe File)</option>
                <option value="galeri">Galeri Dokumentasi</option>
                <option value="peserta">Foto Peserta / Kontingen RW</option>
                <option value="peraturan">Peraturan &amp; Dokumen Resmi</option>
                <option value="jadwal">Jadwal &amp; Hasil Pertandingan</option>
                <option value="hero">Banner Utama (Hero)</option>
              </select>
            </div>

            {selectedCategory === 'peserta' && (
              <>
                <div>
                  <label
                    htmlFor="modal-upload-cabor"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Cabang Lomba
                  </label>
                  <select
                    id="modal-upload-cabor"
                    value={sportBranch}
                    onChange={(e) => setSportBranch(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#070B14] px-3 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none min-h-[44px]"
                  >
                    {SPORT_BRANCHES.map((branch) => (
                      <option key={branch} value={branch}>
                        {branch}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="modal-upload-rw"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Asal RW
                  </label>
                  <select
                    id="modal-upload-rw"
                    value={rw}
                    onChange={(e) => setRw(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#070B14] px-3 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none min-h-[44px]"
                  >
                    {RW_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            <div className="sm:col-span-2">
              <label
                htmlFor="modal-upload-title"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Judul Berkas (Opsional)
              </label>
              <input
                id="modal-upload-title"
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="Kosongkan untuk memakai nama file asli"
                className="w-full rounded-lg border border-white/15 bg-[#070B14] px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-400 focus:outline-none min-h-[44px]"
              />
            </div>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void handleFilesUpload(e.dataTransfer.files);
            }}
            onClick={() => inputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors cursor-pointer ${
              dragging
                ? 'border-blue-400 bg-blue-500/15'
                : 'border-white/15 bg-[#070B14]/80 hover:border-blue-400/70 hover:bg-[#070B14]'
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              multiple
              accept="image/*,video/*,application/pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.json"
              className="sr-only"
              onChange={(e) => void handleFilesUpload(e.target.files)}
            />
            <UploadCloud
              className={`h-10 w-10 ${dragging ? 'text-blue-400' : 'text-blue-300'}`}
              aria-hidden="true"
            />
            <p className="mt-3 text-sm font-semibold text-white">
              {uploading ? 'Mengunggah berkas...' : 'Pilih atau seret file ke area ini'}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              JPG, PNG, WEBP, MP4, PDF, CSV, XLSX, DOCX (maks. 50 MB/file)
            </p>
            <span className="mt-4 inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white">
              {uploading ? 'Memproses...' : 'Pilih File dari Perangkat'}
            </span>
          </div>

          {errorMsg && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {errorMsg}
            </p>
          )}

          {successMsg && (
            <div className="flex items-start gap-2 rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-2.5 text-xs text-blue-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-400 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
