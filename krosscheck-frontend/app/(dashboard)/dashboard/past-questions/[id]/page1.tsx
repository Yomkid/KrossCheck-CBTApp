// app/past-questions/[id]/page.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { PastQuestion, Answer } from '@/types/past-question';
import { pastQuestionsService } from '@/lib/services/past-questions.service';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  ArrowLeft,
  Download,
  FileText,
  Calendar,
  Building,
  BookOpen,
  CheckCircle2,
  XCircle,
  Plus,
  FileQuestion,
  GraduationCap,
  Link,
  FileImage,
  FileType,
  Users,
  Clock,
  Eye
} from 'lucide-react';

export default function PastQuestionDetailPage() {
  const params = useParams();
  const router = useRouter();
  const pastQuestionId = params.id as string;

  const [pastQuestion, setPastQuestion] = useState<PastQuestion | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('document');
  const [pdfScale, setPdfScale] = useState(1);

  useEffect(() => {
    if (pastQuestionId) {
      loadPastQuestion();
    }
  }, [pastQuestionId]);

  const loadPastQuestion = async () => {
    try {
      setLoading(true);
      const data = await pastQuestionsService.getPastQuestion(pastQuestionId);
      setPastQuestion(data);
    } catch (error) {
      console.error('Failed to load past question:', error);
    } finally {
      setLoading(false);
    }
  };

  const getAnswerTypeIcon = (type: string) => {
    switch (type) {
      case 'pdf': return <FileText className="h-4 w-4" />;
      case 'doc': return <FileType className="h-4 w-4" />;
      case 'image': return <FileImage className="h-4 w-4" />;
      case 'text': return <FileText className="h-4 w-4" />;
      default: return <FileText className="h-4 w-4" />;
    }
  };

  const getAnswerTypeColor = (type: string) => {
    switch (type) {
      case 'pdf': return 'bg-red-100 text-red-800 border-red-200';
      case 'doc': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'image': return 'bg-green-100 text-green-800 border-green-200';
      case 'text': return 'bg-purple-100 text-purple-800 border-purple-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const handleDownload = () => {
    if (!pastQuestion) return;
    const link = document.createElement('a');
    link.href = pastQuestion.questionFile;
    link.download = `${pastQuestion.title}.pdf`;
    link.click();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto p-6 space-y-6">
          <Skeleton className="h-6 w-32" />
          <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
            <div className="xl:col-span-3 space-y-6">
              <Skeleton className="h-96 w-full rounded-lg" />
            </div>
            <div className="space-y-6">
              <Skeleton className="h-48 rounded-lg" />
              <Skeleton className="h-32 rounded-lg" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!pastQuestion) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md border-0 shadow-lg">
          <CardContent className="p-8 text-center">
            <FileQuestion className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">Past Question Not Found</h2>
            <p className="text-gray-600 mb-6">
              The past question you're looking for doesn't exist or has been removed.
            </p>
            <Button onClick={() => router.push('/past-questions')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Past Questions
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              onClick={() => router.push('/past-questions')}
              className="hover:bg-gray-100"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Library
            </Button>
            <div className="h-6 w-px bg-gray-300"></div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{pastQuestion.title}</h1>
              <div className="flex items-center gap-3 text-sm text-gray-600 mt-1">
                <div className="flex items-center gap-1">
                  <Building className="h-4 w-4" />
                  <span>{pastQuestion.institution}</span>
                </div>
                <div className="flex items-center gap-1">
                  <BookOpen className="h-4 w-4" />
                  <span>{pastQuestion.courseCode}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  <span>{pastQuestion.year}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPdfScale(prev => Math.max(0.5, prev - 0.1))}
              >
                -
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPdfScale(prev => Math.min(2, prev + 0.1))}
              >
                +
              </Button>
            </div>
            <Button onClick={handleDownload} className="bg-blue-600 hover:bg-blue-700">
              <Download className="h-4 w-4 mr-2" />
              Download PDF
            </Button>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
          {/* Document Viewer - Takes 3/4 width */}
          <div className="xl:col-span-3 space-y-6">
            <Card className="border-0 shadow-lg">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-blue-600" />
                    Document Viewer
                  </CardTitle>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <span>{pastQuestion.questionPages} pages</span>
                    <span>•</span>
                    <span>{pastQuestion.questionFileSize}</span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {/* PDF Document Display - Scribd Style */}
                <div className="bg-gray-100 min-h-[600px] flex items-center justify-center p-8">
                  <div 
                    className="bg-white shadow-2xl rounded-lg overflow-hidden border"
                    style={{ transform: `scale(${pdfScale})`, transformOrigin: 'center top' }}
                  >
                    {/* Mock PDF Pages - In real app, you'd use PDF.js or similar */}
                    <div className="flex flex-col items-center p-8 space-y-6 max-h-[500px] overflow-y-auto">
                      {[...Array(pastQuestion.questionPages)].map((_, index) => (
                        <div key={index} className="bg-white border shadow-sm">
                          {/* PDF Page Mockup */}
                          <div className="p-8 min-h-[700px] min-w-[500px] bg-gradient-to-br from-gray-50 to-gray-100">
                            <div className="text-center mb-8">
                              <h3 className="text-lg font-semibold text-gray-900">
                                {pastQuestion.courseCode} - {pastQuestion.year}
                              </h3>
                              <p className="text-gray-600">Page {index + 1} of {pastQuestion.questionPages}</p>
                            </div>
                            
                            {/* Mock Question Content */}
                            <div className="space-y-6">
                              {[...Array(3)].map((_, qIndex) => (
                                <div key={qIndex} className="border-l-4 border-blue-500 pl-4">
                                  <h4 className="font-medium text-gray-900 mb-2">
                                    Question {index * 3 + qIndex + 1}
                                  </h4>
                                  <div className="space-y-2 text-gray-700">
                                    <div className="h-3 bg-gray-200 rounded w-full"></div>
                                    <div className="h-3 bg-gray-200 rounded w-3/4"></div>
                                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Tabs for Additional Content */}
            <Card className="border-0 shadow-lg">
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="w-full grid grid-cols-4 p-2">
                  <TabsTrigger value="document" className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Document
                  </TabsTrigger>
                  <TabsTrigger value="answers" className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4" />
                    Answers ({pastQuestion.answers.length})
                  </TabsTrigger>
                  <TabsTrigger value="linked" className="flex items-center gap-2">
                    <Link className="h-4 w-4" />
                    Linked Content
                  </TabsTrigger>
                  <TabsTrigger value="practice" className="flex items-center gap-2">
                    <GraduationCap className="h-4 w-4" />
                    Practice
                  </TabsTrigger>
                </TabsList>

                {/* Answers Tab */}
                <TabsContent value="answers" className="p-6">
                  {pastQuestion.answers.length === 0 ? (
                    <div className="text-center py-12">
                      <FileQuestion className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">
                        No Answers Available
                      </h3>
                      <p className="text-gray-600 mb-6">
                        Be the first to upload answers for this past question.
                      </p>
                      <Button>
                        <Plus className="h-4 w-4 mr-2" />
                        Upload Answers
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {pastQuestion.answers.map((answer) => (
                        <Card key={answer.id} className="border-l-4 border-l-green-500">
                          <CardContent className="p-6">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                  <div className="flex items-center gap-2">
                                    {getAnswerTypeIcon(answer.type)}
                                    <Badge className={getAnswerTypeColor(answer.type)}>
                                      {answer.type.toUpperCase()}
                                    </Badge>
                                  </div>
                                  {answer.isVerified && (
                                    <Badge className="bg-green-100 text-green-800 border-green-200 flex items-center gap-1">
                                      <CheckCircle2 className="h-3 w-3" />
                                      Verified
                                    </Badge>
                                  )}
                                </div>

                                {answer.type === 'text' ? (
                                  <div className="prose max-w-none">
                                    <p className="text-gray-700 whitespace-pre-wrap">
                                      {answer.content}
                                    </p>
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-4 text-sm text-gray-600">
                                    <span>File: {answer.content.split('/').pop()}</span>
                                    {answer.fileSize && <span>Size: {answer.fileSize}</span>}
                                    {answer.pages && <span>Pages: {answer.pages}</span>}
                                  </div>
                                )}

                                <div className="flex items-center gap-4 mt-3 text-sm text-gray-500">
                                  <span>Uploaded by: {answer.uploadedBy}</span>
                                  <span>•</span>
                                  <span>{new Date(answer.createdAt).toLocaleDateString()}</span>
                                </div>
                              </div>

                              <div className="flex gap-2 ml-4">
                                {answer.type !== 'text' && (
                                  <Button size="sm" variant="outline">
                                    <Download className="h-4 w-4 mr-1" />
                                    Download
                                  </Button>
                                )}
                                <Button size="sm">
                                  <Eye className="h-4 w-4 mr-1" />
                                  View
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </TabsContent>

                {/* Linked Content Tab */}
                <TabsContent value="linked" className="p-6">
                  <div className="grid gap-6">
                    {/* Linked Exams */}
                    <Card>
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <div>
                            <CardTitle className="flex items-center gap-2">
                              <GraduationCap className="h-5 w-5 text-blue-500" />
                              Linked Practice Exams
                            </CardTitle>
                            <CardDescription>
                              Exams that include questions from this past question
                            </CardDescription>
                          </div>
                          <Button variant="outline" size="sm">
                            <Link className="h-4 w-4 mr-2" />
                            Link Exam
                          </Button>
                        </div>
                      </CardHeader>
                      <CardContent>
                        {pastQuestion.linkedExams.length === 0 ? (
                          <div className="text-center py-8 text-gray-500">
                            <GraduationCap className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                            <p>No exams linked yet</p>
                            <p className="text-sm">Link this past question to practice exams</p>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            <div className="flex items-center justify-between p-3 border rounded-lg">
                              <div>
                                <h4 className="font-medium">Mathematics Practice Test</h4>
                                <p className="text-sm text-gray-600">25 questions • 45 minutes</p>
                              </div>
                              <Button size="sm">
                                <Eye className="h-4 w-4 mr-1" />
                                View Exam
                              </Button>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                </TabsContent>

                {/* Practice Tab */}
                <TabsContent value="practice" className="p-6">
                  <div className="grid gap-4">
                    <Card className="border-2 border-dashed border-gray-200">
                      <CardContent className="p-6 text-center">
                        <GraduationCap className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">
                          Take Practice Test
                        </h3>
                        <p className="text-gray-600 mb-4">
                          Create a practice test based on this past question
                        </p>
                        <Button>
                          <Plus className="h-4 w-4 mr-2" />
                          Create Practice Test
                        </Button>
                      </CardContent>
                    </Card>
                  </div>
                </TabsContent>
              </Tabs>
            </Card>
          </div>

          {/* Sidebar - Takes 1/4 width */}
          <div className="space-y-6">
            {/* Document Info Card */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="text-lg">Document Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Subject</span>
                  <Badge variant="secondary">{pastQuestion.subject}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Year</span>
                  <span className="font-medium">{pastQuestion.year}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Institution</span>
                  <span className="font-medium text-right">{pastQuestion.institution}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Course Code</span>
                  <span className="font-medium">{pastQuestion.courseCode}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">File Size</span>
                  <span className="font-medium">{pastQuestion.questionFileSize}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Pages</span>
                  <span className="font-medium">{pastQuestion.questionPages}</span>
                </div>
              </CardContent>
            </Card>

            {/* Quick Stats */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="text-lg">Quick Stats</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <span className="text-sm">Answers Available</span>
                  </div>
                  <Badge variant={pastQuestion.answers.length > 0 ? "default" : "secondary"}>
                    {pastQuestion.answers.length}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-blue-600" />
                    <span className="text-sm">Linked Exams</span>
                  </div>
                  <Badge variant={pastQuestion.linkedExams.length > 0 ? "default" : "secondary"}>
                    {pastQuestion.linkedExams.length}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-purple-600" />
                    <span className="text-sm">Uploaded</span>
                  </div>
                  <span className="text-sm text-gray-600">
                    {new Date(pastQuestion.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Tags */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="text-lg">Tags & Topics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {pastQuestion.tags.map((tag) => (
                    <Badge key={tag} variant="outline" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card className="border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button className="w-full justify-start" variant="outline">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Answer
                </Button>
                <Button className="w-full justify-start" variant="outline">
                  <Link className="h-4 w-4 mr-2" />
                  Link Exam
                </Button>
                <Button className="w-full justify-start" variant="outline">
                  <GraduationCap className="h-4 w-4 mr-2" />
                  Create Practice
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}