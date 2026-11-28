import { useCallback, useEffect, useState } from 'react';
import AboutAndSports from './components/AboutAndSports';
import AdminModal, { AdminTab } from './components/AdminModal';
import CommentsSection from './components/CommentsSection';
import FilePreviewModal from './components/FilePreviewModal';
import GallerySection from './components/GallerySection';
import HeroSection from './components/HeroSection';
import Navbar from './components/Navbar';
import ParticipantsSection from './components/ParticipantsSection';
import RulesAndScheduleSection from './components/RulesAndScheduleSection';
import UploadModal from './components/UploadModal';
import {
  CommentRecord,
  FileRecord,
  MatchRecord,
  UploadCategoryChoice,
} from './types';

export default function App() {
  const [files, setFiles] = useState<FileRecord[]>([]);
  const [comments, setComments] = useState<CommentRecord[]>([]);
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadCategory, setUploadCategory] = useState<UploadCategoryChoice>('auto');
  const [activeSportBranch, setActiveSportBranch] = useState<string>('Semua');
  const [previewFile, setPreviewFile] = useState<FileRecord | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminTab, setAdminTab] = useState<AdminTab>('matches');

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
      const res = await fetch('/api/files');
      if (res.ok) {
        const data = await res.json();
        setFiles(Array.isArray(data.files) ? data.files : []);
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

  function openUploadWithCategory(cat: UploadCategoryChoice) {
    setUploadCategory(cat);
    setUploadModalOpen(true);
  }

  function handleUploadComplete(uploaded: FileRecord[]) {
    if (uploaded.length === 0) return;
    void refreshFiles();
  }

  async function handleDeleteFile(id: string) {
    const res = await fetch(`/api/files/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setFiles((prev) => prev.filter((f) => f.id !== id));
    }
  }

  async function handleSetHero(file: FileRecord) {
    const res = await fetch(`/api/files/${encodeURIComponent(file.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isHeroActive: true }),
    });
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
    dateLabel: string;
    timeLabel: string;
    venue: string;
    status?: 'terjadwal' | 'berlangsung' | 'selesai';
  }) {
    const res = await fetch('/api/matches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.match) {
        setMatches((prev) => [data.match, ...prev]);
      }
    }
  }

  async function handleUpdateMatch(
    id: string,
    payload: {
      scoreA: number | null;
      scoreB: number | null;
      status: 'terjadwal' | 'berlangsung' | 'selesai';
    }
  ) {
    const res = await fetch(`/api/matches/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.match) {
        setMatches((prev) => prev.map((m) => (m.id === id ? data.match : m)));
      }
    }
  }

  async function handleDeleteMatch(id: string) {
    const res = await fetch(`/api/matches/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setMatches((prev) => prev.filter((m) => m.id !== id));
    }
  }

  const activeHeroFile =
    files.find((f) => f.isHeroActive && (f.mediaKind === 'image' || f.mediaKind === 'video')) ||
    files.find((f) => f.category === 'hero' && (f.mediaKind === 'image' || f.mediaKind === 'video'));

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100 flex flex-col">
      <Navbar onOpenAdmin={() => openAdmin('matches')} />

      <main className="flex-1">
        <HeroSection
          heroFile={activeHeroFile}
          onOpenAdmin={() => openAdmin('upload')}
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
          onQuickUploadTeam={(branch) => {
            setActiveSportBranch(branch);
            openUploadWithCategory('peserta');
          }}
        />

        <RulesAndScheduleSection
          files={files}
          matches={matches}
          onPreviewFile={(file) => setPreviewFile(file)}
          onUploadRules={() => openUploadWithCategory('peraturan')}
          onUploadSchedule={() => openUploadWithCategory('jadwal')}
          onAddMatch={handleAddMatch}
        />

        <GallerySection
          files={files}
          onPreviewFile={(file) => setPreviewFile(file)}
          onDeleteFile={handleDeleteFile}
          onOpenUploadGallery={() => openUploadWithCategory('galeri')}
        />

        <CommentsSection
          comments={comments}
          onSubmitComment={handleAddComment}
        />
      </main>

      <footer className="border-t border-white/10 bg-[#070A12] py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 text-xs text-slate-400">
          <div className="text-center sm:text-left">
            <p className="font-display text-sm font-semibold text-white">
              PORDUS II WANAJAYA KE-IV 2026
            </p>
            <p className="mt-1">
              Desa Wanajaya, Kecamatan Cibitung, Bekasi · Tuan Rumah RW 017 Pesona Gading Cibitung
            </p>
          </div>
          <div className="flex items-center gap-4">
            <a href="#beranda" className="hover:text-white transition-colors">
              Beranda
            </a>
            <a href="#peraturan" className="hover:text-white transition-colors">
              Peraturan
            </a>
            <a href="#jadwal" className="hover:text-white transition-colors">
              Jadwal &amp; Hasil
            </a>
            <button
              type="button"
              onClick={() => openAdmin('matches')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Panel Admin
            </button>
          </div>
        </div>
      </footer>

      {loading && (
        <div className="sr-only" aria-live="polite">
          Memuat data turnamen dan berkas...
        </div>
      )}

      <AdminModal
        open={adminOpen}
        initialTab={adminTab}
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

      <UploadModal
        open={uploadModalOpen}
        initialCategory={uploadCategory}
        initialSportBranch={activeSportBranch}
        onClose={() => setUploadModalOpen(false)}
        onUploadComplete={handleUploadComplete}
      />

      <FilePreviewModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
        onDelete={handleDeleteFile}
        onSetHero={handleSetHero}
      />
    </div>
  );
}
