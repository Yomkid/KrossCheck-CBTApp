// hooks/useFeedback.ts
import { useState, useCallback } from 'react';
import { feedbackService, type SubmitFeedbackData, type FeedbackItem } from '@/lib/services/feedback.service';
import { toast } from 'sonner';

export function useFeedback() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const submitFeedback = useCallback(async (data: SubmitFeedbackData) => {
    setIsSubmitting(true);
    try {
      const result = await feedbackService.submitFeedback(data);
      toast.success('Thank you for your feedback!');
      return result;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to submit feedback';
      toast.error(message);
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const getFeedbackStats = useCallback(async () => {
    setIsLoading(true);
    try {
      return await feedbackService.getFeedbackStats();
    } catch (error) {
      console.error('Error fetching feedback stats:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getRecentFeedback = useCallback(async (limit?: number) => {
    setIsLoading(true);
    try {
      return await feedbackService.getRecentFeedback(limit);
    } catch (error) {
      console.error('Error fetching recent feedback:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    submitFeedback,
    getFeedbackStats,
    getRecentFeedback,
    isSubmitting,
    isLoading,
    
    // Utility methods from service
    getCategoryLabel: feedbackService.getCategoryLabel,
    getStatusColor: feedbackService.getStatusColor,
    getStatusLabel: feedbackService.getStatusLabel,
  };
}