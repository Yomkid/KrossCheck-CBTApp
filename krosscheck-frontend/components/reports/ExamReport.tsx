// components/reports/ExamReport.tsx
'use client';

import React from 'react';
import { UserResult, ExamResult } from '@/lib/services/results.service';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

interface ExamReportProps {
  result: UserResult | ExamResult;
  userDetails: any;
  detailedAnalysis?: any;
}

const isUserResult = (result: any): result is UserResult => {
  return result && typeof result === 'object' && 'examTitle' in result;
};

const isExamResult = (result: any): result is ExamResult => {
  return result && typeof result === 'object' && 'attempt' in result;
};

const getExamTitle = (result: UserResult | ExamResult): string => {
  if (isUserResult(result)) return result.examTitle || 'Unknown Exam';
  return (result as ExamResult).attempt?.exam?.title || 'Unknown Exam';
};

const getPercentage = (result: UserResult | ExamResult): number => {
  if (isUserResult(result)) return result.percentage || 0;
  return (result as ExamResult).score || 0;
};

const getScore = (result: UserResult | ExamResult): number => {
  if (isUserResult(result)) return result.score || 0;
  return (result as ExamResult).score || 0;
};

const isPassed = (result: UserResult | ExamResult): boolean => {
  if (isUserResult(result)) return result.passed || false;
  return ((result as ExamResult).score || 0) >= 70;
};

const getCompletedDate = (result: UserResult | ExamResult): string => {
  if (isUserResult(result)) return result.completedAt || result.createdAt || new Date().toISOString();
  return (result as ExamResult).createdAt || new Date().toISOString();
};

const getTimeSpent = (result: UserResult | ExamResult): string => {
  if (isUserResult(result) && result.timeSpent) return `${Math.round(result.timeSpent)} min`;
  return 'N/A';
};

const getRank = (result: UserResult | ExamResult): string => {
  if (isUserResult(result) && result.rank) return `#${result.rank}`;
  return 'N/A';
};

export const ExamReport = React.forwardRef<HTMLDivElement, ExamReportProps>(
  ({ result, userDetails, detailedAnalysis }, ref) => {
    const examTitle = getExamTitle(result);
    const percentage = getPercentage(result);
    const score = getScore(result);
    const passed = isPassed(result);
    const completedDate = getCompletedDate(result);
    const timeSpent = getTimeSpent(result);
    const rank = getRank(result);

    return (
      <div ref={ref} className="bg-white text-gray-900 p-8 max-w-4xl mx-auto">
        {/* Header */}
        <div className="border-b-2 border-gray-200 pb-6 mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">KC</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">KrossCheck</h1>
                <p className="text-gray-600">Exam Result Report</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-500">Report Generated</p>
              <p className="font-semibold">{new Date().toLocaleDateString()}</p>
            </div>
          </div>
        </div>

        {/* Exam Title */}
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">{examTitle}</h2>
          <div className={cn(
            "inline-flex items-center px-4 py-2 rounded-full text-sm font-semibold",
            passed ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
          )}>
            {passed ? 'PASSED' : 'FAILED'}
          </div>
        </div>

        {/* Student Information */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Student Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Full Name</p>
                <p className="font-semibold">{userDetails?.name || 'Student'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Email</p>
                <p className="font-semibold">{userDetails?.email || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Completion Date</p>
                <p className="font-semibold">{new Date(completedDate).toLocaleDateString()}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Exam Time</p>
                <p className="font-semibold">{new Date(completedDate).toLocaleTimeString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Performance Summary */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Performance Summary</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <p className="text-2xl font-bold text-blue-600">{percentage.toFixed(1)}%</p>
                <p className="text-sm text-gray-600">Percentage</p>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <p className="text-2xl font-bold text-gray-900">{score}</p>
                <p className="text-sm text-gray-600">Score</p>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <p className="text-2xl font-bold text-gray-900">{timeSpent}</p>
                <p className="text-sm text-gray-600">Time Spent</p>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <p className="text-2xl font-bold text-gray-900">{rank}</p>
                <p className="text-sm text-gray-600">Rank</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Topic Breakdown */}
        {detailedAnalysis?.topicBreakdown && (
          <Card className="mb-6">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Topic Performance</h3>
              <div className="space-y-4">
                {detailedAnalysis.topicBreakdown.map((topic: any, index: number) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900">{topic.topic}</p>
                      <p className="text-sm text-gray-600">
                        {topic.correct}/{topic.total} correct ({topic.percentage}%)
                      </p>
                    </div>
                    <Badge variant={
                      topic.percentage >= 80 ? "default" :
                      topic.percentage >= 60 ? "secondary" :
                      topic.percentage >= 40 ? "outline" : "destructive"
                    }>
                      {topic.percentage >= 80 ? 'Excellent' :
                       topic.percentage >= 60 ? 'Good' :
                       topic.percentage >= 40 ? 'Average' : 'Needs Improvement'}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Remarks */}
        <Card>
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Remarks</h3>
            <p className="text-gray-700 leading-relaxed">
              {passed
                ? 'Congratulations! You have successfully passed this exam. Your performance demonstrates a strong understanding of the material. Keep up the excellent work and continue building on this success.'
                : 'You did not meet the passing criteria for this exam. We recommend reviewing the study materials, focusing on areas that need improvement, and attempting the exam again after thorough preparation.'}
            </p>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="mt-8 pt-6 border-t border-gray-200 text-center text-sm text-gray-500">
          <p>This is an official automated report generated by KrossCheck from your exam results.</p>
          <p className="mt-1">For official documentation and verification, please contact your educational institution.</p>
        </div>
      </div>
    );
  }
);

ExamReport.displayName = 'ExamReport';