import { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  CalendarPlus,
  Download,
  Eye,
  FileText,
  ListChecks,
  Scale,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
import {
  CreateMatchPayload,
  FileRecord,
  MatchRecord,
  formatFileSize,
  formatShortDate,
} from '../types';
import MatchScheduleForm from './MatchScheduleForm';

interface RulesAndScheduleSectionProps {
  files: FileRecord[];
  matches: MatchRecord[];
  onPreviewFile: (file: FileRecord) => void;
  onAddMatch: (payload: CreateMatchPayload) => Promise<void>;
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
  onAddMatch,
}: RulesAndScheduleSectionProps) {
  const [activeChapterId, setActiveChapterId] = useState<string>('bab-1');
  const [matchFilter, setMatchFilter] = useState<'semua' | 'terjadwal' | 'berlangsung' | 'selesai'>('semua');

  const ruleFiles = files.filter((f) => f.category === 'peraturan');
  const scheduleFiles = files.filter((f) => f.category === 'jadwal');
  const officialRulesPdf = ruleFiles.find((f) => f.id === 'builtin-peraturan-teknis');

  const activeChapter =
    RULE_CHAPTERS.find((c) => c.id === activeChapterId) || RULE_CHAPTERS[0];

  const filteredMatches =
    matchFilter === 'semua'
      ? matches
      : matches.filter((m) => m.status === matchFilter);

  return (
    <>
      {/* Peraturan, Ringkasan Teknis & Dokumen Resmi */}
      <section id="peraturan" className="border-t border-white/10 bg-[#0A101E] py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-medium text-blue-400">
                Panduan Teknis Komite Olahraga Dusun II Wanajaya
              </p>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white text-balance">
                Ringkasan Peraturan &amp; Dokumen Resmi
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm text-slate-300">
                Intisari resmi BAB I–VI Peraturan Pertandingan PORDUS II Wanajaya beserta arsip PDF
                lengkap yang dapat dibaca langsung atau diunduh.
              </p>
            </div>

            {officialRulesPdf && (
              <div className="self-stretch sm:self-auto">
                <button
                  type="button"
                  onClick={() => onPreviewFile(officialRulesPdf)}
                  className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-blue-500 transition-colors cursor-pointer min-h-[44px]"
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  <span>Baca PDF Lengkap</span>
                </button>
              </div>
            )}
          </div>

          {/* Highlight Key Rules Strip */}
          <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5">
            <div className="rounded-2xl border border-white/10 bg-[#0E1628] p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <ShieldCheck className="h-4 w-4 text-blue-400 shrink-0" aria-hidden="true" />
                <span>Kuota Kontingen</span>
              </div>
              <p className="mt-1.5 font-display text-lg font-bold text-white tabular-nums">
                12 Atlet + 2 Ofisial
              </p>
              <p className="mt-0.5 text-xs text-slate-400">Wajib KTP / KK / Domisili RW</p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#0E1628] p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <ListChecks className="h-4 w-4 text-sky-400 shrink-0" aria-hidden="true" />
                <span>Toleransi Kehadiran</span>
              </div>
              <p className="mt-1.5 font-display text-base sm:text-lg font-bold text-white tabular-nums">
                15 Menit Sebelum
              </p>
              <p className="mt-0.5 text-xs text-slate-400">Telat &gt;10 menit (3x panggil) = WO</p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#0E1628] p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <Scale className="h-4 w-4 text-amber-400 shrink-0" aria-hidden="true" />
                <span>Poin Klasemen</span>
              </div>
              <p className="mt-1.5 font-display text-base sm:text-lg font-bold text-white tabular-nums">
                Menang 3 · Kalah 0
              </p>
              <p className="mt-0.5 text-xs text-slate-400">Tie-break: Poin → Set → Skor</p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#0E1628] p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0" aria-hidden="true" />
                <span>Sanksi WO Tanpa Alasan</span>
              </div>
              <p className="mt-1.5 font-display text-base sm:text-lg font-bold text-white tabular-nums">
                Kalah WO + Rp 250 rb
              </p>
              <p className="mt-0.5 text-xs text-slate-400">Diskualifikasi untuk kecurangan</p>
            </div>
          </div>

          {/* Interactive Chapter Summary Browser (BAB I - BAB VI) */}
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
            {/* Chapter Selector */}
            <div className="lg:col-span-4 flex lg:flex-col gap-2 overflow-x-auto no-scrollbar pb-1 lg:pb-0 snap-x">
              {RULE_CHAPTERS.map((chap) => {
                const isActive = chap.id === activeChapter.id;
                return (
                  <button
                    key={chap.id}
                    type="button"
                    onClick={() => setActiveChapterId(chap.id)}
                    className={`snap-start shrink-0 text-left rounded-xl border px-4 py-3 transition-colors cursor-pointer min-w-[205px] lg:min-w-0 min-h-[44px] ${
                      isActive
                        ? 'border-blue-400/60 bg-blue-600/15 text-white'
                        : 'border-white/10 bg-[#0E1628] text-slate-300 hover:bg-[#142038] hover:text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`font-mono font-semibold ${
                          isActive ? 'text-blue-400' : 'text-slate-400'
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
            <div className="lg:col-span-8 rounded-2xl border border-white/10 bg-[#0E1628] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
                <div>
                  <p className="font-mono text-xs font-semibold text-blue-400">
                    {activeChapter.bab} · {activeChapter.pasalRange}
                  </p>
                  <h3 className="mt-1 font-display text-lg sm:text-xl font-bold text-white">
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
                    className="rounded-xl border border-white/10 bg-[#090F1D] p-4"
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
                <div className="md:col-span-2 rounded-2xl border border-dashed border-white/10 bg-[#0E1628] p-8 text-center">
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
                      className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0E1628] p-5"
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-400/20 bg-[#090F1D] text-blue-400">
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
                          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors cursor-pointer min-h-[44px]"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Pratinjau Dokumen</span>
                        </button>
                        <a
                          href={downloadHref}
                          download={file.originalName}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors min-h-[44px]"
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
      <section id="jadwal" className="border-t border-white/10 py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-medium text-blue-400">
                Agenda &amp; Skor Pertandingan
              </p>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white text-balance">
                Jadwal &amp; Hasil Pertandingan
              </h2>
            </div>

            <div className="self-stretch sm:self-auto">
              <a
                href="#form-jadwal"
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-blue-500 transition-colors min-h-[44px]"
              >
                <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                <span>Input Jadwal</span>
              </a>
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="mt-5 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 snap-x">
            {(
              [
                ['semua', 'Semua Pertandingan'],
                ['berlangsung', 'Sedang Berlangsung'],
                ['terjadwal', 'Akan Datang'],
                ['selesai', 'Hasil Selesai'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setMatchFilter(key)}
                className={`snap-start rounded-xl px-4 py-2 text-xs font-medium transition-colors cursor-pointer min-h-[44px] whitespace-nowrap shrink-0 ${
                  matchFilter === key
                    ? 'bg-blue-600 text-white font-semibold'
                    : 'border border-white/10 bg-[#0E1628] text-slate-300 hover:bg-[#142038]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Match Cards Grid */}
          {filteredMatches.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-white/10 bg-[#0E1628] p-8 text-center">
              <p className="text-sm font-semibold text-white">
                Belum ada pertandingan pada kategori ini
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Pilih filter lain atau tambahkan jadwal pertandingan baru melalui formulir di bawah.
              </p>
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredMatches.map((m) => {
              const detailLines: string[] = [];

              // Voli Set 1-3
              if (m.setScores) {
                const s: string[] = [];
                if (m.setScores.set1A != null && m.setScores.set1B != null) {
                  s.push(`Set 1: ${m.setScores.set1A}–${m.setScores.set1B}`);
                }
                if (m.setScores.set2A != null && m.setScores.set2B != null) {
                  s.push(`Set 2: ${m.setScores.set2A}–${m.setScores.set2B}`);
                }
                if (m.setScores.set3A != null && m.setScores.set3B != null) {
                  s.push(`Set 3: ${m.setScores.set3A}–${m.setScores.set3B}`);
                }
                if (s.length > 0) detailLines.push(s.join(' · '));
              }

              // Bulu Tangkis Ganda 1-3
              if (m.badmintonScores) {
                const bs = m.badmintonScores;
                const pairs: {
                  label: string;
                  a: number | null;
                  b: number | null;
                  pA?: string;
                  pB?: string;
                }[] = [
                  {
                    label: 'Ganda 1',
                    a: bs.ganda1A,
                    b: bs.ganda1B,
                    pA: bs.ganda1PlayerA,
                    pB: bs.ganda1PlayerB,
                  },
                  {
                    label: 'Ganda 2',
                    a: bs.ganda2A,
                    b: bs.ganda2B,
                    pA: bs.ganda2PlayerA,
                    pB: bs.ganda2PlayerB,
                  },
                  {
                    label: 'Ganda 3',
                    a: bs.ganda3A,
                    b: bs.ganda3B,
                    pA: bs.ganda3PlayerA,
                    pB: bs.ganda3PlayerB,
                  },
                ];
                for (const item of pairs) {
                  const hasScore = item.a != null && item.b != null;
                  const playersText =
                    item.pA || item.pB
                      ? `${item.pA || m.teamA} vs ${item.pB || m.teamB}`
                      : '';
                  if (hasScore && playersText) {
                    detailLines.push(`${item.label} (${playersText}): ${item.a}–${item.b}`);
                  } else if (hasScore) {
                    detailLines.push(`${item.label}: ${item.a}–${item.b}`);
                  } else if (playersText) {
                    detailLines.push(`${item.label}: ${playersText}`);
                  }
                }
              }

              // Tenis Meja 5 partai x 5 set
              if (m.tableTennisPartai && m.tableTennisPartai.length > 0) {
                const partaiSummaries: string[] = [];
                for (const p of m.tableTennisPartai) {
                  let sa = 0;
                  let sb = 0;
                  const setStrings: string[] = [];
                  for (const s of p.sets) {
                    if (s.a != null && s.b != null && (s.a > 0 || s.b > 0)) {
                      setStrings.push(`${s.a}–${s.b}`);
                      if (s.a > s.b) sa += 1;
                      else if (s.b > s.a) sb += 1;
                    }
                  }
                  const playersText =
                    p.playerA || p.playerB
                      ? `${p.playerA || m.teamA} vs ${p.playerB || m.teamB}`
                      : '';
                  if (setStrings.length > 0 && playersText) {
                    partaiSummaries.push(
                      `${p.label} (${playersText}): ${sa}–${sb} (${setStrings.join(', ')})`
                    );
                  } else if (setStrings.length > 0) {
                    partaiSummaries.push(`${p.label}: ${sa}–${sb} (${setStrings.join(', ')})`);
                  } else if (playersText) {
                    partaiSummaries.push(`${p.label}: ${playersText}`);
                  }
                }
                if (partaiSummaries.length > 0) {
                  detailLines.push(...partaiSummaries);
                }
              }

              return (
                <div
                  key={m.id}
                  className="rounded-2xl border border-white/10 bg-[#0E1628] p-4 sm:p-5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span className="font-medium text-blue-400 truncate">
                      {m.sportBranch} · {m.round}
                    </span>
                    <span
                      className={`font-semibold shrink-0 ${
                        m.status === 'selesai'
                          ? 'text-sky-300'
                          : m.status === 'berlangsung'
                          ? 'text-amber-300'
                          : 'text-slate-300'
                      }`}
                    >
                      {m.status === 'selesai'
                        ? 'Selesai'
                        : m.status === 'berlangsung'
                        ? 'Berlangsung'
                        : 'Terjadwal'}
                    </span>
                  </div>

                  <div className="mt-3.5 flex items-center justify-between gap-3 sm:gap-4 rounded-xl bg-[#090F1D] border border-white/10 px-3.5 py-3 sm:px-4 sm:py-3.5">
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-base sm:text-lg font-bold text-white truncate">
                        {m.teamA}
                      </p>
                      <p className="text-[11px] sm:text-xs text-slate-400">Kontingen A</p>
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 rounded-lg bg-[#0E1628] border border-blue-400/20 px-3 py-1.5 font-mono text-lg sm:text-xl font-bold text-white tabular-nums">
                      {m.scoreA !== null && m.scoreB !== null ? (
                        <>
                          <span>{m.scoreA}</span>
                          <span className="text-blue-400">:</span>
                          <span>{m.scoreB}</span>
                        </>
                      ) : (
                        <span className="text-xs font-sans font-semibold text-blue-300">VS</span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 text-right">
                      <p className="font-display text-base sm:text-lg font-bold text-white truncate">
                        {m.teamB}
                      </p>
                      <p className="text-[11px] sm:text-xs text-slate-400">Kontingen B</p>
                    </div>
                  </div>

                  {detailLines.length > 0 && (
                    <div className="mt-2.5 space-y-1 text-center font-mono text-xs text-sky-300 tabular-nums">
                      {detailLines.map((line, i) => (
                        <p key={i}>{line}</p>
                      ))}
                    </div>
                  )}

                  {m.goalScorers && m.goalScorers.length > 0 && (
                    <div className="mt-2.5 rounded-lg bg-[#090F1D] border border-white/10 px-3 py-2 text-xs text-slate-300">
                      <span className="font-semibold text-blue-400">Pencetak Gol: </span>
                      {m.goalScorers
                        .map((g) => {
                          const teamName = g.team === 'A' ? m.teamA : m.teamB;
                          const minStr = g.minute ? ` ${g.minute}` : '';
                          return `${g.playerName} (${teamName}, ${g.goals} gol${minStr})`;
                        })
                        .join(' · ')}
                    </div>
                  )}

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
              );
            })}
            </div>
          )}

          {/* Form Input Jadwal Pertandingan */}
          <MatchScheduleForm
            onSubmitMatch={onAddMatch}
            onSuccess={() => {
              if (matchFilter === 'selesai') {
                setMatchFilter('semua');
              }
            }}
          />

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
                    className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0E1628] p-4 text-left hover:border-blue-400/50 transition-colors cursor-pointer min-h-[60px]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">{file.title}</p>
                      <p className="mt-1 text-xs text-slate-400 font-mono tabular-nums">
                        {formatFileSize(file.size)} · {formatShortDate(file.createdAt)}
                      </p>
                    </div>
                    <Eye className="h-4 w-4 shrink-0 text-blue-400" aria-hidden="true" />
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
