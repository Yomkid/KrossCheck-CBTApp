'use client';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { subscriptionService } from '@/lib/services/subscriptions';

export default function PaymentCallbackPage() {
  const router = useRouter();
  const params = useSearchParams();
  const [status, setStatus] = useState<'verifying' | 'success' | 'failed'>('verifying');

  useEffect(() => {
    const reference = params.get('reference') || params.get('trxref');
    const pending = sessionStorage.getItem('pendingPayment');
    const { returnPath } = pending ? JSON.parse(pending) : { returnPath: '/dashboard/sectors' };

    if (!reference) {
      setStatus('failed');
      return;
    }

    subscriptionService.verifyPayment(reference)
      .then((result) => {
        setStatus(result.status === 'verified' || result.status === 'already_verified' ? 'success' : 'failed');
        sessionStorage.removeItem('pendingPayment');
        setTimeout(() => router.push(returnPath), 1500);
      })
      .catch(() => {
        setStatus('failed');
        setTimeout(() => router.push(returnPath), 2000);
      });
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white">
      {status === 'verifying' && <p>Confirming your payment…</p>}
      {status === 'success' && <p>Payment confirmed! Redirecting…</p>}
      {status === 'failed' && <p>We couldn't confirm the payment. Redirecting…</p>}
    </div>
  );
}