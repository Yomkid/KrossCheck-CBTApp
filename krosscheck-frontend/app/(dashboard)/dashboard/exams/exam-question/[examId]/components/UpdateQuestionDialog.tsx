import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { UpdateQuestionForm } from './UpdateQuestionForm';
import { ExamQuestion } from '@/lib/services/exam-questions.service';

interface UpdateQuestionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  question: ExamQuestion | null;
  onSubmit: (examQuestionId: string, data: any) => void;
}

export function UpdateQuestionDialog({ open, onOpenChange, question, onSubmit }: UpdateQuestionDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Update Exam Question</DialogTitle>
          <DialogDescription>
            Modify the order and points for this question.
          </DialogDescription>
        </DialogHeader>
        {question && (
          <UpdateQuestionForm
            examQuestion={question}
            onSubmit={(data) => onSubmit(question.id, data)}
            onCancel={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}