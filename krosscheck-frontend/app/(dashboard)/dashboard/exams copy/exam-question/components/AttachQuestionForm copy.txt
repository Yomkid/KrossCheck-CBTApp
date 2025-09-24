// components/AttachQuestionForm.tsx
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { questionsService } from '@/lib/services/questions.service';
import { AttachQuestionDto } from '@/lib/services/exam-questions.service';
import { Loader2, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface AttachQuestionFormProps {
  orgId: string;
  examId: string;
  onSubmit: (data: AttachQuestionDto) => void;
  onCancel: () => void;
}

export function AttachQuestionForm({ orgId, examId, onSubmit, onCancel }: AttachQuestionFormProps) {
  const [questionId, setQuestionId] = useState('');
  const [order, setOrder] = useState<number>(0);
  const [points, setPoints] = useState<number>(1);
  const [availableQuestions, setAvailableQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadAvailableQuestions();
  }, [orgId]);

  const loadAvailableQuestions = async () => {
    try {
      setLoading(true);
      setError(null);

      // Add debug logging to see the actual response
      console.log('Loading questions for org:', orgId);

      const response = await questionsService.list(orgId, {});
      console.log('Raw response from questionsService:', response);

      // Handle different response formats more carefully
      let questionsArray = [];

      if (Array.isArray(response)) {
        // Direct array response
        questionsArray = response;
        console.log('Response is direct array, length:', questionsArray.length);
      }
      else if (response && typeof response === 'object') {
        // Check for common pagination patterns
        if (Array.isArray(response.items)) {
          questionsArray = response.items;
          console.log('Response has items array, length:', questionsArray.length);
        }
        else if (Array.isArray(response.data)) {
          questionsArray = response.data;
          console.log('Response has data array, length:', questionsArray.length);
        }
        else if (Array.isArray(response.questions)) {
          questionsArray = response.questions;
          console.log('Response has questions array, length:', questionsArray.length);
        }
        else if (Array.isArray(response.result)) {
          questionsArray = response.result;
          console.log('Response has result array, length:', questionsArray.length);
        }
        else {
          // Try to find any array in the object
          const arrayKey = Object.keys(response).find(key => Array.isArray(response[key]));
          if (arrayKey) {
            questionsArray = response[arrayKey];
            console.log(`Found array in key "${arrayKey}", length:`, questionsArray.length);
          } else {
            // Convert object values to array if no array found
            questionsArray = Object.values(response);
            console.log('Converted object values to array, length:', questionsArray.length);
          }
        }
      }
      else {
        console.warn('Unexpected response type:', typeof response, response);
        questionsArray = [];
      }

      // Ensure we have a valid array
      if (!Array.isArray(questionsArray)) {
        console.error('Failed to extract array from response, forcing empty array');
        questionsArray = [];
      }

      setAvailableQuestions(questionsArray);

    } catch (err: any) {
      console.error('Error loading questions:', err);
      setError(err.response?.data?.message || err.message || 'Failed to load questions');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      questionId,
      order: order || undefined,
      points: points || 1,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="questionId">Select Question</Label>

        {error && (
          <Alert variant="destructive" className="py-2">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {loading ? (
          <div className="flex items-center justify-center p-4 border rounded-md">
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
            Loading questions...
          </div>
        ) : (
          <>
            <select
              id="questionId"
              value={questionId}
              onChange={(e) => setQuestionId(e.target.value)}
              className="w-full p-2 border rounded-md"
              required
            >
              <option value="">Select a question</option>
              {Array.isArray(availableQuestions) && availableQuestions.map((question) => (
                <option key={question.id} value={question.id}>
                  {question.text || question.title || `Question ${question.id}`}
                </option>
              ))}
            </select>

            {availableQuestions.length === 0 && !error && (
              <p className="text-sm text-muted-foreground">
                No questions available. Create questions first before adding them to exams.
              </p>
            )}
          </>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="order">Order (optional)</Label>
          <Input
            id="order"
            type="number"
            min="1"
            value={order}
            onChange={(e) => setOrder(Number(e.target.value))}
            placeholder="Auto-assign if empty"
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
      </div>

      <div className="flex justify-end space-x-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={!questionId || availableQuestions.length === 0}
        >
          Add Question
        </Button>
      </div>
    </form>
  );
}