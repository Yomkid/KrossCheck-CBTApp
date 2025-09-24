// app/dashboard/orgs/[orgId]/exams/[examId]/results/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { resultsService, type ExamResult, type ResultsSummary } from '@/lib/services/results.service';
import { examsService } from '@/lib/services/exams.service';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Search,
  Download,
  BarChart3,
  Filter,
  RefreshCw,
  Eye,
  TrendingUp,
  Users,
  CheckCircle,
  XCircle,
  Calendar,
  Loader2
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';

export default function ExamResultsPage() {
  const params = useParams();
  //   const orgId = params.orgId as string;
  const examId = params.examId as string;
  const { org: activeOrg } = useAuth();
  const { toast } = useToast();

  const [results, setResults] = useState<ExamResult[]>([]);
  const [summary, setSummary] = useState<ResultsSummary | null>(null);
  const [exam, setExam] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [selectedResult, setSelectedResult] = useState<ExamResult | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  // ✅ Check if activeOrg is available FIRST
  if (!activeOrg?.id) {
    throw new Error('Organization not selected');
  }
  useEffect(() => {
    if (activeOrg?.id) {
      loadData();
    }
  }, [activeOrg?.id, examId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [resultsData, examData, summaryData] = await Promise.all([
        resultsService.getExamResults(activeOrg?.id, examId),
        examsService.getOne(activeOrg?.id, examId),
        resultsService.getResultsSummary(activeOrg?.id, examId).catch(() => null) // Optional endpoint
      ]);

      setResults(resultsData);
      setExam(examData);
      setSummary(summaryData);
    } catch (error: any) {
      console.error('Error loading data:', error);
      toast({
        title: "Error loading results",
        description: error.response?.data?.message || 'Failed to load exam results',
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (format: 'csv' | 'pdf') => {
    try {
      setExporting(true);
      const blob = await resultsService.exportResults(activeOrg?.id, examId, format);

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `exam-results-${exam?.title || 'results'}.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: "Export successful",
        description: `Results exported as ${format.toUpperCase()}`,
        className: "bg-green-50 text-green-800 border-green-200"
      });
    } catch (error: any) {
      console.error('Error exporting:', error);
      toast({
        title: "Export failed",
        description: error.response?.data?.message || 'Failed to export results',
        variant: "destructive"
      });
    } finally {
      setExporting(false);
    }
  };

  const viewResultDetails = async (result: ExamResult) => {
    try {
      const detailedResult = await resultsService.getResult(activeOrg?.id, examId, result.id);
      setSelectedResult(detailedResult);
      setDetailDialogOpen(true);
    } catch (error: any) {
      console.error('Error loading result details:', error);
      toast({
        title: "Error loading details",
        description: error.response?.data?.message || 'Failed to load result details',
        variant: "destructive"
      });
    }
  };

  const filteredResults = results.filter(result =>
    result.attempt?.user?.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    result.attempt?.user?.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    result.attempt?.user?.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-48" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-10 w-32" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-6 w-16" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-4 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-64" />
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold text-gray-900">Exam Results</h1>
          <p className="text-gray-600">
            Results for: <span className="font-semibold">{exam?.title || 'Unknown Exam'}</span>
          </p>
          {exam?.passingScore && (
            <p className="text-sm text-gray-500">
              Passing score: {exam.passingScore}%
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" disabled={exporting}>
                <Download className="h-4 w-4 mr-2" />
                Export
                {exporting && <Loader2 className="h-4 w-4 ml-2 animate-spin" />}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleExport('csv')}>
                Export as CSV
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleExport('pdf')}>
                Export as PDF
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button variant="outline" onClick={loadData}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="bg-blue-50 border-blue-200">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-blue-800 flex items-center">
                <Users className="h-4 w-4 mr-2" />
                Total Attempts
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-900">{summary.total}</div>
              <p className="text-xs text-blue-700 mt-1">Exam attempts</p>
            </CardContent>
          </Card>

          <Card className="bg-green-50 border-green-200">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-green-800 flex items-center">
                <CheckCircle className="h-4 w-4 mr-2" />
                Passed
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-900">{summary.passed}</div>
              <p className="text-xs text-green-700 mt-1">
                {summary.total > 0 ? Math.round((summary.passed / summary.total) * 100) : 0}% pass rate
              </p>
            </CardContent>
          </Card>

          <Card className="bg-red-50 border-red-200">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-red-800 flex items-center">
                <XCircle className="h-4 w-4 mr-2" />
                Failed
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-900">{summary.failed}</div>
              <p className="text-xs text-red-700 mt-1">
                {summary.total > 0 ? Math.round((summary.failed / summary.total) * 100) : 0}% fail rate
              </p>
            </CardContent>
          </Card>

          <Card className="bg-purple-50 border-purple-200">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-purple-800 flex items-center">
                <TrendingUp className="h-4 w-4 mr-2" />
                Average Score
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-900">
                {Math.round(summary.averageScore)}%
              </div>
              <div className="mt-2">
                <Progress value={summary.averageScore} className="h-2" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Search and Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-500" />
              <Input
                placeholder="Search by student name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button variant="outline">
              <Filter className="h-4 w-4 mr-2" />
              Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Results Table */}
      <Card>
        <CardHeader>
          <CardTitle>Exam Results</CardTitle>
          <CardDescription>
            {filteredResults.length} result{filteredResults.length !== 1 ? 's' : ''} found
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Score</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date Completed</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredResults.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                    <div className="flex flex-col items-center">
                      <BarChart3 className="h-12 w-12 text-gray-300 mb-2" />
                      <p>No results found</p>
                      <p className="text-sm">Try adjusting your search or filters</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredResults.map((result) => (
                  <TableRow key={result.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">
                          {result.attempt?.user?.firstName} {result.attempt?.user?.lastName}
                        </div>
                        <div className="text-sm text-gray-500">
                          {result.attempt?.user?.email}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Badge variant={result.passed ? 'success' : 'destructive'}>
                          {result.percentage.toFixed(1)}%
                        </Badge>
                        <span className="text-sm text-gray-500">
                          ({result.score} points)
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={result.passed ? 'success' : 'destructive'}>
                        {result.passed ? 'PASSED' : 'FAILED'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {result.attempt?.completedAt ? (
                        new Date(result.attempt.completedAt).toLocaleDateString()
                      ) : (
                        <span className="text-gray-400">Not completed</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => viewResultDetails(result)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Result Detail Dialog */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Result Details</DialogTitle>
            <DialogDescription>
              Detailed view of exam result and performance
            </DialogDescription>
          </DialogHeader>

          {selectedResult && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Score</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{selectedResult.percentage.toFixed(1)}%</div>
                    <Badge variant={selectedResult.passed ? 'success' : 'destructive'}>
                      {selectedResult.passed ? 'PASSED' : 'FAILED'}
                    </Badge>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Points</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{selectedResult.score}</div>
                    <p className="text-sm text-gray-500">Total points earned</p>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Student Information</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Name:</span>
                      <span>{selectedResult.attempt?.user?.firstName} {selectedResult.attempt?.user?.lastName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Email:</span>
                      <span>{selectedResult.attempt?.user?.email}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Completed:</span>
                      <span>
                        {selectedResult.attempt?.completedAt
                          ? new Date(selectedResult.attempt.completedAt).toLocaleString()
                          : 'Not completed'
                        }
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}