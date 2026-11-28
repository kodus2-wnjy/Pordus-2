export type FileCategory = 'galeri' | 'peserta' | 'peraturan' | 'jadwal' | 'hero';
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

export interface SetScores {
  set1A: number | null;
  set1B: number | null;
  set2A: number | null;
  set2B: number | null;
  set3A: number | null;
  set3B: number | null;
}

export interface BadmintonScores {
  ganda1A: number | null;
  ganda1B: number | null;
  ganda1PlayerA?: string;
  ganda1PlayerB?: string;
  ganda2A: number | null;
  ganda2B: number | null;
  ganda2PlayerA?: string;
  ganda2PlayerB?: string;
  ganda3A: number | null;
  ganda3B: number | null;
  ganda3PlayerA?: string;
  ganda3PlayerB?: string;
}

export interface TableTennisSet {
  a: number | null;
  b: number | null;
}

export type TableTennisPartaiLabel =
  | 'Ganda 1'
  | 'Tunggal 1'
  | 'Ganda 2'
  | 'Tunggal 2'
  | 'Ganda 3';

export interface TableTennisPartai {
  label: TableTennisPartaiLabel;
  playerA?: string;
  playerB?: string;
  sets: TableTennisSet[];
}

export interface GoalScorer {
  team: 'A' | 'B';
  playerName: string;
  goals: number;
  minute?: string;
}

export interface MatchRecord {
  id: string;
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
}

export interface CreateMatchPayload {
  sportBranch: string;
  round: string;
  teamA: string;
  teamB: string;
  dateLabel: string;
  timeLabel: string;
  venue: string;
  status: 'terjadwal' | 'berlangsung';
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
  'RW 021',
  'RW 022',
  'RW 023',
  'RW 025',
  'RW 030',
] as const;

export interface SportGroupEntry {
  name: string;
  teams: string[];
}

export interface SportDivisionConfig {
  sportBranch: (typeof SPORT_BRANCHES)[number];
  displayTitle: string;
  format: 'groups' | 'round_robin';
  formatNote: string;
  groups: SportGroupEntry[];
}

export const SPORT_GROUP_CONFIG: SportDivisionConfig[] = [
  {
    sportBranch: 'Voli Putra',
    displayTitle: 'Bola Voli Putra',
    format: 'groups',
    formatNote: 'Sistem Penyisihan 2 Group (Group A & Group B)',
    groups: [
      { name: 'Group A', teams: ['RW 013', 'RW 016', 'RW 025', 'RW 030'] },
      { name: 'Group B', teams: ['RW 025', 'RW 017', 'RW 021', 'RW 022'] },
    ],
  },
  {
    sportBranch: 'Bulu Tangkis Putra',
    displayTitle: 'Bulu Tangkis Putra',
    format: 'groups',
    formatNote: 'Sistem Penyisihan 2 Group (Group A & Group B)',
    groups: [
      { name: 'Group A', teams: ['RW 013', 'RW 017', 'RW 030'] },
      { name: 'Group B', teams: ['RW 015', 'RW 016', 'RW 022', 'RW 025'] },
    ],
  },
  {
    sportBranch: 'Bulu Tangkis Putri',
    displayTitle: 'Bulu Tangkis Putri',
    format: 'groups',
    formatNote: 'Sistem Penyisihan 2 Group (Group A & Group B)',
    groups: [
      { name: 'Group A', teams: ['RW 016', 'RW 022', 'RW 030'] },
      { name: 'Group B', teams: ['RW 013', 'RW 015', 'RW 017', 'RW 025'] },
    ],
  },
  {
    sportBranch: 'Tenis Meja',
    displayTitle: 'Tenis Meja',
    format: 'groups',
    formatNote: 'Sistem Penyisihan 2 Group (Group A & Group B)',
    groups: [
      { name: 'Group A', teams: ['RW 023', 'RW 017', 'RW 022', 'RW 025'] },
      { name: 'Group B', teams: ['RW 015', 'RW 016', 'RW 021', 'RW 030'] },
    ],
  },
  {
    sportBranch: 'Voli Putri',
    displayTitle: 'Voli Putri',
    format: 'round_robin',
    formatNote:
      'Memakai sistem Round Robin tanpa pembagian group. Juara ditentukan dari peringkat akhir klasemen.',
    groups: [
      {
        name: 'Klasemen Round Robin (Tanpa Pembagian Group)',
        teams: ['RW 013', 'RW 015', 'RW 017', 'RW 022', 'RW 025'],
      },
    ],
  },
  {
    sportBranch: 'Futsal Anak',
    displayTitle: 'Futsal Anak',
    format: 'round_robin',
    formatNote:
      'Memakai sistem Round Robin tanpa pembagian group. Juara ditentukan dari peringkat akhir klasemen.',
    groups: [
      {
        name: 'Klasemen Round Robin (Tanpa Pembagian Group)',
        teams: ['RW 013', 'RW 017', 'RW 021', 'RW 025'],
      },
    ],
  },
];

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
