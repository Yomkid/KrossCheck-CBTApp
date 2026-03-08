'use client';

// components/dashboard/widgets/RecentResultsList.tsx

import { Trophy, ArrowRight, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { DashboardRecentResult } from '@/lib/services/dashboard.service';
import Link from 'next/link';

interface Props {
  results: DashboardRecentResult[];
  error?:  string;
}

export function RecentResultsList({ results, error }: Props) {
  return (
    <Card className="border border-slate-100 shadow-none">
      <CardHeader className="pb-3 flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-semibold text-slate-700 flex items-center gap-2">
          <Trophy className="h-4 w-4 text-amber-500" />
          Recent Results
        </CardTitle>
        <Link
          href="/dashboard/results"
          className="text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1 transition-colors"
        >
          All results <ArrowRight className="h-3 w-3" />
        </Link>
      </CardHeader>

      <CardContent className="pt-0">
        {error ? (
          <div className="flex items-center gap-2 py-4 text-sm text-slate-400">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            Could not load results right now.
          </div>
        ) : results.length === 0 ? (
          <div className="text-center py-8">
            <Trophy className="h-12 w-12 text-slate-100 mx-auto mb-2" />
            <p className="text-sm text-slate-400">No results yet — take your first exam!</p>
            <Link
              href="/dashboard/exams"
              className="text-xs text-blue-600 hover:text-blue-700 font-medium mt-2 inline-block"
            >
              Browse exams →
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {results.map((r) => (
              <div
                key={r.id}
                className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors"
              >
                {/* Percentage ring */}
                <div
                  className={`flex-shrink-0 w-11 h-11 rounded-full border-2 flex items-center justify-center text-xs font-bold
                    ${r.passed
                      ? 'border-green-400 text-green-700 bg-green-50'
                      : 'border-red-300 text-red-600 bg-red-50'}`}
                >
                  {r.percentage.toFixed(0)}%
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800 truncate">{r.examTitle}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {new Date(r.completedAt).toLocaleDateString('en-NG', {
                      day: 'numeric', month: 'short', year: 'numeric',
                    })}
                  </p>
                </div>

                <Badge
                  variant="outline"
                  className={`flex-shrink-0 text-xs ${r.passed
                    ? 'border-green-200 text-green-700 bg-green-50'
                    : 'border-red-200 text-red-600 bg-red-50'}`}
                >
                  {r.passed ? 'Pass' : 'Fail'}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}