import { useEffect, useRef, useState } from 'react';
import {
  CalendarPlus,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Save,
  Shield,
  Star,
  Trash2,
  UploadCloud,
  UserCheck,
  X,
} from 'lucide-react';
import {
  BadmintonScores,
  CATEGORY_LABELS,
  FileRecord,
  GoalScorer,
  MatchRecord,
  RW_OPTIONS,
  SPORT_BRANCHES,
  SetScores,
  TableTennisPartai,
  UploadCategoryChoice,
  formatFileSize,
} from '../types';
import MatchDetailInputs, {
  BadmintonDraft,
  EMPTY_BADMINTON_DRAFT,
  EMPTY_VOLLEY_DRAFT,
  GoalScorerDraft,
  TableTennisPartaiDraft,
  VolleyDraft,
  createEmptyTTDraft,
  deriveBadmintonWins,
  deriveTTWins,
  deriveVolleyWins,
  draftToBadmintonScores,
  draftToGoalScorers,
  draftToSetScores,
  draftToTTPartai,
  getSportCategory,
  toNumOrNull,
} from './MatchDetailInputs';

export type AdminTab = 'matches' | 'upload';

interface InlineMatchEdit {
  scoreA: string;
  scoreB: string;
  volley: VolleyDraft;
  badminton: BadmintonDraft;
  tableTennis: TableTennisPartaiDraft[];
  goalScorers: GoalScorerDraft[];
  status: 'terjadwal' | 'berlangsung' | 'selesai';
}

interface AdminModalProps {
  open: boolean;
  initialTab: AdminTab;
  adminToken: string | null;
  adminUsername: string | null;
  onLoginSuccess: (token: string, username: string) => void;
  onLogout: () => Promise<void>;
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
    setScores?: SetScores;
    badmintonScores?: BadmintonScores;
    tableTennisPartai?: TableTennisPartai[];
    goalScorers?: GoalScorer[];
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
      setScores?: SetScores;
      badmintonScores?: BadmintonScores;
      tableTennisPartai?: TableTennisPartai[];
      goalScorers?: GoalScorer[];
      status: 'terjadwal' | 'berlangsung' | 'selesai';
    }
  ) => Promise<void>;
  onDeleteMatch: (id: string) => Promise<void>;
  onUploadFiles: () => Promise<void>;
  onDeleteFile: (id: string) => Promise<void>;
  onSetHero: (file: FileRecord) => Promise<void>;
  onPreviewFile: (file: FileRecord) => void;
}

function buildEditFromMatch(m: MatchRecord): InlineMatchEdit {
  const emptyTT = createEmptyTTDraft();
  const ttPartai: TableTennisPartaiDraft[] = m.tableTennisPartai
    ? emptyTT.map((def, idx) => {
        const saved = m.tableTennisPartai?.[idx];
        return {
          label: def.label,
          playerA: saved?.playerA || '',
          playerB: saved?.playerB || '',
          sets: def.sets.map((s, sIdx) => ({
            a: saved?.sets?.[sIdx]?.a != null ? String(saved.sets[sIdx].a) : s.a,
            b: saved?.sets?.[sIdx]?.b != null ? String(saved.sets[sIdx].b) : s.b,
          })),
        };
      })
    : emptyTT;

  return {
    scoreA: m.scoreA === null ? '' : String(m.scoreA),
    scoreB: m.scoreB === null ? '' : String(m.scoreB),
    volley: {
      set1A: m.setScores?.set1A != null ? String(m.setScores.set1A) : '',
      set1B: m.setScores?.set1B != null ? String(m.setScores.set1B) : '',
      set2A: m.setScores?.set2A != null ? String(m.setScores.set2A) : '',
      set2B: m.setScores?.set2B != null ? String(m.setScores.set2B) : '',
      set3A: m.setScores?.set3A != null ? String(m.setScores.set3A) : '',
      set3B: m.setScores?.set3B != null ? String(m.setScores.set3B) : '',
    },
    badminton: {
      ganda1A: m.badmintonScores?.ganda1A != null ? String(m.badmintonScores.ganda1A) : '',
      ganda1B: m.badmintonScores?.ganda1B != null ? String(m.badmintonScores.ganda1B) : '',
      ganda1PlayerA: m.badmintonScores?.ganda1PlayerA || '',
      ganda1PlayerB: m.badmintonScores?.ganda1PlayerB || '',
      ganda2A: m.badmintonScores?.ganda2A != null ? String(m.badmintonScores.ganda2A) : '',
      ganda2B: m.badmintonScores?.ganda2B != null ? String(m.badmintonScores.ganda2B) : '',
      ganda2PlayerA: m.badmintonScores?.ganda2PlayerA || '',
      ganda2PlayerB: m.badmintonScores?.ganda2PlayerB || '',
      ganda3A: m.badmintonScores?.ganda3A != null ? String(m.badmintonScores.ganda3A) : '',
      ganda3B: m.badmintonScores?.ganda3B != null ? String(m.badmintonScores.ganda3B) : '',
      ganda3PlayerA: m.badmintonScores?.ganda3PlayerA || '',
      ganda3PlayerB: m.badmintonScores?.ganda3PlayerB || '',
    },
    tableTennis: ttPartai,
    goalScorers: (m.goalScorers || []).map((g) => ({
      team: g.team,
      playerName: g.playerName,
      goals: String(g.goals),
      minute: g.minute || '',
    })),
    status: m.status,
  };
}

