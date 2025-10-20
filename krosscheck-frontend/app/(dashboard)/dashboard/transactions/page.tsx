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
    Clock,
    Building,
    FileText
} from 'lucide-react';
import { transactionsService, Transaction, TransactionFilters, TransactionStats } from '@/lib/services/transactions.service';

export default function TransactionsPage() {
    const { user, org: activeOrg, role, memberships } = useAuth(); // Added role and memberships
    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState(false);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [stats, setStats] = useState<TransactionStats | null>(null);
    const [filters, setFilters] = useState<TransactionFilters>({});
    const [totalCount, setTotalCount] = useState(0);
    // In your transactions page component
    const isSystemUser = role?.isSystem;



    // Debug logging for auth state
    useEffect(() => {
        console.log('🔍 [TRANSACTIONS] Auth Context State:', {
            user,
            activeOrg,
            role,
            memberships
        });

        console.log('🔍 [TRANSACTIONS] Role details:', role);
        console.log('🔍 [TRANSACTIONS] Role permissions:', role?.permissions);

        // Check localStorage permissions too
        const storedPermissions = localStorage.getItem('user_permissions');
        console.log('🔍 [TRANSACTIONS] Stored permissions:', storedPermissions ? JSON.parse(storedPermissions) : 'none');

        // Check role_data in localStorage
        const storedRole = localStorage.getItem('role_data');
        console.log('🔍 [TRANSACTIONS] Stored role:', storedRole ? JSON.parse(storedRole) : 'none');
    }, [user, activeOrg, role, memberships]);

    const loadTransactions = async () => {
        if (!activeOrg?.id) {
            console.error('❌ [TRANSACTIONS] No organization selected for transactions');
            return;
        }

        try {
            setLoading(true);
            console.log('🔍 [TRANSACTIONS] Loading transactions for org:', activeOrg.id);
            const response = await transactionsService.getTransactions(activeOrg.id, filters);
            console.log('✅ [TRANSACTIONS] Transactions loaded successfully:', response.items.length, 'items');
            setTransactions(response.items);
            setTotalCount(response.total);
        } catch (error: any) {
            console.error('❌ [TRANSACTIONS] Error loading transactions:', error);
            console.log('🔍 [TRANSACTIONS] Error response:', error.response);
            console.log('🔍 [TRANSACTIONS] Error status:', error.response?.status);
            console.log('🔍 [TRANSACTIONS] Error data:', error.response?.data);
        } finally {
            setLoading(false);
        }
    };

    const loadStats = async () => {
        if (!activeOrg?.id) {
            console.error('❌ [TRANSACTIONS] No organization selected for stats');
            return;
        }

        console.log('🔍 [TRANSACTIONS] Loading stats for org:', activeOrg.id);
        console.log('🔍 [TRANSACTIONS] Current role:', role);
        console.log('🔍 [TRANSACTIONS] Role permissions:', role?.permissions);

        // Log the exact URL that will be called
        console.log('🔍 [TRANSACTIONS] API endpoint:', `/orgs/${activeOrg.id}/transactions/stats`);

        try {
            const statsData = await transactionsService.getTransactionStats(activeOrg.id, filters);
            console.log('✅ [TRANSACTIONS] Stats loaded successfully:', statsData);
            setStats(statsData);
        } catch (error: any) {
            console.error('❌ [TRANSACTIONS] Error loading stats:', error);
            console.log('🔍 [TRANSACTIONS] Error response:', error.response);
            console.log('🔍 [TRANSACTIONS] Error status:', error.response?.status);
            console.log('🔍 [TRANSACTIONS] Error data:', error.response?.data);
            console.log('🔍 [TRANSACTIONS] Error message:', error.message);

            // Check if it's a permission error specifically
            if (error.response?.status === 403) {
                console.log('🔍 [TRANSACTIONS] 403 Forbidden - Permission denied');
                console.log('🔍 [TRANSACTIONS] Required permission: TRANSACTION_STATS_VIEW');

                // Check what permissions we actually have
                const storedPermissions = localStorage.getItem('user_permissions');
                if (storedPermissions) {
                    const permissions = JSON.parse(storedPermissions);
                    const permissionNames = permissions.map((p: any) => p.name);
                    console.log('🔍 [TRANSACTIONS] Available permissions:', permissionNames);
                    console.log('🔍 [TRANSACTIONS] Has TRANSACTION_STATS_VIEW:', permissionNames.includes('TRANSACTION_STATS_VIEW'));
                }
            }
        }
    };

    useEffect(() => {
        console.log('🔍 [TRANSACTIONS] useEffect triggered - activeOrg:', activeOrg?.id, 'filters:', filters);
        if (activeOrg?.id) {
            loadTransactions();
            loadStats();
        }
    }, [filters, activeOrg?.id]);

    const handleExport = async (format: 'csv' | 'excel' = 'csv') => {
        if (!activeOrg?.id) {
            console.error('No organization selected');
            return;
        }

        try {
            setExporting(true);
            const blob = format === 'csv'
                ? await transactionsService.exportTransactionsCsv(activeOrg.id, filters)
                : await transactionsService.exportTransactionsExcel(activeOrg.id, filters);

            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `transactions-${activeOrg.name}-${new Date().toISOString().split('T')[0]}.${format}`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Error exporting transactions:', error);
        } finally {
            setExporting(false);
        }
    };

    const getStatusBadge = (status: string) => {
        const statusConfig = {
            PAID: { variant: 'default' as const, icon: CheckCircle2, color: 'text-green-600', label: 'Paid' },
            PENDING: { variant: 'secondary' as const, icon: Clock, color: 'text-yellow-600', label: 'Pending' },
            FAILED: { variant: 'destructive' as const, icon: AlertCircle, color: 'text-red-600', label: 'Failed' },
        };

        const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.PENDING;
        const Icon = config.icon;

        return (
            <Badge variant={config.variant} className="flex items-center gap-1">
                <Icon className={`h-3 w-3 ${config.color}`} />
                {config.label}
            </Badge>
        );
    };

    const handleViewTransaction = (transaction: Transaction) => {
        console.log('Viewing transaction:', transaction.id);
    };

    // Show loading if no organization is selected
    if (!activeOrg?.id) {
        return (
            <div className="container mx-auto p-6">
                <div className="flex items-center justify-center h-64">
                    <div className="text-center">
                        <Building className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-gray-900 mb-2">
                            No Organization Selected
                        </h3>
                        <p className="text-gray-500">
                            Please select an organization to view transactions.
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    if (loading && !transactions.length) {
        return (
            <div className="container mx-auto p-6">
                <div className="flex items-center justify-center h-64">
                    <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
                    <span className="ml-2 text-gray-600">Loading transactions...</span>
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
                        {isSystemUser ? (
                            <>Monitoring all financial transactions across the entire system</>
                        ) : (
                            <>Monitor and manage all financial transactions for {activeOrg.name}</>
                        )}
                    </p>
                    
                    {/* Debug info displayed on page */}
                    <div className="text-xs text-gray-500 mt-2">
                        Debug: Org: {activeOrg.id} | Role: {role?.name || 'None'} |
                        Permissions: {role?.permissions ? role.permissions.length : 0}
                    </div>
                </div>

                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        onClick={() => handleExport('csv')}
                        disabled={exporting || transactions.length === 0}
                    >
                        {exporting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Download className="h-4 w-4 mr-2" />}
                        Export CSV
                    </Button>
                </div>
            </div>

            {/* Statistics Cards */}
            {stats && ( // Removed permission check - stats are essential for the page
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
                    <div className="flex flex-col lg:flex-row gap-4 mb-4">
                        <div className="flex-1 relative">
                            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-500" />
                            <Input
                                placeholder="Search by invoice number, user, organization, or plan..."
                                value={filters.search || ''}
                                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                                className="pl-10"
                            />
                        </div>

                        <div>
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
                    <div className="flex flex-col lg:flex-row gap-4">
                        <Select
                            value={filters.type || ''}
                            onValueChange={(value) => setFilters({ ...filters, type: value || undefined })}
                        >
                            <SelectTrigger className="w-[140px]">
                                <Filter className="h-4 w-4 mr-2" />
                                <SelectValue placeholder="Plan Type" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="">All Plans</SelectItem>
                                <SelectItem value="BASIC">Basic</SelectItem>
                                <SelectItem value="PRO">Pro</SelectItem>
                                <SelectItem value="PREMIUM">Premium</SelectItem>
                                <SelectItem value="ENTERPRISE">Enterprise</SelectItem>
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
                                <SelectItem value="PAID">Paid</SelectItem>
                                <SelectItem value="PENDING">Pending</SelectItem>
                                <SelectItem value="FAILED">Failed</SelectItem>
                            </SelectContent>
                        </Select>


                    </div>
                </CardContent>
            </Card>

            {/* Transactions Table */}
            <Card>
                <CardHeader>
                    <CardTitle>Transaction History</CardTitle>
                    <CardDescription>
                        {totalCount} transaction(s) found for {activeOrg.name}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {transactions.length === 0 ? (
                        <div className="text-center py-12">
                            <CreditCard className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                            <h3 className="text-lg font-medium text-gray-900 mb-2">
                                {filters.search || filters.type || filters.status ? 'No transactions found' : 'No transactions yet'}
                            </h3>
                            <p className="text-gray-500 mb-4">
                                {filters.search || filters.type || filters.status
                                    ? "No transactions match your search criteria."
                                    : "Transactions will appear here once payments are processed."}
                            </p>
                            {!filters.search && !filters.type && !filters.status && (
                                <Button asChild>
                                    <a href="/dashboard/billing/subscriptions">
                                        Create Subscription
                                    </a>
                                </Button>
                            )}
                        </div>
                    ) : (
                        <div className="rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Invoice #</TableHead>
                                        <TableHead>Plan</TableHead>
                                        <TableHead>User/Organization</TableHead>
                                        <TableHead>Amount</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Due Date</TableHead>
                                        <TableHead>Payment Date</TableHead>
                                        <TableHead>Payment Method</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {transactions.map((transaction) => (
                                        <TableRow key={transaction.id}>
                                            <TableCell className="font-medium">
                                                <div className="flex items-center gap-2">
                                                    <FileText className="h-4 w-4 text-blue-500" />
                                                    {transaction.invoiceNumber}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline">
                                                    {transaction.planCode}
                                                </Badge>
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
                                                <div className={`font-semibold ${transaction.status === 'PAID' ? 'text-green-600' : 'text-gray-600'
                                                    }`}>
                                                    ₦{transaction.amount.toFixed(2)}
                                                </div>
                                                <div className="text-xs text-gray-500">
                                                    {transaction.currency}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                {getStatusBadge(transaction.status)}
                                            </TableCell>
                                            <TableCell>
                                                {new Date(transaction.dueDate).toLocaleDateString()}
                                            </TableCell>
                                            <TableCell>
                                                {transaction.paymentDate ? (
                                                    new Date(transaction.paymentDate).toLocaleDateString()
                                                ) : (
                                                    <span className="text-gray-400">-</span>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                {transaction.paymentMethod ? (
                                                    <Badge variant="secondary">
                                                        {transaction.paymentMethod}
                                                    </Badge>
                                                ) : (
                                                    <span className="text-gray-400">-</span>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => handleViewTransaction(transaction)}
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                    </Button>
                                                    {transaction.status === 'PENDING' && (
                                                        <Button
                                                            size="sm"
                                                            onClick={() => {
                                                                // Handle pay action
                                                                console.log('Pay invoice:', transaction.id);
                                                            }}
                                                        >
                                                            Pay Now
                                                        </Button>
                                                    )}
                                                </div>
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