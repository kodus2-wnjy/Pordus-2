import { Plus, Trash2 } from 'lucide-react';
import {
  BadmintonScores,
  GoalScorer,
  SetScores,
  TableTennisPartai,
  TableTennisPartaiLabel,
} from '../types';

export interface VolleyDraft {
  set1A: string;
  set1B: string;
  set2A: string;
  set2B: string;
  set3A: string;
  set3B: string;
}

export interface BadmintonDraft {
  ganda1A: string;
  ganda1B: string;
  ganda1PlayerA: string;
  ganda1PlayerB: string;
  ganda2A: string;
  ganda2B: string;
  ganda2PlayerA: string;
  ganda2PlayerB: string;
  ganda3A: string;
  ganda3B: string;
  ganda3PlayerA: string;
  ganda3PlayerB: string;
}

export interface TableTennisSetDraft {
  a: string;
  b: string;
}

export interface TableTennisPartaiDraft {
  label: TableTennisPartaiLabel;
  playerA: string;
  playerB: string;
  sets: TableTennisSetDraft[];
}

export interface GoalScorerDraft {
  team: 'A' | 'B';
  playerName: string;
  goals: string;
  minute: string;
}

export const EMPTY_VOLLEY_DRAFT: VolleyDraft = {
  set1A: '',
  set1B: '',
  set2A: '',
  set2B: '',
  set3A: '',
  set3B: '',
};

export const EMPTY_BADMINTON_DRAFT: BadmintonDraft = {
  ganda1A: '',
  ganda1B: '',
  ganda1PlayerA: '',
  ganda1PlayerB: '',
  ganda2A: '',
  ganda2B: '',
  ganda2PlayerA: '',
  ganda2PlayerB: '',
  ganda3A: '',
  ganda3B: '',
  ganda3PlayerA: '',
  ganda3PlayerB: '',
};

export const TT_PARTAI_LABELS: TableTennisPartaiLabel[] = [
  'Ganda 1',
  'Tunggal 1',
  'Ganda 2',
  'Tunggal 2',
  'Ganda 3',
];

export function createEmptyTTDraft(): TableTennisPartaiDraft[] {
  return TT_PARTAI_LABELS.map((label) => ({
    label,
    playerA: '',
    playerB: '',
    sets: Array.from({ length: 5 }, () => ({ a: '', b: '' })),
  }));
}

export function getSportCategory(
  branch: string
): 'voli' | 'badminton' | 'tenis_meja' | 'futsal' | 'other' {
  const lower = branch.toLowerCase();
  if (lower.includes('voli')) return 'voli';
  if (lower.includes('bulu tangkis') || lower.includes('bulutangkis')) return 'badminton';
  if (lower.includes('tenis meja')) return 'tenis_meja';
  if (lower.includes('futsal')) return 'futsal';
  return 'other';
}

export function toNumOrNull(val: string, maxVal?: number): number | null {
  if (val.trim() === '') return null;
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return null;
  const floored = Math.floor(n);
  return typeof maxVal === 'number' ? Math.min(floored, maxVal) : floored;
}

export function clampScoreInput(raw: string, maxVal?: number): string {
  if (raw === '') return '';
  const n = Number(raw);
  if (!Number.isFinite(n)) return '';
  if (n < 0) return '0';
  if (typeof maxVal === 'number' && n > maxVal) return String(maxVal);
  return String(Math.floor(n));
}

export function deriveVolleyWins(draft: VolleyDraft): { a: number; b: number } | null {
  const pairs: [number | null, number | null][] = [
    [toNumOrNull(draft.set1A), toNumOrNull(draft.set1B)],
    [toNumOrNull(draft.set2A), toNumOrNull(draft.set2B)],
    [toNumOrNull(draft.set3A), toNumOrNull(draft.set3B)],
  ];
  let a = 0;
  let b = 0;
  let counted = 0;
  for (const [sa, sb] of pairs) {
    if (sa !== null && sb !== null && (sa > 0 || sb > 0)) {
      counted += 1;
      if (sa > sb) a += 1;
      else if (sb > sa) b += 1;
    }
  }
  return counted > 0 ? { a, b } : null;
}

