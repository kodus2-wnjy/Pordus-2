import { useCallback, useEffect, useState } from 'react';
import AboutAndSports from './components/AboutAndSports';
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
  CommentRecord,
  CreateMatchPayload,
  FileRecord,
  MatchRecord,
} from './types';

export default function App() {
  const [files, setFiles] = useState<FileRecord[]>([]);
  const [comments, setComments] = useState<CommentRecord[]>([]);
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeSportBranch, setActiveSportBranch] = useState<string>('Semua');
  const [previewFile, setPreviewFile] = useState<FileRecord | null>(null);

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

  async function handleAddMatch(payload: CreateMatchPayload) {
    const res = await fetch('/api/matches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Gagal menyimpan jadwal pertandingan.');
    }
    if (data.match) {
      setMatches((prev) => [data.match, ...prev]);
    }
  }

  const activeHeroFile =
    files.find((f) => f.isHeroActive && (f.mediaKind === 'image' || f.mediaKind === 'video')) ||
    files.find((f) => f.category === 'hero' && (f.mediaKind === 'image' || f.mediaKind === 'video'));

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 flex flex-col pb-14 md:pb-0">
      <Navbar />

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
          onAddMatch={handleAddMatch}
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
            <a href="#galeri" className="hover:text-blue-400 transition-colors min-h-[36px] inline-flex items-center">
              Galeri
            </a>
          </div>
        </div>
      </footer>

      <MobileBottomNav />

      {loading && (
        <div className="sr-only" aria-live="polite">
          Memuat data turnamen dan berkas...
        </div>
      )}

      <FilePreviewModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
      />
    </div>
  );
}
