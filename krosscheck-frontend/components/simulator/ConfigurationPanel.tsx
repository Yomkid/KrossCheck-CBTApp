// components/simulator/ConfigurationPanel.tsx
'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/system/slider';
import {
  Play,
  Clock,
  Lightbulb,
  Target,
  Zap,
  TrendingUp,
  Brain,
  Timer,
  Award
} from 'lucide-react';

interface ConfigurationPanelProps {
  totalQuestions: number;
  onTotalQuestionsChange: (value: number) => void;
  duration: number;
  onDurationChange: (value: number) => void;
  timed: boolean;
  onTimedChange: (value: boolean) => void;
  practiceMode: boolean;
  onPracticeModeChange: (value: boolean) => void;
  difficultyMode: string;
  onDifficultyModeChange: (value: string) => void;
  selectedExamsCount: number;
  sectorName: string;
  onStart: () => void;
  starting: boolean;
  canStart: boolean;
}

const DIFFICULTY_OPTIONS = [
  {
    value: 'BALANCED',
    label: 'Balanced',
    desc: '40% Easy, 40% Medium, 20% Hard',
    icon: TrendingUp,
    color: 'text-blue-600'
  },
  {
    value: 'REALISTIC',
    label: 'Realistic',
    desc: '30% Easy, 50% Medium, 20% Hard',
    icon: Target,
    color: 'text-purple-600'
  },
  {
    value: 'EASY_PRACTICE',
    label: 'Easy Practice',
    desc: '70% Easy, 25% Medium, 5% Hard',
    icon: Lightbulb,
    color: 'text-green-600'
  },
  {
    value: 'CHALLENGING',
    label: 'Challenging',
    desc: '20% Easy, 40% Medium, 40% Hard',
    icon: Zap,
    color: 'text-red-600'
  },
  {
    value: 'ALL_DIFFICULTIES',
    label: 'All Difficulties',
    desc: 'Equal distribution',
    icon: Brain,
    color: 'text-orange-600'
  },
];

