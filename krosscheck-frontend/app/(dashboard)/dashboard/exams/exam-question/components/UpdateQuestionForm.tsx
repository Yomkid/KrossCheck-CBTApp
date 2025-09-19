// components/UpdateQuestionForm.tsx
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { UpdateExamQuestionDto } from '@/lib/services/exam-questions.service';

interface UpdateQuestionFormProps {
  examQuestion: any;
  onSubmit: (data: UpdateExamQuestionDto) => void;
  onCancel: () => void;
}

export function UpdateQuestionForm({ examQuestion, onSubmit, onCancel }: UpdateQuestionFormProps) {
  const [order, setOrder] = useState<number>(examQuestion.order);
  const [points, setPoints] = useState<number>(examQuestion.points);

  useEffect(() => {
    setOrder(examQuestion.order);
    setPoints(examQuestion.points);
  }, [examQuestion]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      order,
      points,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="order">Order</Label>
        <Input
          id="order"
          type="number"
          min="1"
          value={order}
          onChange={(e) => setOrder(Number(e.target.value))}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="points">Points</Label>
        <Input
          id="points"
          type="number"
          min="1"
          value={points}
          onChange={(e) => setPoints(Number(e.target.value))}
          required
        />
      </div>

      <div className="flex justify-end space-x-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Update</Button>
      </div>
    </form>
  );
}