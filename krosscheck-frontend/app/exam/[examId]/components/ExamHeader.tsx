import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { Clock, Flag, Menu, X } from 'lucide-react';

interface ExamHeaderProps {
  timeLeft: number;
  currentQuestion: number;
  totalQuestions: number;
  isFlagged: boolean;
  onToggleSidebar: () => void;
  onFlagQuestion: () => void;
  isMobile?: boolean;
  isSidebarOpen?: boolean;
}

export function ExamHeader({
  timeLeft,
  currentQuestion,
  totalQuestions,
  isFlagged,
  onToggleSidebar,
  onFlagQuestion,
  isMobile = false,
  isSidebarOpen = false,
}: ExamHeaderProps) {
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (isMobile) {
    return (
      <div className="lg:hidden bg-white border-b border-slate-200 p-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Button variant="ghost" size="icon" onClick={onToggleSidebar}>
            {isSidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
          <Icons.logo />
        </div>

        <div className="flex items-center space-x-2">
          <div
            className={`shrink-0 text-sm font-semibold px-3 py-1 rounded-md
              ${timeLeft <= 300 ? 'bg-red-100 text-red-700 animate-shake' : 'bg-slate-100 text-slate-700'}`}
          >
            <Clock /> {formatTime(timeLeft)}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="hidden lg:flex bg-white border-b border-slate-200 p-4 items-center justify-between">
      <div className="flex items-center space-x-2">
        <span className="ml-3 text-sm text-slate-600">
          Question {currentQuestion + 1} of {totalQuestions}
        </span>
      </div>

      <div
        className={`shrink-0 text-shadow-xlg font-semibold px-3 py-1 rounded-md shadow-sm
          ${timeLeft <= 300 ? 'bg-red-100 text-red-700 animate-shake' : 'bg-slate-100 text-slate-700'}`}
      >
        <Clock /> {formatTime(timeLeft)}
      </div>

      <div className="flex items-center space-x-4">
        <Button
          variant={isFlagged ? 'default' : 'outline'}
          size="sm"
          onClick={onFlagQuestion}
          className={isFlagged ? 'bg-yellow-500 hover:bg-yellow-600' : ''}
        >
          <Flag className="h-4 w-4 mr-2" />
          {isFlagged ? 'Flagged' : 'Flag Question'}
        </Button>
      </div>
    </div>
  );
}