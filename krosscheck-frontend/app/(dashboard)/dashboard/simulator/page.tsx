// app/dashboard/simulator/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/use-toast';
import { simulatorService } from '@/lib/services/simulator.service';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import {
  Play,
  Clock,
  Trophy,
  TrendingUp,
  Calendar,
  Target,
  Award,
  Loader2,
  PlayCircle,
  CheckCircle,
  XCircle,
  Pause,
  Eye,
  Trash2
} from 'lucide-react';
import { SimulatorSession } from '@/types/simulator';
import { format } from 'date-fns';

export default function SimulatorDashboardPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [activeSessions, setActiveSessions] = useState<SimulatorSession[]>([]);
  const [history, setHistory] = useState<any>({ sessions: [], pagination: null });
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('active');

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [active, hist, stats] = await Promise.all([
        simulatorService.getActiveSessions(),
        simulatorService.getHistory(1, 10),
        simulatorService.getAnalytics()
      ]);

      setActiveSessions(active);
      setHistory(hist);
      setAnalytics(stats);
    } catch (error: any) {
      console.error('Error loading dashboard:', error);
      toast({
        title: "Error loading dashboard",
        description: error.response?.data?.message || 'Failed to load data',
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCancelSession = async (sessionId: string) => {
    if (!confirm('Are you sure you want to cancel this simulator session?')) {
      return;
    }

    try {
      await simulatorService.cancel(sessionId);
      toast({
        title: "Session cancelled",
        description: "The simulator session has been cancelled",
      });
      loadDashboardData();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || 'Failed to cancel session',
        variant: "destructive"
      });
    }
  };

  const handleResumeSession = (sessionId: string) => {
    router.push(`/dashboard/simulator/${sessionId}`);
  };

  const handleViewResults = (sessionId: string) => {
    router.push(`/dashboard/simulator/${sessionId}/results`);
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

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Simulators</h1>
          <p className="text-gray-600">Practice with realistic exam simulations</p>
        </div>
        <Button
          onClick={() => router.push('/dashboard/simulator/new')}
          size="lg"
          className="bg-blue-600 hover:bg-blue-700"
        >
          <Play className="h-5 w-5 mr-2" />
          Start New Simulator
        </Button>
      </div>

      {/* Analytics Cards */}
      {analytics && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Total Simulators</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-600">
                {analytics.stats.totalSimulators}
              </div>
              <p className="text-sm text-gray-600 mt-1">Completed sessions</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Average Score</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">
                {analytics.stats.averageScore.toFixed(1)}%
              </div>
              <Progress value={analytics.stats.averageScore} className="mt-2" />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Highest Score</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-purple-600">
                {analytics.stats.highestScore.toFixed(1)}%
              </div>
              <div className="flex items-center gap-1 mt-2 text-sm text-gray-600">
                <Trophy className="h-4 w-4" />
                Personal best
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Pass Rate</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-orange-600">
                {analytics.stats.totalSimulators > 0
                  ? ((analytics.stats.passes / analytics.stats.totalSimulators) * 100).toFixed(0)
                  : 0}%
              </div>
              <p className="text-sm text-gray-600 mt-1">
                {analytics.stats.passes} / {analytics.stats.totalSimulators} passed
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Recent Improvement */}
      {analytics?.stats.recentImprovement !== 0 && (
        <Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <TrendingUp className="h-8 w-8 text-blue-600" />
              <div>
                <div className="font-semibold text-blue-900">Performance Trend</div>
                <div className="text-sm text-blue-700">
                  {analytics.stats.recentImprovement > 0 ? (
                    <span className="text-green-600">
                      ↑ {analytics.stats.recentImprovement.toFixed(1)}% improvement in recent attempts
                    </span>
                  ) : (
                    <span className="text-orange-600">
                      ↓ {Math.abs(analytics.stats.recentImprovement).toFixed(1)}% decline in recent attempts
                    </span>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="active">
            Active Sessions ({activeSessions.length})
          </TabsTrigger>
          <TabsTrigger value="history">
            History
          </TabsTrigger>
        </TabsList>

        {/* Active Sessions */}
        <TabsContent value="active" className="space-y-4">
          {activeSessions.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <PlayCircle className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No active sessions
                </h3>
                <p className="text-gray-600 mb-4">
                  Start a new simulator to begin practicing
                </p>
                <Button onClick={() => router.push('/dashboard/simulator/new')}>
                  <Play className="h-4 w-4 mr-2" />
                  Start New Simulator
                </Button>
              </CardContent>
            </Card>
          ) : (
            activeSessions.map(session => (
              <Card key={session.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle>{session.sector.name} Simulator</CardTitle>
                      <CardDescription>
                        Started {format(new Date(session.startedAt), 'PPp')}
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          session.status === 'IN_PROGRESS' ? 'default' :
                          session.status === 'PAUSED' ? 'secondary' : 'outline'
                        }
                      >
                        {session.status === 'PAUSED' && <Pause className="h-3 w-3 mr-1" />}
                        {session.status}
                      </Badge>
                      {session.metadata?.practiceMode && (
                        <Badge className="bg-yellow-100 text-yellow-800">
                          Practice Mode
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <div className="text-gray-600">Questions</div>
                      <div className="font-medium">{session.totalQuestions}</div>
                    </div>
                    {session.duration && (
                      <div>
                        <div className="text-gray-600">Duration</div>
                        <div className="font-medium">{Math.floor(session.duration / 60)} min</div>
                      </div>
                    )}
                    <div>
                      <div className="text-gray-600">Difficulty</div>
                      <div className="font-medium">
                        {session.metadata?.difficultyMode || 'Standard'}
                      </div>
                    </div>
                    {session.violations > 0 && (
                      <div>
                        <div className="text-gray-600">Violations</div>
                        <div className="font-medium text-red-600">{session.violations}</div>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <Button
                      onClick={() => handleResumeSession(session.id)}
                      className="flex-1"
                    >
                      {session.status === 'PAUSED' ? (
                        <>
                          <Play className="h-4 w-4 mr-2" />
                          Resume
                        </>
                      ) : (
                        <>
                          <PlayCircle className="h-4 w-4 mr-2" />
                          Continue
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => handleCancelSession(session.id)}
                      className="text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Cancel
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        {/* History */}
        <TabsContent value="history" className="space-y-4">
          {history.sessions.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <Calendar className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No history yet
                </h3>
                <p className="text-gray-600">
                  Complete a simulator to see your history
                </p>
              </CardContent>
            </Card>
          ) : (
            history.sessions.map((session: any) => {
              const result = session.attempt?.result;
              const passed = result?.passed;
              const score = result?.score || 0;

              return (
                <Card key={session.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          {session.sector.name}
                          {passed ? (
                            <CheckCircle className="h-5 w-5 text-green-600" />
                          ) : (
                            <XCircle className="h-5 w-5 text-red-600" />
                          )}
                        </CardTitle>
                        <CardDescription>
                          Completed {format(new Date(session.completedAt), 'PPp')}
                        </CardDescription>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold">
                          {score.toFixed(1)}%
                        </div>
                        <Badge variant={passed ? 'default' : 'destructive'}>
                          {passed ? 'Passed' : 'Failed'}
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <div className="text-gray-600">Questions</div>
                        <div className="font-medium">{session.totalQuestions}</div>
                      </div>
                      <div>
                        <div className="text-gray-600">Score</div>
                        <div className="font-medium">{score.toFixed(1)}%</div>
                      </div>
                      {session.duration && (
                        <div>
                          <div className="text-gray-600">Duration</div>
                          <div className="font-medium">{Math.floor(session.duration / 60)} min</div>
                        </div>
                      )}
                      <div>
                        <div className="text-gray-600">Status</div>
                        <div className="font-medium">{session.status}</div>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        onClick={() => handleViewResults(session.id)}
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        View Results
                      </Button>
                      {result?.score >= 70 && (
                        <Button
                          variant="outline"
                          onClick={() => simulatorService.downloadCertificate(session.id)}
                          className="text-green-600 hover:bg-green-50"
                        >
                          <Award className="h-4 w-4 mr-2" />
                          Certificate
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}

          {/* Pagination */}
          {history.pagination && history.pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Button
                variant="outline"
                disabled={history.pagination.page === 1}
                onClick={() => {
                  // Load previous page
                }}
              >
                Previous
              </Button>
              <span className="text-sm text-gray-600">
                Page {history.pagination.page} of {history.pagination.totalPages}
              </span>
              <Button
                variant="outline"
                disabled={history.pagination.page === history.pagination.totalPages}
                onClick={() => {
                  // Load next page
                }}
              >
                Next
              </Button>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}