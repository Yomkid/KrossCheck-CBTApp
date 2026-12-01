// app/dashboard/feedback/page.tsx
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Search,
  Filter,
  Download,
  Eye,
  Edit,
  Trash2,
  CheckCircle,
  XCircle,
  Clock,
  Star,
  MessageSquare,
  Bug,
  Zap,
  Lightbulb,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Shield,
} from 'lucide-react';
import { toast } from 'sonner';

import { useAuth } from '@/contexts/AuthContext' // Add this import
import { feedbackService, type FeedbackItem } from '@/lib/services/feedback.service';
import { PageHeader } from '@/components/dashboard/PageHeader';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import FeedbackDetailsModal from '@/components/dashboard/FeedbackDetailsModal';
import FeedbackStats from '@/components/dashboard/FeedbackStats';

const ITEMS_PER_PAGE = 20;

export default function FeedbackAdminPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, role, org: activeOrg, isLoading: authLoading } = useAuth();

  // Check if user has permission to access feedback admin
  const isOrg = !!activeOrg && !role?.isSystem ? true : false;
  const isSystemAdmin = role?.isSystem;
  
  // You might need to check specific permissions if your system uses them
  // Example: const hasFeedbackPermission = role?.permissions?.includes('manage_feedback');
  const hasAccess = isSystemAdmin; // Only system admins can access for now

  const [feedback, setFeedback] = useState<FeedbackItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'createdAt' | 'rating'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [selectedFeedback, setSelectedFeedback] = useState<string[]>([]);
  const [selectedFeedbackDetails, setSelectedFeedbackDetails] = useState<FeedbackItem | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

  const categories = [
    { value: 'all', label: 'All Categories' },
    { value: 'bug', label: 'Bug Reports' },
    { value: 'feature', label: 'Feature Requests' },
    { value: 'improvement', label: 'Improvements' },
    { value: 'general', label: 'General Feedback' },
    { value: 'ui_ux', label: 'UI/UX' },
    { value: 'performance', label: 'Performance' },
  ];

  const statuses = [
    { value: 'all', label: 'All Status' },
    { value: 'new', label: 'New', color: 'bg-blue-100 text-blue-800' },
    { value: 'reviewed', label: 'Reviewed', color: 'bg-yellow-100 text-yellow-800' },
    { value: 'in_progress', label: 'In Progress', color: 'bg-purple-100 text-purple-800' },
    { value: 'resolved', label: 'Resolved', color: 'bg-green-100 text-green-800' },
    { value: 'closed', label: 'Closed', color: 'bg-gray-100 text-gray-800' },
  ];

  const fetchFeedback = useCallback(async () => {
    if (!hasAccess) return;
    
    setLoading(true);
    try {
      const params: any = {
        page: currentPage,
        limit: ITEMS_PER_PAGE,
        sortBy,
        sortOrder,
      };

      if (searchTerm) params.search = searchTerm;
      if (selectedCategory !== 'all') params.category = selectedCategory;
      if (selectedStatus !== 'all') params.status = selectedStatus;

      const response = await feedbackService.getFeedbackList(params);
      setFeedback(response.items);
      setTotalItems(response.pagination.total);
    } catch (error: any) {
      console.error('Failed to fetch feedback:', error);
      
      // Handle specific error cases
      if (error.response?.status === 403) {
        toast.error('Access denied. You do not have permission to view feedback.');
      } else if (error.response?.status === 401) {
        toast.error('Please log in to access this page.');
        const currentPath =
  window.location.pathname + window.location.search

router.push(
  `/login?redirect=${encodeURIComponent(currentPath)}`
);
      } else {
        toast.error('Failed to load feedback');
      }
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchTerm, selectedCategory, selectedStatus, sortBy, sortOrder, hasAccess, router]);

  useEffect(() => {
    // Redirect if no access
    if (!authLoading && !hasAccess) {
      router.push('/dashboard');
      return;
    }
    
    // Only fetch if user has access
    if (hasAccess && !authLoading) {
      fetchFeedback();
    }
  }, [fetchFeedback, hasAccess, authLoading, router]);

  // Show loading state while checking auth
  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Checking permissions...</p>
        </div>
      </div>
    );
  }

  // Show access denied if user doesn't have permission
  if (!hasAccess) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center max-w-md p-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mb-4">
            <Shield className="h-8 w-8 text-red-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h1>
          <p className="text-gray-600 mb-6">
            You do not have sufficient permissions to access the feedback management page.
            Only system administrators can view and manage user feedback.
          </p>
          <Button onClick={() => router.push('/dashboard')}>
            Return to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  const handleSearch = useCallback((value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  }, []);

  const handleStatusUpdate = async (id: string, status: string) => {
    try {
      await feedbackService.updateFeedback(id, { status });
      toast.success('Status updated successfully');
      fetchFeedback();
    } catch (error: any) {
      if (error.response?.status === 403) {
        toast.error('You do not have permission to update feedback');
      } else {
        toast.error('Failed to update status');
      }
    }
  };

  const handleBulkStatusUpdate = async (status: string) => {
    if (selectedFeedback.length === 0) {
      toast.error('Please select feedback items');
      return;
    }

    try {
      await feedbackService.bulkUpdateFeedback(selectedFeedback, status);
      toast.success(`Updated ${selectedFeedback.length} items to ${status}`);
      setSelectedFeedback([]);
      fetchFeedback();
    } catch (error: any) {
      if (error.response?.status === 403) {
        toast.error('You do not have permission to perform bulk updates');
      } else {
        toast.error('Failed to update items');
      }
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this feedback?')) return;

    try {
      await feedbackService.deleteFeedback(id);
      toast.success('Feedback deleted successfully');
      fetchFeedback();
    } catch (error: any) {
      if (error.response?.status === 403) {
        toast.error('You do not have permission to delete feedback');
      } else {
        toast.error('Failed to delete feedback');
      }
    }
  };

  const handleExport = async () => {
    try {
      const params: any = {};
      if (selectedCategory !== 'all') params.category = selectedCategory;
      if (selectedStatus !== 'all') params.status = selectedStatus;

      const blob = await feedbackService.exportFeedback(params);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `feedback-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Feedback exported successfully');
    } catch (error: any) {
      if (error.response?.status === 403) {
        toast.error('You do not have permission to export feedback');
      } else {
        toast.error('Failed to export feedback');
      }
    }
  };

  const handleFeedbackSelect = (id: string) => {
    setSelectedFeedback(prev =>
      prev.includes(id)
        ? prev.filter(itemId => itemId !== id)
        : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedFeedback.length === feedback.length) {
      setSelectedFeedback([]);
    } else {
      setSelectedFeedback(feedback.map(item => item.id));
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'bug': return <Bug className="h-4 w-4 text-red-600" />;
      case 'feature': return <Zap className="h-4 w-4 text-purple-600" />;
      case 'improvement': return <Lightbulb className="h-4 w-4 text-yellow-600" />;
      default: return <MessageSquare className="h-4 w-4 text-blue-600" />;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  const totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);

  return (
    <div className="space-y-6 p-6">
      <PageHeader
        title="Feedback Management"
        description={`Manage user feedback and feature requests • System Admin Access`}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={handleExport}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
            <Button onClick={() => fetchFeedback()} disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        }
      />

      <FeedbackStats />

      <Card>
        <CardContent className="p-6">
          {/* Admin Info Banner */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <div className="flex items-center gap-3">
              <Shield className="h-5 w-5 text-blue-600" />
              <div>
                <h4 className="text-sm font-medium text-blue-900">System Administrator Access</h4>
                <p className="text-sm text-blue-700 mt-1">
                  You are viewing feedback from all users across the platform.
                </p>
              </div>
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search feedback..."
                  value={searchTerm}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-[180px]">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  {statuses.map((status) => (
                    <SelectItem key={status.value} value={status.value}>
                      <div className="flex items-center gap-2">
                        {status.value !== 'all' && status.color && (
                          <div className={`h-2 w-2 rounded-full ${status.color.split(' ')[0]}`} />
                        )}
                        {status.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Bulk Actions */}
          {selectedFeedback.length > 0 && (
            <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg mb-4">
              <div className="text-sm text-blue-800">
                {selectedFeedback.length} item{selectedFeedback.length !== 1 ? 's' : ''} selected
              </div>
              <div className="flex gap-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm">
                      Update Status
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    {statuses.slice(1).map((status) => (
                      <DropdownMenuItem
                        key={status.value}
                        onClick={() => handleBulkStatusUpdate(status.value)}
                      >
                        {status.label}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    if (confirm(`Delete ${selectedFeedback.length} items?`)) {
                      selectedFeedback.forEach(handleDelete);
                    }
                  }}
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  Delete
                </Button>
              </div>
            </div>
          )}

          {/* Feedback Table */}
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <input
                      type="checkbox"
                      checked={feedback.length > 0 && selectedFeedback.length === feedback.length}
                      onChange={handleSelectAll}
                      className="h-4 w-4 rounded border-gray-300"
                    />
                  </TableHead>
                  <TableHead>Feedback</TableHead>
                  <TableHead className="w-24">Rating</TableHead>
                  <TableHead className="w-32">Category</TableHead>
                  <TableHead className="w-32">Status</TableHead>
                  <TableHead className="w-48">Submitted</TableHead>
                  <TableHead className="w-24">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      <div className="flex items-center justify-center">
                        <RefreshCw className="h-6 w-6 animate-spin text-gray-400 mr-2" />
                        Loading feedback...
                      </div>
                    </TableCell>
                  </TableRow>
                ) : feedback.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                      No feedback found. Try adjusting your filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  feedback.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <input
                          type="checkbox"
                          checked={selectedFeedback.includes(item.id)}
                          onChange={() => handleFeedbackSelect(item.id)}
                          className="h-4 w-4 rounded border-gray-300"
                        />
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="font-medium line-clamp-2">
                            {item.message}
                          </div>
                          {item.userEmail && (
                            <div className="text-sm text-gray-500">
                              {item.userEmail}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center">
                          <Star className="h-4 w-4 text-yellow-400 fill-yellow-400 mr-1" />
                          <span className="font-medium">{item.rating}/5</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getCategoryIcon(item.category)}
                          <span className="text-sm">
                            {feedbackService.getCategoryLabel(item.category)}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={feedbackService.getStatusColor(item.status)}>
                          {feedbackService.getStatusLabel(item.status)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-gray-500">
                          {formatDate(item.createdAt)}
                        </div>
                        {item.userEmail && (
                          <div className="text-xs text-gray-400">
                            {item.userEmail}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedFeedbackDetails(item);
                              setIsDetailsModalOpen(true);
                            }}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm">
                                <Edit className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Update Status</DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              {statuses.slice(1).map((status) => (
                                <DropdownMenuItem
                                  key={status.value}
                                  onClick={() => handleStatusUpdate(item.id, status.value)}
                                >
                                  {status.label}
                                </DropdownMenuItem>
                              ))}
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="text-red-600"
                                onClick={() => handleDelete(item.id)}
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete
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
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-6">
              <div className="text-sm text-gray-500">
                Showing {((currentPage - 1) * ITEMS_PER_PAGE) + 1} to {Math.min(currentPage * ITEMS_PER_PAGE, totalItems)} of {totalItems} results
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }

                    return (
                      <Button
                        key={pageNum}
                        variant={currentPage === pageNum ? "default" : "outline"}
                        size="sm"
                        className="w-8 h-8 p-0"
                        onClick={() => setCurrentPage(pageNum)}
                      >
                        {pageNum}
                      </Button>
                    );
                  })}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Feedback Details Modal */}
      <FeedbackDetailsModal
        feedback={selectedFeedbackDetails}
        isOpen={isDetailsModalOpen}
        onClose={() => {
          setIsDetailsModalOpen(false);
          setSelectedFeedbackDetails(null);
        }}
        onUpdate={fetchFeedback}
      />
    </div>
  );
}