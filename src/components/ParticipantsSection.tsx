import { UploadCloud } from 'lucide-react';
import { FileRecord, SPORT_BRANCHES } from '../types';

interface ParticipantsSectionProps {
  files: FileRecord[];
  activeBranch: string;
  onChangeBranch: (branch: string) => void;
  onPreviewFile: (file: FileRecord) => void;
  onQuickUploadTeam: (branch: string) => void;
}

export default function ParticipantsSection({
  files,
  activeBranch,
  onChangeBranch,
  onPreviewFile,
  onQuickUploadTeam,
}: ParticipantsSectionProps) {
  const participantFiles = files.filter((f) => f.category === 'peserta');
  const filterTabs = ['Semua', ...SPORT_BRANCHES];

  const branchesToDisplay =
    activeBranch === 'Semua'
      ? SPORT_BRANCHES
      : SPORT_BRANCHES.filter((b) => b === activeBranch);

  return (
    <section id="peserta" className="border-t border-white/10 py-14 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col items-center text-center">
          <p className="text-xs font-medium text-emerald-400">Team Peserta</p>
          <h2 className="mt-1.5 font-display text-2xl sm:text-4xl font-bold tracking-tight text-white">
            Peserta
          </h2>
          <p className="mt-2 max-w-xl text-sm text-slate-400">
            Foto kontingen per RW otomatis tampil sesuai cabang olahraga saat diunggah.
          </p>
        </div>

        {/* Interactive Filter Tabs + Quick Upload */}
        <div className="mt-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {filterTabs.map((tab) => {
              const isActive = activeBranch === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => onChangeBranch(tab)}
                  className={`whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer min-h-[40px] ${
                    isActive
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'border border-white/10 bg-[#121826] text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() =>
              onQuickUploadTeam(activeBranch === 'Semua' ? SPORT_BRANCHES[0] : activeBranch)
            }
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            <UploadCloud className="h-4 w-4" aria-hidden="true" />
            <span>Unggah Foto Kontingen</span>
          </button>
        </div>

        {/* Grouped Participant Cards */}
        <div className="mt-8 space-y-10">
          {branchesToDisplay.map((branch) => {
            const branchItems = participantFiles.filter(
              (f) => (f.sportBranch || 'Bulu Tangkis Putra') === branch
            );
            return (
              <div key={branch}>
                <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-2.5">
                  <h3 className="font-display text-base sm:text-lg font-bold tracking-tight text-white">
                    {branch}
                  </h3>
                  <span className="font-mono text-xs text-slate-400 tabular-nums">
                    {branchItems.length} tim
                  </span>
                </div>

                {branchItems.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/10 bg-[#121826]/60 p-6 text-center">
                    <p className="text-sm text-slate-300">
                      Belum ada foto tim untuk kategori {branch}.
                    </p>
                    <button
                      type="button"
                      onClick={() => onQuickUploadTeam(branch)}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3.5 py-2 text-xs font-medium text-white hover:bg-white/15 cursor-pointer min-h-[40px]"
                    >
                      <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Unggah Foto {branch}</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {branchItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onPreviewFile(item)}
                        className="group relative overflow-hidden rounded-2xl border border-white/10 bg-[#121826] text-left hover:border-emerald-400/50 transition-colors cursor-pointer"
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden bg-[#090D16]">
                          <img
                            src={item.url}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                          />
                        </div>
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090D16]/95 via-[#090D16]/30 to-transparent" />
                        <div className="absolute inset-x-0 bottom-0 p-4">
                          <p className="font-display text-lg font-bold text-white">
                            {item.rw || 'RW 015'}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-300 truncate">
                            {item.location || 'Pesona Gading Cibitung'}
                            <span aria-hidden="true"> · </span>
                            <span>{item.sportBranch || branch}</span>
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
