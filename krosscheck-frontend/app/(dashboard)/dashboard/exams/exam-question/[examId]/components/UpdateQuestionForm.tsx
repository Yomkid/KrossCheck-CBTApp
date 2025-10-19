'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ExamQuestion, type UpdateExamQuestionDto } from '@/lib/services/exam-questions.service';

interface UpdateQuestionFormProps {
  examQuestion: ExamQuestion;
  onSubmit: (data: UpdateExamQuestionDto) => void;
  onCancel: () => void;
}

export function UpdateQuestionForm({ examQuestion, onSubmit, onCancel }: UpdateQuestionFormProps) {
  const [formData, setFormData] = useState({
    order: examQuestion.order,
    points: examQuestion.points,
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit(formData);
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (field: keyof typeof formData, value: string) => {
    const numValue = field === 'order' ? parseInt(value) || 0 : parseFloat(value) || 0;
    setFormData(prev => ({
      ...prev,
      [field]: numValue,
    }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="order">Order</Label>
          <Input
            id="order"
            type="number"
            min="1"
            value={formData.order}
            onChange={(e) => handleChange('order', e.target.value)}
          />
          <p className="text-sm text-gray-500">Position in the exam</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="points">Points</Label>
          <Input
            id="points"
            type="number"
            min="0"
            step="0.5"
            value={formData.points}
            onChange={(e) => handleChange('points', e.target.value)}
          />
          <p className="text-sm text-gray-500">Points for this question</p>
        </div>
      </div>

      <div className="flex justify-end space-x-3 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Updating...' : 'Update Question'}
        </Button>
      </div>
    </form>
  );
}