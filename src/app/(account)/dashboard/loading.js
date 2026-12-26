export default function DashboardLoading() {
  return (
    <div className="site-container py-6 sm:py-8 animate-pulse" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <div className="hidden h-[520px] rounded-2xl border border-gray-200 bg-white lg:block" />
        <div className="space-y-5">
          <div className="h-8 w-56 rounded-xl bg-gray-200" />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-28 rounded-2xl border border-gray-200 bg-white p-4" />
            ))}
          </div>
          <div className="h-72 rounded-2xl border border-gray-200 bg-white" />
        </div>
      </div>
    </div>
  );
}
