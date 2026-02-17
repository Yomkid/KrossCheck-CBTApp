import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { AttachQuestionForm } from './AttachQuestionForm';

interface AttachQuestionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orgId: string;
  examId: string;
  onSubmit: (results: { success: any[]; failures: any[] }) => void;
}

export function AttachQuestionDialog({ open, onOpenChange, orgId, examId, onSubmit }: AttachQuestionDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-2xl w-full p-0 gap-0"
        style={{ height: '82vh', maxHeight: '82vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
      >
        {/* Fixed header */}
        <div className="px-6 pt-5 pb-4 border-b flex-shrink-0">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold">Add Questions to Exam</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Search and select from your question bank.
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* Form takes remaining height */}
        <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <AttachQuestionForm
            orgId={orgId}
            examId={examId}
            onSubmit={onSubmit}
            onCancel={() => onOpenChange(false)}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}