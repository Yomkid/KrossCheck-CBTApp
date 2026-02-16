// app/dashboard/simulator/new/[sectorId]/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/use-toast';
import { simulatorService } from '@/lib/services/simulator.service';
import { getSectorById } from '@/lib/services/sectors';
import { subscriptionService } from '@/lib/services/subscriptions';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Loader2, 
  ArrowLeft, 
  AlertTriangle, 
  Crown,
  Sparkles
} from 'lucide-react';
import { 
  StartSimulatorDto, 
  SectorExam, 
  SimulatorAvailability 
} from '@/types/simulator';
import { Sector } from '@/types/sector';
import Link from 'next/link';
import SectorHero from '../../components/SectorHero';
import { ExamSelector } from '@/components/simulator/ExamSelector';
import { ConfigurationPanel } from '@/components/simulator/ConfigurationPanel';

export default function SectorSimulatorPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();

  // State
  const [sector, setSector] = useState<Sector | null>(null);
  const [availableExams, setAvailableExams] = useState<SectorExam[]>([]);
  const [availability, setAvailability] = useState<SimulatorAvailability | null>(null);
  const [hasSubscription, setHasSubscription] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingExams, setLoadingExams] = useState(false);
  const [starting, setStarting] = useState(false);

  // Form state
  const [selectedExamIds, setSelectedExamIds] = useState<string[]>([]);
  const [totalQuestions, setTotalQuestions] = useState(20);
  const [duration, setDuration] = useState(30);
  const [difficultyMode, setDifficultyMode] = useState<'BALANCED' | 'REALISTIC' | 'CUSTOM' | 'ALL_DIFFICULTIES' | 'CHALLENGING' | 'EASY_PRACTICE'>('BALANCED');
  const [practiceMode, setPracticeMode] = useState(false);
  const [allowReview, setAllowReview] = useState(true);
  const [timed, setTimed] = useState(true);

  // Load sector data
  useEffect(() => {
    if (params.sectorId) {
      loadSectorData(params.sectorId as string);
    }
  }, [params.sectorId]);

  const loadSectorData = async (sectorId: string) => {
    try {
      setLoading(true);

      const sectorData = await getSectorById(sectorId);
      setSector(sectorData);

      if (sectorData.isPremium) {
        const accessResult = await subscriptionService.checkAccess(sectorId);
        setHasSubscription(accessResult.hasAccess);
      } else {
        setHasSubscription(true);
      }

      try {
        setLoadingExams(true);
        const [examsData, availabilityData] = await Promise.all([
          simulatorService.getSectorExams(sectorId),
          simulatorService.checkAvailability(sectorId)
        ]);

        setAvailableExams(examsData);
        setAvailability(availabilityData);

        // Auto-select English for JAMB
        if (sectorData.code === 'JAMB') {
          const englishExam = examsData.find(e =>
            e.code === 'ENG' || e.title.toLowerCase().includes('english')
          );
          if (englishExam) {
            setSelectedExamIds([englishExam.id]);
          }
        }
      } catch (examsError) {
        console.error('Error loading exams:', examsError);
        toast({
          title: "Error loading exams",
          description: "Could not load available exams",
          variant: "destructive"
        });
      }

    } catch (error: any) {
      console.error('Error loading sector:', error);
      toast({
        title: "Error loading sector",
        description: error.response?.data?.message || 'Sector not found',
        variant: "destructive"
      });
      router.push('/dashboard/simulator/new');
    } finally {
      setLoading(false);
      setLoadingExams(false);
    }
  };

  const handleExamSelect = (examId: string) => {
    const selectedExam = availableExams.find(e => e.id === examId);

    if (sector?.code === 'JAMB' && selectedExam) {
      const isEnglish = selectedExam.code === 'ENG' ||
        selectedExam.title.toLowerCase().includes('english');

      setSelectedExamIds(prev => {
        if (isEnglish) {
          if (prev.includes(examId)) {
            return prev.filter(id => id !== examId);
          } else {
            return [examId, ...prev.filter(id => id !== examId)];
          }
        } else {
          if (prev.includes(examId)) {
            return prev.filter(id => id !== examId);
          } else {
            const englishExam = availableExams.find(e =>
              e.code === 'ENG' || e.title.toLowerCase().includes('english')
            );
            const englishId = englishExam?.id;
            const hasEnglish = englishId && prev.includes(englishId);

            if (hasEnglish) {
              return [englishId, ...prev.filter(id => id !== englishId), examId];
            }
            return [...prev, examId];
          }
        }
      });
    } else {
      setSelectedExamIds(prev =>
        prev.includes(examId)
          ? prev.filter(id => id !== examId)
          : [...prev, examId]
      );
    }
  };

  const handleSubscribe = async () => {
    if (!sector) return;

    toast({
      title: "Redirecting to subscription...",
      description: "You'll be redirected to the subscription page",
    });

    router.push(`/subscription?sectorId=${sector.id}&returnUrl=/dashboard/simulator/new/${sector.id}`);
  };

  const validateForm = (): string | null => {
    if (!sector) return "Sector not found";
    if (selectedExamIds.length < 2) return "Please select at least 2 exams";
    if (sector.code === 'JAMB' && selectedExamIds.length !== 4) {
      return "JAMB requires exactly 4 subjects (English + 3 others)";
    }
    if (totalQuestions < 10 || totalQuestions > 200) {
      return "Total questions must be between 10 and 200";
    }
    return null;
  };

  const handleStartSimulator = async () => {
    if (!sector) return;

    const error = validateForm();
    if (error) {
      toast({
        title: "Validation Error",
        description: error,
        variant: "destructive"
      });
      return;
    }

    try {
      setStarting(true);

      const dto: StartSimulatorDto = {
        sectorId: sector.id,
        examIds: selectedExamIds,
        totalQuestions,
        difficultyMode,
        practiceMode,
        allowReview,
        timed
      };

      if (timed && duration) {
        dto.duration = duration * 60;
      }

      const result = await simulatorService.start(dto);

      toast({
        title: "Simulator Started!",
        description: `Starting with ${result.totalQuestions} questions`,
        className: "bg-green-50 text-green-800 border-green-200"
      });

      router.push(`/dashboard/simulator/${result.simulatorId}`);

    } catch (error: any) {
      console.error('Error starting simulator:', error);
      toast({
        title: "Error starting simulator",
        description: error.response?.data?.message || 'Failed to start simulator',
        variant: "destructive"
      });
    } finally {
      setStarting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="h-12 w-12 animate-spin text-blue-600 mx-auto" />
          <p className="text-gray-600 font-medium">Loading sector details...</p>
        </div>
      </div>
    );
  }

  if (!sector) {
    return (
      <div className="container mx-auto p-6">
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>Sector not found</AlertDescription>
        </Alert>
      </div>
    );
  }

  const canAccess = !sector.isPremium || (sector.isPremium && hasSubscription);
  const englishExam = availableExams.find(e =>
    e.code === 'ENG' || e.title.toLowerCase().includes('english')
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50">
      {/* Header */}
      {/* <div className="bg-white border-b shadow-sm sticky top-0 z-20">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/dashboard/simulator/new">
              <Button variant="ghost" size="sm" className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Back to Sectors
              </Button>
            </Link>
            
            {sector.isPremium && (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-full">
                <Crown className="h-4 w-4 text-amber-600" />
                <span className="text-sm font-medium text-amber-900">Premium</span>
              </div>
            )}
          </div>
        </div>
      </div> */}

      <div className="container mx-auto px-4 py-6 md:py-8 space-y-8">
        {/* Hero Section */}
        <SectorHero
          sector={sector}
          hasSubscription={hasSubscription}
          onSubscribe={handleSubscribe}
        />

        {/* Access Check */}
        {sector.isPremium && !hasSubscription ? (
          <Card className="border-2 border-amber-300 bg-gradient-to-br from-amber-50 to-yellow-50">
            <CardContent className="p-8 text-center space-y-4">
              <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto">
                <Crown className="h-8 w-8 text-amber-600" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-amber-900 mb-2">
                  Premium Sector
                </h3>
                <p className="text-amber-700 mb-4">
                  Subscribe to unlock simulators for {sector.name}
                </p>
              </div>
              <Button 
                onClick={handleSubscribe}
                size="lg"
                className="bg-amber-600 hover:bg-amber-700"
              >
                <Sparkles className="h-5 w-5 mr-2" />
                Subscribe Now
              </Button>
            </CardContent>
          </Card>
        ) : availability && !availability.canStart ? (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              {availability.reason || 'Cannot start simulator at this time'}
            </AlertDescription>
          </Alert>
        ) : canAccess ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
            {/* Left Column - Exam Selection */}
            <div className="lg:col-span-2 space-y-6">
              <Card className="border-2">
                <CardContent className="p-6">
                  {loadingExams ? (
                    <div className="flex flex-col items-center justify-center py-12">
                      <Loader2 className="h-12 w-12 animate-spin text-blue-600 mb-4" />
                      <p className="text-gray-600">Loading exams...</p>
                    </div>
                  ) : availableExams.length === 0 ? (
                    <div className="text-center py-12">
                      <AlertTriangle className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                      <h3 className="font-medium text-gray-900 mb-2">
                        No exams available
                      </h3>
                      <p className="text-gray-500">
                        This sector doesn't have any exams yet
                      </p>
                    </div>
                  ) : (
                    <ExamSelector
                      exams={availableExams}
                      selectedExamIds={selectedExamIds}
                      onSelectExam={handleExamSelect}
                      sectorCode={sector.code}
                      minSelection={2}
                      maxSelection={sector.code === 'JAMB' ? 4 : 8}
                      requiredExamId={sector.code === 'JAMB' ? englishExam?.id : undefined}
                    />
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Right Column - Configuration */}
            <div className="lg:col-span-1">
              <div className="lg:sticky lg:top-24 space-y-6">
                <ConfigurationPanel
                    totalQuestions={totalQuestions}
                    onTotalQuestionsChange={setTotalQuestions}
                    duration={duration}
                    onDurationChange={setDuration}
                    timed={timed}
                    onTimedChange={setTimed}
                    practiceMode={practiceMode}
                    onPracticeModeChange={setPracticeMode}
                    difficultyMode={difficultyMode}
                    onDifficultyModeChange={(value: string) => setDifficultyMode(value as 'BALANCED' | 'REALISTIC' | 'CUSTOM' | 'ALL_DIFFICULTIES' | 'CHALLENGING' | 'EASY_PRACTICE')}
                    selectedExamsCount={selectedExamIds.length}
                    sectorName={sector.name}
                    onStart={handleStartSimulator}
                    starting={starting}
                    canStart={selectedExamIds.length >= 2}
                  />
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}