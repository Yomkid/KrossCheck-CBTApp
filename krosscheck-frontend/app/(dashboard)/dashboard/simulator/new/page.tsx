'use client';

// app/dashboard/simulator/new/page.tsx

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/use-toast';
import { Search, X, Loader2, ChevronRight } from 'lucide-react';
import { Sector, SectorType } from '@/types/sector';
import { getAccessibleSectors } from '@/lib/services/sectors';
import { subscriptionService } from '@/lib/services/subscriptions';
import { SectorCard } from '@/components/simulator/SectorCard';

const DEFAULT_SECTOR_IMAGES = {
  [SectorType.PREMIUM]: '/images/sectors/premium-default.jpg',
  [SectorType.ORGANIZATION]: '/images/sectors/org-default.jpg',
  [SectorType.GENERAL]: '/images/sectors/general-default.jpg',
};

type FilterType = 'all' | 'free' | 'premium' | 'subscribed';

const FILTERS: { key: FilterType; label: string }[] = [
  { key: 'all',        label: 'All'       },
  { key: 'free',       label: 'Free'      },
  { key: 'premium',    label: 'Premium'   },
  { key: 'subscribed', label: 'My Access' },
];

export default function SelectSectorPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [sectors,           setSectors]           = useState<Sector[]>([]);
  const [loading,           setLoading]           = useState(true);
  const [userSubscriptions, setUserSubscriptions] = useState<any[]>([]);
  const [searchQuery,       setSearchQuery]       = useState('');
  const [activeFilter,      setActiveFilter]      = useState<FilterType>('all');

  useEffect(() => { loadSectors(); checkUserSubscriptions(); }, []);

  const loadSectors = async () => {
    try {
      setLoading(true);
      const data = await getAccessibleSectors();
      setSectors(data.filter((s: Sector) => s.isActive));
    } catch {
      toast({ title: 'Failed to load sectors', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const checkUserSubscriptions = async () => {
    try { setUserSubscriptions(await subscriptionService.getUserPersonalSubscriptions()); }
    catch (e) { console.error(e); }
  };

  const getSectorImageUrl = (sector: Sector) => {
    if (sector.imageUrl) {
      return sector.imageUrl.startsWith('http')
        ? sector.imageUrl
        : `http://localhost:5000${sector.imageUrl.startsWith('/') ? '' : '/'}${sector.imageUrl}`;
    }
    return DEFAULT_SECTOR_IMAGES[sector.type] || DEFAULT_SECTOR_IMAGES[SectorType.GENERAL];
  };

  const isSectorSubscribed = (sector: Sector) => {
    if (!sector.isPremium) return true;
    return userSubscriptions.some(sub => {
      const id     = sub.sectorId || sub.sector?.id;
      const status = sub.status   || sub.subscriptionStatus;
      return id === sector.id && (status === 'ACTIVE' || status === 'active');
    });
  };

  const filteredSectors = useMemo(() => {
    let r = sectors;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      r = r.filter(s =>
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.description?.toLowerCase().includes(q)
      );
    }
    if (activeFilter === 'free')       r = r.filter(s => !s.isPremium);
    if (activeFilter === 'premium')    r = r.filter(s =>  s.isPremium);
    if (activeFilter === 'subscribed') r = r.filter(s =>  isSectorSubscribed(s));
    return r;
  }, [sectors, searchQuery, activeFilter, userSubscriptions]);

  const counts = useMemo(() => ({
    all:        sectors.length,
    free:       sectors.filter(s => !s.isPremium).length,
    premium:    sectors.filter(s =>  s.isPremium).length,
    subscribed: sectors.filter(s =>  isSectorSubscribed(s)).length,
  }), [sectors, userSubscriptions]);

  const handleSectorSelect = (sector: Sector) => {
    if (!sector.isActive) return;
    if (sector.isPremium && !isSectorSubscribed(sector)) {
      router.push(`/subscription?returnUrl=/dashboard/simulator/new/${sector.id}&sectorId=${sector.id}`);
      return;
    }
    router.push(`/dashboard/simulator/new/${sector.id}`);
  };

  /* ─── Loading ──────────────────────────────────────────────── */
  if (loading) return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
      <Loader2 className="h-7 w-7 animate-spin text-white/30" />
    </div>
  );

  /* ─── Page ─────────────────────────────────────────────────── */
  return (
    <div className="min-h-screen bg-[#f8f8f7]" style={{ fontFamily: "'Geist', 'DM Sans', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; }
      `}</style>

      {/* ══ TOP BAR ═══════════════════════════════════════════ */}
      <div className="sticky top-0 z-20 bg-[#f8f8f7] border-b border-black/8">
        <div className="max-w-6xl mx-auto px-5 sm:px-8">

          {/* Row 1 — title + search */}
          <div className="flex items-center gap-4 h-14">
            <h1 className="font-semibold text-[15px] text-[#0a0a0a] tracking-tight flex-shrink-0">
              Choose a Sector
            </h1>

            {/* Divider */}
            <div className="hidden sm:block h-4 w-px bg-black/15 flex-shrink-0" />

            {/* Search */}
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#999]" />
              <input
                type="text"
                placeholder="Search…"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full h-8 pl-8 pr-7 bg-white border border-black/10 text-[13px]
                  text-[#0a0a0a] placeholder:text-[#999] outline-none rounded-md
                  focus:border-black/30 transition-colors"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#999] hover:text-[#555]">
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            {/* Result count — right side */}
            <p className="ml-auto text-[12px] text-[#999] flex-shrink-0 hidden sm:block">
              {filteredSectors.length} {filteredSectors.length === 1 ? 'sector' : 'sectors'}
            </p>
          </div>

          {/* Row 2 — filter tabs */}
          <div className="flex items-center gap-0 -mb-px">
            {FILTERS.map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setActiveFilter(key)}
                className={`
                  relative flex items-center gap-1.5 px-3 h-9 text-[12px] font-medium
                  border-b-2 transition-all whitespace-nowrap
                  ${activeFilter === key
                    ? 'border-[#0a0a0a] text-[#0a0a0a]'
                    : 'border-transparent text-[#999] hover:text-[#555]'}
                `}
              >
                {label}
                <span className={`
                  text-[10px] px-1.5 py-px rounded-full font-semibold transition-colors
                  ${activeFilter === key
                    ? 'bg-[#0a0a0a] text-white'
                    : 'bg-black/8 text-[#777]'}
                `}>
                  {counts[key]}
                </span>
              </button>
            ))}

            {/* Clear — only when filtering */}
            {(searchQuery || activeFilter !== 'all') && (
              <button
                onClick={() => { setSearchQuery(''); setActiveFilter('all'); }}
                className="ml-auto flex items-center gap-1 text-[11px] text-[#999]
                  hover:text-[#0a0a0a] transition-colors pb-0.5"
              >
                <X className="h-3 w-3" /> Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ══ CONTENT ═══════════════════════════════════════════ */}
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-6">

        {filteredSectors.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {filteredSectors.map(sector => (
              <SectorCard
                key={sector.id}
                sector={sector}
                isSubscribed={isSectorSubscribed(sector)}
                imageUrl={getSectorImageUrl(sector)}
                onClick={() => handleSectorSelect(sector)}
              />
            ))}
          </div>
        ) : (
          /* Empty state */
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-10 h-10 rounded-full bg-black/5 flex items-center justify-center mb-3">
              <Search className="h-4.5 w-4.5 text-[#bbb]" />
            </div>
            <p className="text-[14px] font-medium text-[#555] mb-1">No sectors found</p>
            <p className="text-[12px] text-[#aaa]">
              {searchQuery ? `Nothing matched "${searchQuery}"` : 'Try a different filter'}
            </p>
            {(searchQuery || activeFilter !== 'all') && (
              <button
                onClick={() => { setSearchQuery(''); setActiveFilter('all'); }}
                className="mt-4 text-[12px] font-medium text-[#0a0a0a] underline underline-offset-2"
              >
                Show all sectors
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}