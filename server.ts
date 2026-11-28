import express from 'express';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';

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

interface MatchRecord {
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

interface DbSchema {
  files: FileRecord[];
  comments: CommentRecord[];
  matches: MatchRecord[];
}

const ROOT_DIR = process.cwd();
const UPLOADS_DIR = path.join(ROOT_DIR, 'uploads');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');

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
  app.use(express.json({ limit: '5mb' }));

  // Ensure initial DB & sync on boot
  syncDiskUploadsToDb();

  // Serve uploaded files directly with inline preview or ?download=1 attachment
  app.get('/uploads/:filename', (req, res) => {
    const safeName = path.basename(req.params.filename);
    const targetPath = path.join(UPLOADS_DIR, safeName);
    if (!fs.existsSync(targetPath)) {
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

  // Upload one or multiple files
  app.post('/api/files', upload.array('files', 20), (req, res) => {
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

  // Update file metadata (e.g., move category or set as active hero banner)
  app.patch('/api/files/:id', (req, res) => {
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

  // Delete file
  app.delete('/api/files/:id', (req, res) => {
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
  app.get('/api/matches', (_req, res) => {
    const db = readDb();
    res.json({ matches: db.matches });
  });

  app.post('/api/matches', (req, res) => {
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
    const item: MatchRecord = {
      id: crypto.randomUUID(),
      sportBranch,
      round: round || 'Penyisihan',
      teamA,
      teamB,
      scoreA: typeof req.body?.scoreA === 'number' ? req.body.scoreA : null,
      scoreB: typeof req.body?.scoreB === 'number' ? req.body.scoreB : null,
      dateLabel: dateLabel || 'Jadwal Menyusul',
      timeLabel: timeLabel || '-',
      venue: venue || 'Komplek Olahraga RW 017',
      status:
        statusVal === 'terjadwal' || statusVal === 'berlangsung' || statusVal === 'selesai'
          ? statusVal
          : typeof req.body?.scoreA === 'number' && typeof req.body?.scoreB === 'number'
          ? 'selesai'
          : 'terjadwal',
    };
    db.matches.unshift(item);
    writeDb(db);
    res.status(201).json({ match: item });
  });

  app.patch('/api/matches/:id', (req, res) => {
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
      status,
    } = req.body || {};

    if (typeof sportBranch === 'string' && sportBranch.trim()) match.sportBranch = sportBranch.trim();
    if (typeof round === 'string' && round.trim()) match.round = round.trim();
    if (typeof teamA === 'string' && teamA.trim()) match.teamA = teamA.trim();
    if (typeof teamB === 'string' && teamB.trim()) match.teamB = teamB.trim();
    if (typeof dateLabel === 'string' && dateLabel.trim()) match.dateLabel = dateLabel.trim();
    if (typeof timeLabel === 'string' && timeLabel.trim()) match.timeLabel = timeLabel.trim();
    if (typeof venue === 'string' && venue.trim()) match.venue = venue.trim();
    if (scoreA === null || typeof scoreA === 'number') match.scoreA = scoreA;
    if (scoreB === null || typeof scoreB === 'number') match.scoreB = scoreB;
    if (status === 'terjadwal' || status === 'berlangsung' || status === 'selesai') {
      match.status = status;
    }

    writeDb(db);
    res.json({ match });
  });

  app.delete('/api/matches/:id', (req, res) => {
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

  if (process.env.NODE_ENV !== 'production') {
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