export function deriveBadmintonWins(draft: BadmintonDraft): { a: number; b: number } | null {
  const pairs: [number | null, number | null][] = [
    [toNumOrNull(draft.ganda1A, 42), toNumOrNull(draft.ganda1B, 42)],
    [toNumOrNull(draft.ganda2A, 42), toNumOrNull(draft.ganda2B, 42)],
    [toNumOrNull(draft.ganda3A, 42), toNumOrNull(draft.ganda3B, 42)],
  ];
  let a = 0;
  let b = 0;
  let counted = 0;
  for (const [pa, pb] of pairs) {
    if (pa !== null && pb !== null && (pa > 0 || pb > 0)) {
      counted += 1;
      if (pa > pb) a += 1;
      else if (pb > pa) b += 1;
    }
  }
  return counted > 0 ? { a, b } : null;
}

export function getTTPartaiSetWins(partai: TableTennisPartaiDraft): {
  setsA: number;
  setsB: number;
  hasData: boolean;
} {
  let setsA = 0;
  let setsB = 0;
  let count = 0;
  for (const s of partai.sets) {
    const a = toNumOrNull(s.a);
    const b = toNumOrNull(s.b);
    if (a !== null && b !== null && (a > 0 || b > 0)) {
      count += 1;
      if (a > b) setsA += 1;
      else if (b > a) setsB += 1;
    }
  }
  return { setsA, setsB, hasData: count > 0 };
}

export function deriveTTWins(partaiList: TableTennisPartaiDraft[]): { a: number; b: number } | null {
  let a = 0;
  let b = 0;
  let counted = 0;
  for (const p of partaiList) {
    const res = getTTPartaiSetWins(p);
    if (res.hasData) {
      counted += 1;
      if (res.setsA > res.setsB) a += 1;
      else if (res.setsB > res.setsA) b += 1;
    }
  }
  return counted > 0 ? { a, b } : null;
}

export function draftToSetScores(draft: VolleyDraft): SetScores | undefined {
  const s: SetScores = {
    set1A: toNumOrNull(draft.set1A),
    set1B: toNumOrNull(draft.set1B),
    set2A: toNumOrNull(draft.set2A),
    set2B: toNumOrNull(draft.set2B),
    set3A: toNumOrNull(draft.set3A),
    set3B: toNumOrNull(draft.set3B),
  };
  return Object.values(s).some((v) => v !== null) ? s : undefined;
}

export function draftToBadmintonScores(draft: BadmintonDraft): BadmintonScores | undefined {
  const g1PA = draft.ganda1PlayerA.trim() || undefined;
  const g1PB = draft.ganda1PlayerB.trim() || undefined;
  const g2PA = draft.ganda2PlayerA.trim() || undefined;
  const g2PB = draft.ganda2PlayerB.trim() || undefined;
  const g3PA = draft.ganda3PlayerA.trim() || undefined;
  const g3PB = draft.ganda3PlayerB.trim() || undefined;

  const s: BadmintonScores = {
    ganda1A: toNumOrNull(draft.ganda1A, 42),
    ganda1B: toNumOrNull(draft.ganda1B, 42),
    ...(g1PA ? { ganda1PlayerA: g1PA } : {}),
    ...(g1PB ? { ganda1PlayerB: g1PB } : {}),
    ganda2A: toNumOrNull(draft.ganda2A, 42),
    ganda2B: toNumOrNull(draft.ganda2B, 42),
    ...(g2PA ? { ganda2PlayerA: g2PA } : {}),
    ...(g2PB ? { ganda2PlayerB: g2PB } : {}),
    ganda3A: toNumOrNull(draft.ganda3A, 42),
    ganda3B: toNumOrNull(draft.ganda3B, 42),
    ...(g3PA ? { ganda3PlayerA: g3PA } : {}),
    ...(g3PB ? { ganda3PlayerB: g3PB } : {}),
  };
  return Object.values(s).some((v) => v !== null && v !== undefined && v !== '') ? s : undefined;
}

