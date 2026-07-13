'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/use-toast';
import { simulatorService } from '@/lib/services/simulator.service';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Play,
  Clock,
  Trophy,
  Target,
  Award,
  Loader2,
  PlayCircle,
  CheckCircle,
  XCircle,
  Pause,
  Eye,
  Trash2,
  BarChart3,
  Calendar,
  ChevronRight,
  TrendingUp,
  TrendingDown
} from 'lucide-react';
import { SimulatorSession } from '@/types/simulator';
import { format } from 'date-fns';
import { SimulatorHero } from '@/components/simulator/SimulatorHero';
import { SimulatorStatsCard } from '@/components/simulator/SimulatorStatsCard';

// Add JSON-LD structured data
const structuredData = {
  '@context': 'https://schema.org',
  '@type': 'Course',
  name: 'KrossCheck Exam Simulator',
  description: 'Practice CBT exams with realistic simulation, track performance, and improve test scores.',
  provider: {
    '@type': 'Organization',
    name: 'KrossCheck',
    founder: {
      '@type': 'Person',
      name: 'Odewaye Mayomi P.',
    },
  },
  learningResourceType: 'Exam Simulator',
  educationalUse: 'Exam Preparation',
  timeRequired: 'PT1H',
  typicalAgeRange: '16+',
};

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
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="h-12 w-12 animate-spin text-blue-600 mx-auto" />
          <p className="text-gray-600 font-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const passRate = analytics?.stats.totalSimulators > 0
    ? ((analytics.stats.passes / analytics.stats.totalSimulators) * 100)
    : 0;

  return (
    <>
      {/* JSON-LD Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-purple-50/30">
        <div className="container mx-auto px-4 py-6 md:py-0 space-y-6 md:space-y-8">
          {/* Hero Section */}
          <SimulatorHero
            onStartNew={() => router.push('/dashboard/simulator/new')}
            stats={analytics?.stats}
          />

          {/* Stats Grid - 4 cards per row on all screen sizes */}
          {analytics && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
              <SimulatorStatsCard
                title="Total Tests"
                value={analytics.stats.totalSimulators}
                subtitle="Completed sessions"
                icon={BarChart3}
                iconColor="text-blue-600"
                iconBgColor="bg-blue-100"
                valueColor="text-blue-600"
              />

              <SimulatorStatsCard
                title="Average Score"
                value={`${analytics.stats.averageScore.toFixed(1)}%`}
                subtitle="Overall performance"
                icon={Target}
                iconColor="text-green-600"
                iconBgColor="bg-green-100"
                valueColor="text-green-600"
                progress={analytics.stats.averageScore}
              />

              <SimulatorStatsCard
                title="Best Score"
                value={`${analytics.stats.highestScore.toFixed(1)}%`}
                subtitle="Personal best"
                icon={Trophy}
                iconColor="text-purple-600"
                iconBgColor="bg-purple-100"
                valueColor="text-purple-600"
              />

              <SimulatorStatsCard
                title="Pass Rate"
                value={`${passRate.toFixed(0)}%`}
                subtitle={`${analytics.stats.passes} / ${analytics.stats.totalSimulators} passed`}
                icon={Award}
                iconColor="text-orange-600"
                iconBgColor="bg-orange-100"
                valueColor="text-orange-600"
                progress={passRate}
              />
            </div>
          )}

          {/* Performance Trend Alert */}
          {analytics?.stats.recentImprovement !== 0 && (
            <Card className={`border-2 ${
              analytics.stats.recentImprovement > 0 
                ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-200' 
                : 'bg-gradient-to-r from-orange-50 to-amber-50 border-orange-200'
            }`}>
              <CardContent className="p-4 md:p-6">
                <div className="flex items-center gap-3 md:gap-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    analytics.stats.recentImprovement > 0 ? 'bg-green-100' : 'bg-orange-100'
                  }`}>
                    {analytics.stats.recentImprovement > 0 ? (
                      <TrendingUp className="h-6 w-6 text-green-600" />
                    ) : (
                      <TrendingDown className="h-6 w-6 text-orange-600" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className={`font-semibold mb-1 ${
                      analytics.stats.recentImprovement > 0 ? 'text-green-900' : 'text-orange-900'
                    }`}>
                      Performance Trend
                    </h3>
                    <p className={`text-sm ${
                      analytics.stats.recentImprovement > 0 ? 'text-green-700' : 'text-orange-700'
                    }`}>
                      {analytics.stats.recentImprovement > 0 ? (
                        <>
                          <span className="font-semibold">+{analytics.stats.recentImprovement.toFixed(1)}%</span> improvement in recent attempts! Keep up the great work! 🎉
                        </>
                      ) : (
                        <>
                          <span className="font-semibold">{analytics.stats.recentImprovement.toFixed(1)}%</span> decline in recent attempts. Stay focused and keep practicing! 💪
                        </>
                      )}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Tabs Section */}
          <div className="bg-white rounded-2xl shadow-sm border">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <div className="border-b px-4 md:px-6">
                <TabsList className="bg-transparent border-0 w-full justify-start h-auto p-0">
                  <TabsTrigger 
                    value="active" 
                    className="relative rounded-none border-0 bg-transparent px-4 py-4 font-medium text-gray-600 data-[state=active]:text-blue-600 data-[state=active]:shadow-none data-[state=active]:after:absolute data-[state=active]:after:bottom-0 data-[state=active]:after:left-0 data-[state=active]:after:right-0 data-[state=active]:after:h-0.5 data-[state=active]:after:bg-blue-600"
                  >
                    <PlayCircle className="h-4 w-4 mr-2" />
                    <span className="hidden sm:inline">Active Sessions</span>
                    <span className="sm:hidden">Active</span>
                    <Badge className="ml-2 bg-blue-100 text-blue-700 hover:bg-blue-100">
                      {activeSessions.length}
                    </Badge>
                  </TabsTrigger>
                  <TabsTrigger 
                    value="history"
                    className="relative rounded-none border-0 bg-transparent px-4 py-4 font-medium text-gray-600 data-[state=active]:text-blue-600 data-[state=active]:shadow-none data-[state=active]:after:absolute data-[state=active]:after:bottom-0 data-[state=active]:after:left-0 data-[state=active]:after:right-0 data-[state=active]:after:h-0.5 data-[state=active]:after:bg-blue-600"
                  >
                    <Calendar className="h-4 w-4 mr-2" />
                    <span className="hidden sm:inline">History</span>
                    <span className="sm:hidden">Past</span>
                  </TabsTrigger>
                </TabsList>
              </div>

              {/* Active Sessions Tab */}
              <TabsContent value="active" className="p-4 md:p-6 space-y-4">
                {activeSessions.length === 0 ? (
                  <div className="text-center py-12 md:py-16">
                    <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <PlayCircle className="h-10 w-10 text-blue-600" />
                    </div>
                    <h3 className="text-lg md:text-xl font-semibold text-gray-900 mb-2">
                      No active sessions
                    </h3>
                    <p className="text-gray-600 mb-6 max-w-sm mx-auto">
                      Start a new simulator to begin practicing and track your progress
                    </p>
                    <Button 
                      onClick={() => router.push('/dashboard/simulator/new')}
                      size="lg"
                      className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                    >
                      <Play className="h-5 w-5 mr-2" />
                      Start New Simulator
                    </Button>
                  </div>
                ) : (
                  <div className="grid gap-4">
                    {activeSessions.map(session => (
                      <Card key={session.id} className="border-2 hover:shadow-md transition-all duration-200">
                        <CardContent className="p-4 md:p-6">
                          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-4">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap mb-2">
                                <h3 className="font-semibold text-lg text-gray-900">
                                  {session.sector.name}
                                </h3>
                                <Badge
                                  variant={session.status === 'IN_PROGRESS' ? 'default' : 'secondary'}
                                  className="flex items-center gap-1"
                                >
                                  {session.status === 'PAUSED' && <Pause className="h-3 w-3" />}
                                  {session.status}
                                </Badge>
                                {session.metadata?.practiceMode && (
                                  <Badge className="bg-amber-100 text-amber-800 border-amber-200">
                                    Practice Mode
                                  </Badge>
                                )}
                              </div>
                              <p className="text-sm text-gray-600">
                                Started {format(new Date(session.startedAt), 'PPp')}
                              </p>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                            <div className="bg-gray-50 rounded-lg p-3">
                              <p className="text-xs text-gray-600 mb-1">Questions</p>
                              <p className="font-semibold text-gray-900">{session.totalQuestions}</p>
                            </div>
                            {session.duration && (
                              <div className="bg-gray-50 rounded-lg p-3">
                                <p className="text-xs text-gray-600 mb-1">Duration</p>
                                <p className="font-semibold text-gray-900 flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {Math.floor(session.duration / 60)}m
                                </p>
                              </div>
                            )}
                            <div className="bg-gray-50 rounded-lg p-3">
                              <p className="text-xs text-gray-600 mb-1">Difficulty</p>
                              <p className="font-semibold text-gray-900">
                                {session.metadata?.difficultyMode || 'Standard'}
                              </p>
                            </div>
                            {session.violations > 0 && (
                              <div className="bg-red-50 rounded-lg p-3">
                                <p className="text-xs text-red-600 mb-1">Violations</p>
                                <p className="font-semibold text-red-900">{session.violations}</p>
                              </div>
                            )}
                          </div>

                          <div className="flex flex-col sm:flex-row gap-2">
                            <Button
                              onClick={() => handleResumeSession(session.id)}
                              className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                            >
                              {session.status === 'PAUSED' ? (
                                <>
                                  <Play className="h-4 w-4 mr-2" />
                                  Resume Simulator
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
                              className="text-red-600 hover:bg-red-50 border-red-200"
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              <span className="hidden sm:inline">Cancel</span>
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </TabsContent>

              {/* History Tab */}
              <TabsContent value="history" className="p-4 md:p-6 space-y-4">
                {history.sessions.length === 0 ? (
                  <div className="text-center py-12 md:py-16">
                    <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Calendar className="h-10 w-10 text-gray-400" />
                    </div>
                    <h3 className="text-lg md:text-xl font-semibold text-gray-900 mb-2">
                      No history yet
                    </h3>
                    <p className="text-gray-600 max-w-sm mx-auto">
                      Complete a simulator to see your performance history and track your progress
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-4">
                    {history.sessions.map((session: any) => {
                      const result = session.attempt?.result;
                      const passed = result?.passed;
                      const score = result?.score || 0;

                      return (
                        <Card key={session.id} className="border-2 hover:shadow-md transition-all duration-200">
                          <CardContent className="p-4 md:p-6">
                            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-4">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap mb-2">
                                  <h3 className="font-semibold text-lg text-gray-900">
                                    {session.sector.name}
                                  </h3>
                                  {passed ? (
                                    <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0" />
                                  ) : (
                                    <XCircle className="h-5 w-5 text-red-600 flex-shrink-0" />
                                  )}
                                </div>
                                <p className="text-sm text-gray-600">
                                  Completed {format(new Date(session.completedAt), 'PPp')}
                                </p>
                              </div>
                              
                              <div className="flex items-center gap-3">
                                <div className="text-right">
                                  <p className="text-2xl md:text-3xl font-bold text-gray-900">
                                    {score.toFixed(1)}%
                                  </p>
                                  <Badge variant={passed ? 'default' : 'destructive'} className="mt-1">
                                    {passed ? 'Passed' : 'Failed'}
                                  </Badge>
                                </div>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                              <div className="bg-gray-50 rounded-lg p-3">
                                <p className="text-xs text-gray-600 mb-1">Questions</p>
                                <p className="font-semibold text-gray-900">{session.totalQuestions}</p>
                              </div>
                              <div className="bg-gray-50 rounded-lg p-3">
                                <p className="text-xs text-gray-600 mb-1">Score</p>
                                <p className="font-semibold text-gray-900">{score.toFixed(1)}%</p>
                              </div>
                              {session.duration && (
                                <div className="bg-gray-50 rounded-lg p-3">
                                  <p className="text-xs text-gray-600 mb-1">Duration</p>
                                  <p className="font-semibold text-gray-900 flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    {Math.floor(session.duration / 60)}m
                                  </p>
                                </div>
                              )}
                              <div className="bg-gray-50 rounded-lg p-3">
                                <p className="text-xs text-gray-600 mb-1">Status</p>
                                <p className="font-semibold text-gray-900">{session.status}</p>
                              </div>
                            </div>

                            <div className="flex flex-col sm:flex-row gap-2">
                              <Button
                                variant="outline"
                                onClick={() => handleViewResults(session.id)}
                                className="flex-1"
                              >
                                <Eye className="h-4 w-4 mr-2" />
                                View Results
                              </Button>
                              {result?.score >= 70 && (
                                <Button
                                  variant="outline"
                                  onClick={() => simulatorService.downloadCertificate(session.id)}
                                  className="text-green-600 hover:bg-green-50 border-green-200"
                                >
                                  <Award className="h-4 w-4 mr-2" />
                                  Certificate
                                </Button>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}

                {/* Pagination */}
                {history.pagination && history.pagination.totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 pt-4">
                    <Button
                      variant="outline"
                      disabled={history.pagination.page === 1}
                      onClick={() => {
                        // Load previous page
                      }}
                    >
                      Previous
                    </Button>
                    <span className="text-sm text-gray-600 px-4">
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
        </div>
      </div>
    </>
  );
}