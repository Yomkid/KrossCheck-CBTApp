// app/subscription/page.tsx
import { Suspense } from 'react';
import SubscriptionContent from './SubscriptionContent';

export default function SubscriptionPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white flex items-center justify-center">
        <div className="text-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4"></div>
          <p className="text-gray-600">Loading subscription plans...</p>
        </div>
      </div>
    }>
      <SubscriptionContent />
    </Suspense>
  );
}