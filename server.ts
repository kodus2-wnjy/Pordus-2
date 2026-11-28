import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import crypto from 'crypto';

type FileCategory = 'galeri' | 'peserta' | 'peraturan' | 'jadwal' | 'hero';
type MediaKind = 'image' | 'pdf' | 'video' | 'spreadsheet' | 'document';

interface FileRecord {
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

interface CommentRecord {
  id: string;
  name: string;
  rw: string;
  message: string;
  createdAt: string;
}

interface SetScores {
  set1A: number | null;
  set1B: number | null;
  set2A: number | null;
  set2B: number | null;
  set3A: number | null;
  set3B: number | null;
}

interface BadmintonScores {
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

interface TableTennisSet {
  a: number | null;
  b: number | null;
}

interface TableTennisPartai {
  label: 'Ganda 1' | 'Tunggal 1' | 'Ganda 2' | 'Tunggal 2' | 'Ganda 3';
  playerA?: string;
  playerB?: string;
  sets: TableTennisSet[];
}

interface GoalScorer {
  team: 'A' | 'B';
  playerName: string;
  goals: number;
  minute?: string;
}

interface MatchRecord {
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

interface AdminCredential {
  username: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

interface DbSchema {
  files: FileRecord[];
  comments: CommentRecord[];
  matches: MatchRecord[];
  adminCredential?: AdminCredential;
}

const ROOT_DIR = process.cwd();
const UPLOADS_DIR = path.join(ROOT_DIR, 'uploads');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

const ADMIN_SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
const revokedTokenIds = new Set<string>();

function stripMatchingQuotes(value: string): string {
  const trimmed = value.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")) ||
      (trimmed.startsWith('“') && trimmed.endsWith('”')) ||
      (trimmed.startsWith('‘') && trimmed.endsWith('’')))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function getConfiguredEnvAdmin(): {
  configured: boolean;
  username: string;
  hasCustomUsername: boolean;
  passwordCandidates: string[];
} {
  const rawPass = process.env.ADMIN_PASSWORD || '';
  const trimmedPass = rawPass.trim();
  const unquotedPass = stripMatchingQuotes(rawPass);
  const configured = unquotedPass.length > 0;

  const rawUser = process.env.ADMIN_USERNAME || '';
  const unquotedUser = stripMatchingQuotes(rawUser);
  const hasCustomUsername = unquotedUser.length > 0;
  const username = hasCustomUsername ? unquotedUser : 'admin';

  const passwordCandidates = Array.from(
    new Set([rawPass, trimmedPass, unquotedPass].filter((v) => v.length > 0))
  );

  return {
    configured,
    username,
    hasCustomUsername,
    passwordCandidates,
  };
}

function isEnvAdminConfigured(): boolean {
  return getConfiguredEnvAdmin().configured;
}

function sha256Buffer(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf-8').digest();
}

function verifyConstantTimeString(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256Buffer(a), sha256Buffer(b));
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPasswordHash(password: string, salt: string, storedHex: string): boolean {
  try {
    const derived = Buffer.from(hashPassword(password, salt), 'hex');
    const stored = Buffer.from(storedHex, 'hex');
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  } catch {
    return false;
  }
}

function createAdminToken(username: string): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + TOKEN_TTL_MS;
  const payload = {
    u: username,
    exp: expiresAt,
    jti: crypto.randomBytes(12).toString('hex'),
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return {
    token: `${encodedPayload}.${signature}`,
    expiresAt,
  };
}

function verifyAdminToken(req: express.Request): { username: string; jti: string } | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  const bufA = sha256Buffer(providedSig);
  const bufB = sha256Buffer(expectedSig);
  if (!crypto.timingSafeEqual(bufA, bufB)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf-8')
    ) as { u?: unknown; exp?: unknown; jti?: unknown };
    if (
      typeof parsed.u !== 'string' ||
      typeof parsed.exp !== 'number' ||
      typeof parsed.jti !== 'string'
    ) {
      return null;
    }
    if (parsed.exp <= Date.now()) return null;
    if (revokedTokenIds.has(parsed.jti)) return null;
    return { username: parsed.u, jti: parsed.jti };
  } catch {
    return null;
  }
}

function requireAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const session = verifyAdminToken(req);
  if (!session) {
    res.status(401).json({
      error: 'Akses ditolak. Silakan masuk sebagai Admin terlebih dahulu.',
    });
    return;
  }
  next();
}

fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(DATA_DIR, { recursive: true });

function inferMimeFromExt(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  const map: Record<string, string> = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.pdf': 'application/pdf',
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.mov': 'video/quicktime',
    '.csv': 'text/csv',
    '.txt': 'text/plain',
    '.json': 'application/json',
    '.xls': 'application/vnd.ms-excel',
    '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    '.doc': 'application/msword',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  };
  return map[ext] || 'application/octet-stream';
}

function inferMediaKind(mimeType: string, filename: string): MediaKind {
  const ext = path.extname(filename).toLowerCase();
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType === 'application/pdf' || ext === '.pdf') return 'pdf';
  if (mimeType.startsWith('video/')) return 'video';
  if (['.csv', '.xls', '.xlsx'].includes(ext) || mimeType.includes('spreadsheet') || mimeType.includes('csv')) {
    return 'spreadsheet';
  }
  return 'document';
}

