// src/components/service-products/ProductForm.tsx
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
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
import { Switch } from '@/components/system/switch';
import { serviceProductsService } from '@/lib/services/service-products.service';
import { ServiceProduct, AggregatorType } from '@/lib/services/service-products.service';
import { Loader2, Save, X } from 'lucide-react';
import { toast } from 'sonner';

interface ProductFormProps {
    product?: ServiceProduct | null;
    onSuccess: () => void;
    onCancel: () => void;
}

export function ProductForm({ product, onSuccess, onCancel }: ProductFormProps) {
    const isEditing = !!product;
    const [loading, setLoading] = useState(false);

    const [formData, setFormData] = useState({
        code: '',
        name: '',
        description: '',
        activeAggregator: AggregatorType.VTPASS,
        isActive: true,
    });

    const [errors, setErrors] = useState<Record<string, string>>({});

    useEffect(() => {
        if (product) {
            setFormData({
                code: product.code,
                name: product.name,
                description: product.description || '',
                activeAggregator: product.activeAggregator,
                isActive: product.isActive,
            });
        }
    }, [product]);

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
            if (isEditing && product) {
                await serviceProductsService.updateProduct(product.id, {
                    ...formData,
                    code: formData.code.toUpperCase(),
                });
                toast.success('Product updated successfully!');
            } else {
                await serviceProductsService.createProduct({
                    ...formData,
                    code: formData.code.toUpperCase(),
                });
                toast.success('Product created successfully!');
            }

            onSuccess();
        } catch (error: any) {
            console.error('Failed to save product:', error);

            if (error.response?.data?.message) {
                toast.error(error.response.data.message);
            } else if (error.response?.data?.errors) {
                const backendErrors = error.response.data.errors;
                setErrors(prev => ({
                    ...prev,
                    ...backendErrors,
                }));
            } else {
                toast.error(`Failed to ${isEditing ? 'update' : 'create'} product`);
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Product Code */}
                <div className="space-y-2">
                    <Label htmlFor="code">
                        Product Code <span className="text-red-500">*</span>
                    </Label>
                    <Input
                        id="code"
                        placeholder="e.g., JAMB-UTME"
                        value={formData.code}
                        onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                        className={errors.code ? 'border-red-500' : ''}
                        disabled={loading || isEditing}
                    />
                    {errors.code && (
                        <p className="text-sm text-red-500">{errors.code}</p>
                    )}
                    <p className="text-sm text-gray-500">
                        Unique identifier (2-20 characters)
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
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Aggregator */}
                <div className="space-y-2">
                    <Label htmlFor="aggregator">
                        Primary Aggregator <span className="text-red-500">*</span>
                    </Label>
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
                </div>

                {/* Active Status */}
                {isEditing && (
                    <div className="space-y-2">
                        <Label htmlFor="isActive">Status</Label>
                        <div className="flex items-center gap-3">
                            <Switch
                                id="isActive"
                                checked={formData.isActive}
                                onCheckedChange={(checked) =>
                                    setFormData({ ...formData, isActive: checked })
                                }
                                disabled={loading}
                            />
                            <span className="text-sm">
                                {formData.isActive ? 'Active' : 'Inactive'}
                            </span>
                        </div>
                        <p className="text-sm text-gray-500">
                            {formData.isActive
                                ? 'Product is available to users'
                                : 'Product is hidden from users'}
                        </p>
                    </div>
                )}
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-6 border-t">
                <Button
                    type="button"
                    variant="outline"
                    onClick={onCancel}
                    className="flex-1"
                    disabled={loading}
                >
                    <X className="h-4 w-4 mr-2" />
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
                            Saving...
                        </>
                    ) : (
                        <>
                            <Save className="mr-2 h-4 w-4" />
                            {isEditing ? 'Update Product' : 'Create Product'}
                        </>
                    )}
                </Button>
            </div>
        </form>
    );
}