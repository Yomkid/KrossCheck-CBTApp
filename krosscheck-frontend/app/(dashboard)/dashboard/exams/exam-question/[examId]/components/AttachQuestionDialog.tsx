import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AttachQuestionForm } from './AttachQuestionForm';

interface AttachQuestionDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    orgId: string;
    examId: string;
    onSubmit: (results: { success: any[], failures: any[] }) => void;
}

export function AttachQuestionDialog({ open, onOpenChange, orgId, examId, onSubmit }: AttachQuestionDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Add Question to Exam</DialogTitle>
                    <DialogDescription>
                        Attach existing questions to this exam.
                    </DialogDescription>
                </DialogHeader>
                <AttachQuestionForm
                    orgId={orgId}
                    examId={examId}
                    onSubmit={onSubmit}
                    onCancel={() => onOpenChange(false)}
                />
            </DialogContent>
        </Dialog>
    );
}