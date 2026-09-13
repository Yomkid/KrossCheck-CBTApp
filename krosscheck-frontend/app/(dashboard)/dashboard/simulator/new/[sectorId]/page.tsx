'use client';

// app/dashboard/simulator/new/[sectorId]/page.tsx

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/use-toast';
import { simulatorService } from '@/lib/services/simulator.service';
import { getSectorById } from '@/lib/services/sectors';
import { subscriptionService } from '@/lib/services/subscriptions';
import {
  Loader2,
  AlertTriangle,
  Crown,
  Sparkles,
  Play,
  XCircle,
} from 'lucide-react';

import {
  StartSimulatorDto,
  SectorExam,
  SimulatorAvailability,
  SimulatorSession,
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

  /* ──────────────────────────────────────────────────────────
     Remote data
  ────────────────────────────────────────────────────────── */

  const [sector, setSector] = useState<Sector | null>(null);

  const [availableExams, setAvailableExams] = useState<SectorExam[]>([]);

  const [availability, setAvailability] =
    useState<SimulatorAvailability | null>(null);

  const [hasSubscription, setHasSubscription] = useState(false);

  const [loading, setLoading] = useState(true);

  const [loadingExams, setLoadingExams] = useState(false);

  const [starting, setStarting] = useState(false);

  /* ──────────────────────────────────────────────────────────
     Active simulator sessions
  ────────────────────────────────────────────────────────── */

  const [activeSessions, setActiveSessions] = useState<
    SimulatorSession[]
  >([]);

  const [loadingActiveSessions, setLoadingActiveSessions] =
    useState(false);

  const [cancellingSessionId, setCancellingSessionId] =
    useState<string | null>(null);

  /* ──────────────────────────────────────────────────────────
     Exam selection
  ────────────────────────────────────────────────────────── */

  const [selectedExamIds, setSelectedExamIds] = useState<string[]>([]);

  const selectedExams = availableExams.filter((exam) =>
    selectedExamIds.includes(exam.id)
  );

  /* ──────────────────────────────────────────────────────────
     Simulator configuration
  ────────────────────────────────────────────────────────── */

  const [totalQuestions, setTotalQuestions] = useState(40);

  const [duration, setDuration] = useState(60);

  const [timed, setTimed] = useState(true);

  const [practiceMode, setPracticeMode] = useState(false);

  const [difficultyMode, setDifficultyMode] = useState<
    | 'BALANCED'
    | 'REALISTIC'
    | 'CUSTOM'
    | 'ALL_DIFFICULTIES'
    | 'CHALLENGING'
    | 'EASY_PRACTICE'
  >('BALANCED');

  /*
   * Per-exam question distribution
   * examId → number of questions
   *
   * Empty object means automatic distribution.
   */
  const [distribution, setDistribution] = useState<
    Record<string, number>
  >({});

  /*
   * Custom difficulty percentages.
   * Only used when difficultyMode === CUSTOM
   */
  const [difficultyDistribution, setDifficultyDistribution] =
    useState<{
      easy: number;
      medium: number;
      hard: number;
    }>({
      easy: 40,
      medium: 40,
      hard: 20,
    });

  /* ──────────────────────────────────────────────────────────
     Phone requirement
  ────────────────────────────────────────────────────────── */

  const {
    requirePhone,
    showModal,
    setShowModal,
    handlePhoneSaved,
  } = useRequirePhone();

  /* ──────────────────────────────────────────────────────────
     Load page
  ────────────────────────────────────────────────────────── */

  useEffect(() => {
    if (params.sectorId) {
      loadSectorData(params.sectorId as string);
    }
  }, [params.sectorId]);

  /* ──────────────────────────────────────────────────────────
     Active sessions
  ────────────────────────────────────────────────────────── */

  const loadActiveSessions = async () => {
    try {
      setLoadingActiveSessions(true);

      const sessions =
        await simulatorService.getActiveSessions();

      setActiveSessions(sessions);
    } catch (error) {
      console.error(
        'Failed to load active simulator sessions',
        error
      );

      setActiveSessions([]);
    } finally {
      setLoadingActiveSessions(false);
    }
  };

  /* ──────────────────────────────────────────────────────────
     Load sector
  ────────────────────────────────────────────────────────── */

  const loadSectorData = async (sectorId: string) => {
    try {
      setLoading(true);

      /*
       * 1. Get sector
       */
      const sectorData = await getSectorById(sectorId);

      setSector(sectorData);

      /*
       * 2. Check subscription
       */
      if (sectorData.isPremium) {
        const access =
          await subscriptionService.checkAccess(sectorId);

        setHasSubscription(access.hasAccess);
      } else {
        setHasSubscription(true);
      }

      /*
       * 3. Get exams and simulator availability
       */
      setLoadingExams(true);

      const [examsData, availData] = await Promise.all([
        simulatorService.getSectorExams(sectorId),
        simulatorService.checkAvailability(sectorId),
      ]);

      setAvailableExams(examsData);

      setAvailability(availData);

      /*
       * Only fetch active sessions when the user is actually
       * blocked because they reached the session limit.
       */
      const reachedActiveSessionLimit =
        !availData.canStart &&
        availData.activeSessionsCount >=
          availData.maxActiveSessions;

      if (reachedActiveSessionLimit) {
        await loadActiveSessions();
      } else {
        setActiveSessions([]);
      }

      /*
       * Automatically select English for JAMB.
       */
      if (sectorData.code === 'JAMB') {
        const englishExam = examsData.find(
          (exam) =>
            exam.code === 'ENG' ||
            exam.title
              .toLowerCase()
              .includes('english')
        );

        if (englishExam) {
          setSelectedExamIds([englishExam.id]);
        }
      }
    } catch (err: any) {
      toast({
        title: 'Error loading sector',
        description:
          err?.response?.data?.message ||
          'Sector not found',
        variant: 'destructive',
      });

      router.push('/dashboard/simulator/new');
    } finally {
      setLoading(false);
      setLoadingExams(false);
    }
  };

  /* ──────────────────────────────────────────────────────────
     Refresh availability
  ────────────────────────────────────────────────────────── */

  const refreshAvailability = async () => {
    if (!sector) return;

    try {
      const updatedAvailability =
        await simulatorService.checkAvailability(
          sector.id
        );

      setAvailability(updatedAvailability);

      const reachedActiveSessionLimit =
        !updatedAvailability.canStart &&
        updatedAvailability.activeSessionsCount >=
          updatedAvailability.maxActiveSessions;

      if (reachedActiveSessionLimit) {
        await loadActiveSessions();
      } else {
        /*
         * User is no longer blocked.
         * Clear previous session cards.
         */
        setActiveSessions([]);
      }
    } catch (error) {
      console.error(
        'Failed to refresh simulator availability',
        error
      );
    }
  };

  /* ──────────────────────────────────────────────────────────
     Exam selection
  ────────────────────────────────────────────────────────── */

  const handleExamSelect = (examId: string) => {
    const exam = availableExams.find(
      (item) => item.id === examId
    );

    const isJAMB = sector?.code === 'JAMB';

    const isEnglish =
      exam &&
      (exam.code === 'ENG' ||
        exam.title
          .toLowerCase()
          .includes('english'));

    setSelectedExamIds((previous) => {
      /*
       * Remove selected exam
       */
      if (previous.includes(examId)) {
        return previous.filter(
          (id) => id !== examId
        );
      }

      /*
       * English must remain selected for JAMB.
       */
      if (isJAMB && isEnglish) {
        return [examId, ...previous];
      }

      const englishId = isJAMB
        ? availableExams.find(
            (item) =>
              item.code === 'ENG' ||
              item.title
                .toLowerCase()
                .includes('english')
          )?.id
        : undefined;

      /*
       * Automatically add English if user picks another
       * JAMB subject first.
       */
      if (
        isJAMB &&
        englishId &&
        !previous.includes(englishId)
      ) {
        return [
          englishId,
          ...previous,
          examId,
        ];
      }

      return [...previous, examId];
    });
  };

  /* ──────────────────────────────────────────────────────────
     Validation
  ────────────────────────────────────────────────────────── */

  const validate = (): string | null => {
    if (!sector) {
      return 'Sector not found';
    }

    if (selectedExamIds.length < 2) {
      return 'Select at least 2 exams';
    }

    if (
      sector.code === 'JAMB' &&
      selectedExamIds.length !== 4
    ) {
      return 'JAMB requires exactly 4 subjects (English + 3 others)';
    }

    /*
     * Validate custom question distribution.
     */
    const hasCustomDistribution =
      Object.keys(distribution).length > 0;

    if (hasCustomDistribution) {
      const total = Object.values(
        distribution
      ).reduce((sum, value) => sum + value, 0);

      if (total < 10) {
        return 'Total questions must be at least 10';
      }
    } else {
      if (
        totalQuestions < 10 ||
        totalQuestions > 200
      ) {
        return 'Total questions must be between 10 and 200';
      }
    }

    /*
     * Validate custom difficulty percentages.
     */
    if (difficultyMode === 'CUSTOM') {
      const percentage =
        difficultyDistribution.easy +
        difficultyDistribution.medium +
        difficultyDistribution.hard;

      if (Math.round(percentage) !== 100) {
        return 'Difficulty percentages must add up to 100%';
      }
    }

    return null;
  };

  /* ──────────────────────────────────────────────────────────
     Start simulator
  ────────────────────────────────────────────────────────── */

  const handleStart = async () => {
    if (!sector) return;

    const validationError = validate();

    if (validationError) {
      toast({
        title: 'Validation Error',
        description: validationError,
        variant: 'destructive',
      });

      return;
    }

    /*
     * Double check availability before creating a simulator.
     *
     * This helps if the user has the page open in multiple
     * tabs or their availability changed after initial load.
     */
    try {
      const latestAvailability =
        await simulatorService.checkAvailability(
          sector.id
        );

      setAvailability(latestAvailability);

      if (!latestAvailability.canStart) {
        const reachedLimit =
          latestAvailability.activeSessionsCount >=
          latestAvailability.maxActiveSessions;

        if (reachedLimit) {
          await loadActiveSessions();
        }

        toast({
          title: reachedLimit
            ? 'Active simulator limit reached'
            : 'Simulator unavailable',
          description:
            latestAvailability.reason ||
            'You cannot start another simulator at this time.',
          variant: 'destructive',
        });

        return;
      }
    } catch (error) {
      console.error(
        'Could not verify simulator availability before start',
        error
      );
    }

    try {
      setStarting(true);

      const hasCustomDistribution =
        Object.keys(distribution).length > 0;

      const effectiveTotal =
        hasCustomDistribution
          ? Object.values(
              distribution
            ).reduce(
              (sum, value) => sum + value,
              0
            )
          : totalQuestions;

      const dto: StartSimulatorDto = {
        sectorId: sector.id,

        examIds: selectedExamIds,

        totalQuestions: effectiveTotal,

        difficultyMode,

        practiceMode,

        allowReview: true,

        timed,

        ...(timed && duration
          ? {
              duration: duration * 60,
            }
          : {}),

        ...(hasCustomDistribution
          ? {
              distribution,
            }
          : {}),

        ...(difficultyMode === 'CUSTOM'
          ? {
              difficultyDistribution,
            }
          : {}),
      };

      const result =
        await simulatorService.start(dto);

      toast({
        title: 'Simulator started!',
        description: `${result.totalQuestions} questions ready`,
        className:
          'bg-green-50 text-green-800 border-green-200',
      });

      router.push(
        `/dashboard/simulator/${result.simulatorId}`
      );
    } catch (err: any) {
      /*
       * If backend returns 409 because another active
       * simulator appeared between availability check
       * and creation, refresh immediately.
       */
      if (err?.response?.status === 409) {
        await refreshAvailability();
      }

      toast({
        title: 'Error starting simulator',

        description:
          err?.response?.data?.message ||
          'Failed to start simulator',

        variant: 'destructive',
      });
    } finally {
      setStarting(false);
    }
  };

  /* ──────────────────────────────────────────────────────────
     Subscription
  ────────────────────────────────────────────────────────── */

  const handleSubscribe = () => {
    /*
     * Require phone number before subscription.
     */
    if (!requirePhone()) {
      return;
    }

    if (!sector) return;

    router.push(
      `/subscription?sectorId=${sector.id}&returnUrl=/dashboard/simulator/new/${sector.id}`
    );
  };

  /* ──────────────────────────────────────────────────────────
     Continue active simulator
  ────────────────────────────────────────────────────────── */

  const handleContinueSession = (
    simulatorId: string
  ) => {
    router.push(
      `/dashboard/simulator/${simulatorId}`
    );
  };

  /* ──────────────────────────────────────────────────────────
     Cancel active simulator
  ────────────────────────────────────────────────────────── */

  const handleCancelSession = async (
    simulatorId: string
  ) => {
    /*
     * Prevent multiple cancel requests.
     */
    if (cancellingSessionId) return;

    try {
      setCancellingSessionId(simulatorId);

      await simulatorService.cancel(
        simulatorId
      );

      toast({
        title: 'Simulator cancelled',
        description:
          'The simulator session has been cancelled successfully.',
      });

      /*
       * Refresh availability first.
       *
       * If user is now below the limit,
       * Step 1 / Step 2 automatically returns.
       */
      await refreshAvailability();
    } catch (error: any) {
      toast({
        title: 'Unable to cancel simulator',

        description:
          error?.response?.data?.message ||
          'Please try again.',

        variant: 'destructive',
      });
    } finally {
      setCancellingSessionId(null);
    }
  };

  /* ──────────────────────────────────────────────────────────
     Loading state
  ────────────────────────────────────────────────────────── */

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    );
  }

  /* ──────────────────────────────────────────────────────────
     Missing sector
  ────────────────────────────────────────────────────────── */

  if (!sector) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center gap-2 text-red-600">
          <AlertTriangle className="h-5 w-5" />

          <p>Sector not found</p>
        </div>
      </div>
    );
  }

  /* ──────────────────────────────────────────────────────────
     Derived UI values
  ────────────────────────────────────────────────────────── */

  const canAccess =
    !sector.isPremium ||
    hasSubscription;

  const englishExam =
    availableExams.find(
      (exam) =>
        exam.code === 'ENG' ||
        exam.title
          .toLowerCase()
          .includes('english')
    );

  const activeSessionLimitReached =
    !!availability &&
    !availability.canStart &&
    availability.activeSessionsCount >=
      availability.maxActiveSessions;

  /* ──────────────────────────────────────────────────────────
     Page
  ────────────────────────────────────────────────────────── */

  return (
    <div
      className="min-h-screen bg-[#f8f8f7]"
      style={{
        fontFamily:
          "'DM Sans', system-ui, sans-serif",
      }}
    >
      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap');
        `}
      </style>

      <div className="container mx-auto px-4 py-6 space-y-6">

        {/* ─────────────────────────────────────────────
            Hero
        ───────────────────────────────────────────── */}

        <SectorHero
          sector={sector}
          hasSubscription={hasSubscription}
          onSubscribe={handleSubscribe}
        />

        {/* ─────────────────────────────────────────────
            Premium subscription gate
        ───────────────────────────────────────────── */}

        {sector.isPremium &&
        !hasSubscription ? (
          <div className="border-2 border-amber-300 bg-amber-50 p-8 text-center space-y-4">
            <Crown className="h-10 w-10 text-amber-600 mx-auto" />

            <div>
              <h3 className="text-lg font-bold text-amber-900">
                Premium Sector
              </h3>

              <p className="text-amber-700 text-sm mt-1">
                Subscribe to unlock simulators
                for {sector.name}
              </p>
            </div>

            <button
              onClick={handleSubscribe}
              className="
                inline-flex
                items-center
                gap-2
                bg-amber-600
                hover:bg-amber-700
                text-white
                text-sm
                font-semibold
                px-5
                py-2.5
                transition-colors
              "
            >
              <Sparkles className="h-4 w-4" />

              Subscribe Now
            </button>
          </div>
        ) : availability &&
          !availability.canStart ? (

          /* ───────────────────────────────────────────
             Simulator unavailable
          ─────────────────────────────────────────── */

          <div className="space-y-4">

            {/* Warning */}

            <div className="flex items-start gap-3 border border-amber-200 bg-amber-50 px-4 py-4">

              <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />

              <div className="flex-1">

                <p className="font-semibold text-amber-900">

                  {activeSessionLimitReached
                    ? 'Active simulator limit reached'
                    : 'Simulator currently unavailable'}

                </p>

                <p className="text-sm text-amber-800 mt-1">

                  {availability.reason ||
                    (activeSessionLimitReached
                      ? 'You have reached the maximum number of active simulator sessions. Continue or cancel one before starting another.'
                      : 'You cannot start a simulator at this time.')}

                </p>

                {activeSessionLimitReached && (
                  <p className="text-xs text-amber-700 mt-2">

                    Active sessions:{' '}

                    <span className="font-semibold">
                      {
                        availability.activeSessionsCount
                      }
                    </span>

                    {' / '}

                    {
                      availability.maxActiveSessions
                    }

                  </p>
                )}

              </div>
            </div>

            {/* ─────────────────────────────────────────
                Active simulator sessions
            ───────────────────────────────────────── */}

            {activeSessionLimitReached && (
              <>
                {loadingActiveSessions ? (
                  <div className="bg-white border border-slate-200 p-6">

                    <div className="flex items-center justify-center gap-2 text-sm text-slate-500">

                      <Loader2 className="h-4 w-4 animate-spin" />

                      Loading your active sessions...

                    </div>

                  </div>
                ) : activeSessions.length >
                  0 ? (

                  <div className="bg-white border border-slate-200 shadow-sm">

                    {/* Header */}

                    <div className="px-4 py-4 border-b border-slate-100">

                      <h3 className="font-semibold text-slate-900">
                        Your Active Sessions
                      </h3>

                      <p className="text-sm text-slate-500 mt-1">
                        Continue an unfinished
                        simulator or cancel one to
                        start a new practice.
                      </p>

                    </div>

                    {/* Sessions */}

                    <div className="divide-y divide-slate-100">

                      {activeSessions.map(
                        (session) => {

                          const isCancelling =
                            cancellingSessionId ===
                            session.id;

                          return (
                            <div
                              key={session.id}
                              className="
                                p-4
                                flex
                                flex-col
                                sm:flex-row
                                sm:items-center
                                sm:justify-between
                                gap-4
                              "
                            >

                              {/* Session information */}

                              <div className="min-w-0">

                                <p className="font-medium text-slate-900">

                                  {session.sector
                                    ?.name ||
                                    'Simulator Session'}

                                </p>

                                <p className="text-xs text-slate-500 mt-1">

                                  Started{' '}

                                  {new Date(
                                    session.startedAt
                                  ).toLocaleString()}

                                </p>

                                {session.status && (
                                  <p className="text-xs text-slate-400 mt-1">

                                    Status:{' '}

                                    <span className="font-medium">
                                      {
                                        session.status
                                      }
                                    </span>

                                  </p>
                                )}

                              </div>

                              {/* Actions */}

                              <div className="flex flex-col xs:flex-row sm:flex-row gap-2">

                                <button
                                  type="button"
                                  onClick={() =>
                                    handleContinueSession(
                                      session.id
                                    )
                                  }
                                  disabled={
                                    !!cancellingSessionId
                                  }
                                  className="
                                    inline-flex
                                    items-center
                                    justify-center
                                    gap-2
                                    px-4
                                    py-2.5
                                    text-sm
                                    font-medium
                                    bg-slate-900
                                    text-white
                                    hover:bg-slate-800
                                    disabled:opacity-50
                                    disabled:cursor-not-allowed
                                    transition-colors
                                  "
                                >
                                  <Play className="h-4 w-4" />

                                  Continue

                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCancelSession(
                                      session.id
                                    )
                                  }
                                  disabled={
                                    !!cancellingSessionId
                                  }
                                  className="
                                    inline-flex
                                    items-center
                                    justify-center
                                    gap-2
                                    px-4
                                    py-2.5
                                    text-sm
                                    font-medium
                                    border
                                    border-red-200
                                    text-red-600
                                    hover:bg-red-50
                                    disabled:opacity-50
                                    disabled:cursor-not-allowed
                                    transition-colors
                                  "
                                >

                                  {isCancelling ? (
                                    <>
                                      <Loader2 className="h-4 w-4 animate-spin" />

                                      Cancelling...
                                    </>
                                  ) : (
                                    <>
                                      <XCircle className="h-4 w-4" />

                                      Cancel
                                    </>
                                  )}

                                </button>

                              </div>

                            </div>
                          );
                        }
                      )}

                    </div>
                  </div>

                ) : (

                  /*
                   * This should rarely happen.
                   *
                   * It protects against the situation where
                   * availability says 3 active sessions but
                   * getActiveSessions returns nothing.
                   */
                  <div className="bg-white border border-slate-200 p-5">

                    <p className="text-sm font-medium text-slate-800">
                      We could not display your
                      active simulator sessions.
                    </p>

                    <p className="text-xs text-slate-500 mt-1">
                      Refresh the page and try
                      again. If the issue continues,
                      please contact KrossCheck
                      support.
                    </p>

                    <button
                      type="button"
                      onClick={() =>
                        loadActiveSessions()
                      }
                      className="
                        mt-4
                        px-4
                        py-2
                        text-sm
                        font-medium
                        border
                        border-slate-300
                        text-slate-700
                        hover:bg-slate-50
                      "
                    >
                      Reload Sessions
                    </button>

                  </div>
                )}
              </>
            )}

          </div>

        ) : canAccess ? (

          /* ───────────────────────────────────────────
             Normal simulator setup
          ─────────────────────────────────────────── */

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6 items-start">

            {/* ───────────────────────────────────────
                LEFT — Step 1
            ─────────────────────────────────────── */}

            <div className="lg:col-span-2 bg-white border border-slate-200 shadow-sm overflow-hidden">

              <div className="px-4 py-3 border-b border-slate-100">

                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Step 1
                </p>

                <h2 className="text-sm font-semibold text-slate-900 mt-0.5">
                  Choose Exams
                </h2>

              </div>

              <div className="p-4">

                {loadingExams ? (

                  <div className="flex items-center justify-center py-16">

                    <Loader2 className="h-6 w-6 animate-spin text-slate-400" />

                  </div>

                ) : availableExams.length ===
                  0 ? (

                  <div className="text-center py-12">

                    <AlertTriangle className="h-8 w-8 text-slate-300 mx-auto mb-3" />

                    <p className="text-sm text-slate-500">
                      No exams available for this
                      sector
                    </p>

                  </div>

                ) : (

                  <ExamSelector
                    exams={availableExams}
                    selectedExamIds={
                      selectedExamIds
                    }
                    onSelectExam={
                      handleExamSelect
                    }
                    sectorCode={sector.code}
                    minSelection={2}
                    maxSelection={
                      sector.code === 'JAMB'
                        ? 4
                        : 8
                    }
                    requiredExamId={
                      sector.code === 'JAMB'
                        ? englishExam?.id
                        : undefined
                    }
                  />

                )}

              </div>

            </div>

            {/* ───────────────────────────────────────
                RIGHT — Step 2
            ─────────────────────────────────────── */}

            <div className="lg:col-span-1 lg:sticky lg:top-6">

              <div className="mb-3 px-1">

                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Step 2
                </p>

                <h2 className="text-sm font-semibold text-slate-900 mt-0.5">
                  Configure Simulator
                </h2>

              </div>

              <ConfigurationPanel

                /* Questions */

                totalQuestions={
                  totalQuestions
                }

                onTotalQuestionsChange={
                  setTotalQuestions
                }

                /* Per exam */

                selectedExams={
                  selectedExams
                }

                distribution={distribution}

                onDistributionChange={
                  setDistribution
                }

                /* Timer */

                duration={duration}

                onDurationChange={
                  setDuration
                }

                timed={timed}

                onTimedChange={setTimed}

                /* Practice */

                practiceMode={
                  practiceMode
                }

                onPracticeModeChange={
                  setPracticeMode
                }

                /* Difficulty */

                difficultyMode={
                  difficultyMode
                }

                onDifficultyModeChange={(
                  value
                ) =>
                  setDifficultyMode(
                    value as typeof difficultyMode
                  )
                }

                difficultyDistribution={
                  difficultyDistribution
                }

                onDifficultyDistributionChange={
                  setDifficultyDistribution
                }

                /* Meta */

                selectedExamsCount={
                  selectedExamIds.length
                }

                sectorName={sector.name}

                onStart={handleStart}

                starting={starting}

                canStart={
                  selectedExamIds.length >=
                    2 &&
                  (!availability ||
                    availability.canStart)
                }

              />

            </div>

          </div>

        ) : null}

      </div>

      {/* ─────────────────────────────────────────────
          Phone Collection Modal
      ───────────────────────────────────────────── */}

      <PhoneCollectionModal
        open={showModal}
        onClose={() =>
          setShowModal(false)
        }
        onSkip={() =>
          setShowModal(false)
        }
        onSuccess={
          handlePhoneSaved
        }
      />

    </div>
  );
}