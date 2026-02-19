'use client';

import { useState, useEffect, Key } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { attemptsServiceFix, type ExamAttempt, type Answer } from '@/lib/services/attempts.service.fix'; // ✅ Use the fixed service
import { questionsService } from '@/lib/services/questions.service';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EditorContentDisplay } from '@/components/ui/editor-content-display'
import {
    ChevronLeft,
    Clock,
    User,
    Calendar,
    CheckCircle,
    XCircle,
    Award,
    BarChart3,
    FileText,
    Eye,
    EyeOff,
    Download,
    Lightbulb,
    TrendingUp,
    Users,
    Timer,
    Filter,
    BookOpen,
    Mail
} from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

// Types for enhanced data
interface QuestionWithDetails {
    id: string;
    text: string;
    type: string;
    options: any[];
    correctAnswer: any[];
    explanation?: string;
    difficulty?: string;
    tags?: string[];
}

interface AnswerWithDetails extends Answer {
    isCorrect: any;
    question?: QuestionWithDetails;
    timeSpent?: number;
}

interface CategoryBreakdown {
    [category: string]: {
        correct: number;
        total: number;
        percentage: number;
    };
}

// User Display Component
function UserDisplay({ user, userId, size = 'md' }: { user?: any; userId: string; size?: 'sm' | 'md' | 'lg' }) {
    const sizes = {
        sm: { icon: 'h-3 w-3', text: 'text-xs', gap: 'gap-1' },
        md: { icon: 'h-4 w-4', text: 'text-sm', gap: 'gap-2' },
        lg: { icon: 'h-5 w-5', text: 'text-base', gap: 'gap-3' }
    };

    const { icon, text, gap } = sizes[size];
    const displayName = user?.name || `User ${userId.substring(0, 8)}...`;

    return (
        <div className={`flex items-center ${gap}`}>
            <User className={`${icon} text-gray-400`} />
            <div>
                <p className={`font-medium ${text}`}>{displayName}</p>
                {user?.email && (
                    <div className="flex items-center gap-1 text-gray-500">
                        <Mail className="h-3 w-3" />
                        <p className={`${size === 'sm' ? 'text-xs' : 'text-sm'}`}>{user.email}</p>
                    </div>
                )}
            </div>
        </div>
    );
}

