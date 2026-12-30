export default function StorefrontLoading() {
  return (
    <div className="site-container py-10 animate-pulse" aria-busy="true" aria-label="Loading page">
      <div className="h-8 w-64 max-w-full rounded-xl bg-gray-200" />
      <div className="mt-3 h-4 w-96 max-w-full rounded-lg bg-gray-100" />
      <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6 2xl:gap-7">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <div key={i} className="space-y-3">
            <div className="aspect-[4/5] rounded-2xl bg-gray-100" />
            <div className="h-4 w-3/4 rounded bg-gray-200" />
            <div className="h-4 w-1/2 rounded bg-gray-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