function autoClassifyCategory(mediaKind: MediaKind, filename: string): FileCategory {
  const lower = filename.toLowerCase();
  if (lower.includes('jadwal') || lower.includes('hasil') || lower.includes('bagan') || lower.includes('skor')) {
    return 'jadwal';
  }
  if (lower.includes('peraturan') || lower.includes('juknis') || lower.includes('regulasi') || lower.includes('tata')) {
    return 'peraturan';
  }
  if (lower.includes('peserta') || lower.includes('kontingen') || lower.includes('tim') || lower.includes('rw')) {
    return mediaKind === 'image' ? 'peserta' : 'peraturan';
  }
  if (mediaKind === 'image' || mediaKind === 'video') return 'galeri';
  if (mediaKind === 'spreadsheet') return 'jadwal';
  return 'peraturan';
}

function createInitialDb(): DbSchema {
  const now = new Date().toISOString();
  const attachmentPdfPath = path.join(ROOT_DIR, 'public', 'assets', 'aistudio', 'Beranda_20261128_105334_0000_a063617a.pdf');
  const rulesPdfPath = path.join(ROOT_DIR, 'public', 'assets', 'aistudio', 'Peraturan_dan_petunjuk_teknis_PORDUS_II_Wanajaya_dda23dce.pdf');
  const initialFiles: FileRecord[] = [];

  if (fs.existsSync(rulesPdfPath)) {
    const stats = fs.statSync(rulesPdfPath);
    initialFiles.push({
      id: 'builtin-peraturan-teknis',
      title: 'Panduan Teknis & Peraturan Pertandingan PORDUS II Wanajaya',
      originalName: 'Peraturan_dan_petunjuk_teknis_PORDUS_II_Wanajaya.pdf',
      storedName: 'Peraturan_dan_petunjuk_teknis_PORDUS_II_Wanajaya_dda23dce.pdf',
      url: '/assets/aistudio/Peraturan_dan_petunjuk_teknis_PORDUS_II_Wanajaya_dda23dce.pdf',
      mimeType: 'application/pdf',
      mediaKind: 'pdf',
      size: stats.size,
      category: 'peraturan',
      description: 'Dokumen resmi Komite Olahraga Dusun II Wanajaya berisi BAB I–VI (Ketentuan Umum, Teknis Cabor, Klasemen, Protes, Sanksi & Denda WO Rp 250.000, serta Penghargaan).',
      isBuiltIn: true,
      createdAt: now,
    });
  }

  if (fs.existsSync(attachmentPdfPath)) {
    const stats = fs.statSync(attachmentPdfPath);
    initialFiles.push({
      id: 'builtin-lampiran-beranda',
      title: 'Lampiran Desain & Panduan Beranda PORDUS II 2026',
      originalName: 'Beranda_PORDUS_2_Wanajaya_2026.pdf',
      storedName: 'Beranda_20261128_105334_0000_a063617a.pdf',
      url: '/assets/aistudio/Beranda_20261128_105334_0000_a063617a.pdf',
      mimeType: 'application/pdf',
      mediaKind: 'pdf',
      size: stats.size,
      category: 'peraturan',
      description: 'Dokumen lampiran resmi yang menjadi acuan tata letak dan informasi Turnamen PORDUS II Wanajaya Ke-IV 2026.',
      isBuiltIn: true,
      createdAt: now,
    });
  }

  initialFiles.push(
    {
      id: 'builtin-hero-banner',
      title: 'Pembukaan Turnamen PORDUS II Wanajaya Ke-IV 2026',
      originalName: 'hero_pordus_stadium.jpg',
      storedName: 'hero_pordus_stadium_1795838363319.jpg',
      url: '/src/assets/images/hero_pordus_stadium_1795838363319.jpg',
      mimeType: 'image/jpeg',
      mediaKind: 'image',
      size: 425000,
      category: 'hero',
      location: 'RW 017 Pesona Gading Cibitung',
      description: 'Suasana pembukaan pertandingan antar RW di lingkungan Dusun II Desa Wanajaya, Kecamatan Cibitung, Bekasi.',
      isHeroActive: true,
      isBuiltIn: true,
      createdAt: now,
    },
    {
      id: 'builtin-team-bt-putra',
      title: 'Kontingen Bulu Tangkis Putra RW 015',
      originalName: 'team_badminton_putra_rw015.jpg',
      storedName: 'team_badminton_squad_1795838363891.jpg',
      url: '/src/assets/images/team_badminton_squad_1795838363891.jpg',
      mimeType: 'image/jpeg',
      mediaKind: 'image',
      size: 312000,
      category: 'peserta',
      sportBranch: 'Bulu Tangkis Putra',
      rw: 'RW 015',
      location: 'Pesona Gading Cibitung',
      description: 'Skuad resmi kontingen Bulu Tangkis Putra perwakilan RW 015.',
      isBuiltIn: true,
      createdAt: now,
    },
    {
      id: 'builtin-team-bt-putri',
      title: 'Kontingen Bulu Tangkis Putri RW 017',
      originalName: 'team_badminton_putri_rw017.jpg',
      storedName: 'team_badminton_squad_1795838363891.jpg',
      url: '/src/assets/images/team_badminton_squad_1795838363891.jpg',
      mimeType: 'image/jpeg',
      mediaKind: 'image',
      size: 312000,
      category: 'peserta',
      sportBranch: 'Bulu Tangkis Putri',
      rw: 'RW 017',
      location: 'Pesona Gading Cibitung',
      description: 'Skuad tuan rumah cabang Bulu Tangkis Putri RW 017.',
      isBuiltIn: true,
      createdAt: now,
    },
    {
      id: 'builtin-team-voli-putra',
      title: 'Tim Bola Voli Putra RW 015',
      originalName: 'team_voli_putra_rw015.jpg',
      storedName: 'team_volleyball_squad_1795838364016.jpg',
      url: '/src/assets/images/team_volleyball_squad_1795838364016.jpg',
      mimeType: 'image/jpeg',
      mediaKind: 'image',
      size: 348000,
      category: 'peserta',
      sportBranch: 'Voli Putra',
      rw: 'RW 015',
      location: 'Pesona Gading Cibitung',
      description: 'Tim Bola Voli Putra perwakilan RW 015 siap bertanding di GOR Dusun II.',
      isBuiltIn: true,
      createdAt: now,
    },
    {
      id: 'builtin-team-voli-putri',
      title: 'Tim Bola Voli Putri RW 012',
      originalName: 'team_voli_putri_rw012.jpg',
      storedName: 'team_volleyball_squad_1795838364016.jpg',
      url: '/src/assets/images/team_volleyball_squad_1795838364016.jpg',
      mimeType: 'image/jpeg',
      mediaKind: 'image',
      size: 348000,
      category: 'peserta',
      sportBranch: 'Voli Putri',
      rw: 'RW 012',
      location: 'Dusun II Wanajaya',
      description: 'Kontingen Bola Voli Putri RW 012 Desa Wanajaya.',
      isBuiltIn: true,
      createdAt: now,
    },
    {
      id: 'builtin-team-tenis-meja',
      title: 'Kontingen Tenis Meja RW 015',
      originalName: 'team_tenis_meja_rw015.jpg',
      storedName: 'team_tabletennis_squad_1795838364405.jpg',
      url: '/src/assets/images/team_tabletennis_squad_1795838364405.jpg',
      mimeType: 'image/jpeg',
      mediaKind: 'image',
      size: 295000,
      category: 'peserta',
      sportBranch: 'Tenis Meja',
      rw: 'RW 015',
      location: 'Pesona Gading Cibitung',
      description: 'Atlet Tenis Meja beregu dari RW 015.',
      isBuiltIn: true,
      createdAt: now,
    },
    {
      id: 'builtin-team-futsal-anak',
      title: 'Tim Futsal Anak RW 015',
      originalName: 'team_futsal_anak_rw015.jpg',
      storedName: 'team_futsal_kids_1795838363612.jpg',
      url: '/src/assets/images/team_futsal_kids_1795838363612.jpg',
      mimeType: 'image/jpeg',
      mediaKind: 'image',
      size: 334000,
      category: 'peserta',
      sportBranch: 'Futsal Anak',
      rw: 'RW 015',
      location: 'Pesona Gading Cibitung',
      description: 'Skuad bibit unggul Futsal Anak U-12 kontingen RW 015.',
      isBuiltIn: true,
      createdAt: now,
    }
  );

  const initialMatches: MatchRecord[] = [
    {
      id: 'match-1',
      sportBranch: 'Bulu Tangkis Putra',
      round: 'Penyisihan Grup A',
      teamA: 'RW 015',
      teamB: 'RW 017',
      scoreA: 2,
      scoreB: 1,
      dateLabel: 'Sabtu, 14 Nov 2026',
      timeLabel: '19:30 WIB',
      venue: 'GOR PB Pesona Gading RW 017',
      status: 'selesai',
    },
    {
      id: 'match-2',
      sportBranch: 'Voli Putra',
      round: 'Penyisihan Grup B',
      teamA: 'RW 012',
      teamB: 'RW 018',
      scoreA: 3,
      scoreB: 1,
      dateLabel: 'Minggu, 15 Nov 2026',
      timeLabel: '16:00 WIB',
      venue: 'Lapangan Utama RW 017',
      status: 'selesai',
    },
    {
      id: 'match-3',
      sportBranch: 'Futsal Anak',
      round: 'Perempat Final',
      teamA: 'RW 015',
      teamB: 'RW 014',
      scoreA: null,
      scoreB: null,
      dateLabel: 'Sabtu, 21 Nov 2026',
      timeLabel: '08:30 WIB',
      venue: 'Lapangan Mini Futsal RW 017',
      status: 'terjadwal',
    },
    {
      id: 'match-4',
      sportBranch: 'Tenis Meja',
      round: 'Semifinal',
      teamA: 'RW 016',
      teamB: 'RW 015',
      scoreA: null,
      scoreB: null,
      dateLabel: 'Minggu, 22 Nov 2026',
      timeLabel: '10:00 WIB',
      venue: 'Balai Warga RW 017',
      status: 'terjadwal',
    },
  ];

  return {
    files: initialFiles,
    comments: [],
    matches: initialMatches,
  };
}

