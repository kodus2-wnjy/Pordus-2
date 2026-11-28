import { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  Download,
  Eye,
  FileText,
  ListChecks,
  Plus,
  Scale,
  ShieldCheck,
  Trophy,
  UploadCloud,
} from 'lucide-react';
import {
  FileRecord,
  MatchRecord,
  RW_OPTIONS,
  SPORT_BRANCHES,
  formatFileSize,
  formatShortDate,
} from '../types';

interface RulesAndScheduleSectionProps {
  files: FileRecord[];
  matches: MatchRecord[];
  onPreviewFile: (file: FileRecord) => void;
  onUploadRules: () => void;
  onUploadSchedule: () => void;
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
  }) => Promise<void>;
}

interface RuleChapter {
  id: string;
  bab: string;
  title: string;
  pasalRange: string;
  summary: string;
  points: { label: string; detail: string }[];
}

const RULE_CHAPTERS: RuleChapter[] = [
  {
    id: 'bab-1',
    bab: 'BAB I',
    title: 'Peraturan Umum & Pendaftaran',
    pasalRange: 'Pasal 1 – 5',
    summary:
      'Mengatur tujuan silaturahmi antar-RW, syarat domisili atlet, kuota tim, ketertiban arena, serta prinsip sportivitas.',
    points: [
      {
        label: 'Domisili & Identitas (Pasal 2)',
        detail:
          'Peserta adalah warga yang berdomisili di RW masing-masing, melampirkan KTP/KK/Kartu Pelajar + foto terbaru (atau surat domisili yang disahkan pengurus RW).',
      },
      {
        label: 'Kuota Tim (Pasal 2 Ayat 6)',
        detail: 'Maksimal 12 atlet dan 2 ofisial untuk setiap cabang olahraga.',
      },
      {
        label: 'Administrasi (Pasal 3)',
        detail:
          'Perubahan daftar pemain hanya berlaku sebelum batas waktu yang ditetapkan panitia. Peserta yang tidak memenuhi syarat administrasi dapat ditolak.',
      },
      {
        label: 'Ketertiban & Sportivitas (Pasal 4–5)',
        detail:
          'Dilarang keras melakukan kekerasan, perundungan, provokasi, manipulasi identitas, atau pengaturan hasil pertandingan.',
      },
    ],
  },
  {
    id: 'bab-2',
    bab: 'BAB II',
    title: 'Peraturan Teknis Pertandingan',
    pasalRange: 'Pasal 6 – 9',
    summary:
      'Ketentuan kehadiran di lapangan dan aturan skor resmi masing-masing cabang olahraga yang dipertandingkan.',
    points: [
      {
        label: 'Kehadiran & Keterlambatan (Pasal 6)',
        detail:
          'Wajib hadir 15 menit sebelum jadwal. Terlambat lebih dari 10 menit setelah 3 kali panggilan dapat dinyatakan kalah WO.',
      },
      {
        label: 'Bulu Tangkis Putra & Putri (Pasal 7)',
        detail:
          'Format beregu menurunkan 3 pasang ganda. Sistem rally point 42 poin tanpa deuce (tukar tempat di poin 21). Panitia menyediakan 2 shuttlecock per partai; kelebihan dipotong dari deposit tim.',
      },
      {
        label: 'Bola Voli Putra & Putri (Pasal 8)',
        detail:
          'Sistem rally point: set ke-1 & ke-2 hingga 25 poin, set ke-3 hingga 15 poin. Area pinggir lapangan khusus untuk ofisial dan pemain cadangan.',
      },
      {
        label: 'Tenis Meja (Pasal 9)',
        detail:
          'Setiap tim terdiri atas 2 pemain tunggal & 3 pasang ganda (pemain tidak boleh bermain 2 kali). Susunan partai: Ganda–Tunggal–Ganda–Tunggal–Ganda, 11 poin/gim, format 3 kemenangan.',
      },
    ],
  },
  {
    id: 'bab-3',
    bab: 'BAB III',
    title: 'Peringkat & Sistem Klasemen',
    pasalRange: 'Pasal 10 – 13',
    summary:
      'Skema perhitungan poin pertandingan, penentuan peringkat grup, dan metrik klasemen resmi.',
    points: [
      {
        label: 'Perolehan Poin (Pasal 11)',
        detail: 'Menang = 3 poin · Menang WO = 3 poin · Kalah = 0 poin · Kalah WO = 0 poin.',
      },
      {
        label: 'Urutan Penentuan Peringkat (Pasal 12)',
        detail: '1) Jumlah poin tertinggi, 2) Jumlah set kemenangan tertinggi, 3) Jumlah skor tertinggi.',
      },
      {
        label: 'Indikator Tabel Klasemen (Pasal 13)',
        detail:
          'Dicatat berdasarkan Main (P), Menang (W), Kalah (L), Poin (PT), Set Menang/Kalah (SW/SL), Selisih Set (SS), Skor Menang/Kalah (GA/GF), dan Selisih Skor (GD).',
      },
    ],
  },
  {
    id: 'bab-4',
    bab: 'BAB IV',
    title: 'Protes & Penyelesaian Perselisihan',
    pasalRange: 'Pasal 14',
    summary:
      'Prosedur pengajuan keberatan secara tertib oleh perwakilan resmi tim kepada wasit atau panitia.',
    points: [
      {
        label: 'Pihak yang Berhak Mengajukan',
        detail: 'Hanya peserta yang bertanding atau kapten tim yang terdaftar.',
      },
      {
        label: 'Waktu & Syarat Protes',
        detail:
          'Protes administratif atau keabsahan data peserta diajukan sebelum pertandingan dimulai, disertai alasan jelas dan bukti pendukung.',
      },
      {
        label: 'Pemeriksaan Panitia',
        detail:
          'Keputusan faktual wasit di lapangan wajib dihormati; protes prosedural diperiksa dan diputuskan oleh tim petugas panitia.',
      },
    ],
  },
  {
    id: 'bab-5',
    bab: 'BAB V',
    title: 'Sanksi & Tindakan Disiplin',
    pasalRange: 'Pasal 15 – 18',
    summary:
      'Jenis pelanggaran, denda ketidakhadiran WO, tujuh tingkatan sanksi, dan kewenangan panitia menjaga keadilan.',
    points: [
      {
        label: 'Tidak Hadir / WO Tanpa Alasan (Pasal 15)',
        detail: 'Dinyatakan Kalah WO (walkover) dan dikenakan denda sebesar Rp 250.000,-.',
      },
      {
        label: 'Manipulasi Identitas / Kecurangan',
        detail:
          'Penggunaan pemain tidak sah atau persengkongkolan berakibat pembatalan hasil, diskualifikasi, hingga pencabutan hak pertandingan.',
      },
      {
        label: 'Kekerasan & Perusakan Fasilitas',
        detail:
          'Kekerasan fisik/ancaman serius berakibat penghentian laga dan diskualifikasi; merusak fasilitas wajib mengganti kerugian ditambah sanksi disiplin.',
      },
      {
        label: '7 Tingkatan Sanksi & Hak Klarifikasi (Pasal 16–18)',
        detail:
          'Teguran lisan, peringatan tertulis, hukuman teknis, kalah pertandingan, diskualifikasi, skorsing, dan ganti rugi. Sanksi berat dicatat dalam berita acara setelah pihak terkait diberi kesempatan menjelaskan.',
      },
    ],
  },
  {
    id: 'bab-6',
    bab: 'BAB VI',
    title: 'Penghargaan & Ketentuan Penutup',
    pasalRange: 'Pasal 19 – 20',
    summary:
      'Penetapan juara resmi, penghargaan sportivitas, serta ketentuan pengumuman perubahan aturan oleh panitia.',
    points: [
      {
        label: 'Penghargaan Pemenang (Pasal 19)',
        detail:
          'Pemenang ditetapkan berdasarkan hasil sah. Juara I, II, dan III menerima penghargaan resmi, ditambah penghargaan khusus untuk junjung tinggi sportivitas.',
      },
      {
        label: 'Ketentuan Penutup (Pasal 20)',
        detail:
          'Setiap perubahan peraturan wajib diumumkan kepada seluruh tim sebelum berlaku. Tim yang mendaftar dianggap memahami dan menyetujui seluruh peraturan.',
      },
      {
        label: 'Pengesahan Resmi',
        detail: 'Komite Olahraga Dusun II Wanajaya — Ketua: Fajri · Sie Pertandingan: Yayan Permana.',
      },
    ],
  },
];

