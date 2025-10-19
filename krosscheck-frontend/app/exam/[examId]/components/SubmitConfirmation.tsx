import { Button } from '@/components/ui/button';
import { AlertTriangle } from 'lucide-react';

interface SubmitConfirmationProps {
    isOpen: boolean;
    answeredCount: number;
    totalQuestions: number;
    onCancel: () => void;
    onConfirm: () => void;
}

export function SubmitConfirmation({
    isOpen,
    answeredCount,
    totalQuestions,
    onCancel,
    onConfirm,
}: SubmitConfirmationProps) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg p-6 max-w-md w-full">
                <div className="flex items-center space-x-3 mb-4">
                    <AlertTriangle className="h-6 w-6 text-yellow-500" />
                    <h3 className="text-lg font-semibold text-slate-800">Submit Exam</h3>
                </div>
                <p className="text-slate-600 mb-6">
                    Are you sure you want to submit your exam? You have answered{' '}
                    {answeredCount} out of {totalQuestions} questions. This action
                    cannot be undone.
                </p>
                <div className="flex space-x-3 justify-end">
                    <Button variant="outline" onClick={onCancel}>
                        Cancel
                    </Button>
                    <Button onClick={onConfirm} className="bg-blue-600 hover:bg-blue-700">
                        Submit Exam
                    </Button>
                </div>
            </div>
        </div>
    );
}