export default function AdminLoading() {
  return (
    <div className="space-y-5 animate-pulse" aria-busy="true" aria-label="Loading admin view">
      <div className="space-y-2">
        <div className="h-7 w-52 rounded-xl bg-[#E5EBF3]" />
        <div className="h-4 w-80 max-w-full rounded-lg bg-[#EDF1F7]" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-28 rounded-2xl border border-[#E3EAF4] bg-white p-4">
            <div className="h-3.5 w-20 rounded bg-[#EDF1F7]" />
            <div className="mt-4 h-7 w-24 rounded-lg bg-[#E5EBF3]" />
            <div className="mt-3 h-3 w-28 rounded bg-[#F1F5F9]" />
          </div>
        ))}
      </div>
      <div className="h-16 rounded-2xl border border-[#E3EAF4] bg-white" />
      <div className="space-y-3 rounded-2xl border border-[#E3EAF4] bg-white p-5">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="h-12 rounded-xl bg-[#F4F6FA]" />
        ))}
      </div>
    </div>
  );
}
