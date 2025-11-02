// components/reports/ReportGenerator.tsx
'use client';

import React, { useState, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileText, Download, Loader2, Award } from 'lucide-react';
import { useReactToPrint } from 'react-to-print';
import { UserResult, ExamResult } from '@/lib/services/results.service';

interface ReportGeneratorProps {
  result: UserResult | ExamResult;
  userDetails: any;
  examId: string;
  resultId: string;
  showAnalysis?: boolean;
  className?: string;
}

// Helper functions moved outside the component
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

const isPassed = (result: UserResult | ExamResult): boolean => {
  if (isUserResult(result)) return result.passed || false;
  return ((result as ExamResult).score || 0) >= 70;
};

export const ReportGenerator: React.FC<ReportGeneratorProps> = ({
  result,
  userDetails,
  examId,
  resultId,
  showAnalysis = true,
  className
}) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeReportType, setActiveReportType] = useState<'report' | 'certificate' | null>(null);
  
  const reportRef = useRef<HTMLDivElement>(null);
  const certificateRef = useRef<HTMLDivElement>(null);

  // Create simple document titles
  const reportTitle = `KrossCheck Report - ${getExamTitle(result)}`;
  const certificateTitle = `KrossCheck Certificate - ${getExamTitle(result)}`;

  const handlePrintReport = useReactToPrint({
    content: () => reportRef.current,
    documentTitle: reportTitle,
    onBeforePrint: () => {
      setIsGenerating(true);
      setActiveReportType('report');
      return Promise.resolve();
    },
    onAfterPrint: () => {
      setIsGenerating(false);
      setActiveReportType(null);
      return Promise.resolve();
    },
    onPrintError: (errorLocation: string) => {
      console.error('Failed to generate report:', errorLocation);
      setIsGenerating(false);
      setActiveReportType(null);
      return Promise.resolve();
    }
  });

  const handlePrintCertificate = useReactToPrint({
    content: () => certificateRef.current,
    documentTitle: certificateTitle,
    onBeforePrint: () => {
      setIsGenerating(true);
      setActiveReportType('certificate');
      return Promise.resolve();
    },
    onAfterPrint: () => {
      setIsGenerating(false);
      setActiveReportType(null);
      return Promise.resolve();
    },
    onPrintError: (errorLocation: string) => {
      console.error('Failed to generate certificate:', errorLocation);
      setIsGenerating(false);
      setActiveReportType(null);
      return Promise.resolve();
    }
  });

  const handleDownloadReport = () => {
    setIsGenerating(true);
    setActiveReportType('report');
    
    // Use setTimeout to ensure state updates before printing
    setTimeout(() => {
      try {
        handlePrintReport();
      } catch (error) {
        console.error('Failed to generate report:', error);
        setIsGenerating(false);
        setActiveReportType(null);
      }
    }, 100);
  };

  const handleDownloadCertificate = () => {
    if (!isPassed(result)) {
      alert('Certificate is only available for passed exams');
      return;
    }

    setIsGenerating(true);
    setActiveReportType('certificate');
    
    setTimeout(() => {
      try {
        handlePrintCertificate();
      } catch (error) {
        console.error('Failed to generate certificate:', error);
        setIsGenerating(false);
        setActiveReportType(null);
      }
    }, 100);
  };

  // Simple fallback components for printing
  const SimpleReport = () => (
    <div ref={reportRef} className="p-8 bg-white">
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

      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">{getExamTitle(result)}</h2>
        <div className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-semibold ${
          isPassed(result) ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
        }`}>
          {isPassed(result) ? 'PASSED' : 'FAILED'}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div className="space-y-4">
          <div>
            <p className="text-sm text-gray-600">Student Name</p>
            <p className="font-semibold text-lg">{userDetails?.name || 'Student'}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Email</p>
            <p className="font-semibold">{userDetails?.email || 'N/A'}</p>
          </div>
        </div>
        <div className="space-y-4">
          <div>
            <p className="text-sm text-gray-600">Score</p>
            <p className="text-2xl font-bold text-blue-600">{getPercentage(result).toFixed(1)}%</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Completion Date</p>
            <p className="font-semibold">
              {isUserResult(result) 
                ? new Date(result.completedAt || result.createdAt).toLocaleDateString()
                : new Date(result.createdAt).toLocaleDateString()
              }
            </p>
          </div>
        </div>
      </div>

      <div className="border-t pt-6 mt-6">
        <h3 className="text-lg font-semibold mb-4">Remarks</h3>
        <p className="text-gray-700 leading-relaxed">
          {isPassed(result)
            ? 'Congratulations! You have successfully passed this exam. Your performance demonstrates a strong understanding of the material. Keep up the excellent work and continue building on this success.'
            : 'You did not meet the passing criteria for this exam. We recommend reviewing the study materials, focusing on areas that need improvement, and attempting the exam again after thorough preparation.'}
        </p>
      </div>

      <div className="mt-8 pt-6 border-t border-gray-200 text-center text-sm text-gray-500">
        <p>This is an official automated report generated by KrossCheck from your exam results.</p>
        <p className="mt-1">For official documentation and verification, please contact your educational institution.</p>
      </div>
    </div>
  );

  const SimpleCertificate = () => (
    <div ref={certificateRef} className="p-12 bg-white">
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
          <h4 className="text-2xl font-semibold text-blue-600 my-6">{getExamTitle(result)}</h4>
          <p className="text-xl text-gray-600">
            with a score of <span className="font-bold text-gray-900">{getPercentage(result).toFixed(1)}%</span>
          </p>
          <p className="text-lg text-gray-500 mt-4">
            on {isUserResult(result) 
              ? new Date(result.completedAt || result.createdAt).toLocaleDateString()
              : new Date(result.createdAt).toLocaleDateString()
            }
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
          <p className="text-sm text-gray-500">Certificate ID: CERT-{Date.now().toString().slice(-8).toUpperCase()}</p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <Card className={className}>
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Export Documents
          </h3>
          
          <div className="space-y-3">
            <Button
              onClick={handleDownloadReport}
              disabled={isGenerating}
              variant="outline"
              className="w-full justify-start gap-2"
            >
              {isGenerating && activeReportType === 'report' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              Download Result Report
            </Button>

            {isPassed(result) && (
              <Button
                onClick={handleDownloadCertificate}
                disabled={isGenerating}
                variant="outline"
                className="w-full justify-start gap-2"
              >
                {isGenerating && activeReportType === 'certificate' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Award className="h-4 w-4" />
                )}
                Download Certificate
              </Button>
            )}
          </div>

          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <h4 className="font-semibold text-blue-900 text-sm mb-1">Features:</h4>
            <ul className="text-xs text-blue-700 space-y-1">
              <li>• Professional design with KrossCheck branding</li>
              <li>• High-quality PDF format</li>
              <li>• Optimized for printing</li>
              <li>• Detailed performance analysis</li>
              {isPassed(result) && <li>• Beautiful certificate design</li>}
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* Always render the components but keep them hidden */}
      <div style={{ display: 'none' }}>
        <SimpleReport />
        {isPassed(result) && <SimpleCertificate />}
      </div>
    </>
  );
};