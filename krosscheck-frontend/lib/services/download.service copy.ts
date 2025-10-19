import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface DownloadData {
    attempt: any;
    answers: any[];
    exam: any;
    user: any;
}

export const downloadService = {
    async generatePDF(data: DownloadData): Promise<Blob> {
        const doc = new jsPDF();
        
        // Title
        doc.setFontSize(20);
        doc.text('Exam Results Report', 20, 30);
        
        // Exam Information
        doc.setFontSize(12);
        doc.text(`Exam: ${data.exam.title}`, 20, 50);
        doc.text(`Candidate: ${data.user?.name || data.attempt.userId}`, 20, 60);
        doc.text(`Date: ${new Date(data.attempt.completedAt || data.attempt.startedAt).toLocaleDateString()}`, 20, 70);
        doc.text(`Score: ${data.attempt.result?.percentage.toFixed(1)}%`, 20, 80);
        doc.text(`Status: ${data.attempt.result?.passed ? 'PASSED' : 'FAILED'}`, 20, 90);

        // Summary Table
        autoTable(doc, {
            startY: 100,
            head: [['Metric', 'Value']],
            body: [
                ['Total Questions', data.answers.length.toString()],
                ['Correct Answers', data.answers.filter(a => a.isCorrect).length.toString()],
                ['Incorrect Answers', data.answers.filter(a => !a.isCorrect).length.toString()],
                ['Accuracy', `${(data.attempt.result?.percentage || 0).toFixed(1)}%`],
                ['Passing Score', `${data.exam.passingScore}%`],
                ['Time Completed', new Date(data.attempt.completedAt || data.attempt.startedAt).toLocaleString()],
            ],
        });

        // Detailed Answers Table
        const answersBody = data.answers.map((answer, index) => [
            (index + 1).toString(),
            answer.question?.text?.substring(0, 50) + '...' || `Question ${index + 1}`,
            typeof answer.response === 'object' ? JSON.stringify(answer.response) : String(answer.response),
            answer.question?.correctAnswer?.join(', ') || 'N/A',
            answer.isCorrect ? 'Correct' : 'Incorrect',
            answer.timeSpent ? `${answer.timeSpent}s` : 'N/A',
        ]);

        autoTable(doc, {
            startY: (doc as any).lastAutoTable.finalY + 20,
            head: [['#', 'Question', 'Your Answer', 'Correct Answer', 'Status', 'Time Spent']],
            body: answersBody,
            styles: { fontSize: 8 },
            headStyles: { fontSize: 8 },
        });

        // Performance Analysis
        const correctByCategory = this.calculateCategoryBreakdown(data.answers);
        const categoryBody = Object.entries(correctByCategory).map(([category, stats]) => [
            category,
            `${(stats as { correct: number; total: number; percentage: number }).correct}/${(stats as { correct: number; total: number; percentage: number }).total}`,
            `${(stats as { correct: number; total: number; percentage: number }).percentage.toFixed(1)}%`,
        ]);

        autoTable(doc, {
            startY: (doc as any).lastAutoTable.finalY + 20,
            head: [['Category', 'Correct/Total', 'Accuracy']],
            body: categoryBody,
            styles: { fontSize: 8 },
            headStyles: { fontSize: 8 },
        });

        // Footer
        const pageCount = doc.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            doc.text(
                `Generated on ${new Date().toLocaleDateString()} - Page ${i} of ${pageCount}`,
                doc.internal.pageSize.width / 2,
                doc.internal.pageSize.height - 10,
                { align: 'center' }
            );
        }

        return doc.output('blob');
    },

    generateCSV(data: DownloadData): string {
        const headers = [
            'Question Number',
            'Question Text',
            'Your Answer',
            'Correct Answer',
            'Status',
            'Time Spent (s)',
            'Difficulty',
            'Tags',
            'Explanation'
        ];

        const rows = data.answers.map((answer, index) => [
            (index + 1).toString(),
            `"${(answer.question?.text || '').replace(/"/g, '""')}"`,
            `"${(typeof answer.response === 'object' ? JSON.stringify(answer.response) : String(answer.response)).replace(/"/g, '""')}"`,
            `"${(answer.question?.correctAnswer?.join(', ') || '').replace(/"/g, '""')}"`,
            answer.isCorrect ? 'Correct' : 'Incorrect',
            answer.timeSpent?.toString() || '0',
            answer.question?.difficulty || 'N/A',
            `"${(answer.question?.tags?.join('; ') || '').replace(/"/g, '""')}"`,
            `"${(answer.question?.explanation || '').replace(/"/g, '""')}"`
        ]);

        return [headers, ...rows].map(row => row.join(',')).join('\n');
    },

    calculateCategoryBreakdown(answers: any[]) {
        const breakdown: any = {};
        
        answers.forEach(answer => {
            if (answer.question?.tags) {
                answer.question.tags.forEach((tag: string) => {
                    if (!breakdown[tag]) {
                        breakdown[tag] = { correct: 0, total: 0, percentage: 0 };
                    }
                    breakdown[tag].total++;
                    if (answer.isCorrect) {
                        breakdown[tag].correct++;
                    }
                });
            }
            
            if (answer.question?.difficulty) {
                const difficulty = answer.question.difficulty;
                if (!breakdown[difficulty]) {
                    breakdown[difficulty] = { correct: 0, total: 0, percentage: 0 };
                }
                breakdown[difficulty].total++;
                if (answer.isCorrect) {
                    breakdown[difficulty].correct++;
                }
            }
        });

        Object.keys(breakdown).forEach(category => {
            breakdown[category].percentage = breakdown[category].total > 0 
                ? (breakdown[category].correct / breakdown[category].total) * 100 
                : 0;
        });

        return breakdown;
    }
};