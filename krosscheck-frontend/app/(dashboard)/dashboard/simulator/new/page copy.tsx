// app/dashboard/simulator/new/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/use-toast';
import { simulatorService } from '@/lib/services/simulator.service';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/system/slider';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Loader2, 
  Play, 
  Settings, 
  BookOpen, 
  Target, 
  Clock, 
  Lightbulb,
  Info,
  AlertTriangle,
  Crown
} from 'lucide-react';
import { 
  StartSimulatorDto, 
  Sector, 
  SectorExam, 
  SimulatorAvailability 
} from '@/types/simulator';

// Default difficulty presets (fallback if API fails)
const DEFAULT_DIFFICULTY_PRESETS = {
  REALISTIC: { easy: 30, medium: 50, hard: 20 },
  BALANCED: { easy: 40, medium: 40, hard: 20 },
  CHALLENGING: { easy: 20, medium: 40, hard: 40 },
  EASY_PRACTICE: { easy: 70, medium: 25, hard: 5 },
  ALL_DIFFICULTIES: { easy: 33.33, medium: 33.33, hard: 33.34 }
};

export default function NewSimulatorPage() {
  const router = useRouter();
  const { toast } = useToast();

  // State for sectors and exams
  const [sectors, setSectors] = useState<Sector[]>([]);
  const [selectedSector, setSelectedSector] = useState<Sector | null>(null);
  const [availableExams, setAvailableExams] = useState<SectorExam[]>([]);
  const [availability, setAvailability] = useState<SimulatorAvailability | null>(null);
  const [difficultyPresets, setDifficultyPresets] = useState<any>(DEFAULT_DIFFICULTY_PRESETS);

  // Loading states
  const [loading, setLoading] = useState(true);
  const [loadingExams, setLoadingExams] = useState(false);
  const [starting, setStarting] = useState(false);

  // Form state
  const [selectedExamIds, setSelectedExamIds] = useState<string[]>([]);
  const [totalQuestions, setTotalQuestions] = useState(20);
  const [duration, setDuration] = useState(30); // minutes
  const [difficultyMode, setDifficultyMode] = useState<'BALANCED' | 'REALISTIC' | 'CUSTOM' | 'ALL_DIFFICULTIES' | 'CHALLENGING' | 'EASY_PRACTICE'>('REALISTIC');
  const [practiceMode, setPracticeMode] = useState(false);
  const [allowReview, setAllowReview] = useState(true);
  const [timed, setTimed] = useState(true);

  // Custom distribution state
  const [useCustomDistribution, setUseCustomDistribution] = useState(false);
  const [customDistribution, setCustomDistribution] = useState<Record<string, number>>({});
  const [customDifficulty, setCustomDifficulty] = useState({ easy: 40, medium: 40, hard: 20 });

  // Load initial data
  useEffect(() => {
    loadInitialData();
  }, []);

  // Load exams when sector changes
  useEffect(() => {
    if (selectedSector) {
      loadSectorData(selectedSector.id);
    }
  }, [selectedSector]);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      
      // Load sectors
      const sectorsData = await simulatorService.getSectors();
      setSectors(sectorsData.filter((s: Sector) => s.isActive));

      // Try to load difficulty presets, but don't fail if it errors
      try {
        const presetsData = await simulatorService.getDifficultyPresets();
        setDifficultyPresets(presetsData);
      } catch (presetsError) {
        console.warn('Failed to load difficulty presets, using defaults:', presetsError);
        // Keep using DEFAULT_DIFFICULTY_PRESETS
      }
      
    } catch (error: any) {
      toast({
        title: "Error loading data",
        description: error.response?.data?.message || 'Failed to load sectors',
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const loadSectorData = async (sectorId: string) => {
    try {
      setLoadingExams(true);
      const [examsData, availabilityData] = await Promise.all([
        simulatorService.getSectorExams(sectorId),
        simulatorService.checkAvailability(sectorId)
      ]);
      
      setAvailableExams(examsData);
      setAvailability(availabilityData);

      // Reset selections
      setSelectedExamIds([]);
      setCustomDistribution({});
    } catch (error: any) {
      toast({
        title: "Error loading exams",
        description: error.response?.data?.message || 'Failed to load exam data',
        variant: "destructive"
      });
    } finally {
      setLoadingExams(false);
    }
  };

  const handleExamToggle = (examId: string) => {
    setSelectedExamIds(prev => {
      if (prev.includes(examId)) {
        // Remove exam and its custom distribution
        const newDistribution = { ...customDistribution };
        delete newDistribution[examId];
        setCustomDistribution(newDistribution);
        return prev.filter(id => id !== examId);
      } else {
        return [...prev, examId];
      }
    });
  };

  const handleCustomDistributionChange = (examId: string, value: number) => {
    setCustomDistribution(prev => ({
      ...prev,
      [examId]: value
    }));
  };

  const handleDifficultyPresetChange = (preset: string) => {
    setDifficultyMode(preset as typeof difficultyMode);
    if (preset !== 'CUSTOM' && difficultyPresets[preset]) {
      setCustomDifficulty(difficultyPresets[preset]);
    }
  };

  const validateForm = (): string | null => {
    if (!selectedSector) {
      return "Please select a sector";
    }

    if (selectedExamIds.length < 2) {
      return "Please select at least 2 exams";
    }

    if (selectedExamIds.length > 8) {
      return "Maximum 8 exams allowed";
    }

    if (totalQuestions < 10 || totalQuestions > 200) {
      return "Total questions must be between 10 and 200";
    }

    if (useCustomDistribution) {
      const total = Object.values(customDistribution).reduce((sum, val) => sum + val, 0);
      if (total !== totalQuestions) {
        return `Custom distribution must equal total questions (${total} ≠ ${totalQuestions})`;
      }
    }

    if (difficultyMode === 'CUSTOM') {
      const diffTotal = customDifficulty.easy + customDifficulty.medium + customDifficulty.hard;
      if (diffTotal !== 100) {
        return `Difficulty percentages must sum to 100% (current: ${diffTotal}%)`;
      }
    }

    return null;
  };

  const handleStartSimulator = async () => {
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
        sectorId: selectedSector!.id,
        examIds: selectedExamIds,
        totalQuestions,
        difficultyMode,
        practiceMode,
        allowReview,
        timed
      };

      // Add optional fields
      if (timed && duration) {
        dto.duration = duration * 60; // Convert to seconds
      }

      if (useCustomDistribution && Object.keys(customDistribution).length > 0) {
        dto.distribution = customDistribution;
      }

      if (difficultyMode === 'CUSTOM') {
        dto.difficultyDistribution = customDifficulty;
      }

      const result = await simulatorService.start(dto);

      toast({
        title: "Simulator started!",
        description: `${result.totalQuestions} questions • ${result.totalPossiblePoints} points`,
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
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Start New Simulator</h1>
        <p className="text-gray-600">Configure your practice session</p>
      </div>

      {/* Step 1: Select Sector */}
      <Card>
        <CardHeader>
          <CardTitle>Step 1: Select Sector</CardTitle>
          <CardDescription>Choose the examination sector you want to practice</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sectors.map(sector => (
              <Card
                key={sector.id}
                className={`cursor-pointer transition-all hover:shadow-md ${
                  selectedSector?.id === sector.id 
                    ? 'ring-2 ring-blue-500 bg-blue-50' 
                    : 'hover:bg-gray-50'
                }`}
                onClick={() => setSelectedSector(sector)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg flex items-center gap-2">
                        {sector.name}
                        {sector.isPremium && (
                          <Crown className="h-4 w-4 text-yellow-500" />
                        )}
                      </h3>
                      <p className="text-sm text-gray-600 mt-1">{sector.description}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge variant="outline">{sector.code}</Badge>
                        {sector.isPremium && (
                          <Badge className="bg-yellow-100 text-yellow-800">Premium</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Availability Check */}
      {selectedSector && availability && (
        <>
          {!availability.canStart && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                {availability.reason || 'Cannot start simulator in this sector'}
                {availability.isPremium && !availability.hasSubscription && (
                  <div className="mt-2">
                    <Button size="sm" className="bg-yellow-600">
                      <Crown className="h-4 w-4 mr-2" />
                      Subscribe to Access
                    </Button>
                  </div>
                )}
              </AlertDescription>
            </Alert>
          )}

          {availability.canStart && availability.activeSessionsCount > 0 && (
            <Alert className="bg-blue-50 border-blue-200">
              <Info className="h-4 w-4 text-blue-600" />
              <AlertDescription className="text-blue-800">
                You have {availability.activeSessionsCount} active simulator(s). 
                Maximum {availability.maxActiveSessions} allowed.
              </AlertDescription>
            </Alert>
          )}
        </>
      )}

      {/* Step 2: Select Exams */}
      {selectedSector && availability?.canStart && (
        <Card>
          <CardHeader>
            <CardTitle>Step 2: Select Exams/Subjects</CardTitle>
            <CardDescription>
              Choose 2-8 exams to include in your simulator ({selectedExamIds.length} selected)
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loadingExams ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
              </div>
            ) : (
              <div className="space-y-3">
                {availableExams.map(exam => (
                  <div
                    key={exam.id}
                    className="flex items-start gap-3 p-4 border rounded-lg hover:bg-gray-50"
                  >
                    <Checkbox
                      id={`exam-${exam.id}`}
                      checked={selectedExamIds.includes(exam.id)}
                      onCheckedChange={() => handleExamToggle(exam.id)}
                    />
                    <div className="flex-1">
                      <Label htmlFor={`exam-${exam.id}`} className="cursor-pointer">
                        <div className="font-medium">{exam.title}</div>
                        <div className="text-sm text-gray-600">{exam.description}</div>
                        <div className="flex items-center gap-2 mt-2">
                          <Badge variant="outline">{exam.totalQuestions} questions</Badge>
                          <Badge variant="outline">
                            Easy: {exam.difficultyBreakdown.EASY}
                          </Badge>
                          <Badge variant="outline">
                            Medium: {exam.difficultyBreakdown.MEDIUM}
                          </Badge>
                          <Badge variant="outline">
                            Hard: {exam.difficultyBreakdown.HARD}
                          </Badge>
                        </div>
                      </Label>

                      {/* Custom distribution input */}
                      {useCustomDistribution && selectedExamIds.includes(exam.id) && (
                        <div className="mt-3">
                          <Label className="text-sm">Questions from this exam:</Label>
                          <Input
                            type="number"
                            min="1"
                            max={totalQuestions}
                            value={customDistribution[exam.id] || 0}
                            onChange={(e) => handleCustomDistributionChange(exam.id, parseInt(e.target.value) || 0)}
                            className="w-24 mt-1"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Step 3: Configuration */}
      {selectedExamIds.length >= 2 && (
        <Card>
          <CardHeader>
            <CardTitle>Step 3: Configure Simulator</CardTitle>
            <CardDescription>Customize your practice session</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="basic" className="space-y-4">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="basic">
                  <Settings className="h-4 w-4 mr-2" />
                  Basic
                </TabsTrigger>
                <TabsTrigger value="difficulty">
                  <Target className="h-4 w-4 mr-2" />
                  Difficulty
                </TabsTrigger>
                <TabsTrigger value="advanced">
                  <BookOpen className="h-4 w-4 mr-2" />
                  Advanced
                </TabsTrigger>
              </TabsList>

              {/* Basic Settings */}
              <TabsContent value="basic" className="space-y-6">
                {/* Total Questions */}
                <div className="space-y-2">
                  <Label>Total Questions: {totalQuestions}</Label>
                  <Slider
                    min={10}
                    max={200}
                    step={5}
                    value={[totalQuestions]}
                    onValueChange={([value]) => setTotalQuestions(value)}
                  />
                  <p className="text-sm text-gray-600">
                    Range: 10 - 200 questions
                  </p>
                </div>

                {/* Timer Settings */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="timed"
                      checked={timed}
                      onCheckedChange={(checked) => setTimed(checked as boolean)}
                    />
                    <Label htmlFor="timed" className="cursor-pointer">
                      Enable timer
                    </Label>
                  </div>

                  {timed && (
                    <div className="ml-6 space-y-2">
                      <Label>Duration: {duration} minutes</Label>
                      <Slider
                        min={5}
                        max={180}
                        step={5}
                        value={[duration]}
                        onValueChange={([value]) => setDuration(value)}
                      />
                      <p className="text-sm text-gray-600">
                        Recommended: {Math.ceil(totalQuestions * 1.5)} minutes 
                        (1.5 min per question)
                      </p>
                    </div>
                  )}
                </div>

                {/* Practice Mode */}
                <div className="space-y-3">
                  <div className="flex items-start gap-2">
                    <Checkbox
                      id="practiceMode"
                      checked={practiceMode}
                      onCheckedChange={(checked) => setPracticeMode(checked as boolean)}
                    />
                    <div>
                      <Label htmlFor="practiceMode" className="cursor-pointer flex items-center gap-2">
                        <Lightbulb className="h-4 w-4 text-yellow-500" />
                        Practice Mode
                      </Label>
                      <p className="text-sm text-gray-600 mt-1">
                        Get instant feedback with correct answers and explanations after each question
                      </p>
                    </div>
                  </div>
                </div>

                {/* Allow Review */}
                <div className="flex items-start gap-2">
                  <Checkbox
                    id="allowReview"
                    checked={allowReview}
                    onCheckedChange={(checked) => setAllowReview(checked as boolean)}
                  />
                  <div>
                    <Label htmlFor="allowReview" className="cursor-pointer">
                      Allow answer review after submission
                    </Label>
                    <p className="text-sm text-gray-600 mt-1">
                      View all questions with correct answers and explanations after completing the simulator
                    </p>
                  </div>
                </div>
              </TabsContent>

              {/* Difficulty Settings */}
              <TabsContent value="difficulty" className="space-y-6">
                <div className="space-y-4">
                  <Label>Difficulty Distribution Mode</Label>
                  
                  {/* Preset Modes */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {Object.entries(difficultyPresets).map(([preset, distribution]: [string, any]) => (
                      <Card
                        key={preset}
                        className={`cursor-pointer transition-all ${
                          difficultyMode === preset
                            ? 'ring-2 ring-blue-500 bg-blue-50'
                            : 'hover:bg-gray-50'
                        }`}
                        onClick={() => handleDifficultyPresetChange(preset)}
                      >
                        <CardContent className="p-4">
                          <h4 className="font-medium mb-2">
                            {preset.replace(/_/g, ' ')}
                          </h4>
                          <div className="text-sm text-gray-600 space-y-1">
                            <div>Easy: {distribution.easy}%</div>
                            <div>Medium: {distribution.medium}%</div>
                            <div>Hard: {distribution.hard}%</div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}

                    {/* Custom Mode */}
                    <Card
                      className={`cursor-pointer transition-all ${
                        difficultyMode === 'CUSTOM'
                          ? 'ring-2 ring-blue-500 bg-blue-50'
                          : 'hover:bg-gray-50'
                      }`}
                      onClick={() => setDifficultyMode('CUSTOM')}
                    >
                      <CardContent className="p-4">
                        <h4 className="font-medium mb-2">CUSTOM</h4>
                        <p className="text-sm text-gray-600">
                          Set your own difficulty percentages
                        </p>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Custom Difficulty Sliders */}
                  {difficultyMode === 'CUSTOM' && (
                    <div className="space-y-4 p-4 border rounded-lg bg-gray-50">
                      <div className="space-y-2">
                        <Label>Easy: {customDifficulty.easy}%</Label>
                        <Slider
                          min={0}
                          max={100}
                          value={[customDifficulty.easy]}
                          onValueChange={([value]) => setCustomDifficulty(prev => ({ ...prev, easy: value }))}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Medium: {customDifficulty.medium}%</Label>
                        <Slider
                          min={0}
                          max={100}
                          value={[customDifficulty.medium]}
                          onValueChange={([value]) => setCustomDifficulty(prev => ({ ...prev, medium: value }))}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Hard: {customDifficulty.hard}%</Label>
                        <Slider
                          min={0}
                          max={100}
                          value={[customDifficulty.hard]}
                          onValueChange={([value]) => setCustomDifficulty(prev => ({ ...prev, hard: value }))}
                        />
                      </div>
                      <div className="text-sm text-gray-600">
                        Total: {customDifficulty.easy + customDifficulty.medium + customDifficulty.hard}%
                        {customDifficulty.easy + customDifficulty.medium + customDifficulty.hard !== 100 && (
                          <span className="text-red-600 ml-2">
                            (Must equal 100%)
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </TabsContent>

              {/* Advanced Settings */}
              <TabsContent value="advanced" className="space-y-6">
                {/* Custom Distribution Toggle */}
                <div className="flex items-start gap-2">
                  <Checkbox
                    id="customDistribution"
                    checked={useCustomDistribution}
                    onCheckedChange={(checked) => setUseCustomDistribution(checked as boolean)}
                  />
                  <div>
                    <Label htmlFor="customDistribution" className="cursor-pointer">
                      Use custom exam distribution
                    </Label>
                    <p className="text-sm text-gray-600 mt-1">
                      Manually specify how many questions from each selected exam
                    </p>
                  </div>
                </div>

                {useCustomDistribution && (
                  <Alert>
                    <Info className="h-4 w-4" />
                    <AlertDescription>
                      Go back to Step 2 to set questions per exam. 
                      Total must equal {totalQuestions} questions.
                      <div className="mt-2 text-sm">
                        Current total: {Object.values(customDistribution).reduce((a, b) => a + b, 0)}
                      </div>
                    </AlertDescription>
                  </Alert>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}

      {/* Summary & Start Button */}
      {selectedExamIds.length >= 2 && (
        <Card className="bg-blue-50 border-blue-200">
          <CardHeader>
            <CardTitle className="text-blue-900">Ready to Start?</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <div className="text-gray-600">Sector</div>
                <div className="font-medium">{selectedSector?.name}</div>
              </div>
              <div>
                <div className="text-gray-600">Exams</div>
                <div className="font-medium">{selectedExamIds.length} selected</div>
              </div>
              <div>
                <div className="text-gray-600">Questions</div>
                <div className="font-medium">{totalQuestions}</div>
              </div>
              <div>
                <div className="text-gray-600">Duration</div>
                <div className="font-medium">
                  {timed ? `${duration} minutes` : 'Unlimited'}
                </div>
              </div>
              <div>
                <div className="text-gray-600">Difficulty</div>
                <div className="font-medium">{difficultyMode}</div>
              </div>
              <div>
                <div className="text-gray-600">Mode</div>
                <div className="font-medium">
                  {practiceMode ? 'Practice' : 'Standard'}
                </div>
              </div>
            </div>

            <Button
              onClick={handleStartSimulator}
              disabled={starting || selectedExamIds.length < 2}
              size="lg"
              className="w-full bg-blue-600 hover:bg-blue-700"
            >
              {starting ? (
                <Loader2 className="h-5 w-5 animate-spin mr-2" />
              ) : (
                <Play className="h-5 w-5 mr-2" />
              )}
              Start Simulator
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}