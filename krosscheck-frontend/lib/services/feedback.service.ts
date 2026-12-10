// services/feedbackService.ts
import apiClient from '@/lib/api/client';
import { Bug, Zap, Lightbulb, MessageSquare } from 'lucide-react';
import { createElement, type ReactNode } from 'react';

export interface FeedbackItem {
  id: string;
  rating: number;
  category: string;
  message: string;
  userEmail?: string;
  appVersion?: string;
  userAgent?: string;
  pageUrl?: string;
  metadata?: Record<string, any>;
  status: string;
  adminNotes?: string;
  userId?: string;
  createdAt: string;
  updatedAt: string;
  reviewedAt?: string;
  resolvedAt?: string;
  user?: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
  };
}

export interface FeedbackStats {
  total: number;
  new: number;
  avgRating: string;
  categories: Record<string, number>;
  ratings: Record<number, number>;
}

export interface FeedbackListResponse {
  items: FeedbackItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
  stats: FeedbackStats;
}

export interface SubmitFeedbackData {
  rating: number;
  category: string;
  message: string;
  userEmail?: string;
  appVersion?: string;
  userAgent?: string;
  pageUrl?: string;
  metadata?: Record<string, any>;
}

class FeedbackService {
  /**
   * Export filtered feedback as a CSV Blob (admin only).
   */
  async exportFeedback(params?: {
    category?: string;
    status?: string;
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<Blob> {
    try {
      const response = await apiClient.get('/feedback/export/csv', {
        params,
        responseType: 'blob',
      });

      return response.data as Blob;
    } catch (error) {
      console.error('Failed to export feedback:', error);
      throw error;
    }
  }

  /**
   * Bulk update feedback status (admin only).
   */
  async bulkUpdateFeedback(
    selectedFeedback: string[],
    status: string,
  ): Promise<{ message: string; updatedCount: number }> {
    try {
      const response = await apiClient.post('/feedback/bulk/update', {
        ids: selectedFeedback,
        status,
      });

      return response.data;
    } catch (error) {
      console.error('Failed to bulk update feedback:', error);
      throw error;
    }
  }

  /**
   * Get the icon for a feedback category.
   */
  getCategoryIcon(category: string): ReactNode {
    switch (category) {
      case 'bug':
        return createElement(Bug, { className: 'h-4 w-4 text-red-600' });
      case 'feature':
        return createElement(Zap, { className: 'h-4 w-4 text-purple-600' });
      case 'improvement':
        return createElement(Lightbulb, { className: 'h-4 w-4 text-yellow-600' });
      default:
        return createElement(MessageSquare, { className: 'h-4 w-4 text-blue-600' });
    }
  }
  /**
   * Submit feedback from user (public endpoint)
   */
  async submitFeedback(data: SubmitFeedbackData): Promise<FeedbackItem> {
    try {
      // Add additional metadata
      const feedbackData = {
        ...data,
        appVersion: data.appVersion || process.env.NEXT_PUBLIC_APP_VERSION || '1.0.0',
        pageUrl: data.pageUrl || (typeof window !== 'undefined' ? window.location.href : ''),
        userAgent: data.userAgent || (typeof window !== 'undefined' ? navigator.userAgent : ''),
        metadata: {
          platform: typeof window !== 'undefined' ? 'web' : 'server',
          timestamp: new Date().toISOString(),
          ...data.metadata,
        },
      };

      const response = await apiClient.post('/feedback', feedbackData);
      
      // Track feedback submission in analytics
      this.trackFeedbackAnalytics(feedbackData);
      
      return response.data;
    } catch (error) {
      console.error('❌ Failed to submit feedback:', error);
      throw error;
    }
  }

  /**
   * Get feedback list with filters (admin only)
   */
  async getFeedbackList(params?: {
    category?: string;
    status?: string;
    page?: number;
    limit?: number;
    search?: string;
    color?: string;
  }): Promise<FeedbackListResponse> {
    try {
      const response = await apiClient.get('/feedback', { params });
      
      if (response.data?.items) {
        return response.data;
      }
      
      // Handle different response formats
      if (Array.isArray(response.data)) {
        return {
          items: response.data,
          pagination: {
            page: 1,
            limit: response.data.length,
            total: response.data.length,
            pages: 1,
          },
          stats: await this.getFeedbackStats(),
        };
      }
      
      console.warn('⚠️ Unexpected feedback list response:', response.data);
      return {
        items: [],
        pagination: { page: 1, limit: 20, total: 0, pages: 0 },
        stats: await this.getFeedbackStats(),
      };
    } catch (error) {
      console.error('❌ Failed to fetch feedback list:', error);
      throw error;
    }
  }

  /**
   * Get feedback statistics (admin only)
   */
  async getFeedbackStats(): Promise<FeedbackStats> {
    try {
      const response = await apiClient.get('/feedback/stats');
      
      if (response.data) {
        return response.data;
      }
      
      // Return default stats if API fails
      return {
        total: 0,
        new: 0,
        avgRating: '0.0',
        categories: {},
        ratings: {},
      };
    } catch (error) {
      console.error('❌ Failed to fetch feedback stats:', error);
      return {
        total: 0,
        new: 0,
        avgRating: '0.0',
        categories: {},
        ratings: {},
      };
    }
  }

  /**
   * Get recent feedback items (admin only)
   */
  async getRecentFeedback(limit: number = 10): Promise<FeedbackItem[]> {
    try {
      const response = await apiClient.get('/feedback/recent', {
        params: { limit },
      });
      
      if (Array.isArray(response.data)) {
        return response.data;
      }
      
      if (response.data?.items && Array.isArray(response.data.items)) {
        return response.data.items;
      }
      
      console.warn('⚠️ Unexpected recent feedback response:', response.data);
      return [];
    } catch (error) {
      console.error('❌ Failed to fetch recent feedback:', error);
      return [];
    }
  }

  /**
   * Get single feedback by ID (admin only)
   */
  async getFeedbackById(id: string): Promise<FeedbackItem | null> {
    try {
      const response = await apiClient.get(`/feedback/${id}`);
      return response.data;
    } catch (error) {
      console.error(`❌ Failed to fetch feedback ${id}:`, error);
      return null;
    }
  }

  /**
   * Update feedback status (admin only)
   */
  async updateFeedback(
    id: string, 
    data: { status?: string; adminNotes?: string }
  ): Promise<FeedbackItem> {
    try {
      const response = await apiClient.put(`/feedback/${id}`, data);
      return response.data;
    } catch (error) {
      console.error(`❌ Failed to update feedback ${id}:`, error);
      throw error;
    }
  }

  /**
   * Delete feedback (admin only)
   */
  async deleteFeedback(id: string): Promise<void> {
    try {
      await apiClient.delete(`/feedback/${id}`);
    } catch (error) {
      console.error(`❌ Failed to delete feedback ${id}:`, error);
      throw error;
    }
  }

  /**
   * Utility: Get category display label
   */
  getCategoryLabel(category: string): string {
    const labels: Record<string, string> = {
      bug: 'Bug Report',
      feature: 'Feature Request',
      improvement: 'Improvement',
      general: 'General Feedback',
      ui_ux: 'UI/UX Feedback',
      performance: 'Performance Issue',
    };
    return labels[category] || category;
  }

  /**
   * Utility: Get status display color
   */
  getStatusColor(status: string): string {
    const colors: Record<string, { bg: string; text: string }> = {
      new: { bg: 'bg-blue-100', text: 'text-blue-800' },
      reviewed: { bg: 'bg-yellow-100', text: 'text-yellow-800' },
      in_progress: { bg: 'bg-purple-100', text: 'text-purple-800' },
      resolved: { bg: 'bg-green-100', text: 'text-green-800' },
      closed: { bg: 'bg-gray-100', text: 'text-gray-800' },
    };
    
    const color = colors[status] || colors.closed;
    return `${color.bg} ${color.text}`;
  }

  /**
   * Utility: Get status display label
   */
  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      new: 'New',
      reviewed: 'Reviewed',
      in_progress: 'In Progress',
      resolved: 'Resolved',
      closed: 'Closed',
    };
    return labels[status] || status;
  }



  /**
   * Track feedback in analytics
   */
  private trackFeedbackAnalytics(data: SubmitFeedbackData): void {
    if (typeof window !== 'undefined') {
      // Google Analytics
      if ((window as any).gtag) {
        (window as any).gtag('event', 'submit_feedback', {
          event_category: 'feedback',
          event_label: data.category,
          value: data.rating,
        });
      }
      
      // Segment
      if ((window as any).analytics) {
        (window as any).analytics.track('Feedback Submitted', {
          category: data.category,
          rating: data.rating,
          hasEmail: !!data.userEmail,
        });
      }
    }
  }
}

export const feedbackService = new FeedbackService();