export function draftToTTPartai(partaiList: TableTennisPartaiDraft[]): TableTennisPartai[] | undefined {
  const mapped: TableTennisPartai[] = partaiList.map((p) => {
    const playerA = p.playerA.trim() || undefined;
    const playerB = p.playerB.trim() || undefined;
    return {
      label: p.label,
      ...(playerA ? { playerA } : {}),
      ...(playerB ? { playerB } : {}),
      sets: p.sets.map((s) => ({
        a: toNumOrNull(s.a),
        b: toNumOrNull(s.b),
      })),
    };
  });
  const hasAny = mapped.some(
    (p) => Boolean(p.playerA || p.playerB) || p.sets.some((s) => s.a !== null || s.b !== null)
  );
  return hasAny ? mapped : undefined;
}

export function draftToGoalScorers(list: GoalScorerDraft[]): GoalScorer[] | undefined {
  const cleaned: GoalScorer[] = [];
  for (const row of list) {
    const playerName = row.playerName.trim();
    if (!playerName) continue;
    const g = Number(row.goals);
    const goals = Number.isFinite(g) && g >= 1 ? Math.floor(g) : 1;
    const minute = row.minute.trim() || undefined;
    cleaned.push({
      team: row.team,
      playerName,
      goals,
      ...(minute ? { minute } : {}),
    });
  }
  return cleaned.length > 0 ? cleaned : undefined;
}

interface MatchDetailInputsProps {
  sportBranch: string;
  teamA: string;
  teamB: string;
  volley: VolleyDraft;
  onChangeVolley: (next: VolleyDraft) => void;
  badminton: BadmintonDraft;
  onChangeBadminton: (next: BadmintonDraft) => void;
  tableTennis: TableTennisPartaiDraft[];
  onChangeTableTennis: (next: TableTennisPartaiDraft[]) => void;
  goalScorers: GoalScorerDraft[];
  onChangeGoalScorers: (next: GoalScorerDraft[]) => void;
  compact?: boolean;
}

