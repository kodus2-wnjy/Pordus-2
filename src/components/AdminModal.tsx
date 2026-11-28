import { useEffect, useRef, useState } from 'react';
import {
  CalendarPlus,
  Check,
  CheckCircle2,
  Eye,
  Save,
  Shield,
  Star,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  FileRecord,
  MatchRecord,
  RW_OPTIONS,
  SPORT_BRANCHES,
  UploadCategoryChoice,
  formatFileSize,
} from '../types';

export type AdminTab = 'matches' | 'upload';

interface AdminModalProps {
  open: boolean;
  initialTab: AdminTab;
  files: FileRecord[];
  matches: MatchRecord[];
  onClose: () => void;
  onAddMatch: (payload: {
    sportBranch: string;
    round: string;
    teamA: string;
    teamB: string;
    scoreA: number | null;
    scoreB: number | null;
    dateLabel: string;
    timeLabel: string;
    venue: string;
    status: 'terjadwal' | 'berlangsung' | 'selesai';
  }) => Promise<void>;
  onUpdateMatch: (
    id: string,
    payload: {
      scoreA: number | null;
      scoreB: number | null;
      status: 'terjadwal' | 'berlangsung' | 'selesai';
    }
  ) => Promise<void>;
  onDeleteMatch: (id: string) => Promise<void>;
  onUploadFiles: () => Promise<void>;
  onDeleteFile: (id: string) => Promise<void>;
  onSetHero: (file: FileRecord) => Promise<void>;
  onPreviewFile: (file: FileRecord) => void;
}

