import { FileRecord, SPORT_BRANCHES } from '../types';

interface ParticipantsSectionProps {
  files: FileRecord[];
  activeBranch: string;
  onChangeBranch: (branch: string) => void;
  onPreviewFile: (file: FileRecord) => void;
}

export default function ParticipantsSection({
  files,
  activeBranch,
  onChangeBranch,
  onPreviewFile,
}: ParticipantsSectionProps) {
  const participantFiles = files.filter((f) => f.category === 'peserta');
  const filterTabs = ['Semua', ...SPORT_BRANCHES];

  const branchesToDisplay =
    activeBranch === 'Semua'
      ? SPORT_BRANCHES
      : SPORT_BRANCHES.filter((b) => b === activeBranch);

  return (
    <section id="peserta" className="border-t border-white/10 bg-[#0A101E] py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col items-center text-center">
          <p className="text-xs font-medium text-blue-400">Kontingen Resmi Antar RW</p>
          <h2 className="mt-1.5 font-display text-2xl sm:text-4xl font-bold tracking-tight text-white text-balance">
            Peserta
          </h2>
          <p className="mt-2 max-w-xl text-sm text-slate-300">
            Foto kontingen per RW otomatis tampil sesuai cabang olahraga saat diunggah panitia
            melalui menu Admin.
          </p>
        </div>

        {/* Interactive Filter Tabs */}
        <div className="mt-6 flex items-center justify-start sm:justify-center gap-2 overflow-x-auto no-scrollbar pb-1 snap-x">
          {filterTabs.map((tab) => {
            const isActive = activeBranch === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => onChangeBranch(tab)}
                className={`snap-start whitespace-nowrap shrink-0 rounded-xl px-4 py-2 text-xs font-medium transition-colors cursor-pointer min-h-[44px] ${
                  isActive
                    ? 'bg-blue-600 text-white font-semibold'
                    : 'border border-white/10 bg-[#0E1628] text-slate-300 hover:bg-[#142038] hover:text-white'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        {/* Grouped Participant Cards */}
        <div className="mt-7 sm:mt-8 space-y-8 sm:space-y-10">
          {branchesToDisplay.map((branch) => {
            const branchItems = participantFiles.filter(
              (f) => (f.sportBranch || 'Bulu Tangkis Putra') === branch
            );
            return (
              <div key={branch}>
                <div className="mb-3.5 flex items-center justify-between border-b border-white/10 pb-2.5">
                  <h3 className="font-display text-base sm:text-lg font-bold tracking-tight text-white">
                    {branch}
                  </h3>
                  <span className="font-mono text-xs text-blue-300 tabular-nums">
                    {branchItems.length} tim
                  </span>
                </div>

                {branchItems.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/10 bg-[#0E1628]/70 p-6 text-center">
                    <p className="text-sm text-slate-300">
                      Belum ada foto tim untuk kategori {branch}.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                    {branchItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onPreviewFile(item)}
                        className="group relative overflow-hidden rounded-2xl border border-white/10 bg-[#0E1628] text-left hover:border-blue-400/50 active:scale-[0.99] transition-all cursor-pointer"
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden bg-[#090F1D]">
                          <img
                            src={item.url}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                          />
                        </div>
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070B14]/95 via-[#070B14]/35 to-transparent" />
                        <div className="absolute inset-x-0 bottom-0 p-4">
                          <p className="font-display text-lg font-bold text-white">
                            {item.rw || 'RW 015'}
                          </p>
                          <p className="mt-0.5 text-xs text-sky-200/90 truncate">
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
