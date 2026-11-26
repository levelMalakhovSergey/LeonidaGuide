// Shown instantly while the next page loads, so a click never feels "dead".
export default function Loading() {
  return (
    <div aria-busy="true" aria-live="polite" className="mx-auto w-full max-w-[1100px] px-4 py-8 sm:px-6">
      <div className="fixed inset-x-0 top-[72px] z-50 h-0.5 overflow-hidden">
        <div className="route-bar h-full w-1/3 bg-gradient-to-r from-flamingo via-sunset to-aqua" />
      </div>
      <div className="mb-8 h-11 w-2/3 max-w-[420px] animate-pulse rounded-lg bg-panel" />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="h-64 animate-pulse rounded-[14px] bg-panel" />)}
      </div>
    </div>
  );
}
