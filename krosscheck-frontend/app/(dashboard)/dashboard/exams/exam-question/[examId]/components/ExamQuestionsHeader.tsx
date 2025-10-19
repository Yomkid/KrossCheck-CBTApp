import { Button } from '@/components/ui/button';
import { RefreshCw, Plus } from 'lucide-react';
import { Dialog, DialogTrigger } from '@/components/ui/dialog';

interface ExamQuestionsHeaderProps {
  onAddQuestion: () => void;
  onRefresh: () => void;
  loading: boolean;
}

export function ExamQuestionsHeader({ onAddQuestion, onRefresh, loading }: ExamQuestionsHeaderProps) {
  return (
    <div className="flex items-center justify-between">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold text-gray-900">Exam Questions</h1>
        <p className="text-gray-600">Manage questions for this exam</p>
      </div>

      <div className="flex items-center gap-2">
        <Button variant="outline" onClick={onRefresh} disabled={loading}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>

        <Button onClick={onAddQuestion} className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Add Question
        </Button>
      </div>
    </div>
  );
}