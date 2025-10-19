// src/app/dashboard/billing/invoices/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, FileText, Download, Eye, Filter, Search, CreditCard, MoreHorizontal } from 'lucide-react';
import { billingService, Invoice } from '@/lib/services/billing.service';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/system/dropdown-menu';

export default function InvoicesPage() {
    const { user, org: activeOrg } = useAuth();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string>('');
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [filteredInvoices, setFilteredInvoices] = useState<Invoice[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [downloadingInvoiceId, setDownloadingInvoiceId] = useState<string | null>(null);
    const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);



    useEffect(() => {
        loadInvoices();
    }, [activeOrg?.id]);

    useEffect(() => {
        filterInvoices();
    }, [invoices, searchTerm, statusFilter]);

    const loadInvoices = async () => {
        try {
            setLoading(true);
            setError('');

            // ✅ REAL API CALL - Fetch invoices from backend
            const invoicesData = await billingService.getInvoices();

            // Transform the data to match the frontend interface
            const transformedInvoices: Invoice[] = invoicesData.map(invoice => ({
                id: invoice.id,
                invoiceNumber: invoice.invoiceNumber, // Use the professional invoice number
                subscriptionId: invoice.subscriptionId,
                amount: Number(invoice.amount),
                currency: invoice.currency,
                status: invoice.status as 'PENDING' | 'PAID' | 'FAILED',
                dueDate: invoice.dueDate,
                paidAt: invoice.paidAt,
                createdAt: invoice.createdAt,
                subscription: invoice.subscription ? {
                    id: invoice.subscription.id,
                    planId: invoice.subscription.planId,
                    userId: invoice.subscription.userId,
                    orgId: invoice.subscription.orgId,
                    sectorId: invoice.subscription.sectorId,
                    status: (invoice.subscription.status ? invoice.subscription.status.toUpperCase() : 'PENDING') as 'PENDING' | 'ACTIVE' | 'CANCELED' | 'PAST_DUE' | 'INCOMPLETE' | 'TRIALING' | 'EXPIRED' | 'SUSPENDED',
                    startDate: invoice.subscription.startDate,
                    endDate: invoice.subscription.endDate,
                    createdAt: invoice.subscription.createdAt,
                    updatedAt: invoice.subscription.updatedAt,
                    plan: {
                        id: invoice.subscription.plan.id,
                        name: invoice.subscription.plan.name,
                        code: invoice.subscription.plan.code,
                        description: invoice.subscription.plan.description,
                        price: Number(invoice.subscription.plan.price),
                        billingCycle: invoice.subscription.plan.billingCycle as 'monthly' | 'yearly',
                        features: invoice.subscription.plan.features,
                        isActive: invoice.subscription.plan.isActive,
                        createdAt: invoice.subscription.plan.createdAt,
                        updatedAt: invoice.subscription.plan.updatedAt
                    }
                } : undefined,
                payment: invoice.payment ? invoice.payment.map(pay => ({
                    id: pay.id,
                    invoiceId: pay.invoiceId,
                    amount: Number(pay.amount),
                    method: pay.method,
                    status: pay.status as 'PENDING' | 'COMPLETED' | 'FAILED',
                    reference: pay.reference,
                    processedAt: pay.processedAt,
                    paidAt: pay.paidAt,
                    createdAt: pay.createdAt
                })) : []
            }));

            setInvoices(transformedInvoices);

        } catch (err: any) {
            console.error('Error loading invoices:', err);
            setError(err.response?.data?.message || 'Failed to load invoices');
            // Fallback to empty array if API fails
            setInvoices([]);
        } finally {
            setLoading(false);
        }
    };

    const filterInvoices = () => {
        let filtered = invoices;

        // Search filter - search by invoice number, plan name, or amount
        if (searchTerm) {
            filtered = filtered.filter(invoice =>
                invoice.invoiceNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                invoice.subscription?.plan.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                invoice.amount.toString().includes(searchTerm)
            );
        }

        // Status filter
        if (statusFilter !== 'all') {
            filtered = filtered.filter(invoice => invoice.status === statusFilter);
        }

        setFilteredInvoices(filtered);
    };

    const getStatusBadge = (status: string) => {
        const statusConfig = {
            PENDING: { variant: 'secondary' as const, label: 'Pending' },
            PAID: { variant: 'default' as const, label: 'Paid' },
            FAILED: { variant: 'destructive' as const, label: 'Failed' },
        };

        const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.PENDING;
        return <Badge variant={config.variant}>{config.label}</Badge>;
    };

    const handleDownloadInvoice = async (invoice: Invoice) => {
        try {
            console.log('📄 Starting download for invoice:', invoice.id);

            setDownloadingInvoiceId(invoice.id);

            // Show loading state
            // setLoading(true);


            const blob = await billingService.downloadInvoice(invoice.id);
            console.log('📦 Received blob:', blob);
            console.log('📊 Blob size:', blob.size);
            console.log('📋 Blob type:', blob.type);

            // Create download link
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;

            const isReceipt = invoice.status === 'PAID' && invoice.paidAt;
            const fileName = isReceipt
                ? `receipt-${invoice.invoiceNumber}.pdf`
                : `invoice-${invoice.invoiceNumber}.pdf`;

            a.download = fileName;

            // Trigger download
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);

            console.log('✅ Download completed successfully');

            // Show success message
            alert(`✅ ${isReceipt ? 'Receipt' : 'Invoice'} downloaded successfully!`);

        } catch (err) {
            console.error('❌ Error downloading document:', err);
            setError('Failed to download document. Please try again.');

            // Show error alert
            alert('❌ Failed to download document. Please try again.');
        } finally {
            // setLoading(false);
            setDownloadingInvoiceId(null);
        }
    };

    const handlePayInvoice = async (invoice: Invoice) => {
        try {
            // TODO: Implement payment flow - you'll need to create this in your billing service
            console.log('Paying invoice:', invoice.id);

            // This would typically redirect to a payment page or open a payment modal
            // For now, show a message
            alert(`Payment functionality for invoice ${invoice.invoiceNumber} will be implemented soon`);

        } catch (err) {
            console.error('Error processing payment:', err);
            setError('Failed to process payment');
        }
    };

    // Preview handler
    const handleViewInvoice = (invoice: Invoice) => {
        setPreviewInvoice(invoice);
    };

    if (loading) {
        return (
            <div className="container mx-auto p-6">
                <div className="flex items-center justify-center h-64">
                    <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
                    <span className="ml-2 text-gray-600">Loading invoices...</span>
                </div>
            </div>
        );
    }

    return (
        <div className="container mx-auto p-6 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="space-y-1">
                    <h1 className="text-3xl font-bold text-gray-900">Invoices</h1>
                    <p className="text-gray-600">
                        View and manage your billing invoices
                    </p>
                </div>

                <Button asChild>
                    <a href="/dashboard/billing">
                        Back to Billing
                    </a>
                </Button>
            </div>

            {error && (
                <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            {/* Filters */}
            <Card>
                <CardContent className="pt-6">
                    <div className="flex flex-col sm:flex-row gap-4">
                        <div className="flex-1 relative">
                            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-500" />
                            <Input
                                placeholder="Search by invoice number, plan, or amount..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                        <div className="flex gap-2">
                            <Select value={statusFilter} onValueChange={setStatusFilter}>
                                <SelectTrigger className="w-[180px]">
                                    <Filter className="h-4 w-4 mr-2" />
                                    <SelectValue placeholder="Filter by status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Status</SelectItem>
                                    <SelectItem value="PENDING">Pending</SelectItem>
                                    <SelectItem value="PAID">Paid</SelectItem>
                                    <SelectItem value="FAILED">Failed</SelectItem>
                                </SelectContent>
                            </Select>

                            {/* Refresh button */}
                            <Button
                                variant="outline"
                                onClick={loadInvoices}
                                disabled={loading}
                            >
                                <Loader2 className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                                Refresh
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Invoices Table */}
            <Card>
                <CardHeader>
                    <CardTitle>Billing History</CardTitle>
                    <CardDescription>
                        {filteredInvoices.length} invoice(s) found
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {filteredInvoices.length === 0 ? (
                        <div className="text-center py-12">
                            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                            <h3 className="text-lg font-medium text-gray-900 mb-2">
                                {invoices.length === 0 ? 'No invoices yet' : 'No invoices match your search'}
                            </h3>
                            <p className="text-gray-500 mb-4">
                                {invoices.length === 0
                                    ? "You haven't created any invoices yet."
                                    : "Try adjusting your search criteria."}
                            </p>
                            {invoices.length === 0 && (
                                <Button asChild>
                                    <a href="/dashboard/billing/subscriptions">
                                        Create Subscription
                                    </a>
                                </Button>
                            )}
                        </div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Invoice #</TableHead>
                                    <TableHead>Plan</TableHead>
                                    <TableHead>Amount</TableHead>
                                    <TableHead>Due Date</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredInvoices.map((invoice) => (
                                    <TableRow key={invoice.id}>
                                        <TableCell className="font-medium">
                                            <div className="flex items-center gap-2">
                                                <FileText className="h-4 w-4 text-gray-400" />
                                                {invoice.invoiceNumber || `INV-${invoice.id.slice(-8).toUpperCase()}`}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            {invoice.subscription?.plan.name || 'Unknown Plan'}
                                        </TableCell>
                                        <TableCell>
                                            <span className="font-semibold">
                                                ₦{(Number(invoice.amount)).toFixed(2)}
                                            </span>
                                            <span className="text-xs text-gray-500 ml-1">
                                                {invoice.currency}
                                            </span>
                                        </TableCell>
                                        <TableCell>
                                            {new Date(invoice.dueDate).toLocaleDateString()}
                                        </TableCell>
                                        <TableCell>
                                            {getStatusBadge(invoice.status)}
                                        </TableCell>

                                        <TableCell className="text-right">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="sm">
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem onClick={() => handleDownloadInvoice(invoice)}>
                                                        <Download className="h-4 w-4 mr-2" />
                                                        Download {invoice.status === 'PAID' ? 'Receipt' : 'Invoice'}
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => handleViewInvoice(invoice)}>
                                                        <Eye className="h-4 w-4 mr-2" />
                                                        View Details
                                                    </DropdownMenuItem>
                                                    {invoice.status === 'PENDING' && (
                                                        <DropdownMenuItem onClick={() => handlePayInvoice(invoice)}>
                                                            <CreditCard className="h-4 w-4 mr-2" />
                                                            Pay Now
                                                        </DropdownMenuItem>
                                                    )}
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>

                                        {/* <TableCell className="text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => handleDownloadInvoice(invoice)}
                                                    disabled={downloadingInvoiceId === invoice.id}
                                                >
                                                    {downloadingInvoiceId === invoice.id ? (
                                                        <Loader2 className="h-4 w-4 animate-spin" />
                                                    ) : (
                                                        <Download className="h-4 w-4" />
                                                    )}
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => handleViewInvoice(invoice)}
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </Button>
                                                {invoice.status === 'PENDING' && (
                                                    <Button
                                                        size="sm"
                                                        onClick={() => handlePayInvoice(invoice)}
                                                    >
                                                        Pay Now
                                                    </Button>
                                                )}
                                            </div>
                                        </TableCell> */}
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Invoices</CardTitle>
                        <FileText className="h-4 w-4 text-gray-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{invoices.length}</div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Pending</CardTitle>
                        <FileText className="h-4 w-4 text-orange-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-orange-600">
                            {invoices.filter(i => i.status === 'PENDING').length}
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Paid</CardTitle>
                        <FileText className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-green-600">
                            ₦{(invoices
                                .filter(i => i.status === 'PAID')
                                .reduce((sum, invoice) => sum + Number(invoice.amount), 0))
                                .toFixed(2)}
                        </div>
                    </CardContent>
                </Card>
            </div>
            {previewInvoice && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-semibold">
                                {previewInvoice.status === 'PAID' ? 'Receipt' : 'Invoice'} Details
                            </h3>
                            <Button variant="ghost" onClick={() => setPreviewInvoice(null)}>
                                ✕
                            </Button>
                        </div>

                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-sm font-medium text-gray-500">Document Number</label>
                                    <p className="font-semibold">{previewInvoice.invoiceNumber}</p>
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-gray-500">Amount</label>
                                    <p className="font-semibold">₦{(Number(previewInvoice.amount)).toFixed(2)}</p>
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-gray-500">Status</label>
                                    <Badge variant={previewInvoice.status === 'PAID' ? 'default' : 'secondary'}>
                                        {previewInvoice.status}
                                    </Badge>
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-gray-500">Due Date</label>
                                    <p>{new Date(previewInvoice.dueDate).toLocaleDateString()}</p>
                                </div>
                            </div>

                            {previewInvoice.subscription && (
                                <div>
                                    <label className="text-sm font-medium text-gray-500">Plan</label>
                                    <p>{previewInvoice.subscription.plan.name}</p>
                                </div>
                            )}

                            <div className="flex gap-2 pt-4">
                                <Button onClick={() => handleDownloadInvoice(previewInvoice)}>
                                    <Download className="h-4 w-4 mr-2" />
                                    Download {previewInvoice.status === 'PAID' ? 'Receipt' : 'Invoice'}
                                </Button>
                                <Button variant="outline" onClick={() => setPreviewInvoice(null)}>
                                    Close
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}