export default function AdminModal({
  open,
  initialTab,
  files,
  matches,
  onClose,
  onAddMatch,
  onUpdateMatch,
  onDeleteMatch,
  onUploadFiles,
  onDeleteFile,
  onSetHero,
  onPreviewFile,
}: AdminModalProps) {
  const [tab, setTab] = useState<AdminTab>(initialTab);

  // New match form state
  const [sportBranch, setSportBranch] = useState<string>(SPORT_BRANCHES[0]);
  const [round, setRound] = useState('Penyisihan');
  const [teamA, setTeamA] = useState<string>('RW 015');
  const [teamB, setTeamB] = useState<string>('RW 017');
  const [scoreA, setScoreA] = useState('');
  const [scoreB, setScoreB] = useState('');
  const [dateLabel, setDateLabel] = useState('Sabtu, 28 Nov 2026');
  const [timeLabel, setTimeLabel] = useState('19:00 WIB');
  const [venue, setVenue] = useState('Komplek Olahraga RW 017');
  const [status, setStatus] = useState<'terjadwal' | 'berlangsung' | 'selesai'>('terjadwal');
  const [savingMatch, setSavingMatch] = useState(false);
  const [matchNotice, setMatchNotice] = useState<string | null>(null);

  // Inline match edits state
  const [edits, setEdits] = useState<
    Record<string, { scoreA: string; scoreB: string; status: 'terjadwal' | 'berlangsung' | 'selesai' }>
  >({});
  const [savedMatchId, setSavedMatchId] = useState<string | null>(null);

  // Upload state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadCategory, setUploadCategory] = useState<UploadCategoryChoice>('auto');
  const [uploadBranch, setUploadBranch] = useState<string>(SPORT_BRANCHES[0]);
  const [uploadRw, setUploadRw] = useState<string>('RW 015');
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setMatchNotice(null);
      setUploadNotice(null);
      setUploadError(null);
    }
  }, [open, initialTab]);

  useEffect(() => {
    const nextEdits: Record<
      string,
      { scoreA: string; scoreB: string; status: 'terjadwal' | 'berlangsung' | 'selesai' }
    > = {};
    for (const m of matches) {
      nextEdits[m.id] = {
        scoreA: m.scoreA === null ? '' : String(m.scoreA),
        scoreB: m.scoreB === null ? '' : String(m.scoreB),
        status: m.status,
      };
    }
    setEdits(nextEdits);
  }, [matches]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (open) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  async function handleSubmitNewMatch(e: React.FormEvent) {
    e.preventDefault();
    setSavingMatch(true);
    setMatchNotice(null);
    try {
      await onAddMatch({
        sportBranch,
        round,
        teamA,
        teamB,
        scoreA: scoreA.trim() === '' ? null : Number(scoreA),
        scoreB: scoreB.trim() === '' ? null : Number(scoreB),
        dateLabel,
        timeLabel,
        venue,
        status,
      });
      setScoreA('');
      setScoreB('');
      setMatchNotice('Jadwal & hasil pertandingan berhasil ditambahkan.');
    } finally {
      setSavingMatch(false);
    }
  }

  async function handleSaveInlineMatch(id: string) {
    const draft = edits[id];
    if (!draft) return;
    await onUpdateMatch(id, {
      scoreA: draft.scoreA.trim() === '' ? null : Number(draft.scoreA),
      scoreB: draft.scoreB.trim() === '' ? null : Number(draft.scoreB),
      status: draft.status,
    });
    setSavedMatchId(id);
    window.setTimeout(() => setSavedMatchId((prev) => (prev === id ? null : prev)), 2000);
  }

  async function handleAdminUpload(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    setUploadError(null);
    setUploadNotice(null);

    try {
      const formData = new FormData();
      formData.append('category', uploadCategory);
      if (uploadTitle.trim()) formData.append('title', uploadTitle.trim());
      if (uploadCategory === 'peserta') {
        formData.append('sportBranch', uploadBranch);
        formData.append('rw', uploadRw);
      }
      Array.from(fileList).forEach((f) => formData.append('files', f));

      const res = await fetch('/api/files', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mengunggah berkas.');
      }

      setUploadTitle('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      await onUploadFiles();
      setUploadNotice(
        `${(data.files || []).length} berkas berhasil diunggah dan langsung tampil di website.`
      );
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Gagal mengunggah berkas.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Panel Admin PORDUS II Wanajaya"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#121826] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              <Shield className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate font-display text-lg font-bold text-white">
                Panel Admin Panitia
              </h2>
              <p className="text-xs text-slate-400 truncate">
                Input jadwal &amp; hasil pertandingan serta unggah file otomatis
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Panel Admin"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="flex items-center gap-2 border-b border-white/10 bg-[#0D1320] px-4 py-2.5 sm:px-6 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setTab('matches')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer min-h-[40px] ${
              tab === 'matches'
                ? 'bg-emerald-500 text-slate-950'
                : 'border border-white/10 bg-[#121826] text-slate-300 hover:text-white'
            }`}
          >
            <CalendarPlus className="h-4 w-4" aria-hidden="true" />
            <span>Input Jadwal &amp; Hasil</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('upload')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer min-h-[40px] ${
              tab === 'upload'
                ? 'bg-emerald-500 text-slate-950'
                : 'border border-white/10 bg-[#121826] text-slate-300 hover:text-white'
            }`}
          >
            <UploadCloud className="h-4 w-4" aria-hidden="true" />
            <span>Unggah &amp; Kelola File</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto bg-[#090D16] p-4 sm:p-6 space-y-6">
          {tab === 'matches' ? (
            <>
              {/* Add New Match Form */}
              <form
                onSubmit={handleSubmitNewMatch}
                className="rounded-2xl border border-white/10 bg-[#121826] p-4 sm:p-5 space-y-4"
              >
                <h3 className="font-display text-base font-semibold text-white">
                  Tambah Jadwal / Input Hasil Pertandingan Baru
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Cabang Olahraga</label>
                    <select
                      value={sportBranch}
                      onChange={(e) => setSportBranch(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 text-sm text-white min-h-[42px]"
                    >
                      {SPORT_BRANCHES.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Babak</label>
                    <input
                      type="text"
                      value={round}
                      onChange={(e) => setRound(e.target.value)}
                      placeholder="Contoh: Penyisihan Grup A"
                      className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 text-sm text-white min-h-[42px]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Status Pertandingan</label>
                    <select
                      value={status}
                      onChange={(e) =>
                        setStatus(e.target.value as 'terjadwal' | 'berlangsung' | 'selesai')
                      }
                      className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 text-sm text-white min-h-[42px]"
                    >
                      <option value="terjadwal">Terjadwal</option>
                      <option value="berlangsung">Sedang Berlangsung</option>
                      <option value="selesai">Selesai</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Kontingen A</label>
                    <select
                      value={teamA}
                      onChange={(e) => setTeamA(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 text-sm text-white min-h-[42px]"
                    >
                      {RW_OPTIONS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Kontingen B</label>
                    <select
                      value={teamB}
                      onChange={(e) => setTeamB(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 text-sm text-white min-h-[42px]"
                    >
                      {RW_OPTIONS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Skor A</label>
                      <input
                        type="number"
                        min={0}
                        value={scoreA}
                        onChange={(e) => setScoreA(e.target.value)}
                        placeholder="-"
                        className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 text-sm text-white font-mono tabular-nums min-h-[42px]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Skor B</label>
                      <input
                        type="number"
                        min={0}
                        value={scoreB}
                        onChange={(e) => setScoreB(e.target.value)}
                        placeholder="-"
                        className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 text-sm text-white font-mono tabular-nums min-h-[42px]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Tanggal</label>
                    <input
                      type="text"
                      value={dateLabel}
                      onChange={(e) => setDateLabel(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 text-sm text-white min-h-[42px]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Waktu</label>
                    <input
                      type="text"
                      value={timeLabel}
                      onChange={(e) => setTimeLabel(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 text-sm text-white min-h-[42px]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Lokasi / Lapangan</label>
                    <input
                      type="text"
                      value={venue}
                      onChange={(e) => setVenue(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 text-sm text-white min-h-[42px]"
                    />
                  </div>
                </div>

                {matchNotice && (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    <span>{matchNotice}</span>
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingMatch}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-xs sm:text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer min-h-[42px]"
                  >
                    <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                    <span>{savingMatch ? 'Menyimpan...' : 'Simpan Jadwal & Hasil'}</span>
                  </button>
                </div>
              </form>

              {/* Existing Matches Quick Score Editor */}
              <div className="rounded-2xl border border-white/10 bg-[#121826] p-4 sm:p-5">
                <h3 className="font-display text-base font-semibold text-white mb-3">
                  Update Skor &amp; Status Pertandingan ({matches.length})
                </h3>

                <div className="space-y-3">
                  {matches.map((m) => {
                    const draft = edits[m.id] || {
                      scoreA: m.scoreA === null ? '' : String(m.scoreA),
                      scoreB: m.scoreB === null ? '' : String(m.scoreB),
                      status: m.status,
                    };
                    const isSaved = savedMatchId === m.id;
                    return (
                      <div
                        key={m.id}
                        className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#090D16] p-3.5"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-emerald-400">
                            {m.sportBranch} · {m.round}
                          </p>
                          <p className="mt-0.5 font-display text-sm sm:text-base font-bold text-white">
                            {m.teamA} vs {m.teamB}
                          </p>
                          <p className="text-xs text-slate-400">
                            {m.dateLabel} · {m.timeLabel} · {m.venue}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <input
                            type="number"
                            min={0}
                            aria-label={`Skor ${m.teamA}`}
                            value={draft.scoreA}
                            onChange={(e) =>
                              setEdits((prev) => ({
                                ...prev,
                                [m.id]: { ...draft, scoreA: e.target.value },
                              }))
                            }
                            placeholder="A"
                            className="w-14 rounded-lg border border-white/15 bg-[#121826] px-2 py-1.5 text-center font-mono text-sm text-white tabular-nums min-h-[38px]"
                          />
                          <span className="text-slate-500 font-bold">:</span>
                          <input
                            type="number"
                            min={0}
                            aria-label={`Skor ${m.teamB}`}
                            value={draft.scoreB}
                            onChange={(e) =>
                              setEdits((prev) => ({
                                ...prev,
                                [m.id]: { ...draft, scoreB: e.target.value },
                              }))
                            }
                            placeholder="B"
                            className="w-14 rounded-lg border border-white/15 bg-[#121826] px-2 py-1.5 text-center font-mono text-sm text-white tabular-nums min-h-[38px]"
                          />

                          <select
                            aria-label="Status pertandingan"
                            value={draft.status}
                            onChange={(e) =>
                              setEdits((prev) => ({
                                ...prev,
                                [m.id]: {
                                  ...draft,
                                  status: e.target.value as 'terjadwal' | 'berlangsung' | 'selesai',
                                },
                              }))
                            }
                            className="rounded-lg border border-white/15 bg-[#121826] px-2.5 py-1.5 text-xs text-white min-h-[38px]"
                          >
                            <option value="terjadwal">Terjadwal</option>
                            <option value="berlangsung">Berlangsung</option>
                            <option value="selesai">Selesai</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => void handleSaveInlineMatch(m.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer min-h-[38px]"
                          >
                            {isSaved ? (
                              <>
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Tersimpan</span>
                              </>
                            ) : (
                              <>
                                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Update</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => void onDeleteMatch(m.id)}
                            aria-label={`Hapus pertandingan ${m.teamA} vs ${m.teamB}`}
                            className="inline-flex items-center justify-center rounded-lg border border-rose-500/20 bg-rose-500/10 p-2 text-rose-300 hover:bg-rose-500/20 cursor-pointer min-h-[38px] min-w-[38px]"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Upload File Box */}
              <div className="rounded-2xl border border-white/10 bg-[#121826] p-4 sm:p-5 space-y-4">
                <h3 className="font-display text-base font-semibold text-white">
                  Unggah File Baru (Otomatis Tampil di Website)
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">
                      Tujuan Penampilan File
                    </label>
                    <select
                      value={uploadCategory}
                      onChange={(e) => setUploadCategory(e.target.value as UploadCategoryChoice)}
                      className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 text-sm text-white min-h-[42px]"
                    >
                      <option value="auto">Deteksi Otomatis (Berdasarkan Tipe File)</option>
                      <option value="galeri">Galeri Dokumentasi</option>
                      <option value="peserta">Foto Peserta / Kontingen RW</option>
                      <option value="peraturan">Peraturan &amp; Dokumen Resmi</option>
                      <option value="jadwal">Jadwal &amp; Hasil Pertandingan</option>
                      <option value="hero">Banner Utama (Hero)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1">
                      Judul Berkas (Opsional)
                    </label>
                    <input
                      type="text"
                      value={uploadTitle}
                      onChange={(e) => setUploadTitle(e.target.value)}
                      placeholder="Kosongkan untuk pakai nama file"
                      className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 text-sm text-white placeholder:text-slate-500 min-h-[42px]"
                    />
                  </div>

                  {uploadCategory === 'peserta' && (
                    <>
                      <div>
                        <label className="block text-xs text-slate-400 mb-1">Cabang Lomba</label>
                        <select
                          value={uploadBranch}
                          onChange={(e) => setUploadBranch(e.target.value)}
                          className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 text-sm text-white min-h-[42px]"
                        >
                          {SPORT_BRANCHES.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-slate-400 mb-1">Asal RW</label>
                        <select
                          value={uploadRw}
                          onChange={(e) => setUploadRw(e.target.value)}
                          className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 text-sm text-white min-h-[42px]"
                        >
                          {RW_OPTIONS.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </div>
                    </>
                  )}
                </div>

                <div
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-white/15 bg-[#090D16] px-4 py-7 text-center hover:border-emerald-400/60 transition-colors cursor-pointer"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*,video/*,application/pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.json"
                    className="sr-only"
                    onChange={(e) => void handleAdminUpload(e.target.files)}
                  />
                  <UploadCloud className="h-9 w-9 text-emerald-400" aria-hidden="true" />
                  <p className="mt-2.5 text-sm font-semibold text-white">
                    {uploading ? 'Mengunggah file...' : 'Klik untuk memilih file dari perangkat'}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    JPG, PNG, WEBP, MP4, PDF, CSV, XLSX, DOCX (maks. 50 MB/file)
                  </p>
                </div>

                {uploadError && (
                  <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                    {uploadError}
                  </p>
                )}

                {uploadNotice && (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    <span>{uploadNotice}</span>
                  </div>
                )}
              </div>

              {/* Quick Manage Existing Files */}
              <div className="rounded-2xl border border-white/10 bg-[#121826] p-4 sm:p-5">
                <h3 className="font-display text-base font-semibold text-white mb-3">
                  Daftar Berkas Terdaftar ({files.length})
                </h3>
                <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                  {files.map((file) => {
                    const canHero = file.mediaKind === 'image' || file.mediaKind === 'video';
                    return (
                      <div
                        key={file.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#090D16] px-3.5 py-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-white">{file.title}</p>
                          <p className="text-xs text-slate-400">
                            {CATEGORY_LABELS[file.category]} ·{' '}
                            <span className="font-mono tabular-nums">
                              {formatFileSize(file.size)}
                            </span>
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onPreviewFile(file)}
                            className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs text-white hover:bg-white/15 cursor-pointer min-h-[34px]"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Lihat</span>
                          </button>

                          {canHero && !file.isHeroActive && (
                            <button
                              type="button"
                              onClick={() => void onSetHero(file)}
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs text-emerald-300 hover:bg-emerald-500/20 cursor-pointer min-h-[34px]"
                            >
                              <Star className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Banner</span>
                            </button>
                          )}

                          {!file.isBuiltIn && (
                            <button
                              type="button"
                              onClick={() => void onDeleteFile(file.id)}
                              aria-label={`Hapus ${file.title}`}
                              className="inline-flex items-center justify-center rounded-lg border border-rose-500/20 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20 cursor-pointer min-h-[34px] min-w-[34px]"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
