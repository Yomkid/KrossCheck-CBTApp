// components/shared/ExamTimer.tsx
'use client';

import { useEffect, useState } from 'react';
import { Clock, Pause, Play, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ExamTimerProps {
  duration: number | null; // in seconds
  startedAt: Date;
  totalPausedTime?: number; // in seconds
  isPaused?: boolean;
  onTimeUp?: () => void;
  onPause?: () => void;
  onResume?: () => void;
  canPause?: boolean;
  className?: string;
  compact?: boolean; // Add compact prop
}

export function ExamTimer({
  duration,
  startedAt,
  totalPausedTime = 0,
  isPaused = false,
  onTimeUp,
  onPause,
  onResume,
  canPause = false,
  className,
  compact = false // Default to false
}: ExamTimerProps) {
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);

  useEffect(() => {
    if (!duration) return;

    const calculateTimeRemaining = () => {
      const now = Date.now();
      const started = new Date(startedAt).getTime();
      const elapsed = Math.floor((now - started) / 1000);
      
      // Calculate effective time (excluding paused time)
      const effectiveTime = elapsed - totalPausedTime;
      const remaining = duration - effectiveTime;

      if (remaining <= 0) {
        setTimeRemaining(0);
        if (onTimeUp && !isPaused) {
          onTimeUp();
        }
        return;
      }

      setTimeRemaining(remaining);
    };

    calculateTimeRemaining();
    
    // Don't update timer when paused
    if (isPaused) return;

    const interval = setInterval(calculateTimeRemaining, 1000);

    return () => clearInterval(interval);
  }, [duration, startedAt, totalPausedTime, isPaused, onTimeUp]);

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  if (!duration || timeRemaining === null) {
    return null;
  }

  const isWarning = timeRemaining <= 300; // 5 minutes
  const isCritical = timeRemaining <= 60; // 1 minute

  // COMPACT MODE - For header use
  if (compact) {
    return (
      <div className={cn('flex items-center', className)}>
        <div className={cn(
          "flex items-center gap-1.5 px-2 py-1 rounded-md transition-colors",
          {
            'bg-red-50 text-red-700 border border-red-200': isCritical && !isPaused,
            'bg-orange-50 text-orange-700 border border-orange-200': isWarning && !isCritical && !isPaused,
            'bg-gray-50 text-gray-700 border border-gray-200': !isWarning && !isPaused,
            'bg-gray-100 text-gray-500 border border-gray-300': isPaused
          }
        )}>
          {isCritical && !isPaused ? (
            <AlertCircle className="h-3.5 w-3.5" />
          ) : (
            <Clock className="h-3.5 w-3.5" />
          )}
          <span className={cn(
            "font-mono font-medium text-xs",
            isCritical && !isPaused && "font-bold"
          )}>
            {formatTime(timeRemaining)}
          </span>
          {isPaused && (
            <span className="text-[10px] font-normal text-gray-500 ml-0.5">
              (Paused)
            </span>
          )}
        </div>

        {canPause && (
          <Button
            variant="ghost"
            size="sm"
            onClick={isPaused ? onResume : onPause}
            disabled={timeRemaining === 0}
            className={cn(
              "h-6 px-2 ml-1 text-xs font-medium",
              isPaused 
                ? "text-blue-600 hover:text-blue-700 hover:bg-blue-50" 
                : "text-gray-600 hover:text-gray-700 hover:bg-gray-100"
            )}
          >
            {isPaused ? (
              <>
                <Play className="h-3 w-3 mr-1" />
                Resume
              </>
            ) : (
              <>
                <Pause className="h-3 w-3 mr-1" />
                Pause
              </>
            )}
          </Button>
        )}
      </div>
    );
  }

  // FULL MODE - For larger displays
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div
        className={cn(
          'flex items-center gap-2 px-4 py-2 rounded-lg font-mono font-bold transition-colors',
          {
            'bg-red-100 text-red-800': isCritical && !isPaused,
            'bg-orange-100 text-orange-800': isWarning && !isCritical && !isPaused,
            'bg-blue-100 text-blue-800': !isWarning && !isPaused,
            'bg-gray-100 text-gray-600': isPaused
          }
        )}
      >
        <Clock className="h-5 w-5" />
        <span className="text-lg">{formatTime(timeRemaining)}</span>
        <span className="text-sm font-normal">
          {isPaused ? 'Paused' : 'remaining'}
        </span>
      </div>

      {canPause && (
        <Button
          variant="outline"
          size="sm"
          onClick={isPaused ? onResume : onPause}
          disabled={timeRemaining === 0}
        >
          {isPaused ? (
            <>
              <Play className="h-4 w-4 mr-1" />
              Resume
            </>
          ) : (
            <>
              <Pause className="h-4 w-4 mr-1" />
              Pause
            </>
          )}
        </Button>
      )}
    </div>
  );
}