export function ConfigurationPanel({
  totalQuestions,
  onTotalQuestionsChange,
  duration,
  onDurationChange,
  timed,
  onTimedChange,
  practiceMode,
  onPracticeModeChange,
  difficultyMode,
  onDifficultyModeChange,
  selectedExamsCount,
  sectorName,
  onStart,
  starting,
  canStart
}: ConfigurationPanelProps) {

  const recommendedDuration = Math.ceil(totalQuestions * 1.5);

  return (
    <div className="space-y-6">
      {/* Quick Settings Card */}
      <Button
        onClick={onStart}
        disabled={!canStart || starting}
        size="lg"
        className="w-full bg-gradient-to-r from-red-700 to-red-700 hover:from-red-700 hover:to-red-700 text-white shadow-lg"
      >
        {starting ? (
          <>
            <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent mr-2" />
            Starting...
          </>
        ) : (
          <>
            <Play className="h-5 w-5 mr-2" />
            Start Simulator
          </>
        )}
      </Button>
      <Card className="border-2">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <Target className="h-5 w-5 text-blue-600" />
            Quick Configuration
          </CardTitle>
          <CardDescription>Customize your simulator settings</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Total Questions */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-base font-medium flex items-center gap-2">
                <Award className="h-4 w-4 text-gray-600" />
                Total Questions
              </Label>
              <Badge variant="secondary" className="text-base font-semibold">
                {totalQuestions}
              </Badge>
            </div>
            <Slider
              min={10}
              max={200}
              step={5}
              value={[totalQuestions]}
              onValueChange={([value]) => onTotalQuestionsChange(value)}
              className="py-4"
            />
            <p className="text-sm text-gray-500">
              Range: 10 - 200 questions
            </p>
          </div>

          {/* Timer Toggle */}
          <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${timed ? 'bg-blue-100' : 'bg-gray-200'}`}>
                  <Clock className={`h-5 w-5 ${timed ? 'text-blue-600' : 'text-gray-500'}`} />
                </div>
                <div>
                  <Label htmlFor="timed" className="cursor-pointer font-medium">
                    Timed Mode
                  </Label>
                  <p className="text-sm text-gray-500">
                    {timed ? 'Timer enabled' : 'No time limit'}
                  </p>
                </div>
              </div>
              <Checkbox
                id="timed"
                checked={timed}
                onCheckedChange={onTimedChange}
              />
            </div>

            {timed && (
              <div className="space-y-3 pt-2 border-t">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium flex items-center gap-2">
                    <Timer className="h-4 w-4 text-gray-600" />
                    Duration
                  </Label>
                  <Badge variant="outline">
                    {duration} minutes
                  </Badge>
                </div>
                <Slider
                  min={5}
                  max={180}
                  step={5}
                  value={[duration]}
                  onValueChange={([value]) => onDurationChange(value)}
                />
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-500">5 min</span>
                  <span className="text-blue-600 font-medium">
                    Recommended: {recommendedDuration} min
                  </span>
                  <span className="text-gray-500">180 min</span>
                </div>
              </div>
            )}
          </div>

          {/* Practice Mode */}
          <div className={`p-4 rounded-lg border-2 transition-all ${practiceMode
            ? 'bg-gradient-to-br from-amber-50 to-yellow-50 border-amber-300'
            : 'bg-white border-gray-200'
            }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${practiceMode ? 'bg-amber-100' : 'bg-gray-100'}`}>
                  <Lightbulb className={`h-5 w-5 ${practiceMode ? 'text-amber-600' : 'text-gray-500'}`} />
                </div>
                <div>
                  <Label htmlFor="practiceMode" className="cursor-pointer font-medium">
                    Practice Mode
                  </Label>
                  <p className="text-sm text-gray-600">
                    Get instant feedback after each answer
                  </p>
                </div>
              </div>
              <Checkbox
                id="practiceMode"
                checked={practiceMode}
                onCheckedChange={onPracticeModeChange}
              />
            </div>
          </div>

          {/* Difficulty Selection */}
          <div className="space-y-3">
            <Label className="text-base font-medium">Difficulty Level</Label>
            <div className="grid gap-2">
              {DIFFICULTY_OPTIONS.map((option) => {
                const Icon = option.icon;
                const isSelected = difficultyMode === option.value;

                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => onDifficultyModeChange(option.value)}
                    className={`
                      p-3 rounded-lg border-2 text-left transition-all
                      ${isSelected
                        ? 'bg-blue-50 border-blue-500 shadow-sm'
                        : 'bg-white border-gray-200 hover:border-gray-300'
                      }
                    `}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`h-5 w-5 ${isSelected ? 'text-blue-600' : option.color}`} />
                      <div className="flex-1 min-w-0">
                        <p className={`font-medium ${isSelected ? 'text-blue-900' : 'text-gray-900'}`}>
                          {option.label}
                        </p>
                        <p className="text-sm text-gray-500 truncate">
                          {option.desc}
                        </p>
                      </div>
                      {isSelected && (
                        <div className="h-2 w-2 bg-blue-600 rounded-full" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary Card */}
      <Card className="bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 border-2 border-blue-200">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg text-blue-900">Ready to Start?</CardTitle>
          <CardDescription className="text-blue-700">
            Review your configuration
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="bg-white/80 p-3 rounded-lg">
              <p className="text-gray-600 mb-1">Sector</p>
              <p className="font-semibold text-gray-900 truncate">{sectorName}</p>
            </div>
            <div className="bg-white/80 p-3 rounded-lg">
              <p className="text-gray-600 mb-1">Exams</p>
              <p className="font-semibold text-gray-900">{selectedExamsCount} selected</p>
            </div>
            <div className="bg-white/80 p-3 rounded-lg">
              <p className="text-gray-600 mb-1">Questions</p>
              <p className="font-semibold text-gray-900">{totalQuestions}</p>
            </div>
            <div className="bg-white/80 p-3 rounded-lg">
              <p className="text-gray-600 mb-1">Duration</p>
              <p className="font-semibold text-gray-900">
                {timed ? `${duration} min` : 'Unlimited'}
              </p>
            </div>
            <div className="bg-white/80 p-3 rounded-lg">
              <p className="text-gray-600 mb-1">Difficulty</p>
              <p className="font-semibold text-gray-900 truncate">
                {DIFFICULTY_OPTIONS.find(o => o.value === difficultyMode)?.label || difficultyMode}
              </p>
            </div>
            <div className="bg-white/80 p-3 rounded-lg">
              <p className="text-gray-600 mb-1">Mode</p>
              <p className="font-semibold text-gray-900">
                {practiceMode ? 'Practice' : 'Standard'}
              </p>
            </div>
          </div>

          <Button
            onClick={onStart}
            disabled={!canStart || starting}
            size="lg"
            className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-lg"
          >
            {starting ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent mr-2" />
                Starting...
              </>
            ) : (
              <>
                <Play className="h-5 w-5 mr-2" />
                Start Simulator
              </>
            )}
          </Button>

          {!canStart && selectedExamsCount < 2 && (
            <p className="text-sm text-center text-amber-700">
              Please select at least 2 exams to continue
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}