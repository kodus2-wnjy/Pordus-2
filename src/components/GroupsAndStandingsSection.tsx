import { useState } from 'react';
import { Award, Layers, Trophy } from 'lucide-react';
import {
  MatchRecord,
  SPORT_GROUP_CONFIG,
  SportDivisionConfig,
  SportGroupEntry,
} from '../types';

interface GroupsAndStandingsSectionProps {
  matches: MatchRecord[];
}

interface TeamStandingRow {
  team: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  sw: number;
  sl: number;
  gf: number;
  ga: number;
  points: number;
}

function getDetailPoints(m: MatchRecord): { ptsA: number; ptsB: number } {
  if (m.setScores) {
    const pairs: [number | null, number | null][] = [
      [m.setScores.set1A, m.setScores.set1B],
      [m.setScores.set2A, m.setScores.set2B],
      [m.setScores.set3A, m.setScores.set3B],
    ];
    let ptsA = 0;
    let ptsB = 0;
    let hasAny = false;
    for (const [a, b] of pairs) {
      if (a != null && b != null) {
        hasAny = true;
        ptsA += a;
        ptsB += b;
      }
    }
    if (hasAny) return { ptsA, ptsB };
  }

  if (m.badmintonScores) {
    const pairs: [number | null, number | null][] = [
      [m.badmintonScores.ganda1A, m.badmintonScores.ganda1B],
      [m.badmintonScores.ganda2A, m.badmintonScores.ganda2B],
      [m.badmintonScores.ganda3A, m.badmintonScores.ganda3B],
    ];
    let ptsA = 0;
    let ptsB = 0;
    let hasAny = false;
    for (const [a, b] of pairs) {
      if (a != null && b != null) {
        hasAny = true;
        ptsA += a;
        ptsB += b;
      }
    }
    if (hasAny) return { ptsA, ptsB };
  }

  if (m.tableTennisPartai && m.tableTennisPartai.length > 0) {
    let ptsA = 0;
    let ptsB = 0;
    let hasAny = false;
    for (const p of m.tableTennisPartai) {
      for (const s of p.sets) {
        if (s.a != null && s.b != null) {
          hasAny = true;
          ptsA += s.a;
          ptsB += s.b;
        }
      }
    }
    if (hasAny) return { ptsA, ptsB };
  }

  return {
    ptsA: m.scoreA ?? 0,
    ptsB: m.scoreB ?? 0,
  };
}

function isKnockoutRound(roundText: string): boolean {
  const lower = roundText.toLowerCase();
  return (
    lower.includes('perempat') ||
    lower.includes('semifinal') ||
    lower.includes('semi final') ||
    lower.includes('final') ||
    lower.includes('juara 3')
  );
}

function matchBelongsToGroup(
  m: MatchRecord,
  division: SportDivisionConfig,
  group: SportGroupEntry
): boolean {
  if (m.sportBranch !== division.sportBranch) return false;
  if (m.status !== 'selesai' || m.scoreA === null || m.scoreB === null) return false;
  if (isKnockoutRound(m.round)) return false;

  const teamSet = new Set(group.teams);
  if (!teamSet.has(m.teamA) || !teamSet.has(m.teamB)) return false;

  if (division.format === 'round_robin') {
    return true;
  }

  const lowerRound = m.round.toLowerCase();
  const isGroupAName = group.name.toLowerCase().includes('group a');
  const isGroupBName = group.name.toLowerCase().includes('group b');

  const mentionsA = lowerRound.includes('group a') || lowerRound.includes('grup a');
  const mentionsB = lowerRound.includes('group b') || lowerRound.includes('grup b');

  if (mentionsA) return isGroupAName;
  if (mentionsB) return isGroupBName;

  return true;
}

function computeStandings(
  division: SportDivisionConfig,
  group: SportGroupEntry,
  matches: MatchRecord[]
): TeamStandingRow[] {
  const map = new Map<string, TeamStandingRow>();
  for (const team of group.teams) {
    map.set(team, {
      team,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      sw: 0,
      sl: 0,
      gf: 0,
      ga: 0,
      points: 0,
    });
  }

  const isFutsal = division.sportBranch === 'Futsal Anak';

  for (const m of matches) {
    if (!matchBelongsToGroup(m, division, group)) continue;
    const rowA = map.get(m.teamA);
    const rowB = map.get(m.teamB);
    if (!rowA || !rowB || m.scoreA === null || m.scoreB === null) continue;

    const { ptsA, ptsB } = getDetailPoints(m);

    rowA.played += 1;
    rowB.played += 1;
    rowA.sw += m.scoreA;
    rowA.sl += m.scoreB;
    rowB.sw += m.scoreB;
    rowB.sl += m.scoreA;
    rowA.gf += ptsA;
    rowA.ga += ptsB;
    rowB.gf += ptsB;
    rowB.ga += ptsA;

    if (m.scoreA > m.scoreB) {
      rowA.won += 1;
      rowA.points += 3;
      rowB.lost += 1;
    } else if (m.scoreB > m.scoreA) {
      rowB.won += 1;
      rowB.points += 3;
      rowA.lost += 1;
    } else if (isFutsal) {
      rowA.drawn += 1;
      rowB.drawn += 1;
      rowA.points += 1;
      rowB.points += 1;
    }
  }

  return Array.from(map.values()).sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    const ssA = a.sw - a.sl;
    const ssB = b.sw - b.sl;
    if (ssB !== ssA) return ssB - ssA;
    if (b.sw !== a.sw) return b.sw - a.sw;
    const gdA = a.gf - a.ga;
    const gdB = b.gf - b.ga;
    if (gdB !== gdA) return gdB - gdA;
    if (b.gf !== a.gf) return b.gf - a.gf;
    return a.team.localeCompare(b.team);
  });
}

