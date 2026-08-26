'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { subscriptionService } from '@/lib/services/subscriptions';
import { Icons } from '@/components/icons';

type PaymentStatus = 'verifying' | 'success' | 'failed';

interface PaymentCallbackClientProps {
  reference: string | null;
}

export default function PaymentCallbackClient({
  reference,
}: PaymentCallbackClientProps) {
  const router = useRouter();

  const [status, setStatus] = useState<PaymentStatus>('verifying');
  const [message, setMessage] = useState(
    'We’re securely confirming your transaction.'
  );

  useEffect(() => {
    let returnPath = '/dashboard/sectors';

    try {
      const pending = sessionStorage.getItem('pendingPayment');

      if (pending) {
        const parsed = JSON.parse(pending);

        if (
          parsed?.returnPath &&
          typeof parsed.returnPath === 'string' &&
          parsed.returnPath.startsWith('/')
        ) {
          returnPath = parsed.returnPath;
        }
      }
    } catch {
      // Ignore malformed sessionStorage data.
    }

    if (!reference) {
      setStatus('failed');
      setMessage(
        'We couldn’t find a valid payment reference for this transaction.'
      );

      const timer = setTimeout(() => {
        router.push(returnPath);
      }, 3000);

      return () => clearTimeout(timer);
    }

    let cancelled = false;

    const verifyPayment = async () => {
      try {
        setStatus('verifying');
        setMessage('We’re securely confirming your transaction.');

        const result = await subscriptionService.verifyPayment(reference);

        if (cancelled) return;

        const verified =
          result.status === 'verified' ||
          result.status === 'already_verified';

        if (verified) {
          setStatus('success');
          setMessage(
            result.status === 'already_verified'
              ? 'This payment has already been confirmed.'
              : 'Your payment has been successfully confirmed.'
          );

          sessionStorage.removeItem('pendingPayment');

          setTimeout(() => {
            router.push(returnPath);
          }, 1800);
        } else {
          setStatus('failed');
          setMessage(
            'We could not confirm this payment. Your account has not been charged again.'
          );

          setTimeout(() => {
            router.push(returnPath);
          }, 3500);
        }
      } catch {
        if (cancelled) return;

        setStatus('failed');
        setMessage(
          'We couldn’t confirm your payment right now. Please check your account before trying again.'
        );

        setTimeout(() => {
          router.push(returnPath);
        }, 3500);
      }
    };

    verifyPayment();

    return () => {
      cancelled = true;
    };
  }, [reference, router]);

  const isVerifying = status === 'verifying';
  const isSuccess = status === 'success';
  const isFailed = status === 'failed';

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#07111f] text-white">
      {/* Background atmosphere */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-blue-500/10 blur-3xl" />
        <div className="absolute -bottom-40 -right-32 h-[28rem] w-[28rem] rounded-full bg-indigo-500/10 blur-3xl" />
        <div className="absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-400/5 blur-3xl" />
      </div>

      {/* Header */}
      <header className="relative z-10 border-b border-white/[0.06]">
        <div className="mx-auto flex h-20 w-full max-w-7xl items-center justify-center px-6">
          <div className="flex items-center">
            <Icons.logo />
          </div>
        </div>
      </header>

      {/* Main */}
      <section className="relative z-10 flex min-h-[calc(100vh-5rem)] items-center justify-center px-5 py-12">
        <div className="w-full max-w-xl">
          {/* Card */}
          <div className="relative overflow-hidden rounded-[2rem] border border-white/[0.08] bg-white/[0.045] shadow-2xl shadow-black/30 backdrop-blur-xl">
            {/* Top accent */}
            <div
              className={`absolute left-0 right-0 top-0 h-1 ${
                isSuccess
                  ? 'bg-emerald-400'
                  : isFailed
                    ? 'bg-red-400'
                    : 'bg-blue-400'
              }`}
            />

            <div className="px-6 py-10 text-center sm:px-10 sm:py-12">
              {/* Status icon */}
              <div className="mb-7 flex justify-center">
                {isVerifying && (
                  <div className="relative flex h-24 w-24 items-center justify-center">
                    <div className="absolute inset-0 animate-ping rounded-full bg-blue-400/10" />

                    <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-blue-400/20 bg-blue-400/10">
                      <svg
                        className="h-9 w-9 animate-spin text-blue-400"
                        viewBox="0 0 24 24"
                        fill="none"
                      >
                        <circle
                          cx="12"
                          cy="12"
                          r="9"
                          className="opacity-20"
                          stroke="currentColor"
                          strokeWidth="2.5"
                        />
                        <path
                          d="M21 12a9 9 0 0 0-9-9"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>
                  </div>
                )}

                {isSuccess && (
                  <div className="flex h-24 w-24 items-center justify-center rounded-full bg-emerald-400/10 ring-8 ring-emerald-400/5">
                    <div className="flex h-20 w-20 items-center justify-center rounded-full border border-emerald-400/20 bg-emerald-400/10">
                      <svg
                        className="h-10 w-10 text-emerald-400"
                        viewBox="0 0 24 24"
                        fill="none"
                      >
                        <path
                          d="M5 12.5l4.2 4.2L19 7"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  </div>
                )}

                {isFailed && (
                  <div className="flex h-24 w-24 items-center justify-center rounded-full bg-red-400/10 ring-8 ring-red-400/5">
                    <div className="flex h-20 w-20 items-center justify-center rounded-full border border-red-400/20 bg-red-400/10">
                      <svg
                        className="h-10 w-10 text-red-400"
                        viewBox="0 0 24 24"
                        fill="none"
                      >
                        <path
                          d="M7 7l10 10M17 7L7 17"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                        />
                      </svg>
                    </div>
                  </div>
                )}
              </div>

              {/* Heading */}
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {isVerifying && 'Confirming your payment'}
                {isSuccess && 'Payment confirmed'}
                {isFailed && 'Payment verification failed'}
              </h1>

              {/* Message */}
              <p className="mx-auto mt-4 max-w-md text-sm leading-6 text-slate-400 sm:text-base">
                {message}
              </p>

              {/* Transaction reference */}
              {reference && (
                <div className="mx-auto mt-7 max-w-sm rounded-2xl border border-white/[0.06] bg-black/20 px-4 py-3">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                    Transaction reference
                  </div>

                  <div className="mt-1 truncate font-mono text-xs text-slate-300">
                    {reference}
                  </div>
                </div>
              )}

              {/* Progress */}
              {isVerifying && (
                <div className="mx-auto mt-8 max-w-xs">
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                    <div className="h-full w-1/2 animate-[paymentProgress_1.5s_ease-in-out_infinite] rounded-full bg-blue-400" />
                  </div>

                  <p className="mt-3 text-xs text-slate-500">
                    Please don’t close this page
                  </p>
                </div>
              )}

              {/* Redirect message */}
              {(isSuccess || isFailed) && (
                <div className="mt-8 flex items-center justify-center gap-2 text-xs text-slate-500">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
                  Returning you to KrossCheck...
                </div>
              )}
            </div>

            {/* Bottom trust area */}
            <div className="border-t border-white/[0.06] bg-black/10 px-6 py-4">
              <div className="flex items-center justify-center gap-2 text-xs text-slate-500">
                <svg
                  className="h-3.5 w-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                >
                  <path
                    d="M12 3l7 3v5c0 4.7-3 8.1-7 10-4-1.9-7-5.3-7-10V6l7-3z"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinejoin="round"
                  />
                </svg>

                <span>Secure payment verification</span>
              </div>
            </div>
          </div>

          {/* Footer */}
          <p className="mt-6 text-center text-xs text-slate-600">
            KrossCheck • Learn. Practice. Crosscheck. Succeed.
          </p>
        </div>
      </section>

      <style jsx global>{`
        @keyframes paymentProgress {
          0% {
            transform: translateX(-100%);
          }
          50% {
            transform: translateX(100%);
          }
          100% {
            transform: translateX(220%);
          }
        }
      `}</style>
    </main>
  );
}