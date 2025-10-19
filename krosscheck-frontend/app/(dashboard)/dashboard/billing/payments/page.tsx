// src/app/dashboard/billing/payments/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, CreditCard, CheckCircle2, XCircle, Clock, ExternalLink } from 'lucide-react';
import { billingService, Payment } from '@/lib/services/billing.service';

export default function PaymentsPage() {
  const { user, org: activeOrg } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [payments, setPayments] = useState<Payment[]>([]);

  useEffect(() => {
    loadPayments();
  }, [activeOrg?.id]);

  const loadPayments = async () => {
    try {
      setLoading(true);
      setError('');
      
      const paymentsData = await billingService.getPaymentHistory();
      setPayments(paymentsData);
      
    } catch (err: any) {
      console.error('Error loading payments:', err);
      setError(err.response?.data?.message || 'Failed to load payment history');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      PENDING: { variant: 'secondary' as const, icon: Clock, label: 'Pending' },
      COMPLETED: { variant: 'default' as const, icon: CheckCircle2, label: 'Completed' },
      FAILED: { variant: 'destructive' as const, icon: XCircle, label: 'Failed' },
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.PENDING;
    const Icon = config.icon;
    
    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const getMethodBadge = (method: string) => {
    const methodConfig = {
      PAYSTACK: { label: 'Paystack', variant: 'default' as const },
      CREDIT_CARD: { label: 'Credit Card', variant: 'secondary' as const },
      BANK_TRANSFER: { label: 'Bank Transfer', variant: 'outline' as const },
    };
    
    const config = methodConfig[method as keyof typeof methodConfig] || { label: method, variant: 'secondary' as const };
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const handleViewOnPaystack = (reference: string) => {
    // Paystack transaction URL (this might vary based on your Paystack configuration)
    const paystackUrl = `https://dashboard.paystack.com/#/transactions/${reference}`;
    window.open(paystackUrl, '_blank');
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
          <h1 className="text-3xl font-bold text-gray-900">Payment History</h1>
          <p className="text-gray-600">
            View your payment transactions and receipts
          </p>
        </div>
        
        <Button asChild variant="outline">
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

      {/* Payment Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Payments</CardTitle>
            <CreditCard className="h-4 w-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{payments.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {payments.filter(p => p.status === 'COMPLETED').length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <Clock className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {payments.filter(p => p.status === 'PENDING').length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Paid</CardTitle>
            <CreditCard className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              ₦{(payments
                .filter(p => p.status === 'COMPLETED')
                .reduce((sum, payment) => sum + Number(payment.amount), 0) / 100)
                .toLocaleString()}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Payments Table */}
      <Card>
        <CardHeader>
          <CardTitle>Payment Transactions</CardTitle>
          <CardDescription>
            {payments.length} payment(s) found
          </CardDescription>
        </CardHeader>
        <CardContent>
          {payments.length === 0 ? (
            <div className="text-center py-12">
              <CreditCard className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No payments found
              </h3>
              <p className="text-gray-500">
                You haven't made any payments yet.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reference</TableHead>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell className="font-mono text-sm">
                      {payment.reference}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">
                          {payment.reference ? `Invoice INV-${payment.reference.slice(-8).toUpperCase()}` : 'Unknown Plan'}
                        </span>
                        <span className="text-xs text-gray-500">
                          INV-{payment.reference?.slice(-8)?.toUpperCase()}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="font-semibold">
                        ₦{(Number(payment.amount) / 100).toLocaleString()}
                      </span>
                    </TableCell>
                    <TableCell>
                      {getMethodBadge(payment.method)}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span>{new Date(payment.processedAt).toLocaleDateString()}</span>
                        <span className="text-xs text-gray-500">
                          {new Date(payment.processedAt).toLocaleTimeString()}
                        </span>
                        {payment.paidAt && (
                          <span className="text-xs text-green-600">
                            Paid: {new Date(payment.paidAt).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(payment.status)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleViewOnPaystack(payment.reference)}
                          disabled={payment.method !== 'PAYSTACK'}
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                        {payment.invoiceId && (
                          <Button asChild variant="outline" size="sm">
                            <a href={`/dashboard/billing/invoices`}>
                              View Invoice
                            </a>
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Payment Information */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Payment Methods
            </CardTitle>
            <CardDescription>
              Your current payment methods
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="p-4 border rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Paystack</p>
                    <p className="text-sm text-gray-500">
                      Secure online payments
                    </p>
                  </div>
                  <Badge variant="default">Primary</Badge>
                </div>
              </div>
              
              <Button className="w-full" variant="outline">
                Add Payment Method
              </Button>
              
              <p className="text-xs text-gray-500 text-center">
                Currently, we only support Paystack for payments. More payment methods coming soon.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment Security</CardTitle>
            <CardDescription>
              Your payments are secure and encrypted
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              <div>
                <p className="font-medium text-green-800">PCI DSS Compliant</p>
                <p className="text-sm text-green-700">
                  We adhere to the highest security standards
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
              <CheckCircle2 className="h-5 w-5 text-blue-600" />
              <div>
                <p className="font-medium text-blue-800">256-bit Encryption</p>
                <p className="text-sm text-blue-700">
                  All transactions are encrypted end-to-end
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3 p-3 bg-purple-50 rounded-lg">
              <CheckCircle2 className="h-5 w-5 text-purple-600" />
              <div>
                <p className="font-medium text-purple-800">Paystack Verified</p>
                <p className="text-sm text-purple-700">
                  Partnered with Paystack for secure payments
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}