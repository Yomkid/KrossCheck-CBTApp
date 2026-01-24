// src/app/(dashboard)/service-products/new/page.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { serviceProductsService } from '@/lib/services/service-products.service';
import { AggregatorType } from '@/lib/services/service-products.service';
import { ArrowLeft, Save, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export default function CreateProductPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);

    const [formData, setFormData] = useState({
        code: '',
        name: '',
        description: '',
        activeAggregator: AggregatorType.VTPASS,
    });

    const [errors, setErrors] = useState<Record<string, string>>({});

    const validateForm = () => {
        const newErrors: Record<string, string> = {};

        // Validate product code
        const codeValidation = serviceProductsService.validateProductCode(formData.code);
        if (!codeValidation.isValid) {
            newErrors.code = codeValidation.message!;
        }

        // Validate name
        if (!formData.name.trim()) {
            newErrors.name = 'Product name is required';
        } else if (formData.name.length < 2) {
            newErrors.name = 'Product name must be at least 2 characters';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        setLoading(true);

        try {
            await serviceProductsService.createProduct({
                ...formData,
                code: formData.code.toUpperCase(),
            });

            toast.success('Product created successfully!');
            router.push('/dashboard/service-products');
        } catch (error: any) {
            console.error('Failed to create product:', error);

            // Handle backend validation errors
            if (error.response?.data?.message) {
                toast.error(error.response.data.message);
            } else if (error.response?.data?.errors) {
                const backendErrors = error.response.data.errors;
                setErrors(prev => ({
                    ...prev,
                    ...backendErrors,
                }));
            } else {
                toast.error('Failed to create product');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container mx-auto p-4 md:p-6">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                    <Button
                        variant="ghost"
                        onClick={() => router.push('/dashboard/service-products')}
                        className="flex items-center gap-2"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Create New Product</h1>
                        <p className="text-muted-foreground mt-2">
                            Add a new service product to your catalog
                        </p>
                    </div>
                </div>
            </div>

            <div className="max-w-2xl mx-auto">
                <Card>
                    <CardHeader>
                        <CardTitle>Product Information</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-6">
                            {/* Product Code */}
                            <div className="space-y-2">
                                <Label htmlFor="code">
                                    Product Code <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    id="code"
                                    placeholder="e.g., JAMB-UTME, WAEC-RESULT"
                                    value={formData.code}
                                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                                    className={errors.code ? 'border-red-500' : ''}
                                    disabled={loading}
                                />
                                {errors.code && (
                                    <p className="text-sm text-red-500">{errors.code}</p>
                                )}
                                <p className="text-sm text-gray-500">
                                    Unique identifier (2-20 characters). Use uppercase letters, numbers, hyphens.
                                </p>
                            </div>

                            {/* Product Name */}
                            <div className="space-y-2">
                                <Label htmlFor="name">
                                    Product Name <span className="text-red-500">*</span>
                                </Label>
                                <Input
                                    id="name"
                                    placeholder="e.g., JAMB UTME Registration"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    className={errors.name ? 'border-red-500' : ''}
                                    disabled={loading}
                                />
                                {errors.name && (
                                    <p className="text-sm text-red-500">{errors.name}</p>
                                )}
                            </div>

                            {/* Description */}
                            <div className="space-y-2">
                                <Label htmlFor="description">Description (Optional)</Label>
                                <Textarea
                                    id="description"
                                    placeholder="Describe what this service does, any special requirements, etc."
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    rows={4}
                                    disabled={loading}
                                />
                                <p className="text-sm text-gray-500">
                                    This will be shown to users when they view the service.
                                </p>
                            </div>

                            {/* Aggregator */}
                            <Select
                                value={formData.activeAggregator}
                                onValueChange={(value) =>
                                    setFormData({ ...formData, activeAggregator: value as AggregatorType })
                                }
                            >
                                <SelectTrigger disabled={loading}>  {/* ✅ Correct: disabled prop on SelectTrigger */}
                                    <SelectValue placeholder="Select aggregator" />
                                </SelectTrigger>
                                <SelectContent>
                                    {serviceProductsService.getAggregatorOptions().map((option) => (
                                        <SelectItem key={option.value} value={option.value}>
                                            {option.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

                            {/* Commission Info */}
                            <div className="p-4 bg-blue-50 rounded-lg">
                                <h4 className="font-medium text-blue-800 mb-2">About Commissions</h4>
                                <p className="text-sm text-blue-700">
                                    Commission settings can be configured after creating the product.
                                    You can set default commissions for all variations or configure them individually.
                                </p>
                            </div>

                            {/* Actions */}
                            <div className="flex gap-3 pt-6 border-t">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => router.push('/dashboard/service-products')}
                                    className="flex-1"
                                    disabled={loading}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="submit"
                                    className="flex-1"
                                    disabled={loading}
                                >
                                    {loading ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            Creating...
                                        </>
                                    ) : (
                                        <>
                                            <Save className="mr-2 h-4 w-4" />
                                            Create Product
                                        </>
                                    )}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>

                {/* Quick Tips */}
                <Card className="mt-6">
                    <CardHeader>
                        <CardTitle className="text-sm font-medium">Tips for Success</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ul className="space-y-2 text-sm text-gray-600">
                            <li className="flex items-start gap-2">
                                <div className="h-2 w-2 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></div>
                                <span>Use descriptive names that users will understand</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <div className="h-2 w-2 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></div>
                                <span>Product codes should be unique and memorable</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <div className="h-2 w-2 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></div>
                                <span>Add variations (pricing options) after creating the product</span>
                            </li>
                            <li className="flex items-start gap-2">
                                <div className="h-2 w-2 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></div>
                                <span>You can sync prices from the aggregator after creation</span>
                            </li>
                        </ul>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}