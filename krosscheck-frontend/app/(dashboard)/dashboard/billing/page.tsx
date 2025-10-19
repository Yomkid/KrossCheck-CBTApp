// src/app/dashboard/billing/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, CreditCard, FileText, Calendar, AlertTriangle, CheckCircle2, ArrowRight, Users, DollarSign, Receipt } from 'lucide-react';
import Link from 'next/link';

// Components
import { BillingStats } from './components/BillingStats';
import { BillingNavigation } from './components/BillingNavigation';
import { billingService } from '@/lib/services/billing.service';

// Types
// src/app/(dashboard)/dashboard/billing/page.tsx
export interface BillingOverview {
    totalSpent: number;
    activeSubscriptions: number;
    pendingInvoices: number;
    upcomingPayment?: number;
    nextBillingDate?: string;
    subscriptionStatus?: 'ACTIVE' | 'CANCELED' | 'PAST_DUE' | 'INCOMPLETE' | 'TRIALING' | 'EXPIRED' | 'SUSPENDED' | 'PENDING'; // Update to match backend enum
}

export interface RecentInvoice {
    id: string;
    number: string;
    amount: number;
    status: 'paid' | 'pending' | 'failed';
    date: string;
    downloadUrl?: string;
}

export default function BillingDashboard() {
    const { user, org: activeOrg } = useAuth();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string>('');
    const [overview, setOverview] = useState<BillingOverview | null>(null);
    const [recentInvoices, setRecentInvoices] = useState<RecentInvoice[]>([]);

    useEffect(() => {
        if (activeOrg?.id || user?.id) {
            loadBillingData();
        }
    }, [activeOrg?.id, user?.id]);

    //   const loadBillingData = async () => {
    //     try {
    //       setLoading(true);
    //       setError('');

    //       // TODO: Replace with actual API calls
    //       // const [overviewData, invoicesData] = await Promise.all([
    //       //   fetchBillingOverview(),
    //       //   fetchRecentInvoices()
    //       // ]);

    //       setOverview(mockOverview);
    //       setRecentInvoices(mockRecentInvoices);

    //     } catch (err: any) {
    //       console.error('Error loading billing data:', err);
    //       setError(err.response?.data?.message || 'Failed to load billing information');
    //     } finally {
    //       setLoading(false);
    //     }
    //   };


    // Update src/app/dashboard/billing/page.tsx to use real API calls

    // Replace the loadBillingData function with:

    const loadBillingData = async () => {
        try {
            setLoading(true);
            setError('');

            const [overviewData, invoicesData] = await Promise.all([
                billingService.getBillingOverview(),
                billingService.getInvoices()
            ]);

            // DEBUG: Check what the API returns
            console.log('📊 Billing Overview API Response:', overviewData);
            console.log('📄 Invoices API Response:', invoicesData);

            setOverview(overviewData);
            // In your page.tsx - use the real invoice number
            setRecentInvoices(invoicesData.slice(0, 5).map(invoice => ({
                id: invoice.id,
                number: invoice.invoiceNumber, // Now using professional invoice number
                amount: Number(invoice.amount),
                status: invoice.status.toLowerCase() as 'paid' | 'pending' | 'failed',
                date: invoice.createdAt,
                downloadUrl: `#`
            })));

        } catch (err: any) {
            console.error('Error loading billing data:', err);
            setError(err.response?.data?.message || 'Failed to load billing information');
            // Fallback to mock data if API fails
            setOverview(mockOverview);
            setRecentInvoices(mockRecentInvoices);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="container mx-auto p-6">
                <div className="flex items-center justify-center h-64">
                    <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
                </div>
            </div>
        );
    }

    return (
        <div className="container mx-auto p-6 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="space-y-1">
                    <h1 className="text-3xl font-bold text-gray-900">Billing Management</h1>
                    <p className="text-gray-600">
                        Manage your subscriptions, payments, and invoices in one place
                    </p>
                </div>

                {overview?.subscriptionStatus === 'PAST_DUE' && (
                    <Alert variant="destructive" className="max-w-md">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertDescription>
                            Action required: Your subscription payment is past due
                        </AlertDescription>
                    </Alert>
                )}
            </div>

            {error && (
                <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            {/* Quick Stats */}
            <BillingStats overview={overview} />

            {/* Navigation Cards to Different Sections */}
            <BillingNavigation />

            {/* Recent Activity Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Recent Invoices */}
                <Card className="lg:col-span-2">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>Recent Invoices</CardTitle>
                            <CardDescription>Your latest billing documents</CardDescription>
                        </div>
                        <Button variant="outline" asChild>
                            <Link href="/dashboard/billing/invoices">
                                View All
                                <ArrowRight className="ml-2 h-4 w-4" />
                            </Link>
                        </Button>
                    </CardHeader>
                    <CardContent>
                        {recentInvoices.length === 0 ? (
                            <div className="text-center py-8 text-gray-500">
                                <Receipt className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                                <p>No invoices found</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {recentInvoices.map((invoice) => (
                                    <div key={invoice.id} className="flex items-center justify-between p-3 border rounded-lg">
                                        <div className="flex items-center space-x-3">
                                            <FileText className="h-8 w-8 text-gray-400" />
                                            <div>
                                                <p className="font-medium">Invoice {invoice.number}</p>
                                                <p className="text-sm text-gray-500">
                                                    {new Date(invoice.date).toLocaleDateString()}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-semibold">
                                                ₦{(invoice.amount).toFixed(2)}
                                            </p>
                                            <Badge
                                                variant={
                                                    invoice.status === 'paid' ? 'default' :
                                                        invoice.status === 'pending' ? 'secondary' :
                                                            'destructive'
                                                }
                                                className="text-xs"
                                            >
                                                {invoice.status}
                                            </Badge>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Quick Actions */}
                <Card>
                    <CardHeader>
                        <CardTitle>Quick Actions</CardTitle>
                        <CardDescription>Manage your billing settings</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <Button asChild className="w-full justify-start">
                            <Link href="/dashboard/billing/subscriptions">
                                <CheckCircle2 className="mr-2 h-4 w-4" />
                                Manage Subscription
                            </Link>
                        </Button>

                        <Button asChild variant="outline" className="w-full justify-start">
                            <Link href="/dashboard/billing/payments">
                                <CreditCard className="mr-2 h-4 w-4" />
                                Payment Methods
                            </Link>
                        </Button>

                        <Button asChild variant="outline" className="w-full justify-start">
                            <Link href="/dashboard/billing/plans">
                                <Users className="mr-2 h-4 w-4" />
                                View Plans
                            </Link>
                        </Button>

                        <Button asChild variant="outline" className="w-full justify-start">
                            <Link href="/dashboard/billing/invoices">
                                <FileText className="mr-2 h-4 w-4" />
                                Invoice History
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

// Mock data
const mockOverview: BillingOverview = {
    totalSpent: 8997,
    activeSubscriptions: 3,
    pendingInvoices: 0,
    upcomingPayment: 2999,
    nextBillingDate: '2024-02-01T00:00:00Z',
    subscriptionStatus: 'ACTIVE'
};

const mockRecentInvoices: RecentInvoice[] = [
    {
        id: 'inv_1',
        number: 'INV-001',
        amount: 2999,
        status: 'paid',
        date: '2024-01-01T00:00:00Z'
    },
    {
        id: 'inv_2',
        number: 'INV-002',
        amount: 2999,
        status: 'paid',
        date: '2023-12-01T00:00:00Z'
    },
    {
        id: 'inv_3',
        number: 'INV-003',
        amount: 2999,
        status: 'paid',
        date: '2023-11-01T00:00:00Z'
    }
];