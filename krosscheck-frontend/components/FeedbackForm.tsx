// components/FeedbackForm.tsx
import React, { useState } from 'react';
import { Star, Bug, Zap, Lightbulb, MessageSquare } from 'lucide-react';

const FeedbackForm = () => {
  const [rating, setRating] = useState(0);
  const [category, setCategory] = useState('general');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const categories = [
    { id: 'bug', label: 'Bug Report', icon: <Bug size={16} /> },
    { id: 'feature', label: 'Feature Request', icon: <Zap size={16} /> },
    { id: 'improvement', label: 'Improvement', icon: <Lightbulb size={16} /> },
    { id: 'general', label: 'General Feedback', icon: <MessageSquare size={16} /> },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating,
          category,
          message,
          userEmail: email || undefined,
          appVersion: '1.0.0', // Get from your app
          pageUrl: window.location.href,
          userAgent: navigator.userAgent,
        }),
      });

      if (response.ok) {
        setIsSubmitted(true);
        // Reset form
        setRating(0);
        setCategory('general');
        setMessage('');
        setEmail('');
      }
    } catch (error) {
      console.error('Failed to submit feedback:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSubmitted) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
        <div className="text-green-600 mb-2">✅</div>
        <h3 className="text-lg font-semibold text-green-800 mb-2">
          Thank You for Your Feedback!
        </h3>
        <p className="text-green-700">
          Your feedback has been submitted successfully. We'll review it and use it to improve KrossCheck.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">
        Tell us about your experience using KrossCheck...
      </h3>
      
      <form onSubmit={handleSubmit}>
        {/* Rating */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            How would you rate your experience?
          </label>
          <div className="flex items-center space-x-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                className="p-1 focus:outline-none"
              >
                <Star
                  size={28}
                  className={star <= rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}
                />
              </button>
            ))}
          </div>
        </div>

        {/* Category */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Category
          </label>
          <div className="grid grid-cols-2 gap-2">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`flex items-center justify-center p-3 border rounded-lg text-sm font-medium ${
                  category === cat.id
                    ? 'bg-blue-50 border-blue-500 text-blue-700'
                    : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
              >
                <span className="mr-2">{cat.icon}</span>
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Message */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Your Feedback
          </label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={4}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
            placeholder="Please describe your feedback in detail..."
            required
          />
        </div>

        {/* Optional Email */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Email (optional - for follow-up)
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
            placeholder="your.email@example.com"
          />
          <p className="mt-1 text-xs text-gray-500">
            Your response is anonymous unless you provide your email.
          </p>
        </div>

        {/* Submit Button */}
        <div className="flex items-center justify-between">
          <p className="text-xs text-gray-500">
            By submitting, you allow KrossCheck to review technical information about your account.
            <br />
            Your personal data remains secure. <a href="/privacy" className="text-blue-600 hover:underline">Learn more</a>
          </p>
          <button
            type="submit"
            disabled={isSubmitting || !message.trim()}
            className="px-6 py-2 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Submitting...' : 'Submit Feedback'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default FeedbackForm;