export default function MatchDetailInputs({
  sportBranch,
  teamA,
  teamB,
  volley,
  onChangeVolley,
  badminton,
  onChangeBadminton,
  tableTennis,
  onChangeTableTennis,
  goalScorers,
  onChangeGoalScorers,
  compact = false,
}: MatchDetailInputsProps) {
  const category = getSportCategory(sportBranch);
  if (category === 'other') return null;

  if (category === 'voli') {
    const sets: { keyA: keyof VolleyDraft; keyB: keyof VolleyDraft; title: string }[] = [
      { keyA: 'set1A', keyB: 'set1B', title: 'Set 1 (25)' },
      { keyA: 'set2A', keyB: 'set2B', title: 'Set 2 (25)' },
      { keyA: 'set3A', keyB: 'set3B', title: 'Set 3 (15)' },
    ];
    return (
      <div className="rounded-xl border border-emerald-500/20 bg-[#090D16] p-3.5">
        <p className="text-xs font-semibold text-emerald-400 mb-2.5">
          Skor Set Bola Voli (Set 1 &amp; 2: 25 poin · Set 3: 15 poin)
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {sets.map((s) => (
            <div key={s.title} className="rounded-lg border border-white/10 bg-[#121826] p-2.5">
              <p className="text-xs font-medium text-slate-300 mb-1.5">{s.title}</p>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={0}
                  placeholder={teamA}
                  value={volley[s.keyA]}
                  onChange={(e) => onChangeVolley({ ...volley, [s.keyA]: e.target.value })}
                  className="w-full rounded-md border border-white/15 bg-[#090D16] px-2 py-1.5 text-center font-mono text-sm text-white tabular-nums min-h-[36px]"
                />
                <span className="text-slate-500 font-bold">:</span>
                <input
                  type="number"
                  min={0}
                  placeholder={teamB}
                  value={volley[s.keyB]}
                  onChange={(e) => onChangeVolley({ ...volley, [s.keyB]: e.target.value })}
                  className="w-full rounded-md border border-white/15 bg-[#090D16] px-2 py-1.5 text-center font-mono text-sm text-white tabular-nums min-h-[36px]"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (category === 'badminton') {
    const partaiList: {
      keyA: keyof BadmintonDraft;
      keyB: keyof BadmintonDraft;
      playerKeyA: keyof BadmintonDraft;
      playerKeyB: keyof BadmintonDraft;
      title: string;
    }[] = [
      {
        keyA: 'ganda1A',
        keyB: 'ganda1B',
        playerKeyA: 'ganda1PlayerA',
        playerKeyB: 'ganda1PlayerB',
        title: 'Ganda 1',
      },
      {
        keyA: 'ganda2A',
        keyB: 'ganda2B',
        playerKeyA: 'ganda2PlayerA',
        playerKeyB: 'ganda2PlayerB',
        title: 'Ganda 2',
      },
      {
        keyA: 'ganda3A',
        keyB: 'ganda3B',
        playerKeyA: 'ganda3PlayerA',
        playerKeyB: 'ganda3PlayerB',
        title: 'Ganda 3',
      },
    ];
    return (
      <div className="rounded-xl border border-emerald-500/20 bg-[#090D16] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <p className="text-xs font-semibold text-emerald-400">
            Hasil Bulu Tangkis Beregu (Ganda 1, Ganda 2, Ganda 3)
          </p>
          <span className="text-xs text-slate-400">
            Skor maksimal 42 poin tanpa deuce
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {partaiList.map((p) => (
            <div key={p.title} className="rounded-lg border border-white/10 bg-[#121826] p-2.5 space-y-2">
              <p className="text-xs font-semibold text-white">{p.title}</p>

              <div className="space-y-1.5">
                <input
                  type="text"
                  aria-label={`${p.title} Nama Pemain ${teamA}`}
                  placeholder={`Pemain ${teamA} (mis. Andi / Budi)`}
                  value={badminton[p.playerKeyA]}
                  onChange={(e) =>
                    onChangeBadminton({
                      ...badminton,
                      [p.playerKeyA]: e.target.value,
                    })
                  }
                  className="w-full rounded-md border border-white/15 bg-[#090D16] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 min-h-[34px]"
                />
                <input
                  type="text"
                  aria-label={`${p.title} Nama Pemain ${teamB}`}
                  placeholder={`Pemain ${teamB} (mis. Candra / Doni)`}
                  value={badminton[p.playerKeyB]}
                  onChange={(e) =>
                    onChangeBadminton({
                      ...badminton,
                      [p.playerKeyB]: e.target.value,
                    })
                  }
                  className="w-full rounded-md border border-white/15 bg-[#090D16] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 min-h-[34px]"
                />
              </div>

              <div className="flex items-center gap-1.5 pt-0.5">
                <input
                  type="number"
                  min={0}
                  max={42}
                  aria-label={`${p.title} Skor ${teamA}`}
                  placeholder={teamA}
                  value={badminton[p.keyA]}
                  onChange={(e) =>
                    onChangeBadminton({
                      ...badminton,
                      [p.keyA]: clampScoreInput(e.target.value, 42),
                    })
                  }
                  className="w-full rounded-md border border-white/15 bg-[#090D16] px-2 py-1.5 text-center font-mono text-sm text-white tabular-nums min-h-[36px]"
                />
                <span className="text-slate-500 font-bold">:</span>
                <input
                  type="number"
                  min={0}
                  max={42}
                  aria-label={`${p.title} Skor ${teamB}`}
                  placeholder={teamB}
                  value={badminton[p.keyB]}
                  onChange={(e) =>
                    onChangeBadminton({
                      ...badminton,
                      [p.keyB]: clampScoreInput(e.target.value, 42),
                    })
                  }
                  className="w-full rounded-md border border-white/15 bg-[#090D16] px-2 py-1.5 text-center font-mono text-sm text-white tabular-nums min-h-[36px]"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (category === 'tenis_meja') {
    return (
      <div className="rounded-xl border border-emerald-500/20 bg-[#090D16] p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-emerald-400">
            Hasil Tenis Meja (Ganda 1, Tunggal 1, Ganda 2, Tunggal 2, Ganda 3 — 5 Set per Partai)
          </p>
          <span className="text-xs text-slate-400">11 poin/set</span>
        </div>

        <div className="space-y-2.5">
          {tableTennis.map((partai, pIdx) => {
            const summary = getTTPartaiSetWins(partai);
            const isGanda = partai.label.startsWith('Ganda');
            return (
              <div
                key={partai.label}
                className="rounded-lg border border-white/10 bg-[#121826] p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white">
                    {pIdx + 1}. {partai.label}
                  </span>
                  <span className="font-mono text-xs text-emerald-300 tabular-nums">
                    {summary.hasData ? `Set: ${summary.setsA} : ${summary.setsB}` : 'Belum diisi'}
                  </span>
                </div>

                {/* Player name inputs per partai */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    aria-label={`${partai.label} Nama Pemain ${teamA}`}
                    placeholder={
                      isGanda
                        ? `Pasangan ${teamA} (mis. Andi / Budi)`
                        : `Pemain ${teamA} (Tunggal)`
                    }
                    value={partai.playerA}
                    onChange={(e) => {
                      const next = tableTennis.map((item, idx) =>
                        idx !== pIdx ? item : { ...item, playerA: e.target.value }
                      );
                      onChangeTableTennis(next);
                    }}
                    className="w-full rounded-md border border-white/15 bg-[#090D16] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 min-h-[34px]"
                  />
                  <input
                    type="text"
                    aria-label={`${partai.label} Nama Pemain ${teamB}`}
                    placeholder={
                      isGanda
                        ? `Pasangan ${teamB} (mis. Candra / Doni)`
                        : `Pemain ${teamB} (Tunggal)`
                    }
                    value={partai.playerB}
                    onChange={(e) => {
                      const next = tableTennis.map((item, idx) =>
                        idx !== pIdx ? item : { ...item, playerB: e.target.value }
                      );
                      onChangeTableTennis(next);
                    }}
                    className="w-full rounded-md border border-white/15 bg-[#090D16] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 min-h-[34px]"
                  />
                </div>

                <div
                  className={`grid gap-2 ${
                    compact ? 'grid-cols-2 sm:grid-cols-5' : 'grid-cols-2 sm:grid-cols-5'
                  }`}
                >
                  {partai.sets.map((s, sIdx) => (
                    <div
                      key={sIdx}
                      className="rounded-md border border-white/10 bg-[#090D16] p-1.5"
                    >
                      <p className="text-[11px] text-slate-400 text-center mb-1">
                        Set {sIdx + 1}
                      </p>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={0}
                          aria-label={`${partai.label} Set ${sIdx + 1} ${teamA}`}
                          placeholder="A"
                          value={s.a}
                          onChange={(e) => {
                            const next = tableTennis.map((item, idx) =>
                              idx !== pIdx
                                ? item
                                : {
                                    ...item,
                                    sets: item.sets.map((setItem, j) =>
                                      j !== sIdx
                                        ? setItem
                                        : { ...setItem, a: clampScoreInput(e.target.value) }
                                    ),
                                  }
                            );
                            onChangeTableTennis(next);
                          }}
                          className="w-full rounded border border-white/15 bg-[#121826] px-1 py-1 text-center font-mono text-xs text-white tabular-nums"
                        />
                        <span className="text-slate-500 text-xs">:</span>
                        <input
                          type="number"
                          min={0}
                          aria-label={`${partai.label} Set ${sIdx + 1} ${teamB}`}
                          placeholder="B"
                          value={s.b}
                          onChange={(e) => {
                            const next = tableTennis.map((item, idx) =>
                              idx !== pIdx
                                ? item
                                : {
                                    ...item,
                                    sets: item.sets.map((setItem, j) =>
                                      j !== sIdx
                                        ? setItem
                                        : { ...setItem, b: clampScoreInput(e.target.value) }
                                    ),
                                  }
                            );
                            onChangeTableTennis(next);
                          }}
                          className="w-full rounded border border-white/15 bg-[#121826] px-1 py-1 text-center font-mono text-xs text-white tabular-nums"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Futsal Anak: Pencetak Gol
  return (
    <div className="rounded-xl border border-emerald-500/20 bg-[#090D16] p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-emerald-400">
          Daftar Pencetak Gol Futsal Anak
        </p>
        <button
          type="button"
          onClick={() =>
            onChangeGoalScorers([
              ...goalScorers,
              { team: 'A', playerName: '', goals: '1', minute: '' },
            ])
          }
          className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tambah Pencetak Gol</span>
        </button>
      </div>

      {goalScorers.length === 0 ? (
        <p className="text-xs text-slate-400">
          Belum ada pencetak gol ditambahkan. Klik &ldquo;Tambah Pencetak Gol&rdquo; untuk mencatat nama pemain.
        </p>
      ) : (
        <div className="space-y-2">
          {goalScorers.map((row, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-lg border border-white/10 bg-[#121826] p-2.5"
            >
              <div className="sm:col-span-3">
                <select
                  aria-label="Tim pencetak gol"
                  value={row.team}
                  onChange={(e) => {
                    const team: 'A' | 'B' = e.target.value === 'B' ? 'B' : 'A';
                    const next = goalScorers.map((item, i) =>
                      i === idx ? { ...item, team } : item
                    );
                    onChangeGoalScorers(next);
                  }}
                  className="w-full rounded-md border border-white/15 bg-[#090D16] px-2.5 py-1.5 text-xs text-white min-h-[36px]"
                >
                  <option value="A">{teamA}</option>
                  <option value="B">{teamB}</option>
                </select>
              </div>

              <div className="sm:col-span-5">
                <input
                  type="text"
                  placeholder="Nama pencetak gol"
                  value={row.playerName}
                  onChange={(e) => {
                    const next = goalScorers.map((item, i) =>
                      i === idx ? { ...item, playerName: e.target.value } : item
                    );
                    onChangeGoalScorers(next);
                  }}
                  className="w-full rounded-md border border-white/15 bg-[#090D16] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 min-h-[36px]"
                />
              </div>

              <div className="sm:col-span-2">
                <input
                  type="number"
                  min={1}
                  placeholder="Gol"
                  aria-label="Jumlah gol"
                  value={row.goals}
                  onChange={(e) => {
                    const next = goalScorers.map((item, i) =>
                      i === idx ? { ...item, goals: e.target.value } : item
                    );
                    onChangeGoalScorers(next);
                  }}
                  className="w-full rounded-md border border-white/15 bg-[#090D16] px-2 py-1.5 text-center font-mono text-xs text-white tabular-nums min-h-[36px]"
                />
              </div>

              <div className="sm:col-span-2 flex items-center gap-1.5">
                <input
                  type="text"
                  placeholder="Menit (ops.)"
                  value={row.minute}
                  onChange={(e) => {
                    const next = goalScorers.map((item, i) =>
                      i === idx ? { ...item, minute: e.target.value } : item
                    );
                    onChangeGoalScorers(next);
                  }}
                  className="w-full rounded-md border border-white/15 bg-[#090D16] px-2 py-1.5 text-xs text-white placeholder:text-slate-500 min-h-[36px]"
                />
                <button
                  type="button"
                  onClick={() => onChangeGoalScorers(goalScorers.filter((_, i) => i !== idx))}
                  aria-label="Hapus pencetak gol"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-rose-500/20 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
