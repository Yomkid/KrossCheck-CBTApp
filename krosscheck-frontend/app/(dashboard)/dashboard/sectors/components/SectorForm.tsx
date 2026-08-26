// components/sectors/SectorForm.tsx (updated version)
'use client';

import React, { useState, useEffect } from 'react';
import { CreateSectorDto, UpdateSectorDto, Sector, SectorType } from '@/types/sector';
import { createSector, updateSector } from '@/lib/services/sectors';
import { planService } from '@/lib/services/plan.service';
import { uploadService } from '@/lib/services/uploadService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/system/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Image, Upload, X, Loader2, AlertCircle, Info, Shield, Crown, Zap } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import type { Plan } from '@/types/plans';

interface Props {
  onCreated?: () => void;
  onUpdated?: () => void;
  editingSector?: Sector | null;
  onCancel: () => void;
}

interface SectorFormData {
  name: string;
  code: string;
  description: string;
  type: SectorType;
  isPremium: boolean;
  isRestricted: boolean;
  imageId: string;
  imageUrl: string;
  requiredPlanId?: string; // Optional: Link to a specific plan
}

export const SectorForm: React.FC<Props> = ({
  onCreated,
  onUpdated,
  editingSector,
  onCancel
}) => {
  const [formData, setFormData] = useState<SectorFormData>({
    name: '',
    code: '',
    description: '',
    type: SectorType.GENERAL,
    isPremium: false,
    isRestricted: false,
    imageId: '',
    imageUrl: '',
    requiredPlanId: undefined,
  });

  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [plansLoading, setPlansLoading] = useState(true);
  const [validationError, setValidationError] = useState<string>('');

  const { org: activeOrg } = useAuth();
  const [orgError, setOrgError] = useState<string>('');

  // Fetch plans on mount
  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    setPlansLoading(true);
    try {
      const data = await planService.getAllPlans();
      setPlans(data);
      console.log('📊 Available plans:', data);
    } catch (error) {
      console.error('Failed to fetch plans:', error);
    } finally {
      setPlansLoading(false);
    }
  };

  // Debug: Check what's in activeOrg
  useEffect(() => {
    console.log('Active Org in SectorForm:', activeOrg);
    console.log('Org ID:', activeOrg?.id);
  }, [activeOrg]);

  useEffect(() => {
    if (editingSector) {
      setFormData({
        name: editingSector.name || '',
        code: editingSector.code || '',
        description: editingSector.description || '',
        type: editingSector.type || SectorType.GENERAL,
        isPremium: editingSector.isPremium || false,
        isRestricted: editingSector.isRestricted || false,
        imageId: editingSector.imageId || '',
        imageUrl: editingSector.imageUrl || '',
        requiredPlanId: editingSector.requiredPlanId, // If your sector model has this
      });
      if (editingSector.imageUrl) {
        setImagePreview(editingSector.imageUrl);
      }
    }
  }, [editingSector]);

  const canUploadImages = (): boolean => {
    return !!activeOrg?.id;
  };

  const handleImageUpload = async (file: File) => {
    if (!file) return;

    // Check if organization is available for upload
    if (!canUploadImages()) {
      setOrgError('Cannot upload images without an organization. You can still create the sector without an image.');
      return;
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file (PNG, JPG, JPEG, GIF)');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('Image size should be less than 5MB');
      return;
    }

    setUploadingImage(true);
    setOrgError('');

    try {
      const orgId = activeOrg!.id;
      console.log('Uploading image with orgId:', orgId);

      const uploadResponse = await uploadService.uploadFile(file, orgId);
      console.log('Upload response:', uploadResponse);

      setFormData(prev => ({
        ...prev,
        imageId: uploadResponse.id,
        imageUrl: uploadResponse.file.url
      }));

      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error('Failed to upload image:', error);
      alert(`Failed to upload image: ${error instanceof Error ? error.message : 'Please try again.'}`);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleImageUpload(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleImageUpload(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const removeImage = () => {
    setFormData(prev => ({
      ...prev,
      imageId: '',
      imageUrl: ''
    }));
    setImagePreview('');
    setOrgError('');
  };

  const validateForm = (): boolean => {
    // Clear previous validation error
    setValidationError('');

    // Basic validation
    if (!formData.name.trim() || !formData.code.trim()) {
      setValidationError('Please fill in all required fields');
      return false;
    }

    // Check if premium sector has available plans
    if (formData.isPremium || formData.type === SectorType.PREMIUM) {
      const hasPremiumPlans = plans.some(p =>
        p.code === 'PREMIUM' || p.code === 'PRO' || Number(p.price) > 0
      );

      if (!hasPremiumPlans) {
        setValidationError(
          'Cannot create premium sector because no premium plans exist. ' +
          'Please create a PREMIUM or PRO plan first.'
        );
        return false;
      }

      // Optional: If you want to require selecting a specific plan
      if (!formData.requiredPlanId) {
        // You can either auto-assign or require selection
        const recommendedPlan = planService.getRecommendedPlanForSector(true, plans);
        if (recommendedPlan) {
          setFormData(prev => ({ ...prev, requiredPlanId: recommendedPlan.id }));
        }
      }
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      console.log('📤 Submitting sector data:', formData);

      // Check for premium plan requirements
      if (formData.isPremium || formData.type === SectorType.PREMIUM) {
        const premiumPlansExist = plans.some(p =>
          p.code === 'PREMIUM' || p.code === 'PRO' || Number(p.price) > 0
        );

        if (!premiumPlansExist) {
          throw new Error('Premium sectors require PREMIUM or PRO plans. Please create these plans first.');
        }
      }

      const sectorData: any = {
        name: formData.name,
        code: formData.code,
        description: formData.description,
        type: formData.type,
        isPremium: formData.isPremium || formData.type === SectorType.PREMIUM,
        isRestricted: formData.isRestricted,
        imageId: formData.imageId || undefined,
      };

      // Add requiredPlanId if you have it in your schema
      if (formData.requiredPlanId) {
        sectorData.requiredPlanId = formData.requiredPlanId;
      }

      if (editingSector) {
        console.log('🚀 Update DTO:', sectorData);
        await updateSector(editingSector.id, sectorData);
        onUpdated?.();
      } else {
        console.log('🚀 Create DTO:', sectorData);
        await createSector(sectorData);
        onCreated?.();
      }
    } catch (error) {
      console.error('Failed to save sector:', error);
      setValidationError(error instanceof Error ? error.message : `Error ${editingSector ? 'updating' : 'creating'} sector`);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field: keyof SectorFormData, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    // Clear validation error when user makes changes
    setValidationError('');
  };

  const handleRequiredPlanChange = (value: string) => {
    handleChange('requiredPlanId', value === 'any' ? undefined : value);
  };

  const handleTypeChange = (value: SectorType) => {
    const isPremium = value === SectorType.PREMIUM;

    setFormData(prev => ({
      ...prev,
      type: value,
      isPremium: isPremium,
      // Auto-select a plan if premium
      requiredPlanId: isPremium ? planService.getRecommendedPlanForSector(true, plans)?.id : undefined
    }));

    // Validate premium plan availability
    if (isPremium) {
      const hasPremiumPlans = plans.some(p =>
        p.code === 'PREMIUM' || p.code === 'PRO' || Number(p.price) > 0
      );

      if (!hasPremiumPlans) {
        setValidationError(
          'Warning: No premium plans exist. Users will not be able to subscribe to this sector.'
        );
      }
    }
  };

  const hasOrgAccess = canUploadImages();
  const orgName = activeOrg?.name || 'No organization selected';

  // Get plan icon based on plan code
  const getPlanIcon = (plan: Plan) => {
    if (plan.code === 'PREMIUM') return <Crown className="h-4 w-4 text-yellow-500" />;
    if (plan.code === 'PRO') return <Shield className="h-4 w-4 text-purple-500" />;
    if (plan.code === 'FREE') return <Zap className="h-4 w-4 text-green-500" />;
    return null;
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Plans Info Alert */}
      {plansLoading ? (
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading plans...
        </div>
      ) : (
        <Alert className="bg-blue-50 border-blue-200">
          <Info className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-700">
            <div className="flex flex-col gap-1">
              <span className="font-medium">Available Plans:</span>
              <div className="flex flex-wrap gap-2">
                {plans.map(plan => (
                  <span key={plan.id} className="flex items-center gap-1 text-xs bg-white px-2 py-1 rounded border">
                    {getPlanIcon(plan)}
                    {plan.name} ({plan.code})
                    {Number(plan.price) === 0 ? ' - Free' : ` - ₦${plan.price}`}
                  </span>
                ))}
              </div>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Validation Error Alert */}
      {validationError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{validationError}</AlertDescription>
        </Alert>
      )}

      {/* Organization Info Alert */}
      {!hasOrgAccess && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-medium text-blue-800">
                No Organization Selected
              </p>
              <p className="text-sm text-blue-700 mt-1">
                You can still create a sector, but image upload is disabled.
                To upload images, please select an organization first.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Organization Error Alert */}
      {orgError && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
          <div className="flex items-center gap-2 text-amber-800">
            <AlertCircle className="h-4 w-4" />
            <span className="text-sm font-medium">{orgError}</span>
          </div>
        </div>
      )}

      {/* Image Upload Section */}
      <div className="space-y-3">
        <Label htmlFor="sector-image">
          Sector Image {!hasOrgAccess && '(Unavailable)'}
        </Label>
        <div className="flex items-start gap-6">
          {/* Image Preview */}
          {imagePreview ? (
            <div className="relative">
              <div className="w-24 h-24 rounded-lg border-2 border-gray-200 overflow-hidden bg-gray-50">
                <img
                  src={imagePreview}
                  alt="Sector preview"
                  className="w-full h-full object-cover"
                />
              </div>
              <Button
                type="button"
                variant="destructive"
                size="icon"
                className="absolute -top-2 -right-2 h-6 w-6 rounded-full"
                onClick={removeImage}
                disabled={uploadingImage}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          ) : (
            <div className="w-24 h-24 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center bg-gray-50">
              {uploadingImage ? (
                <Loader2 className="h-8 w-8 text-gray-400 animate-spin" />
              ) : (
                <Image className="h-8 w-8 text-gray-400" />
              )}
            </div>
          )}

          {/* Upload Area */}
          <div className="flex-1">
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${!hasOrgAccess
                ? 'border-gray-300 bg-gray-100 cursor-not-allowed'
                : uploadingImage
                  ? 'border-blue-300 bg-blue-50 cursor-wait'
                  : 'border-gray-300 hover:border-gray-400 cursor-pointer'
                }`}
            >
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
                id="sector-image"
                disabled={uploadingImage || !hasOrgAccess}
              />
              <label
                htmlFor="sector-image"
                className={`block ${!hasOrgAccess ? 'cursor-not-allowed' : 'cursor-pointer'}`}
              >
                {uploadingImage ? (
                  <>
                    <Loader2 className="h-8 w-8 text-blue-500 animate-spin mx-auto mb-2" />
                    <p className="text-sm font-medium text-blue-700">
                      Uploading Image...
                    </p>
                  </>
                ) : !hasOrgAccess ? (
                  <>
                    <Image className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm font-medium text-gray-500">
                      Image Upload Unavailable
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      Select an organization to enable image upload
                    </p>
                  </>
                ) : (
                  <>
                    <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm font-medium text-gray-900">
                      Click to upload or drag and drop
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      PNG, JPG, JPEG, GIF up to 5MB
                    </p>
                  </>
                )}
              </label>
            </div>

            {formData.imageUrl && (
              <p className="text-xs text-green-600 mt-2">
                ✓ Image uploaded successfully
              </p>
            )}

            <p className="text-xs text-gray-500 mt-1">
              {hasOrgAccess ? `Organization: ${orgName}` : 'No organization selected'}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="name">Sector Name *</Label>
          <Input
            id="name"
            type="text"
            placeholder="Enter sector name"
            value={formData.name}
            onChange={(e) => handleChange('name', e.target.value)}
            required
            disabled={loading}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="code">Sector Code *</Label>
          <Input
            id="code"
            type="text"
            placeholder="Enter unique code (e.g., TECH, FIN)"
            value={formData.code}
            onChange={(e) => handleChange('code', e.target.value)}
            required
            disabled={loading}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            placeholder="Enter sector description"
            value={formData.description}
            onChange={(e) => handleChange('description', e.target.value)}
            rows={3}
            disabled={loading}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="type">Sector Type *</Label>
          <Select
            value={formData.type}
            onValueChange={(value) => handleTypeChange(value as SectorType)}
          >
            <SelectTrigger disabled={loading}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={SectorType.GENERAL}>General</SelectItem>
              <SelectItem value={SectorType.ORGANIZATION}>Organization</SelectItem>
              <SelectItem value={SectorType.PREMIUM}>Premium</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-sm text-gray-500">
            {formData.type === SectorType.PREMIUM &&
              "Premium sectors require subscription for access. Users must have PREMIUM or PRO plan."}
            {formData.type === SectorType.ORGANIZATION &&
              "Organization sectors are specific to your organization"}
            {formData.type === SectorType.GENERAL &&
              "General sectors are available to all users"}
          </p>
        </div>

        {/* Optional: Plan Selection for Premium Sectors */}
        {formData.isPremium && plans.length > 0 && (
          <div className="space-y-2">
            <Label htmlFor="requiredPlan">Required Plan (Optional)</Label>
            {/* <Select
              value={formData.requiredPlanId}
              onValueChange={(value) => handleChange('requiredPlanId', value)}
            > */}
            <Select
              value={formData.requiredPlanId ?? 'any'}
              onValueChange={handleRequiredPlanChange}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select required plan (optional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="any">Any Premium Plan</SelectItem>
                {plans.filter(p => p.code === 'PREMIUM' || p.code === 'PRO' || Number(p.price) > 0)
                  .map(plan => (
                    <SelectItem key={plan.id} value={plan.id}>
                      <span className="flex items-center gap-2">
                        {getPlanIcon(plan)}
                        {plan.name} ({plan.code}) - ₦{plan.price}
                      </span>
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-gray-500">
              Specify which plan is required to access this sector. If not specified, any premium plan will work.
            </p>
          </div>
        )}

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="isPremium" className="flex flex-col space-y-1">
              <span>Premium Access</span>
              <span className="text-sm text-gray-500">Requires subscription for access</span>
            </Label>
            <Switch
              id="isPremium"
              checked={formData.isPremium || formData.type === SectorType.PREMIUM}
              onCheckedChange={(checked) => handleChange('isPremium', checked)}
              disabled={formData.type === SectorType.PREMIUM || loading}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="isRestricted" className="flex flex-col space-y-1">
              <span>Restricted Access</span>
              <span className="text-sm text-gray-500">Limited access to specific users</span>
            </Label>
            <Switch
              id="isRestricted"
              checked={formData.isRestricted}
              onCheckedChange={(checked) => handleChange('isRestricted', checked)}
              disabled={loading}
            />
          </div>
        </div>
      </div>

      <div className="flex gap-3 pt-4">
        <Button
          type="submit"
          disabled={loading || uploadingImage}
          className="flex-1 bg-blue-600 hover:bg-blue-700"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              {editingSector ? 'Updating...' : 'Creating...'}
            </>
          ) : editingSector ? 'Update Sector' : 'Create Sector'}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={loading || uploadingImage}
        >
          Cancel
        </Button>
      </div>

      {/* Premium Plan Warning */}
      {(formData.isPremium || formData.type === SectorType.PREMIUM) && (
        <Alert className="bg-yellow-50 border-yellow-200">
          <AlertCircle className="h-4 w-4 text-yellow-600" />
          <AlertDescription className="text-yellow-700">
            <strong>Note:</strong> This is a premium sector. Users will need an active{' '}
            <strong>PREMIUM or PRO</strong> subscription to access it.
            Make sure these plans exist in your system.
          </AlertDescription>
        </Alert>
      )}
    </form>
  );
};