export default function AttemptDetailPage() {
    const params = useParams();
    const examId = params.examId as string;
    const attemptId = params.attemptId as string;
    const { org: activeOrg, user: currentUser } = useAuth();
    const { toast } = useToast();

    const [attempt, setAttempt] = useState<ExamAttempt | null>(null);
    const [answersWithDetails, setAnswersWithDetails] = useState<AnswerWithDetails[]>([]);
    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState(false);
    const [activeTab, setActiveTab] = useState('overview');
    const [categoryFilter, setCategoryFilter] = useState<string>('all');
    const [timeFilter, setTimeFilter] = useState<string>('all');

    // ✅ FIXED: Handle case where activeOrg might be undefined
    const orgId = activeOrg?.id;

    useEffect(() => {
        if (attemptId) {
            loadAttemptWithDetails();
        }
    }, [orgId, examId, attemptId]);
    // useEffect(() => {
    //     console.log('🔍 Answers with details:', answersWithDetails);
    //     console.log('🔍 Filtered answers:', filteredAnswers);
    //     console.log('🔍 First answer structure:', answersWithDetails[0]);
    // }, [answersWithDetails, filteredAnswers]);

    const loadAttemptWithDetails = async () => {
        try {
            setLoading(true);
            console.log('📥 Loading attempt details:', { examId, attemptId, orgId });

            // ✅ FIXED: Use the fixed service with proper parameters
            const attemptData = await attemptsServiceFix.getAttempt(attemptId, orgId, examId);

            // Use current user data if it's the current user's attempt
            const isCurrentUserAttempt = attemptData.userId === currentUser?.id;
            const userDetails = isCurrentUserAttempt ? currentUser : null;

            const attemptWithUser = userDetails ? {
                ...attemptData,
                user: {
                    id: userDetails.id,
                    name: `${userDetails.firstName} ${userDetails.lastName}`,
                    email: userDetails.email
                }
            } : attemptData;

            setAttempt(attemptWithUser);

            // Load question details for each answer
            // if (attemptData.answers?.length) {
            //     const answersWithQuestionDetails = await Promise.all(
            //         attemptData.answers.map(async (answer) => {
            //             try {
            //                 // ✅ FIXED: Use safeGetOne method from questions service
            //                 const questionDetails = await questionsService.safeGetOne(answer.questionId, orgId);
            //                 const timeSpent = calculateTimeSpent(answer);

            //                 // Determine if the answer is correct
            //                 let isCorrect = false;
            //                 if (questionDetails && questionDetails.correctAnswer !== undefined) {
            //                     if (Array.isArray(questionDetails.correctAnswer)) {
            //                         if (Array.isArray(answer.response)) {
            //                             isCorrect = questionDetails.correctAnswer.length === answer.response.length &&
            //                                 questionDetails.correctAnswer.every((val: any, idx: number) => val === answer.response[idx]);
            //                         } else {
            //                             isCorrect = questionDetails.correctAnswer.length === 1 &&
            //                                 questionDetails.correctAnswer[0] === answer.response;
            //                         }
            //                     } else {
            //                         isCorrect = questionDetails.correctAnswer === answer.response;
            //                     }
            //                 }

            //                 return {
            //                     ...answer,
            //                     question: questionDetails,
            //                     timeSpent,
            //                     isCorrect
            //                 };
            //             } catch (error) {
            //                 console.error(`Error loading question ${answer.questionId}:`, error);
            //                 return {
            //                     ...answer,
            //                     question: null,
            //                     timeSpent: 0,
            //                     isCorrect: false
            //                 };
            //             }
            //         })
            //     );
            //     setAnswersWithDetails(answersWithQuestionDetails);
            // }
            // Load question details for each answer
            // if (attemptData.answers?.length) {
            //     const answersWithQuestionDetails = await Promise.all(
            //         attemptData.answers.map(async (answer) => {
            //             try {
            //                 console.log('🔍 Loading question:', {
            //                     questionId: answer.questionId,
            //                     orgId: orgId,
            //                     userResponse: answer.response
            //                 });



            //                 const questionDetails = await questionsService.safeGetOne(answer.questionId, orgId);

            //                 console.log('🔍 Question loaded:', {
            //                     questionId: answer.questionId,
            //                     hasQuestion: !!questionDetails,
            //                     correctAnswer: questionDetails?.correctAnswer,
            //                     correctAnswerType: typeof questionDetails?.correctAnswer,
            //                     userResponse: answer.response,
            //                     userResponseType: typeof answer.response
            //                 });

            //                 const timeSpent = calculateTimeSpent(answer);

            //                 // Determine if the answer is correct
            //                 let isCorrect = false;
            //                 if (questionDetails && questionDetails.correctAnswer !== undefined) {
            //                     if (Array.isArray(questionDetails.correctAnswer)) {
            //                         if (Array.isArray(answer.response)) {
            //                             isCorrect = questionDetails.correctAnswer.length === answer.response.length &&
            //                                 questionDetails.correctAnswer.every((val: any, idx: number) => val === answer.response[idx]);
            //                         } else {
            //                             isCorrect = questionDetails.correctAnswer.length === 1 &&
            //                                 questionDetails.correctAnswer[0] === answer.response;
            //                         }
            //                     } else {
            //                         isCorrect = questionDetails.correctAnswer === answer.response;
            //                     }
            //                 }

            //                 console.log('🔍 Comparison result:', {
            //                     questionId: answer.questionId,
            //                     isCorrect: isCorrect,
            //                     correctAnswer: questionDetails?.correctAnswer,
            //                     userResponse: answer.response
            //                 });

            //                 return {
            //                     ...answer,
            //                     question: questionDetails,
            //                     timeSpent,
            //                     isCorrect
            //                 };
            //             } catch (error) {
            //                 console.error(`Error loading question ${answer.questionId}:`, error);
            //                 return {
            //                     ...answer,
            //                     question: null,
            //                     timeSpent: 0,
            //                     isCorrect: false
            //                 };
            //             }
            //         })
            //     );
            //     setAnswersWithDetails(answersWithQuestionDetails);
            // }

            // Load question details for each answer (only for display purposes)
            if (attemptData.answers?.length) {
                const answersWithQuestionDetails = await Promise.all(
                    attemptData.answers.map(async (answer) => {
                        try {
                            // Load question details only for display (text, explanation, etc.)
                            const questionDetails = await questionsService.safeGetOne(answer.questionId, orgId);
                            const timeSpent = calculateTimeSpent(answer);

                            // ✅ Use the backend-calculated isCorrect that's already stored in the answer
                            return {
                                ...answer,
                                question: questionDetails,
                                timeSpent,
                                // isCorrect is already in the answer object from the database
                            };
                        } catch (error) {
                            console.error(`Error loading question ${answer.questionId}:`, error);
                            return {
                                ...answer,
                                question: null,
                                timeSpent: 0,
                                // isCorrect is still preserved from the database
                            };
                        }
                    })
                );
                setAnswersWithDetails(answersWithQuestionDetails);
            }

        } catch (error: any) {
            console.error('Error loading attempt:', error);
            toast({
                title: "Error loading attempt",
                description: error.response?.data?.message || error.message || 'Failed to load attempt details',
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    };






    const calculateTimeSpent = (answer: Answer): number => {
        // This is a placeholder - you might want to calculate actual time spent
        // based on timestamps if available in your answer data
        return Math.floor(Math.random() * 270) + 30;
    };

    const getCategoryBreakdown = (): CategoryBreakdown => {
        const breakdown: CategoryBreakdown = {};

        answersWithDetails.forEach(answer => {
            if (answer.question?.tags) {
                answer.question.tags.forEach(tag => {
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
    };

    const getTimeAnalysis = () => {
        const times = answersWithDetails.map(a => a.timeSpent || 0);
        const avgTime = times.reduce((a, b) => a + b, 0) / times.length;
        const maxTime = Math.max(...times);
        const minTime = Math.min(...times);

        const correctTimes = answersWithDetails.filter(a => a.isCorrect).map(a => a.timeSpent || 0);
        const incorrectTimes = answersWithDetails.filter(a => !a.isCorrect).map(a => a.timeSpent || 0);

        return {
            avgTime: Math.round(avgTime),
            maxTime,
            minTime,
            avgCorrectTime: correctTimes.length ? Math.round(correctTimes.reduce((a, b) => a + b, 0) / correctTimes.length) : 0,
            avgIncorrectTime: incorrectTimes.length ? Math.round(incorrectTimes.reduce((a, b) => a + b, 0) / incorrectTimes.length) : 0,
        };
    };

    // Download functions
    const exportToPDF = async () => {
        setExporting(true);
        try {
            if (!attempt) return;

            const downloadData = {
                attempt,
                answers: answersWithDetails,
                exam: attempt.exam,
                user: currentUser
            };

            const { downloadService } = await import('@/lib/services/download.service');
            const pdfBlob = await downloadService.generatePDF(downloadData);

            const url = window.URL.createObjectURL(pdfBlob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `exam-results-${attemptId}-${new Date().toISOString().split('T')[0]}.pdf`;
            link.click();
            window.URL.revokeObjectURL(url);

            toast({
                title: "PDF exported successfully!",
                description: "Your detailed results have been downloaded as PDF",
                variant: "default"
            });
        } catch (error) {
            console.error('PDF export error:', error);
            toast({
                title: "PDF export failed",
                description: "Failed to generate PDF report",
                variant: "destructive"
            });
        } finally {
            setExporting(false);
        }
    };

    const exportToCSV = async () => {
        setExporting(true);
        try {
            if (!attempt) return;

            const downloadData = {
                attempt,
                answers: answersWithDetails,
                exam: attempt.exam,
                user: currentUser
            };

            const { downloadService } = await import('@/lib/services/download.service');
            const csvContent = downloadService.generateCSV(downloadData);

            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `exam-results-${attemptId}-${new Date().toISOString().split('T')[0]}.csv`;
            link.click();
            window.URL.revokeObjectURL(url);

            toast({
                title: "CSV exported successfully!",
                description: "Your results have been downloaded as CSV",
                variant: "default"
            });
        } catch (error) {
            console.error('CSV export error:', error);
            toast({
                title: "CSV export failed",
                description: "Failed to export CSV file",
                variant: "destructive"
            });
        } finally {
            setExporting(false);
        }
    };

    const exportToJSON = async () => {
        setExporting(true);
        try {
            if (!attempt) return;

            const correctAnswers = answersWithDetails.filter(a => a.isCorrect);
            const incorrectAnswers = answersWithDetails.filter(a => !a.isCorrect);
            const accuracy = answersWithDetails.length ? (correctAnswers.length / answersWithDetails.length) * 100 : 0;

            const exportData = {
                metadata: {
                    exportDate: new Date().toISOString(),
                    version: '1.0',
                    generatedBy: 'KrossCheck CBT System',
                    organization: activeOrg?.name || 'Unknown'
                },
                attempt: {
                    id: attempt.id,
                    status: attempt.status,
                    startedAt: attempt.startedAt,
                    completedAt: attempt.completedAt,
                    userId: attempt.userId,
                    userName: attempt.user?.name || 'Unknown User'
                },
                exam: {
                    id: attempt.exam?.id,
                    title: attempt.exam?.title,
                    duration: attempt.exam?.duration,
                    passingScore: attempt.exam?.passingScore
                },
                result: attempt.result,
                performance: {
                    totalQuestions: answersWithDetails.length,
                    correctAnswers: correctAnswers.length,
                    incorrectAnswers: incorrectAnswers.length,
                    accuracy: accuracy,
                    categoryBreakdown: getCategoryBreakdown(),
                    timeAnalysis: getTimeAnalysis()
                },
                answers: answersWithDetails.map(answer => ({
                    questionNumber: answersWithDetails.indexOf(answer) + 1,
                    questionId: answer.questionId,
                    questionText: answer.question?.text,
                    questionType: answer.question?.type,
                    questionDifficulty: answer.question?.difficulty,
                    questionTags: answer.question?.tags,
                    userAnswer: answer.response,
                    correctAnswer: answer.question?.correctAnswer,
                    isCorrect: answer.isCorrect,
                    timeSpent: answer.timeSpent,
                    explanation: answer.question?.explanation,
                    answeredAt: answer.createdAt
                }))
            };

            const blob = new Blob([JSON.stringify(exportData, null, 2)], {
                type: 'application/json;charset=utf-8;'
            });
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `exam-results-${attemptId}-${new Date().toISOString().split('T')[0]}.json`;
            link.click();
            window.URL.revokeObjectURL(url);

            toast({
                title: "JSON exported successfully!",
                description: "Your results have been downloaded as JSON",
                variant: "default"
            });
        } catch (error) {
            console.error('JSON export error:', error);
            toast({
                title: "JSON export failed",
                description: "Failed to export JSON file",
                variant: "destructive"
            });
        } finally {
            setExporting(false);
        }
    };

    const printResults = () => {
        const printWindow = window.open('', '_blank');
        if (!printWindow) return;

        const correctAnswers = answersWithDetails.filter(a => a.isCorrect);
        const accuracy = answersWithDetails.length ? (correctAnswers.length / answersWithDetails.length) * 100 : 0;

        const logoUrl = '/assets/logos/logo.png';
        const userName = attempt?.user?.name || `User ${attempt?.userId.substring(0, 8)}...`;
        const userEmail = attempt?.user?.email || 'No email available';

        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Exam Results - ${attempt?.exam?.title}</title>
                <style>
                    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');
                    
                    body { 
                        font-family: 'Inter', Arial, sans-serif; 
                        margin: 0; 
                        padding: 20px; 
                        color: #333;
                        background: white;
                    }
                    
                    .header { 
                        text-align: center; 
                        margin-bottom: 30px; 
                        border-bottom: 3px solid #3b82f6; 
                        padding-bottom: 20px; 
                    }
                    
                    .logo-container {
                        margin-bottom: 15px;
                    }
                    
                    .logo {
                        height: 50px;
                        width: auto;
                    }
                    
                    .summary { 
                        display: grid; 
                        grid-template-columns: repeat(2, 1fr); 
                        gap: 30px; 
                        margin-bottom: 40px;
                        background: #f8fafc;
                        padding: 25px;
                        border-radius: 10px;
                        border: 1px solid #e2e8f0;
                    }
                    
                    .score { 
                        font-size: 2.5em; 
                        font-weight: bold; 
                        text-align: center;
                        margin: 10px 0;
                    }
                    
                    .passed { color: #10b981; }
                    .failed { color: #ef4444; }
                    
                    table { 
                        width: 100%; 
                        border-collapse: collapse; 
                        margin: 25px 0;
                        font-size: 14px;
                        box-shadow: 0 1px 3px rgba(0,0,0,0.1);
                    }
                    
                    th, td { 
                        border: 1px solid #e2e8f0; 
                        padding: 12px; 
                        text-align: left; 
                    }
                    
                    th { 
                        background-color: #3b82f6; 
                        color: white;
                        font-weight: 600;
                    }
                    
                    .correct { background-color: #f0fdf4; }
                    .incorrect { background-color: #fef2f2; }
                    
                    .footer {
                        margin-top: 40px;
                        text-align: center;
                        padding-top: 20px;
                        border-top: 2px solid #e2e8f0;
                        color: #64748b;
                        font-size: 12px;
                    }
                    
                    @media print {
                        .no-print { display: none; }
                        body { margin: 0.5in; }
                    }
                </style>
            </head>
            <body>
                <div class="header">
                    <div class="logo-container">
                        <img src="${logoUrl}" alt="KrossCheck Logo" class="logo" onerror="this.style.display='none'">
                    </div>
                    <h1 style="margin: 10px 0; color: #1e293b;">Exam Results Report</h1>
                    <h2 style="margin: 5px 0; color: #3b82f6;">${attempt?.exam?.title}</h2>
                    <p style="color: #64748b; margin: 5px 0;">Generated on ${new Date().toLocaleDateString()}</p>
                </div>
                
                <div class="summary">
                    <div>
                        <h3 style="color: #1e293b; margin-bottom: 15px;">Candidate Information</h3>
                        <p><strong>Name:</strong> ${userName}</p>
                        <p><strong>Email:</strong> ${userEmail}</p>
                        <p><strong>Organization:</strong> ${activeOrg?.name || 'Unknown'}</p>
                        <p><strong>Exam Date:</strong> ${attempt?.startedAt ? new Date(attempt.startedAt).toLocaleDateString() : 'N/A'}</p>
                    </div>
                    <div>
                        <h3 style="color: #1e293b; margin-bottom: 15px;">Performance Summary</h3>
                        <div class="score ${attempt?.result?.passed ? 'passed' : 'failed'}">
                            ${attempt?.result?.percentage?.toFixed(1) || '0'}%
                        </div>
                        <p><strong>Result:</strong> <span style="font-weight: 600; color: ${attempt?.result?.passed ? '#10b981' : '#ef4444'}">${attempt?.result?.passed ? 'PASSED' : 'FAILED'}</span></p>
                        <p><strong>Correct Answers:</strong> ${correctAnswers.length}/${answersWithDetails.length}</p>
                        <p><strong>Accuracy:</strong> ${accuracy.toFixed(1)}%</p>
                    </div>
                </div>

                <h3 style="color: #1e293b; margin-bottom: 15px;">Detailed Answers</h3>
                <table>
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Question</th>
                            <th>Your Answer</th>
                            <th>Correct Answer</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${answersWithDetails.map((answer, index) => `
                            <tr class="${answer.isCorrect ? 'correct' : 'incorrect'}">
                                <td style="font-weight: 600;">${index + 1}</td>
                                <td>${answer.question?.text?.substring(0, 80) || 'N/A'}...</td>
                                <td style="color: ${answer.isCorrect ? '#10b981' : '#ef4444'}; font-weight: 500;">
                                    ${typeof answer.response === 'object' ? JSON.stringify(answer.response) : answer.response}
                                </td>
                                <td style="color: #10b981; font-weight: 500;">
                                    ${answer.question?.correctAnswer?.join(', ') || 'N/A'}
                                </td>
                                <td>
                                    <span style="color: ${answer.isCorrect ? '#10b981' : '#ef4444'}; font-weight: 600;">
                                        ${answer.isCorrect ? '✓ Correct' : '✗ Incorrect'}
                                    </span>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>

                <div class="footer">
                    <p><em>This report was generated by KrossCheck CBT System - ${activeOrg?.name || 'Unknown Organization'}</em></p>
                </div>

                <script>
                    window.onload = function() {
                        window.print();
                        setTimeout(() => window.close(), 1000);
                    };
                </script>
            </body>
            </html>
        `);

        printWindow.document.close();
    };

    const getScoreColor = (percentage: number) => {
        if (percentage >= 90) return 'text-green-600';
        if (percentage >= 80) return 'text-blue-600';
        if (percentage >= 70) return 'text-yellow-600';
        return 'text-red-600';
    };

    const getScoreVariant = (percentage: number, passingScore: number) => {
        if (percentage >= 90) return 'success';
        if (percentage >= passingScore) return 'default';
        return 'destructive';
    };

    const getFilteredAnswers = () => {
        let filtered = answersWithDetails;

        if (categoryFilter !== 'all') {
            filtered = filtered.filter(answer =>
                answer.question?.tags?.includes(categoryFilter) ||
                answer.question?.difficulty === categoryFilter
            );
        }

        if (timeFilter !== 'all') {
            const time = (answer: AnswerWithDetails) => answer.timeSpent || 0;
            if (timeFilter === 'fast') filtered = filtered.filter(answer => time(answer) < 60);
            if (timeFilter === 'medium') filtered = filtered.filter(answer => time(answer) >= 60 && time(answer) <= 120);
            if (timeFilter === 'slow') filtered = filtered.filter(answer => time(answer) > 120);
        }

        return filtered;
    };



    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading detailed analysis...</p>
                </div>
            </div>
        );
    }

    if (!attempt) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
                <div className="text-center">
                    <XCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
                    <h1 className="text-2xl font-bold text-gray-900 mb-2">Attempt not found</h1>
                    <p className="text-gray-600 mb-4">The attempt you're looking for doesn't exist.</p>
                    <Button asChild>
                        <Link href={`/dashboard/exams/${examId}/attempts`}>
                            Back to Attempts
                        </Link>
                    </Button>
                </div>
            </div>
        );
    }

    const correctAnswers = answersWithDetails.filter(a => a.isCorrect);
    const incorrectAnswers = answersWithDetails.filter(a => !a.isCorrect);
    const accuracy = answersWithDetails.length ? (correctAnswers.length / answersWithDetails.length) * 100 : 0;
    const categoryBreakdown = getCategoryBreakdown();
    const timeAnalysis = getTimeAnalysis();
    const filteredAnswers = getFilteredAnswers();



    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
            <div className="container mx-auto p-6 space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Button variant="ghost" asChild className="hover:bg-white/80">
                            <Link href={`/dashboard/exams/${examId}/attempts`}>
                                <ChevronLeft className="h-4 w-4 mr-2" />
                                Back to Attempts
                            </Link>
                        </Button>
                        <div>
                            <h1 className="text-3xl font-bold text-gray-900">Performance Analysis</h1>
                            <p className="text-gray-600">Detailed insights from exam attempt</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <div className="relative group">
                            <Button variant="outline" size="sm" disabled={exporting} className="flex items-center gap-2">
                                <Download className="h-4 w-4" />
                                Download Result
                            </Button>
                            <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                                <div className="py-1">
                                    <button onClick={exportToPDF} disabled={exporting} className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 flex items-center gap-2 disabled:opacity-50">
                                        <FileText className="h-4 w-4" /> Export as PDF
                                    </button>
                                    <button onClick={exportToCSV} disabled={exporting} className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 flex items-center gap-2 disabled:opacity-50">
                                        <Download className="h-4 w-4" /> Export as CSV
                                    </button>
                                    <button onClick={exportToJSON} disabled={exporting} className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 flex items-center gap-2 disabled:opacity-50">
                                        <FileText className="h-4 w-4" /> Export as JSON
                                    </button>
                                    <button onClick={printResults} className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 flex items-center gap-2">
                                        <FileText className="h-4 w-4" /> Print Report
                                    </button>
                                </div>
                            </div>
                        </div>

                        {attempt.status === 'IN_PROGRESS' && (
                            <Button asChild className="bg-blue-600 hover:bg-blue-700 text-white">
                                <Link href={`/dashboard/exams/${examId}/attempt/${attempt.id}`}>
                                    Continue Exam
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>

                <div id="results-content">
                    <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
                        <TabsList className="grid grid-cols-4 w-full">
                            <TabsTrigger value="overview" className="flex items-center gap-2"><BarChart3 className="h-4 w-4" />Overview</TabsTrigger>
                            <TabsTrigger value="answers" className="flex items-center gap-2"><FileText className="h-4 w-4" />Answers</TabsTrigger>
                            <TabsTrigger value="analysis" className="flex items-center gap-2"><TrendingUp className="h-4 w-4" />Analysis</TabsTrigger>
                            <TabsTrigger value="comparison" className="flex items-center gap-2"><Users className="h-4 w-4" />Comparison</TabsTrigger>
                        </TabsList>

                        {/* Overview Tab */}
                        <TabsContent value="overview" className="space-y-6">
                            {attempt.result && (
                                <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-xl">
                                    <CardHeader className="text-center pb-4">
                                        <div className="flex justify-center mb-4">
                                            <div className={`p-4 rounded-full ${attempt.result.passed ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                                                {attempt.result.passed ? <Award className="h-12 w-12" /> : <XCircle className="h-12 w-12" />}
                                            </div>
                                        </div>
                                        <CardTitle className="text-2xl">
                                            {attempt.result.passed ? 'Outstanding Performance! 🎉' : 'Room for Improvement! 💪'}
                                        </CardTitle>
                                        <CardDescription className="text-lg">
                                            Score: {attempt.result.percentage.toFixed(1)}% - {
                                                attempt.result.passed
                                                    ? `${(attempt.result.percentage - (attempt.exam?.passingScore || 0)).toFixed(1)}% above passing`
                                                    : `${((attempt.exam?.passingScore || 0) - attempt.result.percentage).toFixed(1)}% needed to pass`
                                            }
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-center">
                                            <div className="bg-blue-50 rounded-lg p-4">
                                                <div className={`text-3xl font-bold ${getScoreColor(attempt.result.percentage)}`}>
                                                    {attempt.result.percentage.toFixed(1)}%
                                                </div>
                                                <p className="text-sm text-gray-600">Overall Score</p>
                                            </div>
                                            <div className="bg-green-50 rounded-lg p-4">
                                                <div className="text-3xl font-bold text-green-600">{correctAnswers.length}/{answersWithDetails.length}</div>
                                                <p className="text-sm text-gray-600">Correct Answers</p>
                                            </div>
                                            <div className="bg-purple-50 rounded-lg p-4">
                                                <div className="text-3xl font-bold text-purple-600">{accuracy.toFixed(1)}%</div>
                                                <p className="text-sm text-gray-600">Accuracy Rate</p>
                                            </div>
                                            <div className="bg-orange-50 rounded-lg p-4">
                                                <div className="text-3xl font-bold text-orange-600">{timeAnalysis.avgTime}s</div>
                                                <p className="text-sm text-gray-600">Avg Time/Question</p>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            )}

                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                <Card className="lg:col-span-2">
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5" />Attempt Summary</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-1">
                                                <span className="text-sm text-gray-500">Status</span>
                                                <Badge variant={attempt.status === 'COMPLETED' ? 'secondary' : attempt.status === 'IN_PROGRESS' ? 'warning' : 'destructive'} className="text-sm">
                                                    {attempt.status.replace('_', ' ')}
                                                </Badge>
                                            </div>
                                            <div className="space-y-1">
                                                <span className="text-sm text-gray-500">Candidate</span>
                                                <UserDisplay user={attempt.user} userId={attempt.userId} size="sm" />
                                            </div>
                                            <div className="space-y-1">
                                                <span className="text-sm text-gray-500">Started</span>
                                                <span className="text-sm font-medium block">{new Date(attempt.startedAt).toLocaleString()}</span>
                                            </div>
                                            {attempt.completedAt && (
                                                <div className="space-y-1">
                                                    <span className="text-sm text-gray-500">Completed</span>
                                                    <span className="text-sm font-medium block">{new Date(attempt.completedAt).toLocaleString()}</span>
                                                </div>
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5" />Category Breakdown</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="space-y-4">
                                            {Object.entries(categoryBreakdown).map(([category, data]) => (
                                                <div key={category} className="space-y-2">
                                                    <div className="flex justify-between text-sm">
                                                        <span className="capitalize">{category}</span>
                                                        <span>{data.percentage.toFixed(1)}%</span>
                                                    </div>
                                                    <Progress value={data.percentage} className="h-2" />
                                                    <div className="flex justify-between text-xs text-gray-500">
                                                        <span>{data.correct}/{data.total} correct</span>
                                                        <span>{data.percentage.toFixed(1)}% accuracy</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>
                        </TabsContent>

                        {/* Answers Tab */}
                        <TabsContent value="answers" className="space-y-6">
                            <Card>
                                <CardHeader>
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <CardTitle>Detailed Answer Review</CardTitle>
                                            <CardDescription>Analyze each question with explanations</CardDescription>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <select
                                                value={categoryFilter}
                                                onChange={(e) => setCategoryFilter(e.target.value)}
                                                className="text-sm border rounded px-2 py-1"
                                            >
                                                <option value="all">All Categories</option>
                                                {Object.keys(categoryBreakdown).map(category => (
                                                    <option key={category} value={category}>{category}</option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    {filteredAnswers.length > 0 ? (
                                        <div className="space-y-4">
                                            {filteredAnswers.map((answer, index) => (
                                                <Card
                                                    key={answer.id}
                                                    className={`border-l-4 ${answer.isCorrect
                                                            ? 'border-l-green-500 bg-green-50/50'
                                                            : 'border-l-red-500 bg-red-50/50'
                                                        } transition-all hover:shadow-md`}
                                                >
                                                    <CardHeader className="pb-3">
                                                        <div className="flex items-start justify-between gap-4">
                                                            <div className="flex items-start gap-3 flex-1 min-w-0">
                                                                <div className={`
                                            w-8 h-8 rounded-full flex items-center justify-center 
                                            text-white text-sm font-semibold flex-shrink-0
                                            ${answer.isCorrect ? 'bg-green-500' : 'bg-red-500'}
                                        `}>
                                                                    {index + 1}
                                                                </div>
                                                                <div className="flex-1 min-w-0">
                                                                    <CardTitle className="text-base mb-2">
                                                                        <EditorContentDisplay
                                                                            content={answer.question?.text || `Question ${index + 1}`}
                                                                            format="auto-detect"
                                                                            className="prose prose-sm max-w-none"
                                                                            showTooltip={false}
                                                                            allowBasicFormatting={true}
                                                                        />
                                                                    </CardTitle>
                                                                    {answer.question?.difficulty && (
                                                                        <Badge
                                                                            variant={
                                                                                answer.question.difficulty === 'EASY' ? 'success' :
                                                                                    answer.question.difficulty === 'MEDIUM' ? 'warning' :
                                                                                        'destructive'
                                                                            }
                                                                            className="text-xs"
                                                                        >
                                                                            {answer.question.difficulty}
                                                                        </Badge>
                                                                    )}
                                                                </div>
                                                            </div>
                                                            <Badge
                                                                variant={answer.isCorrect ? 'success' : 'destructive'}
                                                                className="flex-shrink-0"
                                                            >
                                                                {answer.isCorrect ? (
                                                                    <>
                                                                        <CheckCircle className="h-3 w-3 mr-1" />
                                                                        Correct
                                                                    </>
                                                                ) : (
                                                                    <>
                                                                        <XCircle className="h-3 w-3 mr-1" />
                                                                        Incorrect
                                                                    </>
                                                                )}
                                                            </Badge>
                                                        </div>
                                                    </CardHeader>

                                                    <CardContent className="pt-0 space-y-4">
                                                        {/* Question Media */}
                                                        {answer.question?.media?.url && (
                                                            <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                                                                <div className="flex justify-center">
                                                                    <img
                                                                        src={answer.question.media.url}
                                                                        alt={answer.question.media.caption || "Question media"}
                                                                        className="max-w-full h-auto max-h-48 rounded-lg object-contain border shadow-sm"
                                                                    />
                                                                </div>
                                                                {answer.question.media.caption && (
                                                                    <p className="text-xs text-gray-600 text-center mt-2">
                                                                        {answer.question.media.caption}
                                                                    </p>
                                                                )}
                                                            </div>
                                                        )}

                                                        {/* Options Display */}
                                                        {answer.question?.options && answer.question.options.length > 0 && (
                                                            <div className="space-y-2">
                                                                <strong className="text-sm text-gray-700">Options:</strong>
                                                                <div className="space-y-2">
                                                                    {answer.question.options.map((option: any) => {
                                                                        const isUserAnswer = answer.response === option.key ||
                                                                            (Array.isArray(answer.response) && answer.response.includes(option.key));
                                                                        const isCorrectOption = answer.question?.correctAnswer?.includes(option.key);

                                                                        return (
                                                                            <div
                                                                                key={option.key}
                                                                                className={`
                                                            p-3 rounded-lg border-2 transition-all
                                                            ${isUserAnswer && isCorrectOption
                                                                                        ? 'border-green-500 bg-green-50'
                                                                                        : isUserAnswer && !isCorrectOption
                                                                                            ? 'border-red-500 bg-red-50'
                                                                                            : isCorrectOption
                                                                                                ? 'border-green-500 bg-green-50/50'
                                                                                                : 'border-gray-200 bg-white'
                                                                                    }
                                                        `}
                                                                            >
                                                                                <div className="flex items-start gap-3">
                                                                                    <div className={`
                                                                flex-shrink-0 flex items-center justify-center 
                                                                w-7 h-7 rounded-lg font-medium text-sm
                                                                ${isCorrectOption
                                                                                            ? 'bg-green-600 text-white'
                                                                                            : isUserAnswer
                                                                                                ? 'bg-red-600 text-white'
                                                                                                : 'bg-gray-100 text-gray-700 border border-gray-300'
                                                                                        }
                                                            `}>
                                                                                        {option.key}
                                                                                    </div>
                                                                                    <div className="flex-1 min-w-0">
                                                                                        <div className="font-medium text-gray-900 text-sm">
                                                                                            <EditorContentDisplay
                                                                                                content={option.text}
                                                                                                format="auto-detect"
                                                                                                className="prose prose-sm max-w-none"
                                                                                                showTooltip={false}
                                                                                                allowBasicFormatting={true}
                                                                                            />
                                                                                        </div>
                                                                                        {option.media?.url && (
                                                                                            <div className="mt-2 p-2 bg-gray-50 rounded-lg border border-gray-200">
                                                                                                <div className="flex justify-center">
                                                                                                    <img
                                                                                                        src={option.media.url}
                                                                                                        alt={option.media.caption || `Option ${option.key} media`}
                                                                                                        className="max-w-full h-auto max-h-24 rounded-lg object-contain border"
                                                                                                    />
                                                                                                </div>
                                                                                                {option.media.caption && (
                                                                                                    <p className="text-xs text-gray-600 text-center mt-1">
                                                                                                        {option.media.caption}
                                                                                                    </p>
                                                                                                )}
                                                                                            </div>
                                                                                        )}
                                                                                    </div>
                                                                                    <div className="flex-shrink-0">
                                                                                        {isUserAnswer && (
                                                                                            <Badge
                                                                                                variant="outline"
                                                                                                className={`text-xs ${isCorrectOption
                                                                                                        ? 'bg-green-100 text-green-700 border-green-300'
                                                                                                        : 'bg-red-100 text-red-700 border-red-300'
                                                                                                    }`}
                                                                                            >
                                                                                                Your Answer
                                                                                            </Badge>
                                                                                        )}
                                                                                        {!isUserAnswer && isCorrectOption && (
                                                                                            <Badge
                                                                                                variant="outline"
                                                                                                className="text-xs bg-green-100 text-green-700 border-green-300"
                                                                                            >
                                                                                                Correct
                                                                                            </Badge>
                                                                                        )}
                                                                                    </div>
                                                                                </div>
                                                                            </div>
                                                                        );
                                                                    })}
                                                                </div>
                                                            </div>
                                                        )}

                                                        {/* Answer Summary for non-MCQ questions */}
                                                        {(!answer.question?.options || answer.question.options.length === 0) && (
                                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                                <div className={`p-3 rounded-lg border-2 ${answer.isCorrect
                                                                        ? 'border-green-300 bg-green-50'
                                                                        : 'border-red-300 bg-red-50'
                                                                    }`}>
                                                                    <strong className="text-sm block mb-2">Your Answer:</strong>
                                                                    <div className={`text-sm font-medium ${answer.isCorrect ? 'text-green-700' : 'text-red-700'
                                                                        }`}>
                                                                        <EditorContentDisplay
                                                                            content={typeof answer.response === 'object'
                                                                                ? JSON.stringify(answer.response)
                                                                                : String(answer.response)}
                                                                            format="auto-detect"
                                                                            className="prose prose-sm max-w-none"
                                                                            showTooltip={false}
                                                                            allowBasicFormatting={true}
                                                                        />
                                                                    </div>
                                                                </div>
                                                                <div className="p-3 rounded-lg border-2 border-green-300 bg-green-50">
                                                                    <strong className="text-sm block mb-2">Correct Answer:</strong>
                                                                    <div className="text-sm text-green-700 font-medium">
                                                                        <EditorContentDisplay
                                                                            content={answer.question?.correctAnswer?.join(', ') || 'N/A'}
                                                                            format="auto-detect"
                                                                            className="prose prose-sm max-w-none"
                                                                            showTooltip={false}
                                                                            allowBasicFormatting={true}
                                                                        />
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        )}

                                                        {/* Explanation */}
                                                        {answer.question?.explanation && (
                                                            <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
                                                                <div className="flex items-start gap-3">
                                                                    <div className="flex-shrink-0">
                                                                        <Lightbulb className="h-5 w-5 text-blue-600 mt-0.5" />
                                                                    </div>
                                                                    <div className="flex-1 min-w-0">
                                                                        <strong className="text-sm text-blue-900 block mb-2">
                                                                            Explanation:
                                                                        </strong>
                                                                        <div className="text-sm text-blue-800">
                                                                            <EditorContentDisplay
                                                                                content={answer.question.explanation}
                                                                                format="auto-detect"
                                                                                className="prose prose-sm max-w-none prose-blue"
                                                                                showTooltip={false}
                                                                                allowBasicFormatting={true}
                                                                            />
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        )}

                                                        {/* Time Spent & Tags */}
                                                        <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                                                            <div className="flex items-center gap-4 text-xs text-gray-500">
                                                                {answer.timeSpent && (
                                                                    <div className="flex items-center gap-1">
                                                                        <Clock className="h-3 w-3" />
                                                                        <span>{answer.timeSpent}s</span>
                                                                    </div>
                                                                )}
                                                                {answer.question?.tags && answer.question.tags.length > 0 && (
                                                                    <div className="flex items-center gap-1 flex-wrap">
                                                                        {answer.question.tags.map((tag: string) => (
                                                                            <Badge key={tag} variant="outline" className="text-xs">
                                                                                {tag}
                                                                            </Badge>
                                                                        ))}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </CardContent>
                                                </Card>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="text-center text-gray-500 py-12">
                                            <Filter className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                                            <p>No answers match your current filters</p>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </TabsContent>

                        {/* Analysis Tab */}
                        <TabsContent value="analysis" className="space-y-6">
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2"><TrendingUp className="h-5 w-5" />Performance Trends</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="space-y-4">
                                            <div className="text-center p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg">
                                                <div className="text-2xl font-bold text-purple-600">{accuracy.toFixed(1)}%</div>
                                                <p className="text-sm text-gray-600">Overall Accuracy</p>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2"><Timer className="h-5 w-5" />Time Analysis</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="space-y-4">
                                            <div className="grid grid-cols-2 gap-4 text-center">
                                                <div>
                                                    <div className="text-lg font-bold text-green-600">{timeAnalysis.avgCorrectTime}s</div>
                                                    <p className="text-xs text-gray-600">Correct Answers</p>
                                                </div>
                                                <div>
                                                    <div className="text-lg font-bold text-red-600">{timeAnalysis.avgIncorrectTime}s</div>
                                                    <p className="text-xs text-gray-600">Incorrect Answers</p>
                                                </div>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>
                        </TabsContent>

                        {/* Comparison Tab */}
                        <TabsContent value="comparison" className="space-y-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2"><Users className="h-5 w-5" />Peer Comparison</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-center p-8">
                                        <Users className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                                        <p className="text-gray-500">Comparison data will be available when more candidates complete this exam.</p>
                                    </div>
                                </CardContent>
                            </Card>
                        </TabsContent>
                    </Tabs>
                </div>
            </div>
        </div>
    );
}