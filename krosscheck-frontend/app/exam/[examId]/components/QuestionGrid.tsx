import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { BookOpen, X } from 'lucide-react';

interface QuestionGridProps {
    questions: any[];
    currentQuestion: number;
    answers: Record<string, number | null>;
    flaggedQuestions: Record<string, boolean>;
    onQuestionSelect: (index: number) => void;
    onSubmitExam: () => void;
    isOpen?: boolean;
    onClose?: () => void;
    isMobile?: boolean;
}

export function QuestionGrid({
    questions,
    currentQuestion,
    answers,
    flaggedQuestions,
    onQuestionSelect,
    onSubmitExam,
    isOpen = false,
    onClose,
    isMobile = false,
}: QuestionGridProps) {
    const progress = (Object.keys(answers).length / questions.length) * 100;

    const content = (
        <>
            {/* Progress */}
            <div>
                <div className="flex justify-between text-sm text-slate-600 mb-1">
                    <span>Progress</span>
                    <span>
                        {Object.keys(answers).length}/{questions.length}
                    </span>
                </div>
                <Progress
                    value={progress}
                    className="h-2 [&>div]:bg-blue-600 [&>div]:transition-all [&>div]:duration-500"
                />
            </div>

            {/* Grid of Questions */}
            <div>
                <div className="grid grid-cols-5 gap-1">
                    {questions.map((question, index) => {
                        const questionId = question.questionId ?? question.id ?? String(index);

                        return (
                        <button
                            key={questionId}
                            onClick={() => onQuestionSelect(index)}
                            className={`
                h-10 w-10 rounded-lg flex items-center justify-center text-sm font-medium transition-all
                ${currentQuestion === index
                                    ? 'bg-blue-600 text-white shadow-lg transform scale-105'
                                    : answers[index] !== undefined
                                        ? 'bg-green-100 text-green-800 border border-green-300'
                                        : 'bg-white text-slate-700 border border-slate-300 hover:border-blue-400'
                                }
                ${flaggedQuestions[questionId] ? 'ring-2 ring-yellow-400' : ''}
              `}
                        >
                            {index + 1}
                        </button>
                        );
                    })}
                </div>
            </div>

            {/* Submit Button */}
            <Button className="w-full bg-blue-600 hover:bg-red-700" onClick={onSubmitExam}>
                Submit Exam
            </Button>
        </>
    );

    if (isMobile) {
        return (
            <div
                className={`fixed inset-0 z-50 transition-transform duration-300 lg:hidden
          ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
            >
                <div
                    className="absolute inset-0 bg-black bg-opacity-50"
                    onClick={onClose}
                />
                <div className="absolute right-0 top-0 h-full w-80 bg-white shadow-lg p-6 flex flex-col">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-semibold text-slate-800">Questions</h3>
                        <Button variant="ghost" size="icon" onClick={onClose}>
                            <X className="h-5 w-5" />
                        </Button>
                    </div>

                    <div className="flex-1 overflow-y-auto space-y-6">
                        {content}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="hidden lg:flex flex-col space-y-6 lg:sticky lg:top-0 self-start">
            {content}
        </div>
    );
}