export default function AdminModal({
  open,
  initialTab,
  adminToken,
  adminUsername,
  onLoginSuccess,
  onLogout,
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

  // Auth gate state
  const [authStatusLoading, setAuthStatusLoading] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [envConfigured, setEnvConfigured] = useState(false);
  const [hasCustomUsername, setHasCustomUsername] = useState(false);
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // New match form state
  const [sportBranch, setSportBranch] = useState<string>(SPORT_BRANCHES[0]);
  const [round, setRound] = useState('Penyisihan');
  const [teamA, setTeamA] = useState<string>('RW 015');
  const [teamB, setTeamB] = useState<string>('RW 017');
  const [scoreA, setScoreA] = useState('');
  const [scoreB, setScoreB] = useState('');
  const [volleyDraft, setVolleyDraft] = useState<VolleyDraft>(EMPTY_VOLLEY_DRAFT);
  const [badmintonDraft, setBadmintonDraft] = useState<BadmintonDraft>(EMPTY_BADMINTON_DRAFT);
  const [ttDraft, setTtDraft] = useState<TableTennisPartaiDraft[]>(() => createEmptyTTDraft());
  const [goalScorersDraft, setGoalScorersDraft] = useState<GoalScorerDraft[]>([]);
  const [dateLabel, setDateLabel] = useState('Sabtu, 28 Nov 2026');
  const [timeLabel, setTimeLabel] = useState('19:00 WIB');
  const [venue, setVenue] = useState('Komplek Olahraga RW 017');
  const [status, setStatus] = useState<'terjadwal' | 'berlangsung' | 'selesai'>('terjadwal');
  const [savingMatch, setSavingMatch] = useState(false);
  const [matchNotice, setMatchNotice] = useState<string | null>(null);
  const [matchError, setMatchError] = useState<string | null>(null);

  // Inline match edits state
  const [edits, setEdits] = useState<Record<string, InlineMatchEdit>>({});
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

  async function refreshAuthStatus() {
    setAuthStatusLoading(true);
    try {
      const r = await fetch('/api/admin/status', {
        cache: 'no-store',
        credentials: 'same-origin',
      });
      const contentType = r.headers.get('content-type') || '';
      if (!r.ok) {
        if (r.status === 404) {
          setAuthError(
            'Layanan autentikasi server tidak ditemukan (HTTP 404). Pastikan aplikasi dijalankan dengan server penuh (npm run dev / npm start), bukan pratinjau statis.'
          );
        } else {
          setAuthError(`Gagal memeriksa status admin (HTTP ${r.status}).`);
        }
        return;
      }
      if (!contentType.includes('application/json')) {
        setAuthError(
          'Sesi pratinjau perlu dimuat ulang. Silakan refresh halaman browser lalu coba masuk kembali.'
        );
        return;
      }
      const data = await r.json();
      if (data && typeof data.needsSetup === 'boolean') {
        setNeedsSetup(data.needsSetup);
        setEnvConfigured(Boolean(data.envConfigured));
        setHasCustomUsername(Boolean(data.hasCustomUsername));
        if (data.envConfigured && !data.hasCustomUsername) {
          setLoginUsername((prev) => prev || 'admin');
        }
      }
    } catch {
      setAuthError('Tidak dapat terhubung ke server autentikasi. Periksa koneksi lalu coba lagi.');
    } finally {
      setAuthStatusLoading(false);
    }
  }

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setMatchNotice(null);
      setMatchError(null);
      setUploadNotice(null);
      setUploadError(null);
      setAuthError(null);

      if (!adminToken) {
        void refreshAuthStatus();
      }
    }
  }, [open, initialTab, adminToken]);

  useEffect(() => {
    const nextEdits: Record<string, InlineMatchEdit> = {};
    for (const m of matches) {
      nextEdits[m.id] = buildEditFromMatch(m);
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

  const sportCat = getSportCategory(sportBranch);

  function handleNewVolleyChange(next: VolleyDraft) {
    setVolleyDraft(next);
    const d = deriveVolleyWins(next);
    if (d) {
      setScoreA(String(d.a));
      setScoreB(String(d.b));
      if (status === 'terjadwal') setStatus('selesai');
    }
  }

  function handleNewBadmintonChange(next: BadmintonDraft) {
    setBadmintonDraft(next);
    const d = deriveBadmintonWins(next);
    if (d) {
      setScoreA(String(d.a));
      setScoreB(String(d.b));
      if (status === 'terjadwal') setStatus('selesai');
    }
  }

  function handleNewTTChange(next: TableTennisPartaiDraft[]) {
    setTtDraft(next);
    const d = deriveTTWins(next);
    if (d) {
      setScoreA(String(d.a));
      setScoreB(String(d.b));
      if (status === 'terjadwal') setStatus('selesai');
    }
  }

  function handleNewGoalScorersChange(next: GoalScorerDraft[]) {
    setGoalScorersDraft(next);
    if (next.length > 0) {
      let a = 0;
      let b = 0;
      for (const row of next) {
        const g = Math.max(1, Number(row.goals) || 1);
        if (row.team === 'A') a += g;
        else b += g;
      }
      setScoreA(String(a));
      setScoreB(String(b));
      if (status === 'terjadwal') setStatus('selesai');
    }
  }

  async function handleSubmitNewMatch(e: React.FormEvent) {
    e.preventDefault();
    setSavingMatch(true);
    setMatchNotice(null);
    setMatchError(null);
    try {
      const setScores = sportCat === 'voli' ? draftToSetScores(volleyDraft) : undefined;
      const badmintonScores =
        sportCat === 'badminton' ? draftToBadmintonScores(badmintonDraft) : undefined;
      const tableTennisPartai =
        sportCat === 'tenis_meja' ? draftToTTPartai(ttDraft) : undefined;
      const goalScorers =
        sportCat === 'futsal' ? draftToGoalScorers(goalScorersDraft) : undefined;

      const derived =
        sportCat === 'voli'
          ? deriveVolleyWins(volleyDraft)
          : sportCat === 'badminton'
          ? deriveBadmintonWins(badmintonDraft)
          : sportCat === 'tenis_meja'
          ? deriveTTWins(ttDraft)
          : null;

      const finalScoreA = toNumOrNull(scoreA) ?? (derived ? derived.a : null);
      const finalScoreB = toNumOrNull(scoreB) ?? (derived ? derived.b : null);

      await onAddMatch({
        sportBranch,
        round,
        teamA,
        teamB,
        scoreA: finalScoreA,
        scoreB: finalScoreB,
        setScores,
        badmintonScores,
        tableTennisPartai,
        goalScorers,
        dateLabel,
        timeLabel,
        venue,
        status:
          status === 'terjadwal' && (finalScoreA !== null || finalScoreB !== null)
            ? 'selesai'
            : status,
      });

      setScoreA('');
      setScoreB('');
      setVolleyDraft(EMPTY_VOLLEY_DRAFT);
      setBadmintonDraft(EMPTY_BADMINTON_DRAFT);
      setTtDraft(createEmptyTTDraft());
      setGoalScorersDraft([]);
      setMatchNotice('Jadwal & hasil pertandingan berhasil disimpan dan tampil di halaman.');
    } catch (err) {
      setMatchError(err instanceof Error ? err.message : 'Gagal menyimpan jadwal pertandingan.');
    } finally {
      setSavingMatch(false);
    }
  }

  async function handleSaveInlineMatch(m: MatchRecord) {
    const draft = edits[m.id];
    if (!draft) return;
    setMatchError(null);
    try {
      const cat = getSportCategory(m.sportBranch);
      const setScores = cat === 'voli' ? draftToSetScores(draft.volley) : undefined;
      const badmintonScores =
        cat === 'badminton' ? draftToBadmintonScores(draft.badminton) : undefined;
      const tableTennisPartai =
        cat === 'tenis_meja' ? draftToTTPartai(draft.tableTennis) : undefined;
      const goalScorers =
        cat === 'futsal' ? draftToGoalScorers(draft.goalScorers) : undefined;

      const derived =
        cat === 'voli'
          ? deriveVolleyWins(draft.volley)
          : cat === 'badminton'
          ? deriveBadmintonWins(draft.badminton)
          : cat === 'tenis_meja'
          ? deriveTTWins(draft.tableTennis)
          : null;

      const finalScoreA = toNumOrNull(draft.scoreA) ?? (derived ? derived.a : null);
      const finalScoreB = toNumOrNull(draft.scoreB) ?? (derived ? derived.b : null);

      await onUpdateMatch(m.id, {
        scoreA: finalScoreA,
        scoreB: finalScoreB,
        setScores,
        badmintonScores,
        tableTennisPartai,
        goalScorers,
        status: draft.status,
      });
      setSavedMatchId(m.id);
      window.setTimeout(() => setSavedMatchId((prev) => (prev === m.id ? null : prev)), 2000);
    } catch (err) {
      setMatchError(err instanceof Error ? err.message : 'Gagal memperbarui skor.');
    }
  }

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);

    const trimmedUser = loginUsername.trim();
    if (!trimmedUser) {
      setAuthError('Username wajib diisi.');
      return;
    }
    if (!loginPassword) {
      setAuthError('Password wajib diisi.');
      return;
    }
    if (needsSetup) {
      if (trimmedUser.length < 3) {
        setAuthError('Username minimal 3 karakter.');
        return;
      }
      if (loginPassword.length < 6) {
        setAuthError('Password minimal 6 karakter.');
        return;
      }
      if (loginPassword !== confirmPassword) {
        setAuthError('Konfirmasi password tidak cocok.');
        return;
      }
    }

    setAuthBusy(true);
    try {
      const endpoint = needsSetup ? '/api/admin/setup' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: trimmedUser,
          password: loginPassword,
        }),
      });
      const contentType = res.headers.get('content-type') || '';
      const rawText = await res.text();
      let data: { token?: string; username?: string; error?: string } = {};
      if (contentType.includes('application/json') || rawText.trim().startsWith('{')) {
        try {
          data = rawText ? JSON.parse(rawText) : {};
        } catch {
          data = {};
        }
      }
      if (!res.ok || !data.token || !data.username) {
        if (res.status === 409 || res.status === 400) {
          void refreshAuthStatus();
        }
        if (res.status === 404 && !data.error) {
          throw new Error(
            'Endpoint autentikasi admin tidak ditemukan (HTTP 404). Pastikan server backend aktif.'
          );
        }
        if (!contentType.includes('application/json') && rawText.trim().startsWith('<')) {
          throw new Error(
            'Sesi pratinjau perlu dimuat ulang. Silakan refresh halaman browser lalu coba login lagi.'
          );
        }
        throw new Error(data.error || `Gagal autentikasi admin (HTTP ${res.status}).`);
      }
      setNeedsSetup(false);
      setLoginPassword('');
      setConfirmPassword('');
      onLoginSuccess(data.token, data.username);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Gagal masuk ke menu Admin.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleAdminUpload(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    if (!adminToken) {
      setUploadError('Sesi admin berakhir. Silakan login kembali.');
      return;
    }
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
        headers: {
          Authorization: `Bearer ${adminToken}`,
        },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          await onLogout();
        }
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

  const scoreLabelA =
    sportCat === 'voli'
      ? 'Set Menang A'
      : sportCat === 'badminton' || sportCat === 'tenis_meja'
      ? 'Partai Menang A'
      : 'Skor A';
  const scoreLabelB =
    sportCat === 'voli'
      ? 'Set Menang B'
      : sportCat === 'badminton' || sportCat === 'tenis_meja'
      ? 'Partai Menang B'
      : 'Skor B';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Panel Admin PORDUS II Wanajaya"
      onClick={onClose}
    >
      <div
        className={`flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl border border-white/15 bg-[#0E1628] shadow-2xl ${
          adminToken ? 'sm:max-w-4xl' : 'sm:max-w-md'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile drag handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1">
          <span className="h-1 w-10 rounded-full bg-white/20" aria-hidden="true" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600/20 text-blue-400 border border-blue-400/30">
              {adminToken ? (
                <Shield className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Lock className="h-4 w-4" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="truncate font-display text-lg font-bold text-white">
                {adminToken ? 'Panel Admin Panitia' : 'Akses Admin Panitia'}
              </h2>
              <p className="text-xs text-slate-400 truncate">
                {adminToken
                  ? `Masuk sebagai ${adminUsername || 'admin'} · Input hasil & kelola file`
                  : 'Masukkan username dan password untuk mengakses menu input & unggah'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {adminToken && (
              <button
                type="button"
                onClick={() => void onLogout()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer min-h-[40px]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Keluar</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Panel Admin"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {!adminToken ? (
          /* Login / First-Run Setup Form */
          <form
            onSubmit={handleAuthSubmit}
            className="flex-1 overflow-y-auto bg-[#090F1D] p-5 sm:p-6 space-y-4"
          >
            {authStatusLoading ? (
              <p className="py-6 text-center text-sm text-slate-400">
                Memeriksa status akses admin...
              </p>
            ) : (
              <>
                <div className="rounded-xl border border-blue-500/25 bg-[#0E1628] p-3.5 text-xs text-slate-300 leading-relaxed">
                  {needsSetup ? (
                    <div className="flex items-start gap-2.5">
                      <UserCheck className="h-4 w-4 text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <p className="font-semibold text-white">Aktivasi Akun Admin Pertama Kali</p>
                        <p className="mt-1 text-slate-400">
                          Buat username dan password panitia. Setelah disimpan, seluruh menu input
                          hasil pertandingan dan unggah berkas hanya dapat diakses dengan akun ini.
                        </p>
                      </div>
                    </div>
                  ) : envConfigured ? (
                    <div className="space-y-1">
                      <p className="font-semibold text-white">Login Menggunakan Secret Sistem</p>
                      <p className="text-slate-300">
                        {hasCustomUsername
                          ? 'Masukkan nilai ADMIN_USERNAME dan ADMIN_PASSWORD yang tersimpan di Settings → Secrets.'
                          : 'Username default adalah "admin", dengan password dari ADMIN_PASSWORD di Settings → Secrets.'}
                      </p>
                    </div>
                  ) : (
                    <p className="text-slate-300">
                      Masukkan username dan password panitia untuk membuka menu input jadwal, hasil
                      pertandingan, serta unggah berkas.
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="admin-username" className="block text-xs font-medium text-slate-300 mb-1">
                    Username Admin
                  </label>
                  <input
                    id="admin-username"
                    type="text"
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    placeholder="Masukkan username"
                    className="w-full rounded-lg border border-white/15 bg-[#0E1628] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-400 focus:outline-none min-h-[42px]"
                  />
                </div>

                <div>
                  <label htmlFor="admin-password" className="block text-xs font-medium text-slate-300 mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={needsSetup ? 'new-password' : 'current-password'}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder={needsSetup ? 'Minimal 6 karakter' : 'Masukkan password'}
                      className="w-full rounded-lg border border-white/15 bg-[#0E1628] pl-3.5 pr-10 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-400 focus:outline-none min-h-[42px]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {needsSetup && (
                  <div>
                    <label htmlFor="admin-confirm-password" className="block text-xs font-medium text-slate-300 mb-1">
                      Konfirmasi Password
                    </label>
                    <input
                      id="admin-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Ulangi password"
                      className="w-full rounded-lg border border-white/15 bg-[#0E1628] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-400 focus:outline-none min-h-[42px]"
                    />
                  </div>
                )}

                {authError && (
                  <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 text-white hover:bg-blue-500 transition-colors cursor-pointer min-h-[44px] disabled:opacity-60"
                >
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {authBusy
                      ? 'Memproses...'
                      : needsSetup
                      ? 'Simpan & Masuk ke Admin'
                      : 'Masuk Panel Admin'}
                  </span>
                </button>
              </>
            )}
          </form>
        ) : (
          <>
            {/* Mode Tabs */}
            <div className="flex items-center gap-2 border-b border-white/10 bg-[#0A101E] px-4 py-2.5 sm:px-6 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setTab('matches')}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer min-h-[40px] ${
                  tab === 'matches'
                    ? 'bg-blue-600 text-white'
                    : 'border border-white/10 bg-[#0E1628] text-slate-300 hover:text-white'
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
                    ? 'bg-blue-600 text-white'
                    : 'border border-white/10 bg-[#0E1628] text-slate-300 hover:text-white'
                }`}
              >
                <UploadCloud className="h-4 w-4" aria-hidden="true" />
                <span>Unggah &amp; Kelola File</span>
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto bg-[#090F1D] p-4 sm:p-6 space-y-6">
          {tab === 'matches' ? (
            <>
              {/* Add New Match Form */}
              <form
                onSubmit={handleSubmitNewMatch}
                className="rounded-2xl border border-white/10 bg-[#0E1628] p-4 sm:p-5 space-y-4"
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
                      className="w-full rounded-lg border border-white/15 bg-[#090F1D] px-3 py-2 text-sm text-white min-h-[42px]"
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
                      list="round-suggestions"
                      value={round}
                      onChange={(e) => setRound(e.target.value)}
                      placeholder="Contoh: Penyisihan Group A"
                      className="w-full rounded-lg border border-white/15 bg-[#090F1D] px-3 py-2 text-sm text-white min-h-[42px]"
                    />
                    <datalist id="round-suggestions">
                      <option value="Penyisihan Group A" />
                      <option value="Penyisihan Group B" />
                      <option value="Round Robin" />
                      <option value="Perempat Final" />
                      <option value="Semifinal" />
                      <option value="Perebutan Juara 3" />
                      <option value="Final" />
                    </datalist>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Status Pertandingan</label>
                    <select
                      value={status}
                      onChange={(e) =>
                        setStatus(e.target.value as 'terjadwal' | 'berlangsung' | 'selesai')
                      }
                      className="w-full rounded-lg border border-white/15 bg-[#090F1D] px-3 py-2 text-sm text-white min-h-[42px]"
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
                      className="w-full rounded-lg border border-white/15 bg-[#090F1D] px-3 py-2 text-sm text-white min-h-[42px]"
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
                      className="w-full rounded-lg border border-white/15 bg-[#090F1D] px-3 py-2 text-sm text-white min-h-[42px]"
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
                      <label className="block text-xs text-slate-400 mb-1">{scoreLabelA}</label>
                      <input
                        type="number"
                        min={0}
                        value={scoreA}
                        onChange={(e) => setScoreA(e.target.value)}
                        placeholder="-"
                        className="w-full rounded-lg border border-white/15 bg-[#090F1D] px-3 py-2 text-sm text-white font-mono tabular-nums min-h-[42px]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">{scoreLabelB}</label>
                      <input
                        type="number"
                        min={0}
                        value={scoreB}
                        onChange={(e) => setScoreB(e.target.value)}
                        placeholder="-"
                        className="w-full rounded-lg border border-white/15 bg-[#090F1D] px-3 py-2 text-sm text-white font-mono tabular-nums min-h-[42px]"
                      />
                    </div>
                  </div>
                </div>

                {/* Sport-Specific Inputs (Voli, Bulu Tangkis, Tenis Meja, Futsal Anak) */}
                <MatchDetailInputs
                  sportBranch={sportBranch}
                  teamA={teamA}
                  teamB={teamB}
                  volley={volleyDraft}
                  onChangeVolley={handleNewVolleyChange}
                  badminton={badmintonDraft}
                  onChangeBadminton={handleNewBadmintonChange}
                  tableTennis={ttDraft}
                  onChangeTableTennis={handleNewTTChange}
                  goalScorers={goalScorersDraft}
                  onChangeGoalScorers={handleNewGoalScorersChange}
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Tanggal</label>
                    <input
                      type="text"
                      value={dateLabel}
                      onChange={(e) => setDateLabel(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-[#090F1D] px-3 py-2 text-sm text-white min-h-[42px]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Waktu</label>
                    <input
                      type="text"
                      value={timeLabel}
                      onChange={(e) => setTimeLabel(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-[#090F1D] px-3 py-2 text-sm text-white min-h-[42px]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Lokasi / Lapangan</label>
                    <input
                      type="text"
                      value={venue}
                      onChange={(e) => setVenue(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-[#090F1D] px-3 py-2 text-sm text-white min-h-[42px]"
                    />
                  </div>
                </div>

                {matchError && (
                  <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                    {matchError}
                  </p>
                )}

                {matchNotice && (
                  <div className="flex items-center gap-2 rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs text-blue-200">
                    <CheckCircle2 className="h-4 w-4 text-blue-400 shrink-0" />
                    <span>{matchNotice}</span>
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingMatch}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-blue-500 transition-colors cursor-pointer min-h-[44px]"
                  >
                    <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                    <span>{savingMatch ? 'Menyimpan...' : 'Simpan Jadwal & Hasil'}</span>
                  </button>
                </div>
              </form>

              {/* Existing Matches Quick Score Editor */}
              <div className="rounded-2xl border border-white/10 bg-[#0E1628] p-4 sm:p-5">
                <h3 className="font-display text-base font-semibold text-white mb-3">
                  Update Skor &amp; Status Pertandingan ({matches.length})
                </h3>

                <div className="space-y-3">
                  {matches.map((m) => {
                    const draft = edits[m.id] || buildEditFromMatch(m);
                    const isSaved = savedMatchId === m.id;
                    const cat = getSportCategory(m.sportBranch);

                    return (
                      <div
                        key={m.id}
                        className="rounded-xl border border-white/10 bg-[#090F1D] p-3.5 space-y-3"
                      >
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-blue-400">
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
                              className="w-14 rounded-lg border border-white/15 bg-[#0E1628] px-2 py-1.5 text-center font-mono text-sm text-white tabular-nums min-h-[38px]"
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
                              className="w-14 rounded-lg border border-white/15 bg-[#0E1628] px-2 py-1.5 text-center font-mono text-sm text-white tabular-nums min-h-[38px]"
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
                              className="rounded-lg border border-white/15 bg-[#0E1628] px-2.5 py-1.5 text-xs text-white min-h-[38px]"
                            >
                              <option value="terjadwal">Terjadwal</option>
                              <option value="berlangsung">Berlangsung</option>
                              <option value="selesai">Selesai</option>
                            </select>

                            <button
                              type="button"
                              onClick={() => void handleSaveInlineMatch(m)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 transition-colors cursor-pointer min-h-[40px]"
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
                              className="inline-flex items-center justify-center rounded-lg border border-rose-500/20 bg-rose-500/10 p-2 text-rose-300 hover:bg-rose-500/20 cursor-pointer min-h-[40px] min-w-[40px]"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        {cat !== 'other' && (
                          <MatchDetailInputs
                            compact
                            sportBranch={m.sportBranch}
                            teamA={m.teamA}
                            teamB={m.teamB}
                            volley={draft.volley}
                            onChangeVolley={(nextVolley) => {
                              const d = deriveVolleyWins(nextVolley);
                              setEdits((prev) => ({
                                ...prev,
                                [m.id]: {
                                  ...draft,
                                  volley: nextVolley,
                                  scoreA: d ? String(d.a) : draft.scoreA,
                                  scoreB: d ? String(d.b) : draft.scoreB,
                                },
                              }));
                            }}
                            badminton={draft.badminton}
                            onChangeBadminton={(nextBadminton) => {
                              const d = deriveBadmintonWins(nextBadminton);
                              setEdits((prev) => ({
                                ...prev,
                                [m.id]: {
                                  ...draft,
                                  badminton: nextBadminton,
                                  scoreA: d ? String(d.a) : draft.scoreA,
                                  scoreB: d ? String(d.b) : draft.scoreB,
                                },
                              }));
                            }}
                            tableTennis={draft.tableTennis}
                            onChangeTableTennis={(nextTT) => {
                              const d = deriveTTWins(nextTT);
                              setEdits((prev) => ({
                                ...prev,
                                [m.id]: {
                                  ...draft,
                                  tableTennis: nextTT,
                                  scoreA: d ? String(d.a) : draft.scoreA,
                                  scoreB: d ? String(d.b) : draft.scoreB,
                                },
                              }));
                            }}
                            goalScorers={draft.goalScorers}
                            onChangeGoalScorers={(nextScorers) => {
                              let a = 0;
                              let b = 0;
                              for (const row of nextScorers) {
                                const g = Math.max(1, Number(row.goals) || 1);
                                if (row.team === 'A') a += g;
                                else b += g;
                              }
                              setEdits((prev) => ({
                                ...prev,
                                [m.id]: {
                                  ...draft,
                                  goalScorers: nextScorers,
                                  scoreA: nextScorers.length > 0 ? String(a) : draft.scoreA,
                                  scoreB: nextScorers.length > 0 ? String(b) : draft.scoreB,
                                },
                              }));
                            }}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Upload File Box */}
              <div className="rounded-2xl border border-white/10 bg-[#0E1628] p-4 sm:p-5 space-y-4">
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
                      className="w-full rounded-lg border border-white/15 bg-[#090F1D] px-3 py-2 text-sm text-white min-h-[42px]"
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
                      className="w-full rounded-lg border border-white/15 bg-[#090F1D] px-3 py-2 text-sm text-white placeholder:text-slate-500 min-h-[42px]"
                    />
                  </div>

                  {uploadCategory === 'peserta' && (
                    <>
                      <div>
                        <label className="block text-xs text-slate-400 mb-1">Cabang Lomba</label>
                        <select
                          value={uploadBranch}
                          onChange={(e) => setUploadBranch(e.target.value)}
                          className="w-full rounded-lg border border-white/15 bg-[#090F1D] px-3 py-2 text-sm text-white min-h-[42px]"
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
                          className="w-full rounded-lg border border-white/15 bg-[#090F1D] px-3 py-2 text-sm text-white min-h-[42px]"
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
                  className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-white/15 bg-[#090F1D] px-4 py-7 text-center hover:border-blue-400/60 transition-colors cursor-pointer"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*,video/*,application/pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.json"
                    className="sr-only"
                    onChange={(e) => void handleAdminUpload(e.target.files)}
                  />
                  <UploadCloud className="h-9 w-9 text-blue-400" aria-hidden="true" />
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
                  <div className="flex items-center gap-2 rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs text-blue-200">
                    <CheckCircle2 className="h-4 w-4 text-blue-400 shrink-0" />
                    <span>{uploadNotice}</span>
                  </div>
                )}
              </div>

              {/* Quick Manage Existing Files */}
              <div className="rounded-2xl border border-white/10 bg-[#0E1628] p-4 sm:p-5">
                <h3 className="font-display text-base font-semibold text-white mb-3">
                  Daftar Berkas Terdaftar ({files.length})
                </h3>
                <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                  {files.map((file) => {
                    const canHero = file.mediaKind === 'image' || file.mediaKind === 'video';
                    return (
                      <div
                        key={file.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#090F1D] px-3.5 py-2.5"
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
                            className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs text-white hover:bg-white/15 cursor-pointer min-h-[38px]"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Lihat</span>
                          </button>

                          {canHero && !file.isHeroActive && (
                            <button
                              type="button"
                              onClick={() => void onSetHero(file)}
                              className="inline-flex items-center gap-1 rounded-lg border border-blue-500/30 bg-blue-500/10 px-2.5 py-1.5 text-xs text-sky-300 hover:bg-blue-500/20 cursor-pointer min-h-[38px]"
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
                              className="inline-flex items-center justify-center rounded-lg border border-rose-500/20 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20 cursor-pointer min-h-[38px] min-w-[38px]"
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
          </>
        )}
      </div>
    </div>
  );
}
