import { useMemo, useState } from 'react';
import { CalendarPlus, RotateCcw } from 'lucide-react';
import {
  CreateMatchPayload,
  RW_OPTIONS,
  SPORT_BRANCHES,
  SPORT_GROUP_CONFIG,
} from '../types';

interface MatchScheduleFormProps {
  onSubmitMatch: (payload: CreateMatchPayload) => Promise<void>;
  onSuccess?: () => void;
}

const VENUE_SUGGESTIONS = [
  'GOR PB Pesona Gading RW 017',
  'Lapangan Utama RW 017',
  'Lapangan Mini Futsal RW 017',
  'Balai Warga RW 017',
] as const;

function getDefaultVenue(branch: string): string {
  if (branch.startsWith('Bulu Tangkis')) return 'GOR PB Pesona Gading RW 017';
  if (branch.startsWith('Voli')) return 'Lapangan Utama RW 017';
  if (branch === 'Futsal Anak') return 'Lapangan Mini Futsal RW 017';
  if (branch === 'Tenis Meja') return 'Balai Warga RW 017';
  return 'Lapangan Utama RW 017';
}

function getRoundOptions(branch: string): string[] {
  const division = SPORT_GROUP_CONFIG.find((d) => d.sportBranch === branch);
  if (division?.format === 'round_robin') {
    return ['Penyisihan Round Robin', 'Perebutan Juara 3', 'Final'];
  }
  return [
    'Penyisihan Group A',
    'Penyisihan Group B',
    'Perempat Final',
    'Semifinal',
    'Perebutan Juara 3',
    'Final',
  ];
}

function getLocalIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDateToIndo(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return isoDate;
  }
  const [year, month, day] = parts;
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function formatTimeToWib(timeStr: string): string {
  const trimmed = timeStr.trim();
  if (!trimmed) return '';
  return trimmed.toUpperCase().includes('WIB') ? trimmed : `${trimmed} WIB`;
}

