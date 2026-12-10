// components/reports/PrintComponents.tsx
'use client';

import React from 'react';
import { ExamReport } from './ExamReport';
import { Certificate } from './Certificate';
import { UserResult, ExamResult } from '@/lib/services/results.service';

interface PrintComponentsProps {
  result: UserResult | ExamResult;
  userDetails: any;
  onReportReady?: (ref: React.RefObject<HTMLDivElement | null>) => void;
  onCertificateReady?: (ref: React.RefObject<HTMLDivElement | null>) => void;
}

export const PrintComponents: React.FC<PrintComponentsProps> = ({
  result,
  userDetails,
  onReportReady,
  onCertificateReady
}) => {
  const reportRef = React.useRef<HTMLDivElement>(null);
  const certificateRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (onReportReady && reportRef.current) {
      onReportReady(reportRef);
    }
  }, [onReportReady]);

  React.useEffect(() => {
    if (onCertificateReady && certificateRef.current) {
      onCertificateReady(certificateRef);
    }
  }, [onCertificateReady]);

  const isPassed = (result: UserResult | ExamResult): boolean => {
    if ('passed' in result) return result.passed;
    return (result as ExamResult).score >= 70;
  };

  return (
    <div style={{ display: 'none' }}>
      <div ref={reportRef}>
        <ExamReport
          result={result}
          userDetails={userDetails}
        />
      </div>
      {isPassed(result) && (
        <div ref={certificateRef}>
          <Certificate
            result={result}
            userDetails={userDetails}
          />
        </div>
      )}
    </div>
  );
};