// hooks/usePDFExport.ts
import { useRef } from 'react';
import { useReactToPrint } from 'react-to-print';

export const usePDFExport = () => {
  const componentRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    contentRef: componentRef,
    documentTitle: 'KrossCheck Report',
    pageStyle: `
      @page {
        size: A4;
        margin: 0.5in;
      }
      @media print {
        body {
          -webkit-print-color-adjust: exact;
        }
        .landscape {
          transform: rotate(90deg);
          transform-origin: left top;
          width: 11in;
          height: 8.5in;
        }
      }
    `,
  });

  return {
    componentRef,
    handlePrint,
  };
};