export default function MatchScheduleForm({
  onSubmitMatch,
  onSuccess,
}: MatchScheduleFormProps) {
  const initialBranch = SPORT_BRANCHES[0];
  const initialRounds = getRoundOptions(initialBranch);
  const initialDivision = SPORT_GROUP_CONFIG.find((d) => d.sportBranch === initialBranch);
  const initialTeams = initialDivision?.groups[0]?.teams ?? [...RW_OPTIONS];

  const [sportBranch, setSportBranch] = useState<string>(initialBranch);
  const [roundSelection, setRoundSelection] = useState<string>(initialRounds[0]);
  const [customRound, setCustomRound] = useState<string>('');
  const [teamA, setTeamA] = useState<string>(initialTeams[0] || 'RW 013');
  const [teamB, setTeamB] = useState<string>(initialTeams[1] || 'RW 017');
  const [dateValue, setDateValue] = useState<string>(getLocalIsoDate());
  const [timeValue, setTimeValue] = useState<string>('19:30');
  const [venue, setVenue] = useState<string>(getDefaultVenue(initialBranch));
  const [status, setStatus] = useState<'terjadwal' | 'berlangsung'>('terjadwal');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const roundOptions = useMemo(() => getRoundOptions(sportBranch), [sportBranch]);

  const { priorityTeams, otherTeams } = useMemo(() => {
    const division = SPORT_GROUP_CONFIG.find((d) => d.sportBranch === sportBranch);
    if (!division) {
      return { priorityTeams: [] as string[], otherTeams: [...RW_OPTIONS] };
    }

    const lowerRound = roundSelection.toLowerCase();
    let activeTeams: string[] = [];

    if (division.format === 'round_robin') {
      activeTeams = division.groups[0]?.teams ?? [];
    } else if (lowerRound.includes('group a') || lowerRound.includes('grup a')) {
      activeTeams =
        division.groups.find((g) => g.name.toLowerCase().includes('group a'))?.teams ?? [];
    } else if (lowerRound.includes('group b') || lowerRound.includes('grup b')) {
      activeTeams =
        division.groups.find((g) => g.name.toLowerCase().includes('group b'))?.teams ?? [];
    } else {
      const seen = new Set<string>();
      for (const g of division.groups) {
        for (const t of g.teams) {
          seen.add(t);
        }
      }
      activeTeams = Array.from(seen);
    }

    const activeSet = new Set(activeTeams);
    const remaining = RW_OPTIONS.filter((rw) => !activeSet.has(rw));
    return { priorityTeams: activeTeams, otherTeams: remaining };
  }, [sportBranch, roundSelection]);

  function applyBranchDefaults(nextBranch: string) {
    const nextRounds = getRoundOptions(nextBranch);
    const nextRound = nextRounds[0];
    setSportBranch(nextBranch);
    setRoundSelection(nextRound);
    setCustomRound('');
    setVenue(getDefaultVenue(nextBranch));

    const division = SPORT_GROUP_CONFIG.find((d) => d.sportBranch === nextBranch);
    const teams = division?.groups[0]?.teams ?? [...RW_OPTIONS];
    if (teams.length >= 2) {
      setTeamA(teams[0]);
      setTeamB(teams[1]);
    }
  }

  function handleRoundChange(nextRound: string) {
    setRoundSelection(nextRound);
    if (nextRound !== '__custom__') {
      setCustomRound('');
    }

    const division = SPORT_GROUP_CONFIG.find((d) => d.sportBranch === sportBranch);
    if (!division || division.format !== 'groups') return;

    const lower = nextRound.toLowerCase();
    if (lower.includes('group a')) {
      const groupA = division.groups.find((g) => g.name.toLowerCase().includes('group a'))?.teams;
      if (groupA && groupA.length >= 2) {
        setTeamA(groupA[0]);
        setTeamB(groupA[1]);
      }
    } else if (lower.includes('group b')) {
      const groupB = division.groups.find((g) => g.name.toLowerCase().includes('group b'))?.teams;
      if (groupB && groupB.length >= 2) {
        setTeamA(groupB[0]);
        setTeamB(groupB[1]);
      }
    }
  }

  function handleReset() {
    applyBranchDefaults(SPORT_BRANCHES[0]);
    setDateValue(getLocalIsoDate());
    setTimeValue('19:30');
    setStatus('terjadwal');
    setError(null);
    setSuccessMsg(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const effectiveRound =
      roundSelection === '__custom__' ? customRound.trim() : roundSelection.trim();

    if (!effectiveRound) {
      setError('Mohon isi babak atau putaran pertandingan.');
      return;
    }
    if (!teamA.trim() || !teamB.trim()) {
      setError('Mohon pilih Kontingen A dan Kontingen B.');
      return;
    }
    if (teamA.trim() === teamB.trim()) {
      setError('Kontingen A dan Kontingen B tidak boleh sama.');
      return;
    }
    if (!dateValue) {
      setError('Mohon pilih tanggal pertandingan.');
      return;
    }
    if (!timeValue) {
      setError('Mohon isi jam pertandingan.');
      return;
    }
    if (!venue.trim()) {
      setError('Mohon isi lokasi atau lapangan pertandingan.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitMatch({
        sportBranch,
        round: effectiveRound,
        teamA: teamA.trim(),
        teamB: teamB.trim(),
        dateLabel: formatDateToIndo(dateValue),
        timeLabel: formatTimeToWib(timeValue),
        venue: venue.trim(),
        status,
      });
      setSuccessMsg(
        `Jadwal ${sportBranch} (${teamA} vs ${teamB}) berhasil disimpan ke daftar pertandingan.`
      );
      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan jadwal pertandingan.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      id="form-jadwal"
      onSubmit={handleSubmit}
      className="mt-8 rounded-2xl border border-white/10 bg-[#0E1628] p-5 sm:p-6"
    >
      <div className="border-b border-white/10 pb-4">
        <p className="text-xs font-medium text-blue-400">Tambah Agenda Pertandingan</p>
        <h3 className="mt-1 font-display text-lg sm:text-xl font-bold text-white">
          Form Input Jadwal Pertandingan
        </h3>
        <p className="mt-1 text-xs sm:text-sm text-slate-300">
          Masukkan cabang olahraga, babak, kontingen RW, tanggal, jam, serta lokasi pertandingan
          agar langsung tampil pada daftar jadwal.
        </p>
      </div>

      <div className="mt-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="match-sport"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Cabang Olahraga
            </label>
            <select
              id="match-sport"
              value={sportBranch}
              onChange={(e) => applyBranchDefaults(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-[#090F1D] px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none min-h-[44px]"
            >
              {SPORT_BRANCHES.map((branch) => (
                <option key={branch} value={branch}>
                  {branch}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="match-round"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Babak / Putaran
            </label>
            <select
              id="match-round"
              value={roundSelection}
              onChange={(e) => handleRoundChange(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-[#090F1D] px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none min-h-[44px]"
            >
              {roundOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
              <option value="__custom__">Babak lainnya (tulis manual)...</option>
            </select>
          </div>
        </div>

        {roundSelection === '__custom__' && (
          <div>
            <label
              htmlFor="match-round-custom"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Nama Babak / Putaran Khusus
            </label>
            <input
              id="match-round-custom"
              type="text"
              maxLength={60}
              value={customRound}
              onChange={(e) => setCustomRound(e.target.value)}
              placeholder="Contoh : Laga Pembuka atau Uji Coba"
              className="w-full rounded-xl border border-white/15 bg-[#090F1D] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-400 focus:outline-none min-h-[44px]"
            />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="match-team-a"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Kontingen A
            </label>
            <select
              id="match-team-a"
              value={teamA}
              onChange={(e) => setTeamA(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-[#090F1D] px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none min-h-[44px]"
            >
              {priorityTeams.length > 0 && (
                <optgroup label="Peserta Grup / Cabang Ini">
                  {priorityTeams.map((rw) => (
                    <option key={`a-prio-${rw}`} value={rw}>
                      {rw}
                    </option>
                  ))}
                </optgroup>
              )}
              <optgroup label="Semua Kontingen RW">
                {otherTeams.map((rw) => (
                  <option key={`a-all-${rw}`} value={rw}>
                    {rw}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          <div>
            <label
              htmlFor="match-team-b"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Kontingen B
            </label>
            <select
              id="match-team-b"
              value={teamB}
              onChange={(e) => setTeamB(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-[#090F1D] px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none min-h-[44px]"
            >
              {priorityTeams.length > 0 && (
                <optgroup label="Peserta Grup / Cabang Ini">
                  {priorityTeams.map((rw) => (
                    <option key={`b-prio-${rw}`} value={rw}>
                      {rw}
                    </option>
                  ))}
                </optgroup>
              )}
              <optgroup label="Semua Kontingen RW">
                {otherTeams.map((rw) => (
                  <option key={`b-all-${rw}`} value={rw}>
                    {rw}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="match-date"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Tanggal Pertandingan
            </label>
            <input
              id="match-date"
              type="date"
              value={dateValue}
              onChange={(e) => setDateValue(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-[#090F1D] px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none min-h-[44px]"
            />
          </div>

          <div>
            <label
              htmlFor="match-time"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Waktu (WIB)
            </label>
            <input
              id="match-time"
              type="time"
              value={timeValue}
              onChange={(e) => setTimeValue(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-[#090F1D] px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none min-h-[44px]"
            />
          </div>

          <div>
            <label
              htmlFor="match-status"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Status Jadwal
            </label>
            <select
              id="match-status"
              value={status}
              onChange={(e) =>
                setStatus(e.target.value === 'berlangsung' ? 'berlangsung' : 'terjadwal')
              }
              className="w-full rounded-xl border border-white/15 bg-[#090F1D] px-3.5 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none min-h-[44px]"
            >
              <option value="terjadwal">Terjadwal (Akan Datang)</option>
              <option value="berlangsung">Sedang Berlangsung</option>
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="match-venue"
            className="block text-xs font-medium text-slate-300 mb-1.5"
          >
            Lokasi / Lapangan
          </label>
          <input
            id="match-venue"
            type="text"
            list="venue-suggestions"
            maxLength={80}
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            placeholder="Contoh : GOR PB Pesona Gading RW 017"
            className="w-full rounded-xl border border-white/15 bg-[#090F1D] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-400 focus:outline-none min-h-[44px]"
          />
          <datalist id="venue-suggestions">
            {VENUE_SUGGESTIONS.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
          >
            {error}
          </p>
        )}

        {successMsg && (
          <p
            role="status"
            className="rounded-xl border border-blue-500/30 bg-blue-500/10 px-3.5 py-2.5 text-xs text-blue-200"
          >
            {successMsg}
          </p>
        )}

        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={handleReset}
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs sm:text-sm font-medium text-slate-200 hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-50 min-h-[44px]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset Form</span>
          </button>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-blue-500 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-50 min-h-[46px]"
          >
            <CalendarPlus className="h-4 w-4" aria-hidden="true" />
            <span>{submitting ? 'Menyimpan...' : 'Simpan Jadwal Pertandingan'}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
