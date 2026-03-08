// components/dashboard/widgets/DashboardSkeleton.tsx

export function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8 animate-pulse">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* welcome banner */}
        <div className="h-24 bg-slate-200 rounded-2xl" />

        {/* metrics row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 bg-white rounded-xl border border-slate-200" />
          ))}
        </div>

        {/* sectors */}
        <div className="h-40 bg-white rounded-xl border border-slate-200" />

        {/* bottom grid */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <div className="xl:col-span-2 space-y-4">
            <div className="h-52 bg-white rounded-xl border border-slate-200" />
            <div className="h-40 bg-white rounded-xl border border-slate-200" />
          </div>
          <div className="h-80 bg-white rounded-xl border border-slate-200" />
        </div>
      </div>
    </div>
  );
}