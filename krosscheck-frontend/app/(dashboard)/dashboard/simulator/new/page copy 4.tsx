'use client';

// app/dashboard/simulator/new/page.tsx

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Loader2, Crown, Search, X, Filter,
  BookOpen, Lock, CheckCircle2, Sparkles, Users
} from 'lucide-react';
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

export default function SelectSectorPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [sectors, setSectors] = useState<Sector[]>([]);
  const [loading, setLoading] = useState(true);
  const [userSubscriptions, setUserSubscriptions] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');

  useEffect(() => {
    loadSectors();
    checkUserSubscriptions();
  }, []);

  const loadSectors = async () => {
    try {
      setLoading(true);
      const data = await getAccessibleSectors();
      setSectors(data.filter((s: Sector) => s.isActive));
    } catch (error: any) {
      toast({ title: 'Error loading sectors', description: error.response?.data?.message || 'Failed to load sectors', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const checkUserSubscriptions = async () => {
    try {
      setUserSubscriptions(await subscriptionService.getUserPersonalSubscriptions());
    } catch (e) { console.error(e); }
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
      const id = sub.sectorId || sub.sector?.id;
      const status = sub.status || sub.subscriptionStatus;
      return id === sector.id && (status === 'ACTIVE' || status === 'active');
    });
  };

  const filteredSectors = useMemo(() => {
    let result = sectors;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(s =>
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.description?.toLowerCase().includes(q)
      );
    }
    switch (activeFilter) {
      case 'free': result = result.filter(s => !s.isPremium); break;
      case 'premium': result = result.filter(s => s.isPremium); break;
      case 'subscribed': result = result.filter(s => isSectorSubscribed(s)); break;
    }
    return result;
  }, [sectors, searchQuery, activeFilter, userSubscriptions]);

  const stats = useMemo(() => ({
    total: sectors.length,
    premium: sectors.filter(s => s.isPremium).length,
    subscribed: sectors.filter(s => isSectorSubscribed(s)).length,
    free: sectors.filter(s => !s.isPremium).length,
  }), [sectors, userSubscriptions]);

  const handleSectorSelect = (sector: Sector) => {
    if (!sector.isActive) {
      toast({ title: 'Sector Inactive', description: 'This sector is currently unavailable', variant: 'destructive' });
      return;
    }
    if (sector.isPremium && !isSectorSubscribed(sector)) {
      router.push(`/subscription?returnUrl=/dashboard/simulator/new/${sector.id}&sectorId=${sector.id}`);
      return;
    }
    router.push(`/dashboard/simulator/new/${sector.id}`);
  };

  if (loading) return (
    <div className="min-h-screen bg-white flex items-center justify-center">
      <div className="text-center space-y-3">
        <Loader2 className="h-10 w-10 animate-spin text-blue-600 mx-auto" />
        <p className="text-slate-500 text-sm font-medium">Loading sectors…</p>
      </div>
    </div>
  );

  const hasSubscription = stats.subscribed > stats.free;

  return (
    <div className="min-h-screen bg-slate-50" style={{ fontFamily: "'DM Sans', sans-serif" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap'); .mono{font-family:'DM Mono',monospace;}`}</style>

      {/* ── Hero — dark ── */}
      <div className="bg-slate-900 border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">

          <div className="text-center mb-6 sm:mb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/10 border border-white/20 mb-4">
              <Sparkles className="h-3.5 w-3.5 text-blue-400" />
              <span className="text-xs font-semibold text-white/80 uppercase tracking-wider">Choose Your Path</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold text-white mb-2">Select a Sector</h1>
            <p className="text-slate-400 text-sm sm:text-base max-w-xl mx-auto">
              Choose the exam sector you want to practise with realistic simulations
            </p>
          </div>

          {/* Search */}
          <div className="max-w-2xl mx-auto mb-6">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search by name, code or description…"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full h-12 pl-11 pr-10 bg-white border-0 text-sm text-slate-900
                  placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-blue-500"
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Quick stats */}
          <div className="flex justify-center gap-6 sm:gap-10">
            {[
              { icon: BookOpen, color: 'text-blue-400', label: 'Total', value: stats.total },
              { icon: Crown, color: 'text-amber-400', label: 'Premium', value: stats.premium },
              { icon: CheckCircle2, color: 'text-emerald-400', label: 'Accessible', value: stats.subscribed },
              { icon: Users, color: 'text-slate-400', label: 'Free', value: stats.free },
            ].map(({ icon: Icon, color, label, value }) => (
              <div key={label} className="text-center">
                <Icon className={`h-4 w-4 ${color} mx-auto mb-1`} />
                <p className="text-white font-bold text-lg mono leading-none">{value}</p>
                <p className="text-slate-500 text-xs">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Main content ── */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">

        {/* Premium banner */}
        {stats.premium > 0 && !hasSubscription && (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4
            border-l-4 border-amber-500 bg-amber-50 border border-amber-200 px-4 py-4">
            <div className="flex items-start gap-3">
              <Crown className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-bold text-slate-900 text-sm">Unlock Premium Access</p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Subscribe to access all {stats.premium} premium sectors and boost your exam prep
                </p>
              </div>
            </div>
            <button onClick={() => router.push('/subscription?source=simulator')}
              className="flex-shrink-0 flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white
                text-xs font-bold px-4 py-2.5 transition-colors">
              <Crown className="h-3.5 w-3.5" /> Subscribe Now
            </button>
          </div>
        )}

        {/* Filter bar */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5" /> Filter
          </span>
          <div className="flex flex-wrap gap-1.5">
            {([
              { key: 'all', label: 'All', count: stats.total },
              { key: 'free', label: 'Free', count: stats.free },
              { key: 'premium', label: 'Premium', count: stats.premium },
              { key: 'subscribed', label: 'My Access', count: stats.subscribed },
            ] as const).map(({ key, label, count }) => (
              <button key={key} onClick={() => setActiveFilter(key)}
                className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 transition-colors border
                  ${activeFilter === key
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'}`}>
                {label}
                <span className={`mono text-[10px] px-1 py-0.5
                  ${activeFilter === key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>
                  {count}
                </span>
              </button>
            ))}
          </div>

          {(searchQuery || activeFilter !== 'all') && (
            <div className="flex items-center gap-2 ml-auto">
              <span className="text-xs text-slate-400">
                {filteredSectors.length} of {sectors.length}
              </span>
              <button onClick={() => { setSearchQuery(''); setActiveFilter('all'); }}
                className="text-xs text-blue-600 hover:underline flex items-center gap-1">
                <X className="h-3 w-3" />Clear
              </button>
            </div>
          )}
        </div>

        {/* Grid — 1 col mobile, 2 col sm, 3 col lg */}
        {filteredSectors.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-0 gap-y-px gap-x-px">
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
          <div className="text-center py-20">
            <div className="w-16 h-16 bg-slate-100 flex items-center justify-center mx-auto mb-4">
              <Search className="h-8 w-8 text-slate-300" />
            </div>
            <h3 className="font-bold text-slate-800 mb-1">No sectors found</h3>
            <p className="text-sm text-slate-500 mb-5">
              {searchQuery
                ? `No results for "${searchQuery}"`
                : 'No sectors match the current filter.'}
            </p>
            <button onClick={() => { setSearchQuery(''); setActiveFilter('all'); }}
              className="text-sm font-semibold text-blue-600 hover:underline">
              Clear filters
            </button>
          </div>
        )}

        {sectors.length === 0 && !loading && (
          <div className="text-center py-20">
            <div className="w-16 h-16 bg-slate-100 flex items-center justify-center mx-auto mb-4">
              <BookOpen className="h-8 w-8 text-slate-300" />
            </div>
            <h3 className="font-bold text-slate-800 mb-1">No sectors available</h3>
            <p className="text-sm text-slate-500 mb-5">There are no sectors at the moment.</p>
            <button onClick={loadSectors}
              className="text-sm font-semibold border border-slate-300 px-4 py-2 hover:bg-slate-50 transition-colors">
              Retry
            </button>
          </div>
        )}
      </div>
    </div>
  );
}