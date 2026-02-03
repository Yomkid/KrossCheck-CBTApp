// app/dashboard/simulator/[simulatorId]/results/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/use-toast';
import { simulatorService } from '@/lib/services/simulator.service';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  CheckCircle,
  Trophy,
  Clock,
  Target,
  TrendingUp,
  Download,
  Eye,
  Loader2,
  Award,
  BarChart3,
  RefreshCw,
  Home,
  Info
} from 'lucide-react';
import { SimulatorResult } from '@/types/simulator';

export default function SimulatorResultsPage() {
  const params = useParams();
  const router = useRouter();
  const simulatorId = params.simulatorId as string;
  const { toast } = useToast();

  const [results, setResults] = useState<SimulatorResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    loadResults();
  }, [simulatorId]);

  const loadResults = async () => {
    try {
      setLoading(true);
      const data = await simulatorService.getResults(simulatorId);
      setResults(data);
    } catch (error: any) {
      console.error('Error loading results:', error);
      toast({
        title: "Error loading results",
        description: error.response?.data?.message || 'Failed to load results',
        variant: "destructive"
      });
      router.push('/dashboard/simulator');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadCertificate = async () => {
    try {
      setDownloading(true);
      await simulatorService.downloadCertificate(simulatorId);
      toast({
        title: "Certificate downloaded",
        description: "Your certificate has been downloaded successfully",
      });
    } catch (error: any) {
      toast({
        title: "Error downloading certificate",
        description: error.response?.data?.message || 'Failed to download certificate',
        variant: "destructive"
      });
    } finally {
      setDownloading(false);
    }
  };

  const handlePreviewCertificate = async () => {
    try {
      await simulatorService.previewCertificate(simulatorId);
    } catch (error: any) {
      toast({
        title: "Error previewing certificate",
        description: error.response?.data?.message || 'Failed to preview certificate',
        variant: "destructive"
      });
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-12 w-12 animate-spin text-gray-500" />
        </div>
      </div>
    );
  }

  if (!results) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold">Results not found</h1>
          <p className="text-gray-600">Unable to load simulator results</p>
        </div>
      </div>
    );
  }

  const scoreColor = results.passed 
    ? 'text-green-600' 
    : (results.score || 0) >= 50 
    ? 'text-orange-600' 
    : 'text-red-600';

  const totalQuestions = results.totalQuestions || 0;
  const correctAnswers = results.correctAnswers || 0;
  const score = results.score || 0;
  const totalPointsEarned = results.totalPointsEarned || 0;
  const totalPossiblePoints = results.totalPossiblePoints || 0;

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Simulator Results</h1>
          <p className="text-gray-600">Your performance summary</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => router.push(`/dashboard/simulator/${simulatorId}/review`)}
          >
            <Eye className="h-4 w-4 mr-2" />
            Review Answers
          </Button>
          <Button onClick={() => router.push('/dashboard/simulator')}>
            <Home className="h-4 w-4 mr-2" />
            Dashboard
          </Button>
        </div>
      </div>

      {/* Pass/Fail Banner */}
      <Alert className={results.passed ? "bg-green-50 border-green-200" : "bg-orange-50 border-orange-200"}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {results.passed ? (
              <Trophy className="h-8 w-8 text-green-600" />
            ) : (
              <Target className="h-8 w-8 text-orange-600" />
            )}
            <div>
              <h3 className={`text-xl font-bold ${results.passed ? 'text-green-900' : 'text-orange-900'}`}>
                {results.passed ? 'Congratulations! You Passed!' : 'Keep Practicing!'}
              </h3>
              <p className={results.passed ? 'text-green-700' : 'text-orange-700'}>
                Your score: {score.toFixed(1)}%
              </p>
            </div>
          </div>
          {results.certificateEligible && (
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handlePreviewCertificate}
                className="border-green-300 text-green-700 hover:bg-green-50"
              >
                <Eye className="h-4 w-4 mr-2" />
                Preview
              </Button>
              <Button
                size="sm"
                onClick={handleDownloadCertificate}
                disabled={downloading}
                className="bg-green-600 hover:bg-green-700"
              >
                {downloading ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Download className="h-4 w-4 mr-2" />
                )}
                Download Certificate
              </Button>
            </div>
          )}
        </div>
      </Alert>

      {/* Score Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Overall Score</CardDescription>
          </CardHeader>
          <CardContent>
            <div className={`text-3xl font-bold ${scoreColor}`}>
              {score.toFixed(1)}%
            </div>
            <Progress value={score} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Correct Answers</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-green-600">
                {correctAnswers}
              </span>
              <span className="text-gray-500">/ {totalQuestions}</span>
            </div>
            {totalQuestions > 0 && (
              <p className="text-sm text-gray-600 mt-1">
                {((correctAnswers / totalQuestions) * 100).toFixed(0)}% accuracy
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Points Earned</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-purple-600">
                {totalPointsEarned}
              </span>
              <span className="text-gray-500">/ {totalPossiblePoints}</span>
            </div>
            {totalPossiblePoints > 0 && (
              <p className="text-sm text-gray-600 mt-1">
                {((totalPointsEarned / totalPossiblePoints) * 100).toFixed(0)}% of total
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Time Taken</CardDescription>
          </CardHeader>
          <CardContent>
            {results.timeAnalysis ? (
              <>
                <div className="flex items-baseline gap-2">
                  <Clock className="h-5 w-5 text-gray-500" />
                  <span className="text-2xl font-bold text-gray-900">
                    {Math.floor(results.timeAnalysis.totalTime / 60)}m {results.timeAnalysis.totalTime % 60}s
                  </span>
                </div>
                <p className="text-sm text-gray-600 mt-1">
                  Avg: {results.timeAnalysis.averagePerQuestion}s/question
                </p>
              </>
            ) : (
              <div className="text-gray-500 text-sm">Time data not available</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Difficulty Breakdown */}
      {results.difficultyBreakdown && Object.keys(results.difficultyBreakdown).length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              <CardTitle>Performance by Difficulty</CardTitle>
            </div>
            <CardDescription>How you performed across different difficulty levels</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {Object.entries(results.difficultyBreakdown)
                .filter(([_, stats]) => stats && stats.total > 0)
                .map(([difficulty, stats]) => {
                  const accuracyRate = stats.accuracyRate || 0;
                  const barColor = 
                    accuracyRate >= 80 ? 'bg-green-500' :
                    accuracyRate >= 60 ? 'bg-blue-500' :
                    accuracyRate >= 40 ? 'bg-orange-500' : 'bg-red-500';

                  return (
                    <div key={difficulty}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <Badge
                            variant={
                              difficulty === 'EASY' ? 'default' :
                              difficulty === 'MEDIUM' ? 'secondary' : 'destructive'
                            }
                          >
                            {difficulty}
                          </Badge>
                          <span className="text-sm text-gray-600">
                            {stats.correct || 0} / {stats.total || 0} correct
                          </span>
                          <span className="text-xs text-gray-500">
                            ({stats.pointsEarned || 0} / {stats.pointsPossible || 0} pts)
                          </span>
                        </div>
                        <span className="font-medium">
                          {accuracyRate.toFixed(1)}%
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full ${barColor}`}
                          style={{ width: `${Math.min(accuracyRate, 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Subject Breakdown */}
      {results.subjectBreakdown && Object.keys(results.subjectBreakdown).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Performance by Subject</CardTitle>
            <CardDescription>Breakdown by different subjects/exams</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {Object.entries(results.subjectBreakdown).map(([examId, stats]) => {
                if (!stats) return null;
                
                const percentage = stats.percentage || 0;
                const barColor = 
                  percentage >= 80 ? 'bg-green-500' :
                  percentage >= 60 ? 'bg-blue-500' :
                  percentage >= 40 ? 'bg-orange-500' : 'bg-red-500';

                return (
                  <div key={examId}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">
                          Subject {examId.substring(0, 8)}...
                        </span>
                        <span className="text-sm text-gray-600">
                          {stats.correct || 0} / {stats.total || 0}
                        </span>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-sm text-gray-600">
                          {stats.pointsEarned || 0} / {stats.pointsPossible || 0} pts
                        </span>
                        <span className="font-medium">
                          {percentage.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full ${barColor}`}
                        style={{ width: `${Math.min(percentage, 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recommendations */}
      {results.recommendations && results.recommendations.length > 0 && (
        <Card className="bg-blue-50 border-blue-200">
          <CardHeader>
            <CardTitle className="text-blue-900 flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Study Recommendations
            </CardTitle>
            <CardDescription className="text-blue-700">
              Based on your performance
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {results.recommendations.map((rec, index) => (
                <li key={index} className="flex items-start gap-2 text-blue-800">
                  <CheckCircle className="h-5 w-5 mt-0.5 flex-shrink-0 text-blue-600" />
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Certificate Section */}
      {results.certificateEligible && (
        <Card className="bg-gradient-to-r from-green-50 to-emerald-50 border-green-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 bg-green-600 rounded-full flex items-center justify-center">
                  <Award className="h-8 w-8 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-green-900">
                    Certificate Available!
                  </h3>
                  <p className="text-green-700">
                    You scored {score.toFixed(1)}% and earned a certificate
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={handlePreviewCertificate}
                  className="border-green-300 text-green-700 hover:bg-green-100"
                >
                  <Eye className="h-4 w-4 mr-2" />
                  Preview
                </Button>
                <Button
                  onClick={handleDownloadCertificate}
                  disabled={downloading}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {downloading ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Download className="h-4 w-4 mr-2" />
                  )}
                  Download
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Not Eligible */}
      {!results.certificateEligible && score < 70 && (
        <Alert className="bg-gray-50 border-gray-200">
          <Info className="h-4 w-4" />
          <AlertDescription>
            <p className="font-medium mb-1">Certificate Requirements</p>
            <p className="text-sm text-gray-600">
              Score 70% or higher to receive a certificate. 
              Current: {score.toFixed(1)}%. 
              {results.canRetry && " Keep practicing!"}
            </p>
          </AlertDescription>
        </Alert>
      )}

      {/* Action Buttons */}
      <div className="flex items-center justify-center gap-4 pt-4">
        <Button
          variant="outline"
          onClick={() => router.push(`/dashboard/simulator/${simulatorId}/review`)}
          size="lg"
        >
          <Eye className="h-5 w-5 mr-2" />
          Review Answers
        </Button>
        {results.canRetry && (
          <Button
            onClick={() => router.push('/dashboard/simulator/new')}
            size="lg"
            className="bg-blue-600 hover:bg-blue-700"
          >
            <RefreshCw className="h-5 w-5 mr-2" />
            New Simulator
          </Button>
        )}
      </div>
    </div>
  );
}