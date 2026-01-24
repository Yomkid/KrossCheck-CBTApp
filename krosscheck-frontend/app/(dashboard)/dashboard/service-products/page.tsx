// src/app/(dashboard)/service-products/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { serviceProductsService } from '@/lib/services/service-products.service';
import { ServiceProduct, AggregatorType } from '@/lib/services/service-products.service';
import {
    PlusCircle,
    Search,
    Filter,
    RefreshCw,
    BarChart3,
    MoreVertical,
    Eye,
    Edit,
    ToggleLeft,
    ToggleRight,
} from 'lucide-react';
import { toast } from 'sonner';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export default function ServiceProductsPage() {
    const router = useRouter();
    const [products, setProducts] = useState<ServiceProduct[]>([]);
    const [filteredProducts, setFilteredProducts] = useState<ServiceProduct[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    // Filters
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [aggregatorFilter, setAggregatorFilter] = useState<string>('all');

    const fetchProducts = async () => {
        try {
            setLoading(true);
            const data = await serviceProductsService.getAllProducts();
            setProducts(data);
            setFilteredProducts(data);
        } catch (error) {
            console.error('Failed to fetch products:', error);
            toast.error('Failed to load products');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchProducts();
    }, []);

    useEffect(() => {
        let filtered = products;

        // Apply search filter
        if (search) {
            filtered = filtered.filter(product =>
                product.name.toLowerCase().includes(search.toLowerCase()) ||
                product.code.toLowerCase().includes(search.toLowerCase()) ||
                product.description?.toLowerCase().includes(search.toLowerCase())
            );
        }

        // Apply status filter
        if (statusFilter !== 'all') {
            filtered = filtered.filter(product =>
                statusFilter === 'active' ? product.isActive : !product.isActive
            );
        }

        // Apply aggregator filter
        if (aggregatorFilter !== 'all') {
            filtered = filtered.filter(product =>
                product.activeAggregator === aggregatorFilter
            );
        }

        setFilteredProducts(filtered);
    }, [search, statusFilter, aggregatorFilter, products]);

    const handleToggleProduct = async (productId: string, isActive: boolean) => {
        try {
            await serviceProductsService.toggleProduct(productId, !isActive);
            toast.success(`Product ${!isActive ? 'activated' : 'deactivated'}`);
            fetchProducts();
        } catch (error) {
            toast.error('Failed to update product status');
        }
    };

    const handleSyncPrices = async (productCode: string) => {
        try {
            await serviceProductsService.syncAggregatorPrices(productCode);
            toast.success('Prices synced successfully');
            fetchProducts();
        } catch (error) {
            toast.error('Failed to sync prices');
        }
    };

    const getStatusBadge = (product: ServiceProduct) => {
        const status = serviceProductsService.getProductStatusInfo(product);
        return (
            <Badge variant={status.color as any}>
                {status.label}
            </Badge>
        );
    };

    if (loading) {
        return (
            <div className="container mx-auto p-6">
                <div className="animate-pulse space-y-4">
                    <div className="h-8 bg-gray-200 rounded w-1/4"></div>
                    <div className="h-12 bg-gray-200 rounded"></div>
                    <div className="h-64 bg-gray-200 rounded"></div>
                </div>
            </div>
        );
    }

    return (
        <div className="container mx-auto p-4 md:p-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Service Products</h1>
                    <p className="text-muted-foreground mt-2">
                        Manage your service products, variations, and pricing
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <Button
                        variant="outline"
                        onClick={() => {
                            setRefreshing(true);
                            fetchProducts();
                        }}
                        disabled={refreshing}
                    >
                        <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
                        Refresh
                    </Button>

                    <Button onClick={() => router.push('/dashboard/service-products/new')}>
                        <PlusCircle className="h-4 w-4 mr-2" />
                        New Product
                    </Button>
                </div>
            </div>

            {/* Filters */}
            <Card className="mb-6">
                <CardContent className="pt-6">
                    <div className="flex flex-col md:flex-row gap-4">
                        {/* Search */}
                        <div className="flex-1 relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <Input
                                placeholder="Search products by name, code, or description..."
                                className="pl-10"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>

                        {/* Status Filter */}
                        <Select value={statusFilter} onValueChange={setStatusFilter}>
                            <SelectTrigger className="w-full md:w-[180px]">
                                <Filter className="h-4 w-4 mr-2" />
                                <SelectValue placeholder="Status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Status</SelectItem>
                                <SelectItem value="active">Active</SelectItem>
                                <SelectItem value="inactive">Inactive</SelectItem>
                            </SelectContent>
                        </Select>

                        {/* Aggregator Filter */}
                        <Select value={aggregatorFilter} onValueChange={setAggregatorFilter}>
                            <SelectTrigger className="w-full md:w-[180px]">
                                <SelectValue placeholder="Aggregator" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Aggregators</SelectItem>
                                {serviceProductsService.getAggregatorOptions().map(option => (
                                    <SelectItem key={option.value} value={option.value}>
                                        {option.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </CardContent>
            </Card>

            {/* Products Table */}
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle>Products ({filteredProducts.length})</CardTitle>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => router.push('/dashboard/service-products/analytics')}
                        >
                            <BarChart3 className="h-4 w-4 mr-2" />
                            Analytics
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Product</TableHead>
                                <TableHead>Code</TableHead>
                                <TableHead>Aggregator</TableHead>
                                <TableHead>Variations</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Last Updated</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredProducts.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center py-8">
                                        <div className="text-center">
                                            <div className="mx-auto h-12 w-12 text-gray-300 mb-4">
                                                <Filter className="h-full w-full" />
                                            </div>
                                            <h3 className="text-lg font-medium mb-2">No products found</h3>
                                            <p className="text-muted-foreground mb-4">
                                                {search ? 'Try a different search term' : 'Get started by creating your first product'}
                                            </p>
                                            {!search && (
                                                <Button onClick={() => router.push('/dashboard/service-products/new')}>
                                                    Create Product
                                                </Button>
                                            )}
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredProducts.map((product) => (
                                    <TableRow key={product.id} className="hover:bg-gray-50">
                                        <TableCell>
                                            <div>
                                                <div className="font-medium">{product.name}</div>
                                                {product.description && (
                                                    <div className="text-sm text-gray-500 truncate max-w-xs">
                                                        {product.description}
                                                    </div>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <code className="px-2 py-1 bg-gray-100 rounded text-sm">
                                                {product.code}
                                            </code>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="outline">
                                                {product.activeAggregator}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm">
                                                    {product.variations?.filter(v => v.isActive).length || 0} active
                                                </span>
                                                <span className="text-gray-300">•</span>
                                                <span className="text-sm text-gray-500">
                                                    {product.variations?.length || 0} total
                                                </span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            {getStatusBadge(product)}
                                        </TableCell>
                                        <TableCell>
                                            <div className="text-sm text-gray-500">
                                                {new Date(product.updatedAt).toLocaleDateString()}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => handleSyncPrices(product.code)}
                                                    title="Sync prices from aggregator"
                                                >
                                                    <RefreshCw className="h-4 w-4" />
                                                </Button>

                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => handleToggleProduct(product.id, product.isActive)}
                                                    title={product.isActive ? 'Deactivate' : 'Activate'}
                                                >
                                                    {product.isActive ? (
                                                        <ToggleRight className="h-4 w-4 text-green-600" />
                                                    ) : (
                                                        <ToggleLeft className="h-4 w-4 text-gray-400" />
                                                    )}
                                                </Button>

                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="sm">
                                                            <MoreVertical className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuItem
                                                            onClick={() => router.push(`/dashboard/service-products/${product.id}`)}
                                                        >
                                                            <Eye className="h-4 w-4 mr-2" />
                                                            View Details
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem
                                                            onClick={() => router.push(`/dashboard/service-products/${product.id}/variations`)}
                                                        >
                                                            <Edit className="h-4 w-4 mr-2" />
                                                            Manage Variations
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem
                                                            onClick={() => router.push(`/dashboard/service-products/${product.id}?edit=true`)}
                                                        >
                                                            <Edit className="h-4 w-4 mr-2" />
                                                            Edit Product
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}