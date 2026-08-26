'use client';

// app/dashboard/simulator/new/[sectorId]/page.tsx

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/use-toast';
import { simulatorService } from '@/lib/services/simulator.service';
import { getSectorById } from '@/lib/services/sectors';
import { subscriptionService } from '@/lib/services/subscriptions';
import { Loader2, AlertTriangle, Crown, Sparkles } from 'lucide-react';
import {
  StartSimulatorDto,
  SectorExam,
  SimulatorAvailability,
} from '@/types/simulator';
import { Sector } from '@/types/sector';
import SectorHero from '../../components/SectorHero';
import { ExamSelector } from '@/components/simulator/ExamSelector';
import { ConfigurationPanel } from '@/components/simulator/ConfigurationPanel';
import { useRequirePhone } from '@/hooks/useRequirePhone';
import { PhoneCollectionModal } from '@/components/PhoneCollectionModal';

export default function SectorSimulatorPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();

  /* ── Remote data ─────────────────────────────────────────── */
  const [sector, setSector] = useState<Sector | null>(null);
  const [availableExams, setAvailableExams] = useState<SectorExam[]>([]);
  const [availability, setAvailability] = useState<SimulatorAvailability | null>(null);
  const [hasSubscription, setHasSubscription] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingExams, setLoadingExams] = useState(false);
  const [starting, setStarting] = useState(false);

  /* ── Exam selection ──────────────────────────────────────── */
  const [selectedExamIds, setSelectedExamIds] = useState<string[]>([]);

  // Derived: full SectorExam objects for selected ids (needed by ConfigurationPanel)
  const selectedExams = availableExams.filter(e => selectedExamIds.includes(e.id));

  /* ── Simulator config ────────────────────────────────────── */
  const [totalQuestions, setTotalQuestions] = useState(40);
  const [duration, setDuration] = useState(60);
  const [timed, setTimed] = useState(true);
  const [practiceMode, setPracticeMode] = useState(false);
  const [difficultyMode, setDifficultyMode] = useState<
    'BALANCED' | 'REALISTIC' | 'CUSTOM' | 'ALL_DIFFICULTIES' | 'CHALLENGING' | 'EASY_PRACTICE'
  >('BALANCED');

  const { requirePhone, showModal, setShowModal, handlePhoneSaved } = useRequirePhone();

  // Per-exam question distribution  (examId → count)  — empty = auto
  const [distribution, setDistribution] = useState<Record<string, number>>({});

  // Custom difficulty split  (only used when difficultyMode === 'CUSTOM')
  const [difficultyDistribution, setDifficultyDistribution] = useState<{
    easy: number; medium: number; hard: number;
  }>({ easy: 40, medium: 40, hard: 20 });

  /* ── Load data ───────────────────────────────────────────── */
  useEffect(() => {
    if (params.sectorId) loadSectorData(params.sectorId as string);
  }, [params.sectorId]);

  const loadSectorData = async (sectorId: string) => {
    try {
      setLoading(true);
      const sectorData = await getSectorById(sectorId);
      setSector(sectorData);

      if (sectorData.isPremium) {
        const access = await subscriptionService.checkAccess(sectorId);
        setHasSubscription(access.hasAccess);
      } else {
        setHasSubscription(true);
      }

      setLoadingExams(true);
      const [examsData, availData] = await Promise.all([
        simulatorService.getSectorExams(sectorId),
        simulatorService.checkAvailability(sectorId),
      ]);
      setAvailableExams(examsData);
      setAvailability(availData);

      // Auto-select English for JAMB
      if (sectorData.code === 'JAMB') {
        const eng = examsData.find(
          e => e.code === 'ENG' || e.title.toLowerCase().includes('english')
        );
        if (eng) setSelectedExamIds([eng.id]);
      }
    } catch (err: any) {
      toast({
        title: 'Error loading sector',
        description: err.response?.data?.message || 'Sector not found',
        variant: 'destructive',
      });
      router.push('/dashboard/simulator/new');
    } finally {
      setLoading(false);
      setLoadingExams(false);
    }
  };

  /* ── Exam toggle ─────────────────────────────────────────── */
  const handleExamSelect = (examId: string) => {
    const exam = availableExams.find(e => e.id === examId);
    const isJAMB = sector?.code === 'JAMB';
    const isEnglish = exam &&
      (exam.code === 'ENG' || exam.title.toLowerCase().includes('english'));

    setSelectedExamIds(prev => {
      if (prev.includes(examId)) return prev.filter(id => id !== examId);

      if (isJAMB && isEnglish) return [examId, ...prev];

      const engId = isJAMB
        ? availableExams.find(e => e.code === 'ENG' || e.title.toLowerCase().includes('english'))?.id
        : undefined;

      if (isJAMB && engId && !prev.includes(engId)) {
        return [engId, ...prev, examId];
      }

      return [...prev, examId];
    });
  };

  /* ── Validation + start ──────────────────────────────────── */
  const validate = (): string | null => {
    if (!sector) return 'Sector not found';
    if (selectedExamIds.length < 2) return 'Select at least 2 exams';
    if (sector.code === 'JAMB' && selectedExamIds.length !== 4)
      return 'JAMB requires exactly 4 subjects (English + 3 others)';

    // When using custom per-exam distribution, validate the sum
    const hasCustomDist = Object.keys(distribution).length > 0;
    if (hasCustomDist) {
      const total = Object.values(distribution).reduce((a, b) => a + b, 0);
      if (total < 10) return 'Total questions must be at least 10';
    } else {
      if (totalQuestions < 10 || totalQuestions > 200)
        return 'Total questions must be between 10 and 200';
    }

    if (difficultyMode === 'CUSTOM') {
      const pct = difficultyDistribution.easy + difficultyDistribution.medium + difficultyDistribution.hard;
      if (Math.round(pct) !== 100) return 'Difficulty percentages must add up to 100%';
    }

    return null;
  };

  const handleStart = async () => {
    if (!sector) return;
    const err = validate();
    if (err) { toast({ title: 'Validation Error', description: err, variant: 'destructive' }); return; }

    try {
      setStarting(true);

      // Figure out effective total questions
      const hasCustomDist = Object.keys(distribution).length > 0;
      const effectiveTotal = hasCustomDist
        ? Object.values(distribution).reduce((a, b) => a + b, 0)
        : totalQuestions;

      const dto: StartSimulatorDto = {
        sectorId: sector.id,
        examIds: selectedExamIds,
        totalQuestions: effectiveTotal,
        difficultyMode,
        practiceMode,
        allowReview: true,
        timed,
        ...(timed && duration ? { duration: duration * 60 } : {}),
        ...(hasCustomDist ? { distribution } : {}),
        ...(difficultyMode === 'CUSTOM' ? { difficultyDistribution } : {}),
      };

      const result = await simulatorService.start(dto);

      toast({
        title: 'Simulator started!',
        description: `${result.totalQuestions} questions ready`,
        className: 'bg-green-50 text-green-800 border-green-200',
      });

      router.push(`/dashboard/simulator/${result.simulatorId}`);
    } catch (err: any) {
      toast({
        title: 'Error starting simulator',
        description: err.response?.data?.message || 'Failed to start simulator',
        variant: 'destructive',
      });
    } finally {
      setStarting(false);
    }
  };

  const handleSubscribe = () => {
    // 🔒 Check phone before subscription
    if (!requirePhone()) {
      return; // Modal will show
    }
    if (!sector) return;
    router.push(`/subscription?sectorId=${sector.id}&returnUrl=/dashboard/simulator/new/${sector.id}`);
  };

  /* ── UI states ───────────────────────────────────────────── */
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
    </div>
  );

  if (!sector) return (
    <div className="container mx-auto p-6">
      <div className="flex items-center gap-2 text-red-600">
        <AlertTriangle className="h-5 w-5" />
        <p>Sector not found</p>
      </div>
    </div>
  );

  const canAccess = !sector.isPremium || hasSubscription;
  const englishExam = availableExams.find(
    e => e.code === 'ENG' || e.title.toLowerCase().includes('english')
  );

  return (
    <div className="min-h-screen bg-[#f8f8f7]"
      style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap');`}</style>

      <div className="container mx-auto px-4 py-6 space-y-6">

        {/* Hero */}
        <SectorHero
          sector={sector}
          hasSubscription={hasSubscription}
          onSubscribe={handleSubscribe}
        />

        {/* Premium gate */}
        {sector.isPremium && !hasSubscription ? (
          <div className="border-2 border-amber-300 bg-amber-50 p-8 text-center space-y-4">
            <Crown className="h-10 w-10 text-amber-600 mx-auto" />
            <div>
              <h3 className="text-lg font-bold text-amber-900">Premium Sector</h3>
              <p className="text-amber-700 text-sm mt-1">Subscribe to unlock simulators for {sector.name}</p>
            </div>
            <button
              onClick={handleSubscribe}
              className="inline-flex items-center gap-2 bg-amber-600 hover:bg-amber-700
                text-white text-sm font-semibold px-5 py-2.5 transition-colors">
              <Sparkles className="h-4 w-4" />
              Subscribe Now
            </button>
          </div>

        ) : availability && !availability.canStart ? (
          <div className="flex items-center gap-3 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertTriangle className="h-4 w-4 flex-shrink-0" />
            {availability.reason || 'Cannot start simulator at this time'}
          </div>

        ) : canAccess ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6 items-start">

            {/* ── LEFT: Exam selector ── */}
            <div className="lg:col-span-2 bg-white border border-slate-200 shadow-sm overflow-hidden">

              {/* Header */}
              <div className="px-4 py-3 border-b border-slate-100">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Step 1</p>
                <h2 className="text-sm font-semibold text-slate-900 mt-0.5">Choose Exams</h2>
              </div>

              <div className="p-4">
                {loadingExams ? (
                  <div className="flex items-center justify-center py-16">
                    <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
                  </div>
                ) : availableExams.length === 0 ? (
                  <div className="text-center py-12">
                    <AlertTriangle className="h-8 w-8 text-slate-300 mx-auto mb-3" />
                    <p className="text-sm text-slate-500">No exams available for this sector</p>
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
              </div>
            </div>

            {/* ── RIGHT: Configuration ── */}
            <div className="lg:col-span-1 lg:sticky lg:top-6">
              <div className="mb-3 px-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Step 2</p>
                <h2 className="text-sm font-semibold text-slate-900 mt-0.5">Configure Simulator</h2>
              </div>

              <ConfigurationPanel
                /* questions */
                totalQuestions={totalQuestions}
                onTotalQuestionsChange={setTotalQuestions}
                /* per-exam split — pass FULL exam objects + setter */
                selectedExams={selectedExams}
                distribution={distribution}
                onDistributionChange={setDistribution}
                /* timer */
                duration={duration}
                onDurationChange={setDuration}
                timed={timed}
                onTimedChange={setTimed}
                /* mode */
                practiceMode={practiceMode}
                onPracticeModeChange={setPracticeMode}
                /* difficulty */
                difficultyMode={difficultyMode}
                onDifficultyModeChange={v =>
                  setDifficultyMode(v as typeof difficultyMode)
                }
                difficultyDistribution={difficultyDistribution}
                onDifficultyDistributionChange={setDifficultyDistribution}
                /* meta */
                selectedExamsCount={selectedExamIds.length}
                sectorName={sector.name}
                onStart={handleStart}
                starting={starting}
                canStart={selectedExamIds.length >= 2}
              />
            </div>
          </div>
        ) : null}
      </div>
      {/* Phone Collection Modal */}
      <PhoneCollectionModal
        open={showModal}
        onClose={() => setShowModal(false)}
        onSkip={() => setShowModal(false)}
        onSuccess={handlePhoneSaved}
      />
    </div>
  );
}