function readDb(): DbSchema {
  if (!fs.existsSync(DB_PATH)) {
    const initial = createInitialDb();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as DbSchema;
    return {
      files: Array.isArray(parsed.files) ? parsed.files : [],
      comments: Array.isArray(parsed.comments) ? parsed.comments : [],
      matches: Array.isArray(parsed.matches) ? parsed.matches : [],
      adminCredential:
        parsed.adminCredential &&
        typeof parsed.adminCredential.username === 'string' &&
        typeof parsed.adminCredential.passwordHash === 'string' &&
        typeof parsed.adminCredential.salt === 'string'
          ? parsed.adminCredential
          : undefined,
    };
  } catch {
    const fallback = createInitialDb();
    fs.writeFileSync(DB_PATH, JSON.stringify(fallback, null, 2), 'utf-8');
    return fallback;
  }
}

function writeDb(db: DbSchema): void {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
}

function syncDiskUploadsToDb(): DbSchema {
  const db = readDb();
  let changed = false;

  // Ensure official rules PDF attachment is registered even if db.json already existed
  const rulesPdfPath = path.join(ROOT_DIR, 'public', 'assets', 'aistudio', 'Peraturan_dan_petunjuk_teknis_PORDUS_II_Wanajaya_dda23dce.pdf');
  if (
    fs.existsSync(rulesPdfPath) &&
    !db.files.some((f) => f.id === 'builtin-peraturan-teknis')
  ) {
    const stats = fs.statSync(rulesPdfPath);
    db.files.unshift({
      id: 'builtin-peraturan-teknis',
      title: 'Panduan Teknis & Peraturan Pertandingan PORDUS II Wanajaya',
      originalName: 'Peraturan_dan_petunjuk_teknis_PORDUS_II_Wanajaya.pdf',
      storedName: 'Peraturan_dan_petunjuk_teknis_PORDUS_II_Wanajaya_dda23dce.pdf',
      url: '/assets/aistudio/Peraturan_dan_petunjuk_teknis_PORDUS_II_Wanajaya_dda23dce.pdf',
      mimeType: 'application/pdf',
      mediaKind: 'pdf',
      size: stats.size,
      category: 'peraturan',
      description: 'Dokumen resmi Komite Olahraga Dusun II Wanajaya berisi BAB I–VI (Ketentuan Umum, Teknis Cabor, Klasemen, Protes, Sanksi & Denda WO Rp 250.000, serta Penghargaan).',
      isBuiltIn: true,
      createdAt: new Date().toISOString(),
    });
    changed = true;
  }

  const diskFiles = fs.existsSync(UPLOADS_DIR)
    ? fs.readdirSync(UPLOADS_DIR).filter((name) => !name.startsWith('.'))
    : [];

  const diskSet = new Set(diskFiles);

  // Remove orphaned /uploads records whose physical file was deleted
  const filtered = db.files.filter((f) => {
    if (f.url.startsWith('/uploads/')) {
      const exists = diskSet.has(f.storedName);
      if (!exists) changed = true;
      return exists;
    }
    return true;
  });

  if (filtered.length !== db.files.length) {
    db.files = filtered;
  }

  const registeredNames = new Set(
    db.files.filter((f) => f.url.startsWith('/uploads/')).map((f) => f.storedName)
  );

  // Auto-discover any new files placed directly into uploads/
  for (const filename of diskFiles) {
    if (!registeredNames.has(filename)) {
      const fullPath = path.join(UPLOADS_DIR, filename);
      const stat = fs.statSync(fullPath);
      if (!stat.isFile()) continue;
      const mimeType = inferMimeFromExt(filename);
      const mediaKind = inferMediaKind(mimeType, filename);
      const category = autoClassifyCategory(mediaKind, filename);
      const cleanTitle = filename
        .replace(/^\d+-[a-z0-9]+-/i, '')
        .replace(/\.[^.]+$/, '')
        .replace(/[_-]+/g, ' ')
        .trim() || filename;

      db.files.unshift({
        id: crypto.randomUUID(),
        title: cleanTitle,
        originalName: filename,
        storedName: filename,
        url: `/uploads/${encodeURIComponent(filename)}`,
        mimeType,
        mediaKind,
        size: stat.size,
        category,
        description: 'Terdeteksi dan ditampilkan otomatis dari folder unggahan.',
        createdAt: stat.mtime.toISOString(),
      });
      changed = true;
    }
  }

  if (changed) {
    writeDb(db);
  }
  return db;
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const base = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9._-]+/g, '_')
      .slice(0, 60);
    const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    cb(null, `${uniqueSuffix}-${base || 'file'}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50 MB max per file
    files: 20,
  },
});

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '5mb' }));

  // Ensure initial DB & sync on boot
  syncDiskUploadsToDb();

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Admin Authentication Endpoints
  app.use('/api/admin', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    next();
  });

  app.get('/api/admin/status', (req, res) => {
    const db = readDb();
    const envAdmin = getConfiguredEnvAdmin();
    const session = verifyAdminToken(req);
    res.json({
      needsSetup: !envAdmin.configured && !db.adminCredential,
      envConfigured: envAdmin.configured,
      hasCustomUsername: envAdmin.hasCustomUsername,
      authenticated: Boolean(session),
      username: session?.username || null,
    });
  });

  app.post('/api/admin/setup', (req, res) => {
    if (isEnvAdminConfigured()) {
      res.status(409).json({
        error: 'Kredensial admin sudah diatur oleh sistem. Silakan langsung login.',
      });
      return;
    }
    const db = readDb();
    if (db.adminCredential) {
      res.status(409).json({
        error: 'Akun admin sudah terdaftar. Silakan login menggunakan username dan password.',
      });
      return;
    }

    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');

    if (username.length < 3 || username.length > 40) {
      res.status(400).json({ error: 'Username harus 3–40 karakter.' });
      return;
    }
    if (password.length < 6 || password.length > 100) {
      res.status(400).json({ error: 'Password minimal 6 karakter.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashPassword(password, salt);
    db.adminCredential = {
      username,
      passwordHash,
      salt,
      createdAt: new Date().toISOString(),
    };
    writeDb(db);

    const { token, expiresAt } = createAdminToken(username);
    res.status(201).json({ token, username, expiresAt });
  });

  app.post('/api/admin/login', (req, res) => {
    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');

    if (!username || !password) {
      res.status(400).json({ error: 'Username dan password wajib diisi.' });
      return;
    }

    const envAdmin = getConfiguredEnvAdmin();
    if (envAdmin.configured) {
      const validUser = verifyConstantTimeString(
        username.toLowerCase(),
        envAdmin.username.toLowerCase()
      );
      const validPass = envAdmin.passwordCandidates.some((candidate) =>
        verifyConstantTimeString(password, candidate)
      );
      if (!validUser || !validPass) {
        res.status(401).json({ error: 'Username atau password admin tidak sesuai.' });
        return;
      }
      const { token, expiresAt } = createAdminToken(envAdmin.username);
      res.json({ token, username: envAdmin.username, expiresAt });
      return;
    }

    const db = readDb();
    if (!db.adminCredential) {
      res.status(400).json({
        error: 'Akun admin belum diaktivasi. Silakan buat username dan password pertama kali.',
      });
      return;
    }

    const validUser = verifyConstantTimeString(
      username.toLowerCase(),
      db.adminCredential.username.trim().toLowerCase()
    );
    const validPass = verifyPasswordHash(
      password,
      db.adminCredential.salt,
      db.adminCredential.passwordHash
    );

    if (!validUser || !validPass) {
      res.status(401).json({ error: 'Username atau password admin tidak sesuai.' });
      return;
    }

    const { token, expiresAt } = createAdminToken(db.adminCredential.username);
    res.json({ token, username: db.adminCredential.username, expiresAt });
  });

  app.post('/api/admin/logout', (req, res) => {
    const session = verifyAdminToken(req);
    if (session) {
      revokedTokenIds.add(session.jti);
    }
    res.json({ ok: true });
  });

  // Serve uploaded files directly with inline preview or ?download=1 attachment
  app.get('/uploads/:filename', (req, res) => {
    const safeName = path.basename(req.params.filename);
    const baseDir = path.resolve(UPLOADS_DIR);
    const targetPath = path.resolve(baseDir, safeName);
    if (!targetPath.startsWith(baseDir + path.sep) || !fs.existsSync(targetPath)) {
      res.status(404).json({ error: 'File tidak ditemukan' });
      return;
    }
    const mimeType = inferMimeFromExt(safeName);
    res.setHeader('Content-Type', mimeType);
    if (req.query.download === '1') {
      res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    } else {
      res.setHeader('Content-Disposition', `inline; filename="${safeName}"`);
    }
    res.sendFile(targetPath);
  });

  // List all files (auto-scans uploads folder so any file dropped on disk appears automatically)
  app.get('/api/files', (_req, res) => {
    const db = syncDiskUploadsToDb();
    res.json({ files: db.files });
  });

  // Upload one or multiple files (Admin only)
  app.post('/api/files', requireAdmin, upload.array('files', 20), (req, res) => {
    const uploaded = (req.files as Express.Multer.File[] | undefined) || [];
    if (uploaded.length === 0) {
      res.status(400).json({ error: 'Pilih minimal satu file untuk diunggah.' });
      return;
    }

    const db = syncDiskUploadsToDb();
    const requestedCategory = String(req.body.category || 'auto');
    const customTitle = String(req.body.title || '').trim();
    const sportBranch = String(req.body.sportBranch || '').trim() || undefined;
    const rw = String(req.body.rw || '').trim() || undefined;
    const location = String(req.body.location || '').trim() || undefined;
    const description = String(req.body.description || '').trim() || undefined;

    const created: FileRecord[] = [];

    for (let i = 0; i < uploaded.length; i += 1) {
      const f = uploaded[i];
      const mimeType = f.mimetype && f.mimetype !== 'application/octet-stream'
        ? f.mimetype
        : inferMimeFromExt(f.originalname);
      const mediaKind = inferMediaKind(mimeType, f.originalname);

      let resolvedCategory: FileCategory;
      if (
        requestedCategory === 'galeri' ||
        requestedCategory === 'peserta' ||
        requestedCategory === 'peraturan' ||
        requestedCategory === 'jadwal' ||
        requestedCategory === 'hero'
      ) {
        resolvedCategory = requestedCategory;
      } else {
        resolvedCategory = autoClassifyCategory(mediaKind, f.originalname);
      }

      if (resolvedCategory === 'hero' && (mediaKind === 'image' || mediaKind === 'video')) {
        for (const existing of db.files) {
          existing.isHeroActive = false;
        }
      }

      const defaultTitle = path
        .basename(f.originalname, path.extname(f.originalname))
        .replace(/[_-]+/g, ' ')
        .trim();

      const recordTitle =
        customTitle && uploaded.length === 1
          ? customTitle
          : customTitle && uploaded.length > 1
          ? `${customTitle} (${i + 1})`
          : defaultTitle || f.originalname;

      const record: FileRecord = {
        id: crypto.randomUUID(),
        title: recordTitle,
        originalName: f.originalname,
        storedName: f.filename,
        url: `/uploads/${encodeURIComponent(f.filename)}`,
        mimeType,
        mediaKind,
        size: f.size,
        category: resolvedCategory,
        sportBranch: resolvedCategory === 'peserta' ? sportBranch || 'Bulu Tangkis Putra' : sportBranch,
        rw: resolvedCategory === 'peserta' ? rw || 'RW 015' : rw,
        location: location || (resolvedCategory === 'peserta' ? 'Pesona Gading Cibitung' : undefined),
        description,
        isHeroActive: resolvedCategory === 'hero' && (mediaKind === 'image' || mediaKind === 'video'),
        createdAt: new Date().toISOString(),
      };

      db.files.unshift(record);
      created.push(record);
    }

    writeDb(db);
    res.status(201).json({ files: created });
  });

  // Update file metadata (Admin only)
  app.patch('/api/files/:id', requireAdmin, (req, res) => {
    const db = syncDiskUploadsToDb();
    const target = db.files.find((f) => f.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Berkas tidak ditemukan.' });
      return;
    }

    const { title, category, sportBranch, rw, location, description, isHeroActive } = req.body || {};
    if (typeof title === 'string' && title.trim()) target.title = title.trim();
    if (
      category === 'galeri' ||
      category === 'peserta' ||
      category === 'peraturan' ||
      category === 'jadwal' ||
      category === 'hero'
    ) {
      target.category = category;
    }
    if (typeof sportBranch === 'string') target.sportBranch = sportBranch.trim() || undefined;
    if (typeof rw === 'string') target.rw = rw.trim() || undefined;
    if (typeof location === 'string') target.location = location.trim() || undefined;
    if (typeof description === 'string') target.description = description.trim() || undefined;

    if (isHeroActive === true && (target.mediaKind === 'image' || target.mediaKind === 'video')) {
      for (const item of db.files) {
        item.isHeroActive = item.id === target.id;
      }
    }

    writeDb(db);
    res.json({ file: target });
  });

  // Delete file (Admin only)
  app.delete('/api/files/:id', requireAdmin, (req, res) => {
    const db = syncDiskUploadsToDb();
    const index = db.files.findIndex((f) => f.id === req.params.id);
    if (index === -1) {
      res.status(404).json({ error: 'Berkas tidak ditemukan.' });
      return;
    }

    const [removed] = db.files.splice(index, 1);
    if (removed.url.startsWith('/uploads/') && !removed.isBuiltIn) {
      const diskPath = path.join(UPLOADS_DIR, path.basename(removed.storedName));
      if (fs.existsSync(diskPath)) {
        fs.unlinkSync(diskPath);
      }
    }

    // Ensure at least one hero image stays active if active hero was deleted
    if (removed.isHeroActive) {
      const fallbackHero = db.files.find((f) => f.mediaKind === 'image' && f.category === 'hero')
        || db.files.find((f) => f.mediaKind === 'image');
      if (fallbackHero) {
        fallbackHero.isHeroActive = true;
      }
    }

    writeDb(db);
    res.json({ ok: true, id: removed.id });
  });

  // Comments endpoints
  app.get('/api/comments', (_req, res) => {
    const db = readDb();
    res.json({ comments: db.comments });
  });

  app.post('/api/comments', (req, res) => {
    const name = String(req.body?.name || '').trim();
    const rw = String(req.body?.rw || '').trim();
    const message = String(req.body?.message || '').trim();

    if (!name || name.length > 80) {
      res.status(400).json({ error: 'Nama lengkap wajib diisi (maksimal 80 karakter).' });
      return;
    }
    if (!rw || rw.length > 40) {
      res.status(400).json({ error: 'Kontingen / Asal RW wajib diisi.' });
      return;
    }
    if (!message || message.length > 500) {
      res.status(400).json({ error: 'Pesan dukungan wajib diisi (maksimal 500 karakter).' });
      return;
    }

    const db = readDb();
    const entry: CommentRecord = {
      id: crypto.randomUUID(),
      name,
      rw,
      message,
      createdAt: new Date().toISOString(),
    };
    db.comments.unshift(entry);
    writeDb(db);
    res.status(201).json({ comment: entry });
  });

  // Matches endpoints
  function parseNullableScore(val: unknown, maxVal?: number): number | null {
    if (val === null || val === undefined || val === '') return null;
    const n = Number(val);
    if (!Number.isFinite(n) || n < 0) return null;
    const floored = Math.floor(n);
    return typeof maxVal === 'number' ? Math.min(floored, maxVal) : floored;
  }

  function sanitizeSetScores(raw: unknown): SetScores | undefined {
    if (!raw || typeof raw !== 'object') return undefined;
    const obj = raw as Record<string, unknown>;
    const setScores: SetScores = {
      set1A: parseNullableScore(obj.set1A),
      set1B: parseNullableScore(obj.set1B),
      set2A: parseNullableScore(obj.set2A),
      set2B: parseNullableScore(obj.set2B),
      set3A: parseNullableScore(obj.set3A),
      set3B: parseNullableScore(obj.set3B),
    };
    const hasAny = Object.values(setScores).some((v) => v !== null);
    return hasAny ? setScores : undefined;
  }

  function sanitizePlayerName(val: unknown): string | undefined {
    if (typeof val !== 'string') return undefined;
    const trimmed = val.trim().slice(0, 80);
    return trimmed ? trimmed : undefined;
  }

  function sanitizeBadmintonScores(raw: unknown): BadmintonScores | undefined {
    if (!raw || typeof raw !== 'object') return undefined;
    const obj = raw as Record<string, unknown>;
    const g1PA = sanitizePlayerName(obj.ganda1PlayerA);
    const g1PB = sanitizePlayerName(obj.ganda1PlayerB);
    const g2PA = sanitizePlayerName(obj.ganda2PlayerA);
    const g2PB = sanitizePlayerName(obj.ganda2PlayerB);
    const g3PA = sanitizePlayerName(obj.ganda3PlayerA);
    const g3PB = sanitizePlayerName(obj.ganda3PlayerB);
    const scores: BadmintonScores = {
      ganda1A: parseNullableScore(obj.ganda1A, 42),
      ganda1B: parseNullableScore(obj.ganda1B, 42),
      ...(g1PA ? { ganda1PlayerA: g1PA } : {}),
      ...(g1PB ? { ganda1PlayerB: g1PB } : {}),
      ganda2A: parseNullableScore(obj.ganda2A, 42),
      ganda2B: parseNullableScore(obj.ganda2B, 42),
      ...(g2PA ? { ganda2PlayerA: g2PA } : {}),
      ...(g2PB ? { ganda2PlayerB: g2PB } : {}),
      ganda3A: parseNullableScore(obj.ganda3A, 42),
      ganda3B: parseNullableScore(obj.ganda3B, 42),
      ...(g3PA ? { ganda3PlayerA: g3PA } : {}),
      ...(g3PB ? { ganda3PlayerB: g3PB } : {}),
    };
    const hasAny = Object.values(scores).some((v) => v !== null && v !== undefined && v !== '');
    return hasAny ? scores : undefined;
  }

  const TT_LABELS: ('Ganda 1' | 'Tunggal 1' | 'Ganda 2' | 'Tunggal 2' | 'Ganda 3')[] = [
    'Ganda 1',
    'Tunggal 1',
    'Ganda 2',
    'Tunggal 2',
    'Ganda 3',
  ];

  function sanitizeTableTennisPartai(raw: unknown): TableTennisPartai[] | undefined {
    if (!Array.isArray(raw)) return undefined;
    const result: TableTennisPartai[] = TT_LABELS.map((label, idx) => {
      const candidate = raw[idx] as { playerA?: unknown; playerB?: unknown; sets?: unknown[] } | undefined;
      const playerA = sanitizePlayerName(candidate?.playerA);
      const playerB = sanitizePlayerName(candidate?.playerB);
      const rawSets = Array.isArray(candidate?.sets) ? candidate.sets : [];
      const sets: TableTennisSet[] = Array.from({ length: 5 }, (_, sIdx) => {
        const s = rawSets[sIdx] as { a?: unknown; b?: unknown } | undefined;
        return {
          a: parseNullableScore(s?.a),
          b: parseNullableScore(s?.b),
        };
      });
      return {
        label,
        ...(playerA ? { playerA } : {}),
        ...(playerB ? { playerB } : {}),
        sets,
      };
    });
    const hasAny = result.some(
      (p) => Boolean(p.playerA || p.playerB) || p.sets.some((s) => s.a !== null || s.b !== null)
    );
    return hasAny ? result : undefined;
  }

  function sanitizeGoalScorers(raw: unknown): GoalScorer[] | undefined {
    if (!Array.isArray(raw)) return undefined;
    const cleaned: GoalScorer[] = [];
    for (const item of raw) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const playerName = String(obj.playerName || '').trim().slice(0, 60);
      if (!playerName) continue;
      const team = obj.team === 'B' ? 'B' : 'A';
      const goalsRaw = Number(obj.goals);
      const goals = Number.isFinite(goalsRaw) && goalsRaw >= 1 ? Math.floor(goalsRaw) : 1;
      const minute = typeof obj.minute === 'string' && obj.minute.trim()
        ? obj.minute.trim().slice(0, 15)
        : undefined;
      cleaned.push({ team, playerName, goals, ...(minute ? { minute } : {}) });
    }
    return cleaned.length > 0 ? cleaned : undefined;
  }

  function computeSetsWon(setScores?: SetScores): { setsA: number; setsB: number } | null {
    if (!setScores) return null;
    let setsA = 0;
    let setsB = 0;
    let counted = 0;
    const pairs: [number | null, number | null][] = [
      [setScores.set1A, setScores.set1B],
      [setScores.set2A, setScores.set2B],
      [setScores.set3A, setScores.set3B],
    ];
    for (const [a, b] of pairs) {
      if (a !== null && b !== null && (a > 0 || b > 0)) {
        counted += 1;
        if (a > b) setsA += 1;
        else if (b > a) setsB += 1;
      }
    }
    return counted > 0 ? { setsA, setsB } : null;
  }

  function computeBadmintonWins(scores?: BadmintonScores): { a: number; b: number } | null {
    if (!scores) return null;
    let a = 0;
    let b = 0;
    let counted = 0;
    const pairs: [number | null, number | null][] = [
      [scores.ganda1A, scores.ganda1B],
      [scores.ganda2A, scores.ganda2B],
      [scores.ganda3A, scores.ganda3B],
    ];
    for (const [pa, pb] of pairs) {
      if (pa !== null && pb !== null && (pa > 0 || pb > 0)) {
        counted += 1;
        if (pa > pb) a += 1;
        else if (pb > pa) b += 1;
      }
    }
    return counted > 0 ? { a, b } : null;
  }

  function computeTableTennisWins(partaiList?: TableTennisPartai[]): { a: number; b: number } | null {
    if (!partaiList) return null;
    let a = 0;
    let b = 0;
    let counted = 0;
    for (const p of partaiList) {
      let setsA = 0;
      let setsB = 0;
      let setCount = 0;
      for (const s of p.sets) {
        if (s.a !== null && s.b !== null && (s.a > 0 || s.b > 0)) {
          setCount += 1;
          if (s.a > s.b) setsA += 1;
          else if (s.b > s.a) setsB += 1;
        }
      }
      if (setCount > 0) {
        counted += 1;
        if (setsA > setsB) a += 1;
        else if (setsB > setsA) b += 1;
      }
    }
    return counted > 0 ? { a, b } : null;
  }

  app.get('/api/matches', (_req, res) => {
    const db = readDb();
    res.json({ matches: db.matches });
  });

  app.post('/api/matches', requireAdmin, (req, res) => {
    const sportBranch = String(req.body?.sportBranch || '').trim();
    const round = String(req.body?.round || '').trim();
    const teamA = String(req.body?.teamA || '').trim();
    const teamB = String(req.body?.teamB || '').trim();
    const dateLabel = String(req.body?.dateLabel || '').trim();
    const timeLabel = String(req.body?.timeLabel || '').trim();
    const venue = String(req.body?.venue || '').trim();

    if (!sportBranch || !teamA || !teamB) {
      res.status(400).json({ error: 'Cabang olahraga dan kedua tim wajib diisi.' });
      return;
    }

    const db = readDb();
    const statusVal = req.body?.status;
    const setScores = sanitizeSetScores(req.body?.setScores);
    const badmintonScores = sanitizeBadmintonScores(req.body?.badmintonScores);
    const tableTennisPartai = sanitizeTableTennisPartai(req.body?.tableTennisPartai);
    const goalScorers = sanitizeGoalScorers(req.body?.goalScorers);

    const derivedSets = computeSetsWon(setScores);
    const derivedBadminton = computeBadmintonWins(badmintonScores);
    const derivedTT = computeTableTennisWins(tableTennisPartai);

    let scoreA = parseNullableScore(req.body?.scoreA);
    let scoreB = parseNullableScore(req.body?.scoreB);
    if (scoreA === null && scoreB === null) {
      if (derivedSets) {
        scoreA = derivedSets.setsA;
        scoreB = derivedSets.setsB;
      } else if (derivedBadminton) {
        scoreA = derivedBadminton.a;
        scoreB = derivedBadminton.b;
      } else if (derivedTT) {
        scoreA = derivedTT.a;
        scoreB = derivedTT.b;
      }
    }

    const item: MatchRecord = {
      id: crypto.randomUUID(),
      sportBranch,
      round: round || 'Penyisihan',
      teamA,
      teamB,
      scoreA,
      scoreB,
      ...(setScores ? { setScores } : {}),
      ...(badmintonScores ? { badmintonScores } : {}),
      ...(tableTennisPartai ? { tableTennisPartai } : {}),
      ...(goalScorers ? { goalScorers } : {}),
      dateLabel: dateLabel || 'Jadwal Menyusul',
      timeLabel: timeLabel || '-',
      venue: venue || 'Komplek Olahraga RW 017',
      status:
        statusVal === 'terjadwal' || statusVal === 'berlangsung' || statusVal === 'selesai'
          ? statusVal
          : scoreA !== null && scoreB !== null
          ? 'selesai'
          : 'terjadwal',
    };
    db.matches.unshift(item);
    writeDb(db);
    res.status(201).json({ match: item });
  });

  app.patch('/api/matches/:id', requireAdmin, (req, res) => {
    const db = readDb();
    const match = db.matches.find((m) => m.id === req.params.id);
    if (!match) {
      res.status(404).json({ error: 'Pertandingan tidak ditemukan.' });
      return;
    }

    const {
      sportBranch,
      round,
      teamA,
      teamB,
      dateLabel,
      timeLabel,
      venue,
      scoreA,
      scoreB,
      setScores,
      badmintonScores,
      tableTennisPartai,
      goalScorers,
      status,
    } = req.body || {};

    if (typeof sportBranch === 'string' && sportBranch.trim()) match.sportBranch = sportBranch.trim();
    if (typeof round === 'string' && round.trim()) match.round = round.trim();
    if (typeof teamA === 'string' && teamA.trim()) match.teamA = teamA.trim();
    if (typeof teamB === 'string' && teamB.trim()) match.teamB = teamB.trim();
    if (typeof dateLabel === 'string' && dateLabel.trim()) match.dateLabel = dateLabel.trim();
    if (typeof timeLabel === 'string' && timeLabel.trim()) match.timeLabel = timeLabel.trim();
    if (typeof venue === 'string' && venue.trim()) match.venue = venue.trim();

    if (setScores !== undefined) {
      const cleaned = sanitizeSetScores(setScores);
      if (cleaned) match.setScores = cleaned;
      else delete match.setScores;
    }

    if (badmintonScores !== undefined) {
      const cleaned = sanitizeBadmintonScores(badmintonScores);
      if (cleaned) match.badmintonScores = cleaned;
      else delete match.badmintonScores;
    }

    if (tableTennisPartai !== undefined) {
      const cleaned = sanitizeTableTennisPartai(tableTennisPartai);
      if (cleaned) match.tableTennisPartai = cleaned;
      else delete match.tableTennisPartai;
    }

    if (goalScorers !== undefined) {
      const cleaned = sanitizeGoalScorers(goalScorers);
      if (cleaned) match.goalScorers = cleaned;
      else delete match.goalScorers;
    }

    if (scoreA === null) {
      match.scoreA = null;
    } else if (scoreA !== undefined) {
      match.scoreA = parseNullableScore(scoreA);
    }

    if (scoreB === null) {
      match.scoreB = null;
    } else if (scoreB !== undefined) {
      match.scoreB = parseNullableScore(scoreB);
    }

    if (match.scoreA === null && match.scoreB === null) {
      const derivedSets = computeSetsWon(match.setScores);
      const derivedBadminton = computeBadmintonWins(match.badmintonScores);
      const derivedTT = computeTableTennisWins(match.tableTennisPartai);
      if (derivedSets) {
        match.scoreA = derivedSets.setsA;
        match.scoreB = derivedSets.setsB;
      } else if (derivedBadminton) {
        match.scoreA = derivedBadminton.a;
        match.scoreB = derivedBadminton.b;
      } else if (derivedTT) {
        match.scoreA = derivedTT.a;
        match.scoreB = derivedTT.b;
      }
    }

    if (status === 'terjadwal' || status === 'berlangsung' || status === 'selesai') {
      match.status = status;
    }

    writeDb(db);
    res.json({ match });
  });

  app.delete('/api/matches/:id', requireAdmin, (req, res) => {
    const db = readDb();
    const idx = db.matches.findIndex((m) => m.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Pertandingan tidak ditemukan.' });
      return;
    }
    const [removed] = db.matches.splice(idx, 1);
    writeDb(db);
    res.json({ ok: true, id: removed.id });
  });

  // Error handler for multer / body parsing
  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    res.status(400).json({ error: err.message || 'Gagal memproses permintaan.' });
  });

  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
