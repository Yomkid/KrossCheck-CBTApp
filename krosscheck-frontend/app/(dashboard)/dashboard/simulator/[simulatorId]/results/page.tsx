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
  XCircle,
  Trophy,
  Clock,
  Target,
  TrendingUp,
  Download,
  Eye,
  Loader2,
  Award
} from 'lucide-react';
import { SimulatorResult } from '@/types/simulator';

export default function SimulatorResultsPage() {
  const params = useParams();
  const router = useRouter();
  const simulatorId = params.simulatorId as string;
  const { toast } = useToast();

  const [results, setResults] = useState<SimulatorResult | null>(null);
  const [loading, setLoading] = useState(true);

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
            Back to Simulators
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
                Your score: {results.score.toFixed(1)}%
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
                Preview Certificate
              </Button>
              <Button
                size="sm"
                onClick={handleDownloadCertificate}
                className="bg-green-600 hover:bg-green-700"
              >
                <Download className="h-4 w-4 mr-2" />
                Download Certificate
              </Button>
            </div>
          )}
        </div>
      </Alert>

      {/* Score Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Overall Score</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600">
              {results.score.toFixed(1)}%
            </div>
            <Progress value={results.score} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Correct Answers</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-green-600">
                {results.correctAnswers}
              </span>
              <span className="text-gray-500">/ {results.totalQuestions}</span>
            </div>
            <p className="text-sm text-gray-600 mt-1">
              {((results.correctAnswers / results.totalQuestions) * 100).toFixed(0)}% accuracy
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Points Earned</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-purple-600">
                {results.totalPointsEarned}
              </span>
              <span className="text-gray-500">/ {results.totalPossiblePoints}</span>
            </div>
            <p className="text-sm text-gray-600 mt-1">
              Total points scored
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Time Taken</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <Clock className="h-5 w-5 text-gray-500" />
              <span className="text-2xl font-bold text-gray-900">
                {Math.floor(results.timeAnalysis.totalTime / 60)}m {results.timeAnalysis.totalTime % 60}s
              </span>
            </div>
            <p className="text-sm text-gray-600 mt-1">
              Avg: {results.timeAnalysis.averagePerQuestion}s per question
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Difficulty Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>Performance by Difficulty</CardTitle>
          <CardDescription>How you performed across different difficulty levels</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {Object.entries(results.difficultyBreakdown).map(([difficulty, stats]) => {
              if (stats.total === 0) return null;
              
              return (
                <div key={difficulty}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          difficulty === 'EASY' ? 'default' :
                          difficulty === 'MEDIUM' ? 'secondary' : 'destructive'
                        }
                      >
                        {difficulty}
                      </Badge>
                      <span className="text-sm text-gray-600">
                        {stats.correct} / {stats.total} correct
                      </span>
                    </div>
                    <span className="font-medium">
                      {stats.accuracyRate?.toFixed(1)}%
                    </span>
                  </div>
                  <Progress value={stats.accuracyRate} />
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Subject Breakdown */}
      {Object.keys(results.subjectBreakdown).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Performance by Subject</CardTitle>
            <CardDescription>Breakdown of your performance across different subjects</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {Object.entries(results.subjectBreakdown).map(([examId, stats]) => (
                <div key={examId}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{examId.substring(0, 8)}...</span>
                      <span className="text-sm text-gray-600">
                        {stats.correct} / {stats.total} correct
                      </span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-sm text-gray-600">
                        {stats.pointsEarned} / {stats.pointsPossible} pts
                      </span>
                      <span className="font-medium">
                        {stats.percentage.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                  <Progress value={stats.percentage} />
                </div>
              ))}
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
              Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {results.recommendations.map((rec, index) => (
                <li key={index} className="flex items-start gap-2 text-blue-800">
                  <CheckCircle className="h-5 w-5 mt-0.5 flex-shrink-0" />
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Action Buttons */}
      <div className="flex items-center justify-center gap-4">
        <Button
          variant="outline"
          onClick={() => router.push(`/dashboard/simulator/${simulatorId}/review`)}
          size="lg"
        >
          <Eye className="h-5 w-5 mr-2" />
          Review All Answers
        </Button>
        {results.canRetry && (
          <Button
            onClick={() => router.push('/dashboard/simulator/new')}
            size="lg"
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Trophy className="h-5 w-5 mr-2" />
            Try Another Simulator
          </Button>
        )}
      </div>
    </div>
  );
}