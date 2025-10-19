// src/app/dashboard/transactions/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DatePicker } from '@/components/ui/date-picker';
import {
    Loader2,
    Download,
    Filter,
    Search,
    Eye,
    TrendingUp,
    DollarSign,
    CreditCard,
    AlertCircle,
    CheckCircle2,
    Clock
} from 'lucide-react';
import { transactionsService, Transaction, TransactionFilters, TransactionStats } from '@/lib/services/transactions.service';

export default function TransactionsPage() {
    const { user, org: activeOrg, hasRole } = useAuth();
    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState(false);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [stats, setStats] = useState<TransactionStats | null>(null);
    const [filters, setFilters] = useState<TransactionFilters>({});
    const [totalCount, setTotalCount] = useState(0);

    useEffect(() => {
        loadTransactions();
        loadStats();
    }, [filters]);

    const loadTransactions = async () => {
        try {
            setLoading(true);
            const response = await transactionsService.getTransactions(filters);
            setTransactions(response.transactions);
            setTotalCount(response.total);
        } catch (error) {
            console.error('Error loading transactions:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadStats = async () => {
        try {
            const statsData = await transactionsService.getTransactionStats(filters);
            setStats(statsData);
        } catch (error) {
            console.error('Error loading stats:', error);
        }
    };

    const handleExport = async (format: 'csv' | 'excel' = 'csv') => {
        try {
            setExporting(true);
            const blob = await transactionsService.exportTransactions(filters, format);
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `transactions-${new Date().toISOString().split('T')[0]}.${format}`;
            a.click();
            window.URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Error exporting transactions:', error);
        } finally {
            setExporting(false);
        }
    };

    const getStatusBadge = (status: string) => {
        const statusConfig = {
            COMPLETED: { variant: 'default' as const, icon: CheckCircle2, color: 'text-green-600' },
            PENDING: { variant: 'secondary' as const, icon: Clock, color: 'text-yellow-600' },
            FAILED: { variant: 'destructive' as const, icon: AlertCircle, color: 'text-red-600' },
            REFUNDED: { variant: 'outline' as const, icon: DollarSign, color: 'text-blue-600' },
        };

        const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.PENDING;
        const Icon = config.icon;

        return (
            <Badge variant={config.variant} className="flex items-center gap-1">
                <Icon className={`h-3 w-3 ${config.color}`} />
                {status}
            </Badge>
        );
    };

    const getTypeBadge = (type: string) => {
        const typeConfig = {
            PAYMENT: { variant: 'default' as const, label: 'Payment' },
            REFUND: { variant: 'secondary' as const, label: 'Refund' },
            SUBSCRIPTION: { variant: 'outline' as const, label: 'Subscription' },
            INVOICE: { variant: 'outline' as const, label: 'Invoice' },
        };

        const config = typeConfig[type as keyof typeof typeConfig] || typeConfig.PAYMENT;
        return <Badge variant={config.variant}>{config.label}</Badge>;
    };

    if (loading && !transactions.length) {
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
                    <h1 className="text-3xl font-bold text-gray-900">Transactions</h1>
                    <p className="text-gray-600">
                        Monitor and manage all financial transactions in real-time
                    </p>
                </div>

                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        onClick={() => handleExport('csv')}
                        disabled={exporting}
                    >
                        {exporting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Download className="h-4 w-4 mr-2" />}
                        Export CSV
                    </Button>
                </div>
            </div>

            {/* Statistics Cards */}
            {stats && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                            <DollarSign className="h-4 w-4 text-green-600" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">₦{stats.totalRevenue.toLocaleString()}</div>
                            <p className="text-xs text-green-600 flex items-center">
                                <TrendingUp className="h-3 w-3 mr-1" />
                                {stats.revenueTrend > 0 ? '+' : ''}{stats.revenueTrend}% from last period
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Total Transactions</CardTitle>
                            <CreditCard className="h-4 w-4 text-blue-600" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.totalTransactions.toLocaleString()}</div>
                            <p className="text-xs text-gray-600">
                                {stats.successfulTransactions} successful
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Pending</CardTitle>
                            <Clock className="h-4 w-4 text-yellow-600" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-yellow-600">
                                {stats.pendingTransactions}
                            </div>
                            <p className="text-xs text-gray-600">
                                Awaiting processing
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Average Value</CardTitle>
                            <DollarSign className="h-4 w-4 text-purple-600" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">₦{stats.averageTransactionValue.toLocaleString()}</div>
                            <p className="text-xs text-gray-600">
                                Per transaction
                            </p>
                        </CardContent>
                    </Card>
                </div>
            )}

            {/* Filters */}
            <Card>
                <CardContent className="pt-6">
                    <div className="flex flex-col lg:flex-row gap-4">
                        <div className="flex-1 relative">
                            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-500" />
                            <Input
                                placeholder="Search by reference, description, user..."
                                value={filters.search || ''}
                                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                                className="pl-10"
                            />
                        </div>

                        <div className="flex flex-wrap gap-2">
                            <Select
                                value={filters.type || ''}
                                onValueChange={(value) => setFilters({ ...filters, type: value || undefined })}
                            >
                                <SelectTrigger className="w-[140px]">
                                    <Filter className="h-4 w-4 mr-2" />
                                    <SelectValue placeholder="Type" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="">All Types</SelectItem>
                                    <SelectItem value="PAYMENT">Payment</SelectItem>
                                    <SelectItem value="REFUND">Refund</SelectItem>
                                    <SelectItem value="SUBSCRIPTION">Subscription</SelectItem>
                                    <SelectItem value="INVOICE">Invoice</SelectItem>
                                </SelectContent>
                            </Select>

                            <Select
                                value={filters.status || ''}
                                onValueChange={(value) => setFilters({ ...filters, status: value || undefined })}
                            >
                                <SelectTrigger className="w-[140px]">
                                    <SelectValue placeholder="Status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="">All Status</SelectItem>
                                    <SelectItem value="COMPLETED">Completed</SelectItem>
                                    <SelectItem value="PENDING">Pending</SelectItem>
                                    <SelectItem value="FAILED">Failed</SelectItem>
                                    <SelectItem value="REFUNDED">Refunded</SelectItem>
                                </SelectContent>
                            </Select>

                            <Button
                                variant="outline"
                                onClick={loadTransactions}
                                disabled={loading}
                            >
                                <Loader2 className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                                Refresh
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Transactions Table */}
            <Card>
                <CardHeader>
                    <CardTitle>Transaction History</CardTitle>
                    <CardDescription>
                        {totalCount} transaction(s) found
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {transactions.length === 0 ? (
                        <div className="text-center py-12">
                            <CreditCard className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                            <h3 className="text-lg font-medium text-gray-900 mb-2">
                                No transactions found
                            </h3>
                            <p className="text-gray-500">
                                {filters.search || filters.type || filters.status
                                    ? "No transactions match your search criteria."
                                    : "No transactions have been processed yet."}
                            </p>
                        </div>
                    ) : (
                        <div className="rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Reference</TableHead>
                                        <TableHead>Type</TableHead>
                                        <TableHead>User/Organization</TableHead>
                                        <TableHead>Amount</TableHead>
                                        <TableHead>Description</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Date</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {transactions.map((transaction) => (
                                        <TableRow key={transaction.id}>
                                            <TableCell className="font-mono text-sm">
                                                {transaction.reference}
                                            </TableCell>
                                            <TableCell>
                                                {getTypeBadge(transaction.type)}
                                            </TableCell>
                                            <TableCell>
                                                {transaction.user ? (
                                                    <div>
                                                        <div className="font-medium">
                                                            {transaction.user.firstName} {transaction.user.lastName}
                                                        </div>
                                                        <div className="text-xs text-gray-500">
                                                            {transaction.user.email}
                                                        </div>
                                                    </div>
                                                ) : transaction.organization ? (
                                                    <div>
                                                        <div className="font-medium">
                                                            {transaction.organization.name}
                                                        </div>
                                                        <div className="text-xs text-gray-500">
                                                            Organization
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <span className="text-gray-500">-</span>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <div className={`font-semibold ${transaction.type === 'REFUND' ? 'text-red-600' : 'text-green-600'
                                                    }`}>
                                                    {transaction.type === 'REFUND' ? '-' : '+'}₦{transaction.amount.toFixed(2)}
                                                </div>
                                                <div className="text-xs text-gray-500">
                                                    {transaction.currency}
                                                </div>
                                            </TableCell>
                                            <TableCell className="max-w-[200px] truncate">
                                                {transaction.description}
                                            </TableCell>
                                            <TableCell>
                                                {getStatusBadge(transaction.status)}
                                            </TableCell>
                                            <TableCell>
                                                <div className="text-sm">
                                                    {new Date(transaction.createdAt).toLocaleDateString()}
                                                </div>
                                                <div className="text-xs text-gray-500">
                                                    {new Date(transaction.createdAt).toLocaleTimeString()}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button variant="ghost" size="sm">
                                                    <Eye className="h-4 w-4" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}