export default function GroupsAndStandingsSection({ matches }: GroupsAndStandingsSectionProps) {
  const [selectedBranch, setSelectedBranch] = useState<string>(
    SPORT_GROUP_CONFIG[0].sportBranch
  );

  const activeDivision =
    SPORT_GROUP_CONFIG.find((c) => c.sportBranch === selectedBranch) || SPORT_GROUP_CONFIG[0];

  return (
    <section id="grup" className="border-t border-white/10 bg-[#0A101E] py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col items-center text-center">
          <p className="text-xs font-medium text-blue-400">
            Pembagian Group &amp; Klasemen Resmi
          </p>
          <h2 className="mt-1.5 font-display text-2xl sm:text-4xl font-bold tracking-tight text-white text-balance">
            Pembagian Group &amp; Klasemen
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-300">
            Daftar kontingen RW di setiap cabang olahraga beserta klasemen sementara yang terhitung
            otomatis dari hasil pertandingan resmi panitia.
          </p>
        </div>

        {/* Sport Branch Selector Tabs */}
        <div className="mt-6 flex items-center justify-start sm:justify-center gap-2 overflow-x-auto no-scrollbar pb-1 snap-x">
          {SPORT_GROUP_CONFIG.map((cfg) => {
            const isActive = cfg.sportBranch === activeDivision.sportBranch;
            return (
              <button
                key={cfg.sportBranch}
                type="button"
                onClick={() => setSelectedBranch(cfg.sportBranch)}
                className={`snap-start whitespace-nowrap shrink-0 rounded-xl px-4 py-2 text-xs font-medium transition-colors cursor-pointer min-h-[44px] ${
                  isActive
                    ? 'bg-blue-600 text-white font-semibold'
                    : 'border border-white/10 bg-[#0E1628] text-slate-300 hover:bg-[#142038] hover:text-white'
                }`}
              >
                {cfg.displayTitle}
              </button>
            );
          })}
        </div>

        {/* Format Callout Banner */}
        <div className="mt-5 rounded-2xl border border-blue-500/20 bg-[#0E1628] px-4 py-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-200">
            {activeDivision.format === 'round_robin' ? (
              <Trophy className="h-4 w-4 text-amber-400 shrink-0" aria-hidden="true" />
            ) : (
              <Layers className="h-4 w-4 text-blue-400 shrink-0" aria-hidden="true" />
            )}
            <span>
              <strong className="font-semibold text-white">{activeDivision.displayTitle}:</strong>{' '}
              {activeDivision.formatNote}
            </span>
          </div>
          <span className="font-mono text-xs text-blue-400">
            {activeDivision.format === 'round_robin' ? 'Round Robin' : '2 Group (A & B)'}
          </span>
        </div>

        {/* Group / Round Robin Standings Tables */}
        <div
          className={`mt-5 grid gap-4 sm:gap-5 ${
            activeDivision.groups.length > 1 ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {activeDivision.groups.map((grp) => {
            const rows = computeStandings(activeDivision, grp, matches);
            const hasPlayedAny = rows.some((r) => r.played > 0);
            const isRoundRobin = activeDivision.format === 'round_robin';

            return (
              <div
                key={grp.name}
                className="overflow-hidden rounded-2xl border border-white/10 bg-[#0E1628]"
              >
                <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#090F1D] px-4 py-3.5 sm:px-5">
                  <div>
                    <h3 className="font-display text-base sm:text-lg font-bold text-white">
                      {grp.name}
                    </h3>
                    <p className="text-xs text-slate-400">
                      {grp.teams.join(' · ')}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-blue-300 tabular-nums shrink-0">
                    {grp.teams.length} Tim
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-white/10 text-slate-400 text-[11px] uppercase tracking-wider">
                        <th className="px-3 sm:px-3.5 py-2.5 font-semibold w-9">#</th>
                        <th className="px-2.5 sm:px-3 py-2.5 font-semibold">Kontingen</th>
                        <th className="px-2 sm:px-2.5 py-2.5 text-center font-semibold">P</th>
                        <th className="px-2 sm:px-2.5 py-2.5 text-center font-semibold">W</th>
                        {activeDivision.sportBranch === 'Futsal Anak' && (
                          <th className="px-2 sm:px-2.5 py-2.5 text-center font-semibold">D</th>
                        )}
                        <th className="px-2 sm:px-2.5 py-2.5 text-center font-semibold">L</th>
                        <th className="px-2 sm:px-2.5 py-2.5 text-center font-semibold">GA</th>
                        <th className="px-2 sm:px-2.5 py-2.5 text-center font-semibold">GF</th>
                        <th className="px-2 sm:px-2.5 py-2.5 text-center font-semibold">GD</th>
                        <th className="px-3 sm:px-3.5 py-2.5 text-right font-semibold text-blue-400">
                          PT
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 text-slate-200">
                      {rows.map((row, idx) => {
                        const rank = idx + 1;
                        const isTop3RR = isRoundRobin && hasPlayedAny && rank <= 3 && row.points > 0;
                        const isTop2Group = !isRoundRobin && hasPlayedAny && rank <= 2 && row.points > 0;

                        return (
                          <tr
                            key={`${grp.name}-${row.team}`}
                            className={
                              isTop3RR || isTop2Group ? 'bg-blue-500/[0.08]' : 'hover:bg-white/[0.02]'
                            }
                          >
                            <td className="px-3 sm:px-3.5 py-3 font-mono tabular-nums text-slate-400">
                              <span
                                className={
                                  rank === 1 && hasPlayedAny && row.points > 0
                                    ? 'text-amber-400 font-bold'
                                    : isTop3RR || isTop2Group
                                    ? 'text-blue-400 font-semibold'
                                    : ''
                                }
                              >
                                {rank}
                              </span>
                            </td>
                            <td className="px-2.5 sm:px-3 py-3 font-semibold text-white whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <span>{row.team}</span>
                                {isTop3RR && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-300">
                                    <Award className="h-3 w-3" aria-hidden="true" />
                                    Juara {rank}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-2 sm:px-2.5 py-3 text-center font-mono tabular-nums">
                              {row.played}
                            </td>
                            <td className="px-2 sm:px-2.5 py-3 text-center font-mono tabular-nums text-sky-300">
                              {row.won}
                            </td>
                            {activeDivision.sportBranch === 'Futsal Anak' && (
                              <td className="px-2 sm:px-2.5 py-3 text-center font-mono tabular-nums text-slate-300">
                                {row.drawn}
                              </td>
                            )}
                            <td className="px-2 sm:px-2.5 py-3 text-center font-mono tabular-nums text-slate-400">
                              {row.lost}
                            </td>
                            <td className="px-2 sm:px-2.5 py-3 text-center font-mono tabular-nums text-slate-300">
                              {row.ga}
                            </td>
                            <td className="px-2 sm:px-2.5 py-3 text-center font-mono tabular-nums text-slate-300">
                              {row.gf}
                            </td>
                            <td
                              className={`px-2 sm:px-2.5 py-3 text-center font-mono tabular-nums ${
                                row.gf - row.ga > 0
                                  ? 'text-sky-300'
                                  : row.gf - row.ga < 0
                                  ? 'text-rose-300'
                                  : 'text-slate-400'
                              }`}
                            >
                              {row.gf - row.ga > 0
                                ? `+${row.gf - row.ga}`
                                : row.gf - row.ga}
                            </td>
                            <td className="px-3 sm:px-3.5 py-3 text-right font-mono font-bold tabular-nums text-blue-400">
                              {row.points}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-4 text-center text-xs text-slate-400 leading-relaxed">
          Keterangan: <span className="font-mono text-slate-300">P</span> Main ·{' '}
          <span className="font-mono text-slate-300">W</span> Menang ·{' '}
          {activeDivision.sportBranch === 'Futsal Anak' && (
            <>
              <span className="font-mono text-slate-300">D</span> Seri ·{' '}
            </>
          )}
          <span className="font-mono text-slate-300">L</span> Kalah ·{' '}
          <span className="font-mono text-slate-300">GA</span> Skor Kemasukan ·{' '}
          <span className="font-mono text-slate-300">GF</span> Skor Memasukkan ·{' '}
          <span className="font-mono text-slate-300">GD</span> Selisih Skor ·{' '}
          <span className="font-mono text-blue-400">PT</span> Poin Klasemen (Menang 3, Seri 1, Kalah 0)
        </p>
      </div>
    </section>
  );
}
