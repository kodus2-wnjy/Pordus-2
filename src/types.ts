export type FileCategory = 'galeri' | 'peserta' | 'peraturan' | 'jadwal' | 'hero';
export type UploadCategoryChoice = 'auto' | FileCategory;
export type MediaKind = 'image' | 'pdf' | 'video' | 'spreadsheet' | 'document';

export interface FileRecord {
  id: string;
  title: string;
  originalName: string;
  storedName: string;
  url: string;
  mimeType: string;
  mediaKind: MediaKind;
  size: number;
  category: FileCategory;
  sportBranch?: string;
  rw?: string;
  location?: string;
  description?: string;
  isHeroActive?: boolean;
  isBuiltIn?: boolean;
  createdAt: string;
}

export interface CommentRecord {
  id: string;
  name: string;
  rw: string;
  message: string;
  createdAt: string;
}

export interface MatchRecord {
  id: string;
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
}

export const SPORT_BRANCHES = [
  'Bulu Tangkis Putra',
  'Bulu Tangkis Putri',
  'Voli Putra',
  'Voli Putri',
  'Tenis Meja',
  'Futsal Anak',
] as const;

export const RW_OPTIONS = [
  'RW 008',
  'RW 009',
  'RW 010',
  'RW 011',
  'RW 012',
  'RW 013',
  'RW 014',
  'RW 015',
  'RW 016',
  'RW 017',
  'RW 018',
  'RW 019',
] as const;

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, idx);
  return `${value >= 10 || idx === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[idx]}`;
}

export function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export const CATEGORY_LABELS: Record<FileCategory, string> = {
  galeri: 'Galeri Dokumentasi',
  peserta: 'Foto Peserta',
  peraturan: 'Peraturan & Dokumen',
  jadwal: 'Jadwal & Hasil',
  hero: 'Banner Utama',
};