export default function RulesAndScheduleSection({
  files,
  matches,
  onPreviewFile,
  onUploadRules,
  onUploadSchedule,
  onAddMatch,
}: RulesAndScheduleSectionProps) {
  const [activeChapterId, setActiveChapterId] = useState<string>('bab-1');
  const [matchFilter, setMatchFilter] = useState<'semua' | 'terjadwal' | 'selesai'>('semua');
  const [showAddForm, setShowAddForm] = useState(false);

  const [sportBranch, setSportBranch] = useState<string>(SPORT_BRANCHES[0]);
  const [round, setRound] = useState('Penyisihan');
  const [teamA, setTeamA] = useState<string>('RW 015');
  const [teamB, setTeamB] = useState<string>('RW 017');
  const [scoreA, setScoreA] = useState('');
  const [scoreB, setScoreB] = useState('');
  const [dateLabel, setDateLabel] = useState('Sabtu, 28 Nov 2026');
  const [timeLabel, setTimeLabel] = useState('19:00 WIB');
  const [venue, setVenue] = useState('Komplek Olahraga RW 017');
  const [saving, setSaving] = useState(false);

  const ruleFiles = files.filter((f) => f.category === 'peraturan');
  const scheduleFiles = files.filter((f) => f.category === 'jadwal');
  const officialRulesPdf = ruleFiles.find((f) => f.id === 'builtin-peraturan-teknis');

  const activeChapter =
    RULE_CHAPTERS.find((c) => c.id === activeChapterId) || RULE_CHAPTERS[0];

  const filteredMatches =
    matchFilter === 'semua'
      ? matches
      : matches.filter((m) => m.status === matchFilter);

  async function handleCreateMatch(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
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
    });
    setSaving(false);
    setShowAddForm(false);
    setScoreA('');
    setScoreB('');
  }

  return (
    <>
      {/* Peraturan, Ringkasan Teknis & Dokumen Resmi */}
      <section id="peraturan" className="border-t border-white/10 bg-[#0D1320] py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-medium text-emerald-400">
                Panduan Teknis Komite Olahraga Dusun II Wanajaya
              </p>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Ringkasan Peraturan &amp; Dokumen Resmi
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm text-slate-300">
                Intisari resmi BAB I–VI Peraturan Pertandingan PORDUS II Wanajaya beserta arsip PDF
                lengkap yang dapat dibaca langsung atau diunduh.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
              {officialRulesPdf && (
                <button
                  type="button"
                  onClick={() => onPreviewFile(officialRulesPdf)}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer min-h-[40px]"
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  <span>Baca PDF Lengkap</span>
                </button>
              )}
              <button
                type="button"
                onClick={onUploadRules}
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10 transition-colors cursor-pointer min-h-[40px]"
              >
                <UploadCloud className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                <span>Unggah Dokumen Peraturan</span>
              </button>
            </div>
          </div>

          {/* Highlight Key Rules Strip */}
          <div className="mt-7 grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="rounded-xl border border-white/10 bg-[#121826] p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                <span>Kuota Kontingen</span>
              </div>
              <p className="mt-1.5 font-display text-lg font-bold text-white tabular-nums">
                12 Atlet + 2 Ofisial
              </p>
              <p className="mt-0.5 text-xs text-slate-400">Wajib KTP / KK / Domisili RW</p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#121826] p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <ListChecks className="h-4 w-4 text-sky-400" aria-hidden="true" />
                <span>Toleransi Kehadiran</span>
              </div>
              <p className="mt-1.5 font-display text-lg font-bold text-white tabular-nums">
                15 Menit Sebelum
              </p>
              <p className="mt-0.5 text-xs text-slate-400">Telat &gt;10 menit (3x panggil) = WO</p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#121826] p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <Scale className="h-4 w-4 text-amber-400" aria-hidden="true" />
                <span>Poin Klasemen</span>
              </div>
              <p className="mt-1.5 font-display text-lg font-bold text-white tabular-nums">
                Menang 3 · Kalah 0
              </p>
              <p className="mt-0.5 text-xs text-slate-400">Tie-break: Poin → Set → Skor</p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#121826] p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <AlertTriangle className="h-4 w-4 text-rose-400" aria-hidden="true" />
                <span>Sanksi WO Tanpa Alasan</span>
              </div>
              <p className="mt-1.5 font-display text-lg font-bold text-white tabular-nums">
                Kalah WO + Rp 250 rb
              </p>
              <p className="mt-0.5 text-xs text-slate-400">Diskualifikasi untuk kecurangan</p>
            </div>
          </div>

          {/* Interactive Chapter Summary Browser (BAB I - BAB VI) */}
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Chapter Selector */}
            <div className="lg:col-span-4 flex lg:flex-col gap-2 overflow-x-auto no-scrollbar pb-1 lg:pb-0">
              {RULE_CHAPTERS.map((chap) => {
                const isActive = chap.id === activeChapter.id;
                return (
                  <button
                    key={chap.id}
                    type="button"
                    onClick={() => setActiveChapterId(chap.id)}
                    className={`shrink-0 text-left rounded-xl border px-4 py-3 transition-colors cursor-pointer min-w-[200px] lg:min-w-0 ${
                      isActive
                        ? 'border-emerald-400/60 bg-emerald-500/10 text-white'
                        : 'border-white/10 bg-[#121826] text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`font-mono font-semibold ${
                          isActive ? 'text-emerald-400' : 'text-slate-400'
                        }`}
                      >
                        {chap.bab}
                      </span>
                      <span className="text-slate-400">{chap.pasalRange}</span>
                    </div>
                    <p className="mt-1 font-display text-sm font-semibold">{chap.title}</p>
                  </button>
                );
              })}
            </div>

            {/* Active Chapter Detail */}
            <div className="lg:col-span-8 rounded-2xl border border-white/10 bg-[#121826] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
                <div>
                  <p className="font-mono text-xs font-semibold text-emerald-400">
                    {activeChapter.bab} · {activeChapter.pasalRange}
                  </p>
                  <h3 className="mt-1 font-display text-xl font-bold text-white">
                    {activeChapter.title}
                  </h3>
                </div>
                <span className="text-xs text-slate-400">
                  Komite Olahraga Dusun II Wanajaya
                </span>
              </div>

              <p className="mt-3.5 text-sm text-slate-300 leading-relaxed">
                {activeChapter.summary}
              </p>

              <div className="mt-5 space-y-3">
                {activeChapter.points.map((pt) => (
                  <div
                    key={pt.label}
                    className="rounded-xl border border-white/10 bg-[#090D16] p-4"
                  >
                    <p className="text-sm font-semibold text-white">{pt.label}</p>
                    <p className="mt-1 text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {pt.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Attached & Uploaded Rules Documents */}
          <div className="mt-8">
            <h3 className="font-display text-base font-semibold text-white mb-3">
              Dokumen &amp; Lampiran Peraturan ({ruleFiles.length} berkas)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {ruleFiles.length === 0 ? (
                <div className="md:col-span-2 rounded-2xl border border-dashed border-white/10 bg-[#121826] p-8 text-center">
                  <p className="text-sm text-slate-300">Belum ada dokumen peraturan yang diunggah.</p>
                </div>
              ) : (
                ruleFiles.map((file) => {
                  const downloadHref = file.url.startsWith('/uploads/')
                    ? `${file.url}?download=1`
                    : file.url;
                  return (
                    <div
                      key={file.id}
                      className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#121826] p-5"
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#090D16] text-emerald-400">
                          <FileText className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className="font-display text-base font-semibold text-white leading-snug">
                            {file.title}
                          </h4>
                          <p className="mt-1 text-xs text-slate-400">
                            <span className="font-mono uppercase">{file.mediaKind}</span>
                            <span aria-hidden="true"> · </span>
                            <span className="font-mono tabular-nums">{formatFileSize(file.size)}</span>
                            <span aria-hidden="true"> · </span>
                            <span>{formatShortDate(file.createdAt)}</span>
                          </p>
                          {file.description && (
                            <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                              {file.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3.5">
                        <button
                          type="button"
                          onClick={() => onPreviewFile(file)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer min-h-[40px]"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Pratinjau Dokumen</span>
                        </button>
                        <a
                          href={downloadHref}
                          download={file.originalName}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors min-h-[40px]"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Unduh</span>
                        </a>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Jadwal & Hasil Pertandingan */}
      <section id="jadwal" className="border-t border-white/10 py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-medium text-emerald-400">
                Agenda &amp; Skor Pertandingan
              </p>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Jadwal &amp; Hasil Pertandingan
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onUploadSchedule}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors cursor-pointer min-h-[40px]"
              >
                <UploadCloud className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                <span>Unggah File Jadwal / CSV</span>
              </button>

              <button
                type="button"
                onClick={() => setShowAddForm((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition-colors cursor-pointer min-h-[40px]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tambah Pertandingan</span>
              </button>
            </div>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleCreateMatch}
              className="mt-6 rounded-2xl border border-white/10 bg-[#121826] p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
            >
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
                  className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 text-sm text-white min-h-[42px]"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Tim A</label>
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
                <label className="block text-xs text-slate-400 mb-1">Tim B</label>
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
                <label className="block text-xs text-slate-400 mb-1">Jam</label>
                <input
                  type="text"
                  value={timeLabel}
                  onChange={(e) => setTimeLabel(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 text-sm text-white min-h-[42px]"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Skor Tim A (Opsional)</label>
                <input
                  type="number"
                  min={0}
                  value={scoreA}
                  onChange={(e) => setScoreA(e.target.value)}
                  placeholder="Kosongkan jika belum main"
                  className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 text-sm text-white min-h-[42px]"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Skor Tim B (Opsional)</label>
                <input
                  type="number"
                  min={0}
                  value={scoreB}
                  onChange={(e) => setScoreB(e.target.value)}
                  placeholder="Kosongkan jika belum main"
                  className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 text-sm text-white min-h-[42px]"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-xs text-slate-400 mb-1">Lokasi Lapangan</label>
                <input
                  type="text"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-[#090D16] px-3 py-2 text-sm text-white min-h-[42px]"
                />
              </div>
              <div className="flex items-end gap-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full rounded-lg bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer min-h-[42px]"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Jadwal'}
                </button>
              </div>
            </form>
          )}

          {/* Filter Tabs */}
          <div className="mt-6 flex items-center gap-2">
            {(
              [
                ['semua', 'Semua Pertandingan'],
                ['terjadwal', 'Akan Datang'],
                ['selesai', 'Hasil Selesai'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setMatchFilter(key)}
                className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer min-h-[40px] whitespace-nowrap ${
                  matchFilter === key
                    ? 'bg-emerald-500 text-slate-950 font-semibold'
                    : 'border border-white/10 bg-[#121826] text-slate-300 hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Match Cards Grid */}
          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredMatches.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl border border-white/10 bg-[#121826] p-5"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                  <span className="font-medium text-emerald-400">
                    {m.sportBranch} · {m.round}
                  </span>
                  <span className="font-medium text-slate-300">
                    {m.status === 'selesai'
                      ? 'Selesai'
                      : m.status === 'berlangsung'
                      ? 'Berlangsung'
                      : 'Terjadwal'}
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between gap-4 rounded-xl bg-[#090D16] border border-white/10 px-4 py-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-lg font-bold text-white truncate">{m.teamA}</p>
                    <p className="text-xs text-slate-400">Kontingen A</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 font-mono text-xl font-bold text-white tabular-nums">
                    {m.scoreA !== null && m.scoreB !== null ? (
                      <>
                        <span>{m.scoreA}</span>
                        <span className="text-slate-500">:</span>
                        <span>{m.scoreB}</span>
                      </>
                    ) : (
                      <span className="text-xs font-sans font-semibold text-slate-400">VS</span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 text-right">
                    <p className="font-display text-lg font-bold text-white truncate">{m.teamB}</p>
                    <p className="text-xs text-slate-400">Kontingen B</p>
                  </div>
                </div>

                <div className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                    {m.dateLabel} · {m.timeLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Trophy className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                    {m.venue}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Auto-displayed Uploaded Schedule / Bagan Files */}
          {scheduleFiles.length > 0 && (
            <div className="mt-8">
              <h3 className="font-display text-base font-semibold text-white mb-3">
                Lampiran File Jadwal &amp; Bagan Otomatis
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {scheduleFiles.map((file) => (
                  <button
                    key={file.id}
                    type="button"
                    onClick={() => onPreviewFile(file)}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#121826] p-4 text-left hover:border-emerald-400/50 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">{file.title}</p>
                      <p className="mt-1 text-xs text-slate-400 font-mono tabular-nums">
                        {formatFileSize(file.size)} · {formatShortDate(file.createdAt)}
                      </p>
                    </div>
                    <Eye className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
