'use client';

import { useEffect, useState } from 'react';
import { DashboardService } from '@/lib/services/dashboard.service';
import { WalletActivity } from '@/types/dashboard.types';
import { ArrowUpRight, ArrowDownLeft, Wallet, ChevronRight, Plus } from 'lucide-react';
import Link from 'next/link';

function TxRow({ activity }: { activity: WalletActivity }) {
  const isCredit = activity.type === 'CREDIT';

  return (
    <div className="flex items-center bg-white border border-slate-100
      hover:border-slate-200 transition-colors overflow-hidden">

      {/* Accent */}
      <div className={`flex-shrink-0 w-1 self-stretch ${isCredit ? 'bg-emerald-500' : 'bg-red-400'}`} />

      {/* Icon */}
      <div className={`flex-shrink-0 m-3 w-7 h-7 flex items-center justify-center
        ${isCredit ? 'bg-emerald-50' : 'bg-red-50'}`}>
        {isCredit
          ? <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-600" />
          : <ArrowUpRight  className="h-3.5 w-3.5 text-red-500"     />}
      </div>

      {/* Description + date */}
      <div className="flex-1 min-w-0 py-2.5 pr-3">
        <p className="text-[12px] font-semibold text-slate-800 truncate">{activity.description}</p>
        <p className="text-[10px] text-slate-400 mt-0.5">{activity.date}</p>
      </div>

      {/* Amount */}
      <span className={`flex-shrink-0 text-[13px] font-bold font-mono mr-3
        ${isCredit ? 'text-emerald-600' : 'text-red-500'}`}>
        {isCredit ? '+' : '-'}₦{Math.abs(activity.amount).toLocaleString()}
      </span>
    </div>
  );
}

function RowSkeleton() {
  return (
    <div className="flex items-center bg-white border border-slate-100 overflow-hidden">
      <div className="w-1 self-stretch bg-slate-200" />
      <div className="m-3 w-7 h-7 bg-slate-100 animate-pulse flex-shrink-0" />
      <div className="flex-1 py-2.5 pr-3 space-y-1.5">
        <div className="h-3 w-32 bg-slate-100 animate-pulse rounded" />
        <div className="h-2 w-16 bg-slate-100 animate-pulse rounded" />
      </div>
      <div className="mr-3 h-3.5 w-20 bg-slate-100 animate-pulse rounded flex-shrink-0" />
    </div>
  );
}

export default function RecentWalletActivity() {
  const [activities, setActivities] = useState<WalletActivity[]>([]);
  const [loading,    setLoading]    = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data = await DashboardService.getWalletActivity();
        setActivities(data || []);
      } catch {
        setActivities([
          { id: '1', description: 'JAMB Pin Purchase',  amount: -3500,  type: 'DEBIT',  date: 'Today'     },
          { id: '2', description: 'Wallet Funding',      amount: 10000, type: 'CREDIT', date: 'Yesterday' },
          { id: '3', description: 'WAEC Subscription',  amount: -5000,  type: 'DEBIT',  date: '2 days ago'},
        ]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div
      className="bg-white border border-slate-100 overflow-hidden mb-6"
      style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}
    >
      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap');`}</style>

      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
        <div className="flex items-center gap-1.5">
          <Wallet className="h-3.5 w-3.5 text-emerald-600" />
          <span className="text-[13px] font-bold uppercase tracking-wider text-slate-400">
            Wallet Activity
          </span>
        </div>
        <Link href="/dashboard/wallet"
          className="flex items-center gap-1 text-[11px] font-semibold text-slate-400
            hover:text-slate-700 transition-colors">
          View all <ChevronRight className="h-3 w-3" />
        </Link>
      </div>

      {/* Transactions */}
      <div className="space-y-1 p-1">
        {loading
          ? [...Array(3)].map((_, i) => <RowSkeleton key={i} />)
          : activities.length === 0
          ? <p className="text-center text-[12px] text-slate-400 py-6">No recent activity</p>
          : activities.map(a => <TxRow key={a.id} activity={a} />)
        }
      </div>

      {/* Fund wallet CTA */}
      <div className="px-3 pb-3 pt-2">
        <Link href="/dashboard/wallet/fund"
          className="flex items-center justify-center gap-1.5 w-full h-8
            bg-slate-900 hover:bg-slate-700 text-white text-[12px] font-bold
            transition-colors">
          <Plus className="h-3.5 w-3.5" />
          Fund Wallet
        </Link>
      </div>
    </div>
  );
}