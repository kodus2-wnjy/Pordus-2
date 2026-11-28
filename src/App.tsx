import { useCallback, useEffect, useState } from 'react';
import AboutAndSports from './components/AboutAndSports';
import AdminModal, { AdminTab } from './components/AdminModal';
import CommentsSection from './components/CommentsSection';
import FilePreviewModal from './components/FilePreviewModal';
import GallerySection from './components/GallerySection';
import GroupsAndStandingsSection from './components/GroupsAndStandingsSection';
import HeroSection from './components/HeroSection';
import MobileBottomNav from './components/MobileBottomNav';
import Navbar from './components/Navbar';
import ParticipantsSection from './components/ParticipantsSection';
import RulesAndScheduleSection from './components/RulesAndScheduleSection';
import {
  BadmintonScores,
  CommentRecord,
  FileRecord,
  GoalScorer,
  MatchRecord,
  SetScores,
  TableTennisPartai,
} from './types';

export default function App() {
  const [files, setFiles] = useState<FileRecord[]>([]);
  const [comments, setComments] = useState<CommentRecord[]>([]);
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeSportBranch, setActiveSportBranch] = useState<string>('Semua');
  const [previewFile, setPreviewFile] = useState<FileRecord | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminTab, setAdminTab] = useState<AdminTab>('matches');
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUsername, setAdminUsername] = useState<string | null>(null);

  const fetchAllData = useCallback(async () => {
    try {
      const [filesRes, commentsRes, matchesRes] = await Promise.all([
        fetch('/api/files'),
        fetch('/api/comments'),
        fetch('/api/matches'),
      ]);

      if (filesRes.ok) {
        const fData = await filesRes.json();
        setFiles(Array.isArray(fData.files) ? fData.files : []);
      }
      if (commentsRes.ok) {
        const cData = await commentsRes.json();
        setComments(Array.isArray(cData.comments) ? cData.comments : []);
      }
      if (matchesRes.ok) {
        const mData = await matchesRes.json();
        setMatches(Array.isArray(mData.matches) ? mData.matches : []);
      }
    } catch {
      // Keep current state on transient network errors
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshFiles = useCallback(async () => {
    try {
      const [filesRes, matchesRes] = await Promise.all([
        fetch('/api/files'),
        fetch('/api/matches'),
      ]);
      if (filesRes.ok) {
        const data = await filesRes.json();
        setFiles(Array.isArray(data.files) ? data.files : []);
      }
      if (matchesRes.ok) {
        const mData = await matchesRes.json();
        setMatches(Array.isArray(mData.matches) ? mData.matches : []);
      }
    } catch {
      // Ignore transient refresh failure
    }
  }, []);

  useEffect(() => {
    void fetchAllData();

    const handleFocus = () => void refreshFiles();
    window.addEventListener('focus', handleFocus);
    const timer = window.setInterval(() => void refreshFiles(), 15000);

    return () => {
      window.removeEventListener('focus', handleFocus);
      window.clearInterval(timer);
    };
  }, [fetchAllData, refreshFiles]);

  function openAdmin(tab: AdminTab = 'matches') {
    setAdminTab(tab);
    setAdminOpen(true);
  }

  function handleAdminLoginSuccess(token: string, username: string) {
    setAdminToken(token);
    setAdminUsername(username);
  }

  async function handleAdminLogout() {
    if (adminToken) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` },
        });
      } catch {
        // Ignore network errors on logout
      }
    }
    setAdminToken(null);
    setAdminUsername(null);
  }

  function getAuthHeaders(includeJson = false): Record<string, string> {
    const headers: Record<string, string> = {};
    if (includeJson) headers['Content-Type'] = 'application/json';
    if (adminToken) headers['Authorization'] = `Bearer ${adminToken}`;
    return headers;
  }

  async function handleDeleteFile(id: string) {
    const res = await fetch(`/api/files/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(false),
    });
    if (res.status === 401) {
      setAdminToken(null);
      setAdminUsername(null);
      throw new Error('Sesi admin berakhir. Silakan login kembali.');
    }
    if (res.ok) {
      setFiles((prev) => prev.filter((f) => f.id !== id));
    }
  }

  async function handleSetHero(file: FileRecord) {
    const res = await fetch(`/api/files/${encodeURIComponent(file.id)}`, {
      method: 'PATCH',
      headers: getAuthHeaders(true),
      body: JSON.stringify({ isHeroActive: true }),
    });
    if (res.status === 401) {
      setAdminToken(null);
      setAdminUsername(null);
      throw new Error('Sesi admin berakhir. Silakan login kembali.');
    }
    if (res.ok) {
      await refreshFiles();
    }
  }

  async function handleAddComment(payload: { name: string; rw: string; message: string }) {
    const res = await fetch('/api/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Gagal mengirim komentar.');
    }
    if (data.comment) {
      setComments((prev) => [data.comment, ...prev]);
    }
  }

  async function handleAddMatch(payload: {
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
    status?: 'terjadwal' | 'berlangsung' | 'selesai';
  }) {
    const res = await fetch('/api/matches', {
      method: 'POST',
      headers: getAuthHeaders(true),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      if (res.status === 401) {
        setAdminToken(null);
        setAdminUsername(null);
      }
      throw new Error(data.error || 'Gagal menyimpan jadwal pertandingan.');
    }
    if (data.match) {
      setMatches((prev) => [data.match, ...prev]);
    }
  }

  async function handleUpdateMatch(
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
  ) {
    const res = await fetch(`/api/matches/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: getAuthHeaders(true),
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      if (res.status === 401) {
        setAdminToken(null);
        setAdminUsername(null);
      }
      throw new Error(data.error || 'Gagal memperbarui skor.');
    }
    if (data.match) {
      setMatches((prev) => prev.map((m) => (m.id === id ? data.match : m)));
    }
  }

  async function handleDeleteMatch(id: string) {
    const res = await fetch(`/api/matches/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(false),
    });
    if (res.status === 401) {
      setAdminToken(null);
      setAdminUsername(null);
      return;
    }
    if (res.ok) {
      setMatches((prev) => prev.filter((m) => m.id !== id));
    }
  }

  const activeHeroFile =
    files.find((f) => f.isHeroActive && (f.mediaKind === 'image' || f.mediaKind === 'video')) ||
    files.find((f) => f.category === 'hero' && (f.mediaKind === 'image' || f.mediaKind === 'video'));

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 flex flex-col pb-14 md:pb-0">
      <Navbar
        onOpenAdmin={() => openAdmin('matches')}
        isAdmin={Boolean(adminToken)}
        adminUsername={adminUsername}
      />

      <main className="flex-1">
        <HeroSection
          heroFile={activeHeroFile}
          onPreviewHero={(file) => setPreviewFile(file)}
        />

        <AboutAndSports
          onSelectSportBranch={(branch) => setActiveSportBranch(branch)}
        />

        <ParticipantsSection
          files={files}
          activeBranch={activeSportBranch}
          onChangeBranch={setActiveSportBranch}
          onPreviewFile={(file) => setPreviewFile(file)}
        />

        <RulesAndScheduleSection
          files={files}
          matches={matches}
          onPreviewFile={(file) => setPreviewFile(file)}
        />

        <GroupsAndStandingsSection matches={matches} />

        <GallerySection
          files={files}
          onPreviewFile={(file) => setPreviewFile(file)}
        />

        <CommentsSection
          comments={comments}
          onSubmitComment={handleAddComment}
        />
      </main>

      <footer className="border-t border-white/10 bg-[#070B14] py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 text-xs text-slate-400">
          <div className="text-center sm:text-left">
            <p className="font-display text-sm font-semibold text-white">
              PORDUS II WANAJAYA KE-IV 2026
            </p>
            <p className="mt-1">
              Desa Wanajaya, Kecamatan Cibitung, Bekasi · Tuan Rumah RW 017 Pesona Gading Cibitung
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <a href="#beranda" className="hover:text-blue-400 transition-colors min-h-[36px] inline-flex items-center">
              Beranda
            </a>
            <a href="#peraturan" className="hover:text-blue-400 transition-colors min-h-[36px] inline-flex items-center">
              Peraturan
            </a>
            <a href="#jadwal" className="hover:text-blue-400 transition-colors min-h-[36px] inline-flex items-center">
              Jadwal &amp; Hasil
            </a>
            <button
              type="button"
              onClick={() => openAdmin('matches')}
              className="text-blue-400 hover:text-blue-300 font-medium transition-colors cursor-pointer min-h-[36px] inline-flex items-center"
            >
              Panel Admin
            </button>
          </div>
        </div>
      </footer>

      <MobileBottomNav />

      {loading && (
        <div className="sr-only" aria-live="polite">
          Memuat data turnamen dan berkas...
        </div>
      )}

      <AdminModal
        open={adminOpen}
        initialTab={adminTab}
        adminToken={adminToken}
        adminUsername={adminUsername}
        onLoginSuccess={handleAdminLoginSuccess}
        onLogout={handleAdminLogout}
        files={files}
        matches={matches}
        onClose={() => setAdminOpen(false)}
        onAddMatch={handleAddMatch}
        onUpdateMatch={handleUpdateMatch}
        onDeleteMatch={handleDeleteMatch}
        onUploadFiles={refreshFiles}
        onDeleteFile={handleDeleteFile}
        onSetHero={handleSetHero}
        onPreviewFile={(file) => setPreviewFile(file)}
      />

      <FilePreviewModal
        file={previewFile}
        isAdmin={Boolean(adminToken)}
        onClose={() => setPreviewFile(null)}
        onDelete={handleDeleteFile}
        onSetHero={handleSetHero}
      />
    </div>
  );
}
