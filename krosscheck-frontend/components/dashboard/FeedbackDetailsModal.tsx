// components/dashboard/FeedbackDetailsModal.tsx
'use client';

import { useState } from 'react';
import {
  X,
  Star,
  Calendar,
  Clock,
  User,
  Mail,
  Globe,
  MessageSquare,
  CheckCircle,
  Edit,
  Save,
} from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { feedbackService, type FeedbackItem } from '@/lib/services/feedback.service';

interface FeedbackDetailsModalProps {
  feedback: FeedbackItem | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: () => void;
}

export default function FeedbackDetailsModal({
  feedback,
  isOpen,
  onClose,
  onUpdate,
}: FeedbackDetailsModalProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [adminNotes, setAdminNotes] = useState(feedback?.adminNotes || '');
  const [status, setStatus] = useState(feedback?.status || 'new');
  const [saving, setSaving] = useState(false);

  if (!isOpen || !feedback) return null;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      await feedbackService.updateFeedback(feedback.id, {
        status,
        adminNotes,
      });
      toast.success('Feedback updated successfully');
      setIsEditing(false);
      onUpdate();
    } catch (error) {
      toast.error('Failed to update feedback');
    } finally {
      setSaving(false);
    }
  };

  const getStatusOptions = () => [
    { value: 'new', label: 'New', color: 'bg-blue-100 text-blue-800' },
    { value: 'reviewed', label: 'Reviewed', color: 'bg-yellow-100 text-yellow-800' },
    { value: 'in_progress', label: 'In Progress', color: 'bg-purple-100 text-purple-800' },
    { value: 'resolved', label: 'Resolved', color: 'bg-green-100 text-green-800' },
    { value: 'closed', label: 'Closed', color: 'bg-gray-100 text-gray-800' },
  ];

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-50 transition-opacity"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 overflow-y-auto">
        <div className="flex min-h-full items-center justify-center p-4">
          <div className="relative w-full max-w-4xl transform overflow-hidden rounded-xl bg-white shadow-2xl transition-all">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  Feedback Details
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  ID: {feedback.id}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {!isEditing ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsEditing(true)}
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    Edit
                  </Button>
                ) : (
                  <Button
                    variant="default"
                    size="sm"
                    onClick={handleSave}
                    disabled={saving}
                  >
                    <Save className="h-4 w-4 mr-2" />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </Button>
                )}
                <button
                  onClick={onClose}
                  className="rounded-lg p-1 hover:bg-slate-100 transition-colors"
                >
                  <X className="h-5 w-5 text-slate-500" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="px-6 py-5">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column - Feedback Content */}
                <div className="lg:col-span-2 space-y-6">
                  {/* Rating and Category */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`h-6 w-6 ${
                              i < feedback.rating
                                ? 'text-yellow-400 fill-yellow-400'
                                : 'text-gray-300'
                            }`}
                          />
                        ))}
                        <span className="ml-2 text-lg font-semibold">
                          {feedback.rating}/5
                        </span>
                      </div>
                      <Badge className={feedbackService.getStatusColor(feedback.status)}>
                        {feedbackService.getStatusLabel(feedback.status)}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="gap-2">
                        {feedbackService.getCategoryIcon(feedback.category)}
                        {feedbackService.getCategoryLabel(feedback.category)}
                      </Badge>
                    </div>
                  </div>

                  {/* Message */}
                  <div>
                    <h4 className="text-sm font-medium text-slate-700 mb-2">
                      Feedback Message
                    </h4>
                    <div className="p-4 bg-slate-50 rounded-lg">
                      <p className="text-slate-900 whitespace-pre-wrap">
                        {feedback.message}
                      </p>
                    </div>
                  </div>

                  {/* Admin Notes */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-sm font-medium text-slate-700">
                        Admin Notes
                      </h4>
                      {isEditing && (
                        <span className="text-xs text-blue-600">Editing</span>
                      )}
                    </div>
                    {isEditing ? (
                      <Textarea
                        value={adminNotes}
                        onChange={(e) => setAdminNotes(e.target.value)}
                        rows={4}
                        className="w-full"
                        placeholder="Add internal notes here..."
                      />
                    ) : (
                      <div className="p-4 bg-slate-50 rounded-lg min-h-[100px]">
                        {feedback.adminNotes ? (
                          <p className="text-slate-900 whitespace-pre-wrap">
                            {feedback.adminNotes}
                          </p>
                        ) : (
                          <p className="text-slate-400 italic">
                            No admin notes yet
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Column - Metadata */}
                <div className="space-y-6">
                  {/* Status Update */}
                  {isEditing && (
                    <div>
                      <h4 className="text-sm font-medium text-slate-700 mb-2">
                        Update Status
                      </h4>
                      <div className="space-y-2">
                        {getStatusOptions().map((option) => (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => setStatus(option.value)}
                            className={`w-full p-3 text-left rounded-lg border transition-colors ${
                              status === option.value
                                ? `${option.color} border-transparent`
                                : 'border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span>{option.label}</span>
                              {status === option.value && (
                                <CheckCircle className="h-4 w-4" />
                              )}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* User Info */}
                  <div className="bg-slate-50 rounded-lg p-4">
                    <h4 className="text-sm font-medium text-slate-700 mb-3">
                      User Information
                    </h4>
                    <div className="space-y-3">
                      {feedback.userEmail && (
                        <div className="flex items-center gap-3">
                          <Mail className="h-4 w-4 text-slate-400" />
                          <div>
                            <div className="text-sm font-medium">Email</div>
                            <div className="text-sm text-slate-600">
                              {feedback.userEmail}
                            </div>
                          </div>
                        </div>
                      )}
                      {feedback.user && (
                        <div className="flex items-center gap-3">
                          <User className="h-4 w-4 text-slate-400" />
                          <div>
                            <div className="text-sm font-medium">User</div>
                            <div className="text-sm text-slate-600">
                              {feedback.user.firstName} {feedback.user.lastName}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Technical Info */}
                  <div className="bg-slate-50 rounded-lg p-4">
                    <h4 className="text-sm font-medium text-slate-700 mb-3">
                      Technical Information
                    </h4>
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <Calendar className="h-4 w-4 text-slate-400" />
                        <div>
                          <div className="text-sm font-medium">Submitted</div>
                          <div className="text-sm text-slate-600">
                            {formatDate(feedback.createdAt)}
                          </div>
                        </div>
                      </div>
                      {feedback.updatedAt !== feedback.createdAt && (
                        <div className="flex items-center gap-3">
                          <Clock className="h-4 w-4 text-slate-400" />
                          <div>
                            <div className="text-sm font-medium">Last Updated</div>
                            <div className="text-sm text-slate-600">
                              {formatDate(feedback.updatedAt)}
                            </div>
                          </div>
                        </div>
                      )}
                      {feedback.appVersion && (
                        <div className="flex items-center gap-3">
                          <Globe className="h-4 w-4 text-slate-400" />
                          <div>
                            <div className="text-sm font-medium">App Version</div>
                            <div className="text-sm text-slate-600">
                              v{feedback.appVersion}
                            </div>
                          </div>
                        </div>
                      )}
                      {feedback.pageUrl && (
                        <div className="flex items-center gap-3">
                          <Globe className="h-4 w-4 text-slate-400" />
                          <div>
                            <div className="text-sm font-medium">Page URL</div>
                            <div className="text-sm text-slate-600 truncate">
                              {feedback.pageUrl}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}