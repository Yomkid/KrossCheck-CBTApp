// app/(dashboard)/agent/settings/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAgent } from '@/hooks/use-agent';
import { agentService, UpdateAgentDto } from '@/lib/services/agent.service';

export default function AgentSettings() {
  const router = useRouter();
  const { agentProfile: profile, isApproved, isLoading: profileLoading, refetch } = useAgent();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  
  const [formData, setFormData] = useState<UpdateAgentDto>({
    type: 'INDIVIDUAL',
    businessName: '',
    businessAddress: '',
    bankName: '',
    accountNumber: '',
    accountName: '',
  });

  useEffect(() => {
    if (!profileLoading && !profile) {
      router.push('/dashboard/agent');
    }
  }, [profile, profileLoading, router]);

  useEffect(() => {
    if (profile) {
      setFormData({
        type: profile.type,
        businessName: profile.businessName || '',
        businessAddress: profile.businessAddress || '',
        bankName: profile.bankName || '',
        accountNumber: profile.accountNumber || '',
        accountName: profile.accountName || '',
      });
    }
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    setSuccess(false);

    try {
      // Clean up data based on type
      const submitData: UpdateAgentDto = {
        type: formData.type,
        bankName: formData.bankName,
        accountNumber: formData.accountNumber,
        accountName: formData.accountName,
        businessName: formData.type === 'BUSINESS' ? formData.businessName : undefined,
        businessAddress: formData.type === 'BUSINESS' ? formData.businessAddress : undefined,
      };

      await agentService.updateProfile(submitData);
      setSuccess(true);
      refetch();
      
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      console.error('Update failed:', err);
      setError(err.response?.data?.message || 'Failed to update profile. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  if (profileLoading || !profile) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Agent Settings</h1>
          <p className="text-gray-600">Update your agent profile information</p>
        </div>

        {/* Status Alert */}
        {profile.status !== 'APPROVED' && (
          <div className={`mb-6 px-4 py-3 rounded-lg ${
            profile.status === 'PENDING' 
              ? 'bg-yellow-50 border border-yellow-200 text-yellow-700'
              : 'bg-red-50 border border-red-200 text-red-700'
          }`}>
            <p className="font-medium">
              {profile.status === 'PENDING' 
                ? '⏳ Your application is pending approval'
                : profile.status === 'REJECTED'
                ? '❌ Your application was rejected'
                : profile.status === 'SUSPENDED'
                ? '🚫 Your agent account is suspended'
                : `Status: ${profile.status}`
              }
            </p>
            {profile.rejectionReason && (
              <p className="text-sm mt-1">Reason: {profile.rejectionReason}</p>
            )}
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-6">
            ✅ Profile updated successfully!
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-lg p-8">
          {/* Agent Type */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Agent Type
            </label>
            <select
              name="type"
              value={formData.type}
              onChange={handleChange}
              disabled={profile.status === 'APPROVED'}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100"
            >
              <option value="INDIVIDUAL">Individual</option>
              <option value="BUSINESS">Business</option>
            </select>
            {profile.status === 'APPROVED' && (
              <p className="text-xs text-gray-500 mt-1">Contact support to change agent type</p>
            )}
          </div>

          {/* Business Details */}
          {formData.type === 'BUSINESS' && (
            <>
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Business Name *
                </label>
                <input
                  type="text"
                  name="businessName"
                  value={formData.businessName}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Business Address *
                </label>
                <textarea
                  name="businessAddress"
                  value={formData.businessAddress}
                  onChange={handleChange}
                  required
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </>
          )}

          {/* Bank Information */}
          <div className="border-t pt-6 mb-6">
            <h3 className="text-lg font-semibold mb-4">Bank Information</h3>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Bank Name *
              </label>
              <input
                type="text"
                name="bankName"
                value={formData.bankName}
                onChange={handleChange}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Account Number *
                </label>
                <input
                  type="text"
                  name="accountNumber"
                  value={formData.accountNumber}
                  onChange={handleChange}
                  required
                  maxLength={10}
                  pattern="\d{10}"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Account Name *
                </label>
                <input
                  type="text"
                  name="accountName"
                  value={formData.accountName}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>

          {/* Read-only Information */}
          <div className="border-t pt-6 mb-6">
            <h3 className="text-lg font-semibold mb-4">Verification Information</h3>
            <p className="text-sm text-gray-600 mb-4">
              These details cannot be changed. Contact support if you need to update them.
            </p>

            <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg">
              <div>
                <p className="text-sm text-gray-600">BVN</p>
                <p className="font-medium font-mono">{profile.bvn}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">ID Type</p>
                <p className="font-medium">{profile.idType}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">ID Number</p>
                <p className="font-medium font-mono">{profile.idNumber}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Commission Rate</p>
                <p className="font-medium">{profile.customCommissionRate || 33}%</p>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => router.push('/dashboard/agent')}
              className="flex-1 px-6 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>

        {/* Danger Zone */}
        {profile.status === 'PENDING' && (
          <div className="mt-8 bg-red-50 border border-red-200 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-red-800 mb-2">Cancel Application</h3>
            <p className="text-sm text-red-700 mb-4">
              You can cancel your pending application if you no longer wish to become an agent.
            </p>
            <button
              onClick={async () => {
                if (confirm('Are you sure you want to cancel your agent application?')) {
                  try {
                    await agentService.cancelApplication();
                    router.push('/dashboard/agent');
                  } catch (err: any) {
                    alert(err.response?.data?.message || 'Failed to cancel application');
                  }
                }
              }}
              className="bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700 transition"
            >
              Cancel Application
            </button>
          </div>
        )}
      </div>
    </div>
  );
}