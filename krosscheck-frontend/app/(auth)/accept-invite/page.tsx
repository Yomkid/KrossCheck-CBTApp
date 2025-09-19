// app/(auth)/accept-invite/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { inviteService } from '@/lib/services/inviteService'; // or '@/lib/services/invitations.service'
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';

export default function AcceptInvitePage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const token = searchParams?.get('token') ?? '';
    const { user } = useAuth();
    const { toast } = useToast();

    const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!token) {
            setError('No invite token provided.');
            setStatus('error');
            return;
        }

        const accept = async () => {
            // If not signed in, send to login and preserve next url
            if (!user) {
                const next = `/accept-invite?token=${encodeURIComponent(token)}`;
                router.push(`/login?next=${encodeURIComponent(next)}`);
                return;
            }

            setStatus('loading');
            try {
                await inviteService.acceptInvite(token);
                setStatus('success');
                toast({ title: 'Invitation accepted', description: 'You have joined the organization.' });

                // short delay to show message then redirect
                setTimeout(() => router.push('/dashboard'), 1400);
            } catch (err: any) {
                const msg = err?.response?.data?.message ?? err?.message ?? 'Failed to accept invitation';
                setError(msg);
                setStatus('error');
                toast({ title: 'Accept failed', description: msg, variant: 'destructive' });
            }
        };

        accept();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token, user]); // note: router and toast are stable

    return (
        <div className="min-h-screen flex items-center justify-center p-6">
            <div className="max-w-lg w-full bg-white rounded-lg shadow p-6 text-center">
                {status === 'loading' && <p className="text-gray-600">Accepting invitation…</p>}

                {status === 'success' && (
                    <>
                        <h2 className="text-2xl font-semibold text-green-600 mb-2">Invitation accepted 🎉</h2>
                        <p className="text-sm text-gray-600">Redirecting you to your dashboard…</p>
                        <div className="mt-4">
                            <Button onClick={() => router.push('/dashboard')}>Go now</Button>
                        </div>
                    </>
                )}

                {status === 'error' && (
                    <>
                        <h2 className="text-xl font-semibold text-red-600 mb-2">Unable to accept invite</h2>
                        <p className="text-sm text-gray-700">{error}</p>
                        <div className="mt-4 flex justify-center gap-2">
                            <Button variant="outline" onClick={() => router.push('/support')}>Contact support</Button>
                            <Button onClick={() => router.push('/')}>Home</Button>
                        </div>
                    </>
                )}

                {status === 'idle' && (
                    <div>
                        <h2 className="text-lg font-medium">Processing invitation</h2>
                        <p className="text-sm text-gray-500">Please wait…</p>
                    </div>
                )}
            </div>
        </div>
    );
}
