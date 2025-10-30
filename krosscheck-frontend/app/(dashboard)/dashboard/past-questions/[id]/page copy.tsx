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
  Eye,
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
  FileType
} from 'lucide-react';

export default function PastQuestionDetailPage() {
  const params = useParams();
  const router = useRouter();
  const pastQuestionId = params.id as string;

  const [pastQuestion, setPastQuestion] = useState<PastQuestion | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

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

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto p-6 space-y-6">
          <Skeleton className="h-6 w-32" />
          
          <div className="flex flex-col lg:flex-row gap-6">
            <Skeleton className="w-full lg:w-80 h-96 rounded-xl" />
            <div className="flex-1 space-y-4">
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-20 w-full" />
              <div className="flex gap-2">
                <Skeleton className="h-6 w-20" />
                <Skeleton className="h-6 w-20" />
              </div>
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
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            onClick={() => router.push('/past-questions')}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Past Questions
          </Button>
        </div>

        {/* Main Content */}
        <div className="flex flex-col lg:flex-row gap-6">
          {/* PDF Thumbnail */}
          <div className="w-full lg:w-80 flex-shrink-0">
            <Card className="border-0 shadow-lg">
              <CardContent className="p-0">
                <div className="relative aspect-[3/4] bg-gray-100 rounded-t-lg overflow-hidden">
                  {pastQuestion.thumbnail ? (
                    <img
                      src={pastQuestion.thumbnail}
                      alt={pastQuestion.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center">
                      <FileText className="h-16 w-16 text-gray-400" />
                    </div>
                  )}
                  <div className="absolute top-4 right-4 bg-black/80 text-white text-sm px-3 py-1 rounded-full">
                    PDF
                  </div>
                </div>
                <div className="p-4 space-y-3">
                  <div className="flex gap-2">
                    <Button className="flex-1 bg-blue-600 hover:bg-blue-700">
                      <Eye className="h-4 w-4 mr-2" />
                      View PDF
                    </Button>
                    <Button variant="outline" className="flex-1">
                      <Download className="h-4 w-4 mr-2" />
                      Download
                    </Button>
                  </div>
                  <div className="text-sm text-gray-600 space-y-1">
                    <div className="flex justify-between">
                      <span>File Size:</span>
                      <span className="font-medium">{pastQuestion.questionFileSize}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Pages:</span>
                      <span className="font-medium">{pastQuestion.questionPages}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Year:</span>
                      <span className="font-medium">{pastQuestion.year}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Past Question Info */}
          <div className="flex-1 space-y-6">
            <div className="space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Badge className="bg-blue-100 text-blue-800 border-blue-200">
                      {pastQuestion.year}
                    </Badge>
                    <Badge variant="secondary">
                      {pastQuestion.subject}
                    </Badge>
                    {pastQuestion.answers.length > 0 && (
                      <Badge className="bg-green-100 text-green-800 border-green-200">
                        Answers Available
                      </Badge>
                    )}
                  </div>

                  <h1 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-2">
                    {pastQuestion.title}
                  </h1>
                  
                  <div className="flex items-center gap-4 text-sm text-gray-600 mb-4">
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
                      <span>Uploaded {new Date(pastQuestion.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              </div>

              <p className="text-gray-700 leading-relaxed text-lg">
                {pastQuestion.description}
              </p>

              {/* Tags */}
              <div className="flex flex-wrap gap-2">
                {pastQuestion.tags.map((tag) => (
                  <Badge key={tag} variant="outline" className="text-sm">
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="answers">
                  Answers ({pastQuestion.answers.length})
                </TabsTrigger>
                <TabsTrigger value="linked">Linked Content</TabsTrigger>
                <TabsTrigger value="practice">Practice</TabsTrigger>
              </TabsList>

              {/* Overview Tab */}
              <TabsContent value="overview" className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-gray-500">
                        Questions
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{pastQuestion.questionPages}</div>
                      <p className="text-sm text-gray-600">pages</p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-gray-500">
                        Answers
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{pastQuestion.answers.length}</div>
                      <p className="text-sm text-gray-600">available</p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-gray-500">
                        File Size
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{pastQuestion.questionFileSize}</div>
                      <p className="text-sm text-gray-600">PDF document</p>
                    </CardContent>
                  </Card>
                </div>

                {/* Quick Actions */}
                <Card>
                  <CardHeader>
                    <CardTitle>Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-3">
                      <Button className="bg-blue-600 hover:bg-blue-700">
                        <Eye className="h-4 w-4 mr-2" />
                        View Questions
                      </Button>
                      <Button variant="outline">
                        <Download className="h-4 w-4 mr-2" />
                        Download PDF
                      </Button>
                      <Button variant="outline">
                        <Plus className="h-4 w-4 mr-2" />
                        Add Answer
                      </Button>
                      <Button variant="outline">
                        <Link className="h-4 w-4 mr-2" />
                        Link Exam
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Answers Tab */}
              <TabsContent value="answers">
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle>Answers & Solutions</CardTitle>
                        <CardDescription>
                          Available answers for this past question
                        </CardDescription>
                      </div>
                      <Button>
                        <Plus className="h-4 w-4 mr-2" />
                        Add Answer
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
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
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Linked Content Tab */}
              <TabsContent value="linked">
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
                          {/* Mock exam data - you would fetch real exam data */}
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

                  {/* Linked Content */}
                  <Card>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="flex items-center gap-2">
                            <FileText className="h-5 w-5 text-green-500" />
                            Linked Study Materials
                          </CardTitle>
                          <CardDescription>
                            Additional content related to this past question
                          </CardDescription>
                        </div>
                        <Button variant="outline" size="sm">
                          <Link className="h-4 w-4 mr-2" />
                          Link Content
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {pastQuestion.linkedContents.length === 0 ? (
                        <div className="text-center py-8 text-gray-500">
                          <FileText className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                          <p>No content linked yet</p>
                          <p className="text-sm">Link study materials and explanations</p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {/* Mock content data */}
                          <div className="flex items-center justify-between p-3 border rounded-lg">
                            <div>
                              <h4 className="font-medium">Solution Explanations</h4>
                              <p className="text-sm text-gray-600">Step-by-step solutions</p>
                            </div>
                            <Button size="sm">
                              <Eye className="h-4 w-4 mr-1" />
                              View
                            </Button>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* Practice Tab */}
              <TabsContent value="practice">
                <Card>
                  <CardHeader>
                    <CardTitle>Practice with this Past Question</CardTitle>
                    <CardDescription>
                      Test your knowledge with interactive practice
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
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

                      {pastQuestion.linkedExams.length > 0 && (
                        <Card>
                          <CardContent className="p-6">
                            <h4 className="font-semibold text-gray-900 mb-3">
                              Available Practice Exams
                            </h4>
                            <div className="space-y-2">
                              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                <div>
                                  <h5 className="font-medium">Mathematics Quiz</h5>
                                  <p className="text-sm text-gray-600">15 questions • 30 minutes</p>
                                </div>
                                <Button size="sm">
                                  Start Test
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </div>
  );
}