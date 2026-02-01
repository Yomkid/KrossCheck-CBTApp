// app/dashboard/simulator/[simulatorId]/review/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { simulatorService } from '@/lib/services/simulator.service';
import { SimulatorReview } from '@/types/simulator';

export default function SimulatorReviewPage() {
  const params = useParams();
  const simulatorId = params.simulatorId as string;
  const [review, setReview] = useState<SimulatorReview | null>(null);

  useEffect(() => {
    loadReview();
  }, [simulatorId]);

  const loadReview = async () => {
    const data = await simulatorService.getReview(simulatorId);
    setReview(data);
  };

  if (!review) return <div>Loading...</div>;

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Review Answers</h1>
      
      {/* Display each question with user answer, correct answer, and explanation */}
      {review.questions.map((q, index) => (
        <div key={q.questionId} className="mb-6">
          <h3>Question {index + 1}</h3>
          <p>{q.text}</p>
          <div>
            <p>Your answer: {q.userAnswer?.join(', ')}</p>
            <p>Correct answer: {q.correctAnswer.join(', ')}</p>
            {q.isCorrect ? '✓ Correct' : '✗ Incorrect'}
            {q.explanation && <p>Explanation: {q.explanation}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}