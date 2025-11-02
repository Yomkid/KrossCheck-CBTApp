// components/reports/Certificate.tsx
'use client';

import React from 'react';
import { UserResult, ExamResult } from '@/lib/services/results.service';

interface CertificateProps {
  result: UserResult | ExamResult;
  userDetails: any;
}

const isUserResult = (result: any): result is UserResult => {
  return result && typeof result === 'object' && 'examTitle' in result;
};

const getExamTitle = (result: UserResult | ExamResult): string => {
  if (isUserResult(result)) return result.examTitle || 'Unknown Exam';
  return (result as ExamResult).attempt?.exam?.title || 'Unknown Exam';
};

const getPercentage = (result: UserResult | ExamResult): number => {
  if (isUserResult(result)) return result.percentage || 0;
  return (result as ExamResult).score || 0;
};

const getCompletedDate = (result: UserResult | ExamResult): string => {
  if (isUserResult(result)) return result.completedAt || result.createdAt || new Date().toISOString();
  return (result as ExamResult).createdAt || new Date().toISOString();
};

export const Certificate = React.forwardRef<HTMLDivElement, CertificateProps>(
  ({ result, userDetails }, ref) => {
    const examTitle = getExamTitle(result);
    const percentage = getPercentage(result);
    const completedDate = getCompletedDate(result);
    const certificateId = `CERT-${Date.now().toString().slice(-8).toUpperCase()}`;

    return (
      <div ref={ref} className="bg-white text-gray-900 p-12 max-w-4xl mx-auto landscape">
        {/* Border */}
        <div className="border-4 border-yellow-400 rounded-2xl p-8 relative">
          
          {/* Decorative corners */}
          <div className="absolute top-4 left-4 w-8 h-8 border-t-2 border-l-2 border-yellow-400"></div>
          <div className="absolute top-4 right-4 w-8 h-8 border-t-2 border-r-2 border-yellow-400"></div>
          <div className="absolute bottom-4 left-4 w-8 h-8 border-b-2 border-l-2 border-yellow-400"></div>
          <div className="absolute bottom-4 right-4 w-8 h-8 border-b-2 border-r-2 border-yellow-400"></div>

          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center space-x-3 mb-4">
              <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">KC</span>
              </div>
              <h1 className="text-2xl font-bold text-gray-900">KrossCheck</h1>
            </div>
          </div>

          {/* Title */}
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Certificate of Achievement</h2>
            <div className="w-32 h-1 bg-blue-600 mx-auto"></div>
          </div>

          {/* Body */}
          <div className="text-center mb-12">
            <p className="text-xl text-gray-600 mb-8">This is to certify that</p>
            <h3 className="text-3xl font-bold text-gray-900 mb-8 border-b-2 border-yellow-400 pb-4 inline-block">
              {userDetails?.name || 'Student'}
            </h3>
            <p className="text-xl text-gray-600 mt-8">
              has successfully completed the examination
            </p>
            <h4 className="text-2xl font-semibold text-blue-600 my-6">{examTitle}</h4>
            <p className="text-xl text-gray-600">
              with a score of <span className="font-bold text-gray-900">{percentage.toFixed(1)}%</span>
            </p>
            <p className="text-lg text-gray-500 mt-4">
              on {new Date(completedDate).toLocaleDateString()}
            </p>
          </div>

          {/* Signature Area */}
          <div className="flex justify-between items-end mt-16">
            <div className="text-center">
              <div className="border-t-2 border-gray-400 w-32 mb-2"></div>
              <p className="text-sm text-gray-600">Date</p>
              <p className="font-semibold">{new Date().toLocaleDateString()}</p>
            </div>
            <div className="text-center">
              <div className="w-32 h-12 flex items-center justify-center mx-auto mb-2">
                <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-xs">KC</span>
                </div>
              </div>
              <p className="text-sm text-gray-600">KrossCheck</p>
              <p className="text-xs text-gray-500">Official Seal</p>
            </div>
          </div>

          {/* Certificate ID */}
          <div className="text-center mt-8 pt-6 border-t border-gray-200">
            <p className="text-sm text-gray-500">Certificate ID: {certificateId}</p>
          </div>
        </div>
      </div>
    );
  }
);

Certificate.displayName = 'Certificate';