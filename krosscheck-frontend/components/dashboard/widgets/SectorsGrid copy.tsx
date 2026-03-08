'use client';

// components/dashboard/widgets/SectorsGrid.tsx

import { BookOpen, ArrowRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DashboardSector } from '@/lib/services/dashboard.service';
import Link from 'next/link';

const COLOURS = [
  'from-blue-500 to-blue-600',
  'from-violet-500 to-violet-600',
  'from-emerald-500 to-emerald-600',
  'from-amber-500 to-amber-600',
  'from-rose-500 to-rose-600',
  'from-cyan-500 to-cyan-600',
  'from-indigo-500 to-indigo-600',
  'from-pink-500 to-pink-600',
];

interface Props {
  sectors: DashboardSector[];
}

export function SectorsGrid({ sectors }: Props) {
  if (sectors.length === 0) return null;

  return (
    <Card className="border border-slate-200 shadow-sm">
      <CardHeader className="pb-3 flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-semibold text-slate-700 flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-blue-500" />
          Exam Categories
        </CardTitle>
        <Link
          href="/dashboard/exams"
          className="text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1 transition-colors"
        >
          Browse all <ArrowRight className="h-3 w-3" />
        </Link>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {sectors.map((sector, i) => (
            <Link
              key={sector.id}
              href={`/dashboard/exams/${sector.id}`}
              className="group flex flex-col items-center gap-2 p-3 rounded-xl border border-slate-100 hover:border-transparent hover:shadow-md transition-all duration-200"
            >
              <div
                className={`w-10 h-10 rounded-xl bg-gradient-to-br ${COLOURS[i % COLOURS.length]} flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform`}
              >
                <BookOpen className="h-5 w-5 text-white" />
              </div>
              <p className="text-xs font-medium text-slate-700 text-center leading-tight line-clamp-2 group-hover:text-blue-700 transition-colors">
                {sector.name}
              </p>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}