// app/dashboard/simulator/new/[sectorId]/page.tsx - Sector Detail Page
'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/use-toast';
import { simulatorService } from '@/lib/services/simulator.service';
import { getSectorById } from '@/lib/services/sectors';
import { subscriptionService } from '@/lib/services/subscriptions';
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
    Crown,
    ChevronDown,
    X,
    ArrowLeft
} from 'lucide-react';
import {
    StartSimulatorDto,
    SectorExam,
    SimulatorAvailability
} from '@/types/simulator';
import { Sector } from '@/types/sector';
import Link from 'next/link';
import SectorHero from '../../components/SectorHero';

// Custom Dropdown Component for Exams
const ExamDropdown = ({
    exams,
    selectedExamIds,
    onSelectExam,
    sectorCode,
}: {
    exams: SectorExam[];
    selectedExamIds: string[];
    onSelectExam: (examId: string) => void;
    sectorCode?: string;
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState('');

    const filteredExams = exams.filter(exam =>
        exam.title.toLowerCase().includes(search.toLowerCase()) ||
        exam.code.toLowerCase().includes(search.toLowerCase())
    );

    const selectedExams = exams.filter(exam => selectedExamIds.includes(exam.id));

    // For JAMB, ensure English is always first in display
    const getOrderedExams = () => {
        if (sectorCode === 'JAMB') {
            const englishExam = exams.find(e => e.code === 'ENG' || e.title.toLowerCase().includes('english'));
            const otherExams = selectedExams.filter(e => e !== englishExam);
            return englishExam && selectedExams.includes(englishExam)
                ? [englishExam, ...otherExams]
                : selectedExams;
        }
        return selectedExams;
    };

    const orderedSelectedExams = getOrderedExams();

    return (
        <div className="relative">
            {/* Selected Exams Badges */}
            {orderedSelectedExams.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-3">
                    {orderedSelectedExams.map(exam => (
                        <Badge key={exam.id} className="flex items-center gap-1 px-3 py-1.5">
                            {exam.code || exam.title.substring(0, 10)}
                            <X
                                className="h-3 w-3 cursor-pointer hover:text-red-500"
                                onClick={() => onSelectExam(exam.id)}
                            />
                        </Badge>
                    ))}
                </div>
            )}

            {/* Dropdown Trigger */}
            <div className="relative">
                <button
                    type="button"
                    onClick={() => setIsOpen(!isOpen)}
                    className="w-full px-4 py-3 text-left border rounded-lg bg-white flex items-center justify-between hover:bg-gray-50 transition-colors"
                >
                    <div className="flex items-center gap-2">
                        <span className="text-gray-500">
                            {selectedExamIds.length === 0
                                ? "Select exams..."
                                : `${selectedExamIds.length} exam${selectedExamIds.length !== 1 ? 's' : ''} selected`}
                        </span>
                        {sectorCode === 'JAMB' && selectedExamIds.length > 0 && (
                            <span className="text-xs text-blue-600">(English required for JAMB)</span>
                        )}
                    </div>
                    <ChevronDown className={`h-5 w-5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Dropdown Menu */}
                {isOpen && (
                    <div className="absolute z-10 w-full mt-1 bg-white border rounded-lg shadow-lg">
                        <div className="p-2 border-b">
                            <Input
                                placeholder="Search exams..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="border-gray-300"
                                autoFocus
                            />
                        </div>

                        <div className="max-h-64 overflow-y-auto">
                            {filteredExams.map(exam => {
                                const isSelected = selectedExamIds.includes(exam.id);
                                const isEnglish = sectorCode === 'JAMB' &&
                                    (exam.code === 'ENG' || exam.title.toLowerCase().includes('english'));

                                return (
                                    <div
                                        key={exam.id}
                                        className={`px-4 py-3 cursor-pointer hover:bg-gray-50 flex items-center justify-between ${isSelected ? 'bg-blue-50' : ''
                                            } ${isEnglish ? 'border-l-4 border-blue-500' : ''}`}
                                        onClick={() => {
                                            onSelectExam(exam.id);
                                            if (!isSelected && search) {
                                                setSearch('');
                                            }
                                        }}
                                    >
                                        <div className="flex-1">
                                            <div className="font-medium flex items-center gap-2">
                                                {exam.title}
                                                {isEnglish && (
                                                    <Badge variant="outline" className="text-xs">
                                                        Required
                                                    </Badge>
                                                )}
                                            </div>
                                            <div className="text-sm text-gray-600 mt-1">{exam.description}</div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Badge variant="outline" className="text-xs">
                                                {exam.totalQuestions} Qs
                                            </Badge>
                                            {isSelected && (
                                                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}

                            {filteredExams.length === 0 && (
                                <div className="px-4 py-3 text-gray-500 text-center">
                                    No exams found
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

// Custom Hero Component for Sector - Based on the ElegantHeroBanner
<div className="px-4 pt-4">
    <SectorHero />
</div>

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
    const [showAdvanced, setShowAdvanced] = useState(false);

    // Form state
    const [selectedExamIds, setSelectedExamIds] = useState<string[]>([]);
    const [totalQuestions, setTotalQuestions] = useState(20);
    const [duration, setDuration] = useState(30);
    const [difficultyMode, setDifficultyMode] = useState<'BALANCED' | 'REALISTIC' | 'CUSTOM' | 'ALL_DIFFICULTIES' | 'CHALLENGING' | 'EASY_PRACTICE'>('BALANCED');
    const [practiceMode, setPracticeMode] = useState(false);
    const [allowReview, setAllowReview] = useState(true);
    const [timed, setTimed] = useState(true);

    // Custom distribution state
    const [useCustomDistribution, setUseCustomDistribution] = useState(false);
    const [customDistribution, setCustomDistribution] = useState<Record<string, number>>({});
    const [customDifficulty, setCustomDifficulty] = useState({ easy: 40, medium: 40, hard: 20 });

    // Load sector data
    useEffect(() => {
        if (params.sectorId) {
            loadSectorData(params.sectorId as string);
        }
    }, [params.sectorId]);

    const loadSectorData = async (sectorId: string) => {
        try {
            setLoading(true);

            // Load sector data
            const sectorData = await getSectorById(sectorId);
            setSector(sectorData);

            // Check subscription access for this sector
            if (sectorData.isPremium) {
                const accessResult = await subscriptionService.checkAccess(sectorId);
                setHasSubscription(accessResult.hasAccess);
            } else {
                setHasSubscription(true); // Free sectors are always accessible
            }

            // Load exams and availability in parallel
            try {
                setLoadingExams(true);
                const [examsData, availabilityData] = await Promise.all([
                    simulatorService.getSectorExams(sectorId),
                    simulatorService.checkAvailability(sectorId)
                ]);

                setAvailableExams(examsData);
                setAvailability(availabilityData);

                // Auto-select English for JAMB if available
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
                    description: "Could not load available exams for this sector",
                    variant: "destructive"
                });
            }

        } catch (error: any) {
            console.error('Error loading sector:', error);
            toast({
                title: "Error loading sector",
                description: error.response?.data?.message || 'Sector not found or access denied',
                variant: "destructive"
            });
            router.push('/dashboard/simulator/new');
        } finally {
            setLoading(false);
            setLoadingExams(false);
        }
    };

    const handleExamSelect = (examId: string) => {
        // Get the exam object
        const selectedExam = availableExams.find(e => e.id === examId);

        // JAMB specific logic
        if (sector?.code === 'JAMB' && selectedExam) {
            const isEnglish = selectedExam.code === 'ENG' ||
                selectedExam.title.toLowerCase().includes('english');

            setSelectedExamIds(prev => {
                // If selecting English
                if (isEnglish) {
                    if (prev.includes(examId)) {
                        // Removing English - remove it
                        return prev.filter(id => id !== examId);
                    } else {
                        // Adding English - put it first
                        return [examId, ...prev.filter(id => id !== examId)];
                    }
                }
                // For other subjects
                else {
                    if (prev.includes(examId)) {
                        // Removing subject
                        return prev.filter(id => id !== examId);
                    } else {
                        // Adding subject - ensure English stays first if exists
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
        }
        // Normal logic for other sectors
        else {
            setSelectedExamIds(prev =>
                prev.includes(examId)
                    ? prev.filter(id => id !== examId)
                    : [...prev, examId]
            );
        }
    };

    const handleCustomDistributionChange = (examId: string, value: number) => {
        setCustomDistribution(prev => ({
            ...prev,
            [examId]: value
        }));
    };

    const handleDifficultyPresetChange = (preset: string) => {
        setDifficultyMode(preset as typeof difficultyMode);
    };

    const handleSubscribe = async () => {
        if (!sector) return;

        try {
            toast({
                title: "Redirecting to subscription...",
                description: "You'll be redirected to the subscription page",
            });

            // Redirect to subscription page with return URL
            router.push(`/subscription?sectorId=${sector.id}&returnUrl=/dashboard/simulator/new/${sector.id}`);

        } catch (error) {
            toast({
                title: "Error",
                description: "Could not redirect to subscription page",
                variant: "destructive"
            });
        }
    };

    const validateForm = (): string | null => {
        if (!sector) {
            return "Sector not found";
        }

        if (selectedExamIds.length < 2) {
            return "Please select at least 2 exams";
        }

        if (sector.code === 'JAMB' && selectedExamIds.length !== 4) {
            return "JAMB requires exactly 4 subjects (English + 3 others)";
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

            if (useCustomDistribution && Object.keys(customDistribution).length > 0) {
                dto.distribution = customDistribution;
            }

            if (difficultyMode === 'CUSTOM') {
                dto.difficultyDistribution = customDifficulty;
            }

            const result = await simulatorService.start(dto);

            toast({
                title: "Simulator Started!",
                description: `Starting with ${result.totalQuestions} questions`,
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

    return (
        <div className="container mx-auto p-4 md:p-6 space-y-8">
            {/* Hero Section */}
            <SectorHero
                sector={sector}
                hasSubscription={hasSubscription}
                onSubscribe={handleSubscribe}
            />

            {/* Check if user can access this sector */}
            {sector.isPremium && !hasSubscription ? (
                <Alert className="bg-yellow-50 border-yellow-200">
                    <Crown className="h-4 w-4 text-yellow-600" />
                    <AlertDescription className="text-yellow-800">
                        This is a premium sector. Please subscribe to access simulators.
                    </AlertDescription>
                </Alert>
            ) : availability && !availability.canStart ? (
                <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                        {availability.reason || 'Cannot start simulator at this time'}
                    </AlertDescription>
                </Alert>
            ) : canAccess ? (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Left Column - Step 2: Select Exams */}
                    <div className="lg:col-span-2 space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-xl">Step 2: Select Exams</CardTitle>
                                <CardDescription>
                                    {sector.code === 'JAMB'
                                        ? "Select English (required) and 3 other subjects"
                                        : "Choose 2-8 exams for your simulator"}
                                    {selectedExamIds.length > 0 && (
                                        <span className="ml-2 text-blue-600">
                                            ({selectedExamIds.length} selected)
                                        </span>
                                    )}
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                {loadingExams ? (
                                    <div className="flex items-center justify-center py-8">
                                        <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
                                    </div>
                                ) : availableExams.length === 0 ? (
                                    <Alert>
                                        <Info className="h-4 w-4" />
                                        <AlertDescription>
                                            No exams available for this sector yet.
                                        </AlertDescription>
                                    </Alert>
                                ) : (
                                    <div className="space-y-4">
                                        <ExamDropdown
                                            exams={availableExams}
                                            selectedExamIds={selectedExamIds}
                                            onSelectExam={handleExamSelect}
                                            sectorCode={sector.code}
                                        />

                                        {/* Exam Requirements Info */}
                                        {sector.code === 'JAMB' && (
                                            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                                                <div className="flex items-start gap-2">
                                                    <Info className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                                                    <div className="text-sm text-blue-800">
                                                        <p className="font-medium">JAMB Requirements:</p>
                                                        <ul className="list-disc list-inside mt-1 space-y-1">
                                                            <li>English Language is compulsory and always appears first</li>
                                                            <li>Select 3 additional subjects from your field of study</li>
                                                            <li>Total of 4 subjects required</li>
                                                        </ul>
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        {/* Selected Exams Details */}
                                        {selectedExamIds.length > 0 && (
                                            <div className="space-y-3">
                                                <h4 className="font-medium">Selected Exams Preview:</h4>
                                                {availableExams
                                                    .filter(exam => selectedExamIds.includes(exam.id))
                                                    .map((exam, index) => (
                                                        <div key={exam.id} className="p-3 border rounded-lg bg-gray-50">
                                                            <div className="font-medium">
                                                                {index + 1}. {exam.title}
                                                                <span className="text-sm text-gray-600 ml-2">({exam.code})</span>
                                                            </div>
                                                            <div className="text-sm text-gray-600 mt-1">
                                                                {exam.description || `Total questions: ${exam.totalQuestions}`}
                                                            </div>
                                                            <div className="flex gap-2 mt-2">
                                                                <Badge variant="outline" className="text-xs">
                                                                    Easy: {exam.difficultyBreakdown?.EASY || 0}
                                                                </Badge>
                                                                <Badge variant="outline" className="text-xs">
                                                                    Medium: {exam.difficultyBreakdown?.MEDIUM || 0}
                                                                </Badge>
                                                                <Badge variant="outline" className="text-xs">
                                                                    Hard: {exam.difficultyBreakdown?.HARD || 0}
                                                                </Badge>
                                                            </div>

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
                                                    ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Advanced Settings */}
                        {selectedExamIds.length >= 2 && (
                            <Card>
                                <CardHeader className="cursor-pointer" onClick={() => setShowAdvanced(!showAdvanced)}>
                                    <div className="flex items-center justify-between">
                                        <CardTitle className="text-xl">Advanced Configuration</CardTitle>
                                        <ChevronDown className={`h-5 w-5 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
                                    </div>
                                    <CardDescription>
                                        Additional settings for your simulator
                                    </CardDescription>
                                </CardHeader>

                                {showAdvanced && (
                                    <CardContent className="space-y-4">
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
                                            <TabsContent value="basic" className="space-y-4">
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
                                            <TabsContent value="difficulty" className="space-y-4">
                                                <div className="space-y-2">
                                                    <Label>Difficulty Distribution Mode</Label>
                                                    <select
                                                        className="w-full p-2 border rounded-lg"
                                                        value={difficultyMode}
                                                        onChange={(e) => handleDifficultyPresetChange(e.target.value)}
                                                    >
                                                        <option value="BALANCED">Balanced (40% Easy, 40% Medium, 20% Hard)</option>
                                                        <option value="REALISTIC">Realistic (30% Easy, 50% Medium, 20% Hard)</option>
                                                        <option value="EASY_PRACTICE">Easy Practice (70% Easy, 25% Medium, 5% Hard)</option>
                                                        <option value="CHALLENGING">Challenging (20% Easy, 40% Medium, 40% Hard)</option>
                                                        <option value="ALL_DIFFICULTIES">All Difficulties (Equal distribution)</option>
                                                        <option value="CUSTOM">Custom (Set your own distribution)</option>
                                                    </select>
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
                                            </TabsContent>

                                            {/* Advanced Settings */}
                                            <TabsContent value="advanced" className="space-y-4">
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
                                )}
                            </Card>
                        )}
                    </div>

                    {/* Right Column - Step 3: Configuration */}
                    <div className="lg:col-span-1">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-xl">Step 3: Configure</CardTitle>
                                <CardDescription>Set up your simulator</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {/* Quick Configuration */}
                                <div className="space-y-4">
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
                                    </div>

                                    {/* Timer */}
                                    <div className="space-y-3">
                                        <div className="flex items-center gap-2">
                                            <Checkbox
                                                id="timed"
                                                checked={timed}
                                                onCheckedChange={(checked) => setTimed(checked as boolean)}
                                            />
                                            <Label htmlFor="timed">Enable Timer</Label>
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
                                            </div>
                                        )}
                                    </div>

                                    {/* Practice Mode */}
                                    <div className="flex items-start gap-2">
                                        <Checkbox
                                            id="practiceMode"
                                            checked={practiceMode}
                                            onCheckedChange={(checked) => setPracticeMode(checked as boolean)}
                                        />
                                        <div>
                                            <Label htmlFor="practiceMode" className="cursor-pointer">
                                                Practice Mode
                                            </Label>
                                            <p className="text-sm text-gray-600">
                                                Get instant feedback after each question
                                            </p>
                                        </div>
                                    </div>

                                    {/* Difficulty Mode */}
                                    <div className="space-y-2">
                                        <Label>Difficulty</Label>
                                        <select
                                            className="w-full p-2 border rounded-lg"
                                            value={difficultyMode}
                                            onChange={(e) => handleDifficultyPresetChange(e.target.value)}
                                        >
                                            <option value="BALANCED">Balanced</option>
                                            <option value="REALISTIC">Realistic</option>
                                            <option value="EASY_PRACTICE">Easy Practice</option>
                                            <option value="CHALLENGING">Challenging</option>
                                            <option value="ALL_DIFFICULTIES">All Difficulties</option>
                                        </select>
                                    </div>
                                </div>

                                {/* Summary */}
                                {selectedExamIds.length >= 2 && (
                                    <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                                        <h4 className="font-medium text-blue-900 mb-2">Ready to Start?</h4>
                                        <div className="space-y-2 text-sm">
                                            <div className="flex justify-between">
                                                <span className="text-gray-600">Sector:</span>
                                                <span className="font-medium">{sector.name}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-600">Exams:</span>
                                                <span className="font-medium">{selectedExamIds.length} selected</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-600">Questions:</span>
                                                <span className="font-medium">{totalQuestions}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-600">Duration:</span>
                                                <span className="font-medium">
                                                    {timed ? `${duration} minutes` : 'Unlimited'}
                                                </span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-600">Difficulty:</span>
                                                <span className="font-medium">{difficultyMode}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-600">Mode:</span>
                                                <span className="font-medium">
                                                    {practiceMode ? 'Practice' : 'Standard'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Start Button */}
                                <Button
                                    onClick={handleStartSimulator}
                                    disabled={starting || selectedExamIds.length < 2}
                                    className="w-full mt-4"
                                    size="lg"
                                >
                                    {starting ? (
                                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                    ) : (
                                        <Play className="h-4 w-4 mr-2" />
                                    )}
                                    Start Simulator
                                </Button>

                                {/* Quick Access to Advanced */}
                                <Button
                                    variant="outline"
                                    className="w-full mt-2"
                                    onClick={() => setShowAdvanced(true)}
                                >
                                    <Settings className="h-4 w-4 mr-2" />
                                    Advanced Settings
                                </Button>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            ) : (
                <Alert className="bg-blue-50 border-blue-200">
                    <Info className="h-4 w-4 text-blue-600" />
                    <AlertDescription className="text-blue-800">
                        Please subscribe to access this premium sector's simulators.
                    </AlertDescription>
                </Alert>
            )}
        </div>
    );
}