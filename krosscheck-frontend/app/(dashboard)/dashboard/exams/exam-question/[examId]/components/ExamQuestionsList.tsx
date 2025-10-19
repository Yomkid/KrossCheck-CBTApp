import { ExamQuestion } from '@/lib/services/exam-questions.service';
import { QuestionCard } from './QuestionCard';

interface ExamQuestionsListProps {
  questions: ExamQuestion[];
  deletingId: string | null;
  onEditQuestion: (question: ExamQuestion) => void;
  onRemoveQuestion: (examQuestionId: string) => void;
  onReorder: (examQuestionId: string, direction: 'up' | 'down') => void;
}

export function ExamQuestionsList({ 
  questions, 
  deletingId, 
  onEditQuestion, 
  onRemoveQuestion, 
  onReorder 
}: ExamQuestionsListProps) {
  return (
    <div className="space-y-4">
      {questions.map((examQuestion, index) => (
        <QuestionCard
          key={examQuestion.id}
          examQuestion={examQuestion}
          index={index}
          totalQuestions={questions.length}
          isDeleting={deletingId === examQuestion.id}
          onEdit={onEditQuestion}
          onRemove={onRemoveQuestion}
          onReorder={onReorder}
        />
      ))}
    </div>
  );
}