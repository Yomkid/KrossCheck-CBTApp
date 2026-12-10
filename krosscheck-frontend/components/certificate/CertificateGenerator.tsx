// components/certificate/CertificateGenerator.tsx
'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, Loader2, Award } from 'lucide-react';
import { PDFReportService } from '@/lib/services/pdf-report.service';
import { UserResult, ExamResult } from '@/lib/services/results.service';

interface CertificateGeneratorProps {
  result: UserResult | ExamResult;
  userDetails: any;
  className?: string;
}

export const CertificateGenerator: React.FC<CertificateGeneratorProps> = ({
  result,
  userDetails,
  className
}) => {
  const [generating, setGenerating] = React.useState(false);

  const handleDownloadCertificate = async () => {
    if (!isPassed(result)) {
      alert('Certificate is only available for passed exams');
      return;
    }

    setGenerating(true);
    try {
      const blob = await PDFReportService.generateCertificate(result, userDetails);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `certificate-${getExamTitle(result).replace(/\s+/g, '-')}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Failed to generate certificate:', error);
      alert('Failed to generate certificate. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const isPassed = (result: UserResult | ExamResult): boolean => {
    if ('passed' in result) return result.passed;
    return (result as ExamResult).score >= 70;
  };

  const getExamTitle = (result: UserResult | ExamResult): string => {
    if ('examTitle' in result) return result.examTitle;
    return (result as ExamResult).attempt?.exam?.title || 'Unknown Exam';
  };

  const getScore = (result: UserResult | ExamResult): number => {
    if ('percentage' in result) return result.percentage;
    return (result as ExamResult).score;
  };

  if (!isPassed(result)) {
    return (
      <Card className={className}>
        <CardContent className="p-6">
          <div className="text-center text-muted-foreground">
            <Award className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>Certificate available after passing the exam</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardContent className="p-6">
        <div className="text-center">
          <Award className="h-12 w-12 mx-auto mb-3 text-green-600" />
          <h3 className="text-lg font-semibold mb-2">Certificate of Completion</h3>
          <p className="text-muted-foreground mb-4">
            Congratulations! You passed {getExamTitle(result)} with a score of {getScore(result).toFixed(1)}%
          </p>
          <Button
            onClick={handleDownloadCertificate}
            disabled={generating}
            className="gap-2"
          >
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            Download Certificate
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};