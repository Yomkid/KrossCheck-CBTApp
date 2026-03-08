'use client';

// components/dashboard/widgets/ActivityFeed.tsx

import { Activity, CheckCircle, XCircle, Play, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DashboardActivity } from '@/lib/services/dashboard.service';

interface Props {
  activities: DashboardActivity[];
  error?:     string;
}

function ActivityRow({ a }: { a: DashboardActivity }) {
  const isCompleted = a.type === 'EXAM_COMPLETED';
  const isStarted   = a.type === 'EXAM_STARTED';

  const iconBg = isCompleted
    ? a.passed ? 'bg-green-100' : 'bg-red-50'
    : 'bg-blue-50';

  const icon = isCompleted
    ? a.passed
      ? <CheckCircle className="h-3.5 w-3.5 text-green-600" />
      : <XCircle className="h-3.5 w-3.5 text-red-500" />
    : <Play className="h-3.5 w-3.5 text-blue-500" />;

  const verb = isCompleted ? 'Completed' : isStarted ? 'Started' : a.type.replace(/_/g, ' ').toLowerCase();

  return (
    <div className="flex items-start gap-3 py-2.5 border-b border-slate-100 last:border-0">
      <div className={`flex-shrink-0 mt-0.5 p-1.5 rounded-lg ${iconBg}`}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-slate-800 leading-snug">
          <span className="text-slate-500 font-normal">{verb} </span>
          {a.examTitle ?? 'an exam'}
        </p>
        {a.percentage != null && (
          <p className="text-xs text-slate-400 mt-0.5">
            Score: {Number(a.percentage).toFixed(0)}%
          </p>
        )}
      </div>
      <span className="flex-shrink-0 text-xs text-slate-400 mt-0.5">
        {new Date(a.timestamp).toLocaleDateString('en-NG', {
          day: 'numeric', month: 'short',
        })}
      </span>
    </div>
  );
}

export function ActivityFeed({ activities, error }: Props) {
  return (
    <Card className="border border-slate-100 shadow-none">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold text-slate-700 flex items-center gap-2">
          <Activity className="h-4 w-4 text-teal-500" />
          Recent Activity
        </CardTitle>
      </CardHeader>

      <CardContent className="pt-0">
        {error ? (
          <div className="flex items-center gap-2 py-4 text-sm text-slate-400">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            Activity unavailable.
          </div>
        ) : activities.length === 0 ? (
          <div className="text-center py-8">
            <Activity className="h-12 w-12 text-slate-100 mx-auto mb-2" />
            <p className="text-sm text-slate-400">No recent activity.</p>
          </div>
        ) : (
          <div className="max-h-56 overflow-y-auto">
            {activities.map((a) => (
              <ActivityRow key={a.id} a={a} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}