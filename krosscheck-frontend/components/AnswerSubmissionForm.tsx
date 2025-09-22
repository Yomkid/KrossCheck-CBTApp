// components/AnswerSubmissionForm.tsx
'use client';

import { useState, useEffect } from 'react';
import { useToast } from '@/components/ui/use-toast';
import { answersService, SubmitAnswerDto } from '@/lib/services/answers.service';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Save, Loader2, CheckCircle } from 'lucide-react';

interface AnswerSubmissionFormProps {
    orgId: string;
    examId: string;
    attemptId: string;
    question: any;
    currentAnswer?: any;
    onAnswerSubmitted?: () => void;
}

export function AnswerSubmissionForm({
    orgId,
    examId,
    attemptId,
    question,
    currentAnswer,
    onAnswerSubmitted
}: AnswerSubmissionFormProps) {
    const { toast } = useToast();
    const [response, setResponse] = useState<any>('');
    const [note, setNote] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Initialize state from current answer
    useEffect(() => {
        if (currentAnswer) {
            setResponse(currentAnswer.response || '');
            setNote(currentAnswer.note || '');
        } else {
            setResponse('');
            setNote('');
        }
    }, [currentAnswer, question.id]);

    const handleOptionChange = (optionKey: string) => {
        if (question.type === 'MULTIPLE_CHOICE' || question.type === 'TRUE_FALSE') {
            // For single choice questions, set the response
            setResponse(optionKey);
        } else if (question.type === 'MULTIPLE_RESPONSE') {
            // For multiple response questions, toggle the selection
            const currentResponses = Array.isArray(response) ? response : [];
            setResponse(
                currentResponses.includes(optionKey)
                    ? currentResponses.filter(key => key !== optionKey)
                    : [...currentResponses, optionKey]
            );
        }
    };

    const handleSubmit = async () => {
        try {
            setSubmitting(true);

            const answerData: SubmitAnswerDto = {
                questionId: question.id,
                response,
                note
            };

            await answersService.submitAnswer(
                orgId,
                examId,
                attemptId,
                answerData
            );

            toast({
                title: "Answer saved",
                description: "Your answer has been successfully saved",
                className: "bg-green-50 text-green-800 border-green-200"
            });

            onAnswerSubmitted?.();
        } catch (error: any) {
            console.error('Error submitting answer:', error);
            toast({
                title: "Error saving answer",
                description: error.response?.data?.message || 'Failed to save answer',
                variant: "destructive"
            });
        } finally {
            setSubmitting(false);
        }
    };

    const renderInputField = () => {
        switch (question.type) {
            case 'MULTIPLE_CHOICE':
            case 'multiple_choice':
                return (
                    <RadioGroup
                        value={response || ''}
                        onValueChange={setResponse}
                        className="space-y-3"
                    >
                        {question.options?.map((option: any) => (
                            <div key={option.key} className="flex items-start space-x-3 p-3 border rounded-lg">
                                <RadioGroupItem value={option.key} id={`option-${option.key}`} />
                                <Label htmlFor={`option-${option.key}`} className="flex-1 cursor-pointer">
                                    <div className="font-medium">{option.key}. {option.text}</div>
                                    {option.media && (
                                        <div className="mt-2">
                                            <img
                                                src={option.media.url}
                                                alt={`Option ${option.key} media`}
                                                className="max-w-full h-auto rounded-md max-h-32 object-contain"
                                            />
                                        </div>
                                    )}
                                </Label>
                            </div>
                        ))}
                    </RadioGroup>
                );

            case 'MULTIPLE_RESPONSE':
            case 'multiple_response':
                const currentResponses = Array.isArray(response) ? response : [];
                return (
                    <div className="space-y-3">
                        {question.options?.map((option: any) => (
                            <div key={option.key} className="flex items-start space-x-3 p-3 border rounded-lg">
                                <Checkbox
                                    id={`option-${option.key}`}
                                    checked={currentResponses.includes(option.key)}
                                    onCheckedChange={() => handleOptionChange(option.key)}
                                />
                                <Label htmlFor={`option-${option.key}`} className="flex-1 cursor-pointer">
                                    <div className="font-medium">{option.key}. {option.text}</div>
                                    {option.media && (
                                        <div className="mt-2">
                                            <img
                                                src={option.media.url}
                                                alt={`Option ${option.key} media`}
                                                className="max-w-full h-auto rounded-md max-h-32 object-contain"
                                            />
                                        </div>
                                    )}
                                </Label>
                            </div>
                        ))}
                    </div>
                );

            case 'TRUE_FALSE':
            case 'true_false':
                return (
                    <RadioGroup
                        value={response || ''}
                        onValueChange={setResponse}
                        className="space-y-3"
                    >
                        <div className="flex items-start space-x-3 p-3 border rounded-lg">
                            <RadioGroupItem value="true" id="option-true" />
                            <Label htmlFor="option-true" className="flex-1 cursor-pointer">
                                <div className="font-medium">True</div>
                            </Label>
                        </div>
                        <div className="flex items-start space-x-3 p-3 border rounded-lg">
                            <RadioGroupItem value="false" id="option-false" />
                            <Label htmlFor="option-false" className="flex-1 cursor-pointer">
                                <div className="font-medium">False</div>
                            </Label>
                        </div>
                    </RadioGroup>
                );

            case 'SHORT_ANSWER':
            case 'short_answer':
                return (
                    <Input
                        value={response || ''}
                        onChange={(e) => setResponse(e.target.value)}
                        placeholder="Type your answer here..."
                    />
                );

            case 'ESSAY':
            case 'essay':
                return (
                    <Textarea
                        value={response || ''}
                        onChange={(e) => setResponse(e.target.value)}
                        placeholder="Write your essay answer here..."
                        rows={6}
                    />
                );

            default:
                return (
                    <Textarea
                        value={typeof response === 'string' ? response : JSON.stringify(response, null, 2)}
                        onChange={(e) => setResponse(e.target.value)}
                        placeholder="Enter your answer..."
                        rows={3}
                    />
                );
        }
    };

    const isSubmitDisabled = () => {
        if (submitting) return true;

        switch (question.type) {
            case 'MULTIPLE_CHOICE':
            case 'TRUE_FALSE':
                return !response;

            case 'MULTIPLE_RESPONSE':
                return !response || response.length === 0;

            case 'SHORT_ANSWER':
            case 'ESSAY':
                return !response || response.trim().length === 0;

            default:
                return !response;
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                    Your Answer
                    {currentAnswer && (
                        <CheckCircle className="h-5 w-5 text-green-500" />
                    )}
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="space-y-2">
                    <Label>Response</Label>
                    {renderInputField()}
                </div>

                <div className="space-y-2">
                    <Label htmlFor="note">Note (Optional)</Label>
                    <Input
                        id="note"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Add a note about your answer..."
                    />
                </div>

                <Button
                    onClick={handleSubmit}
                    disabled={isSubmitDisabled()}
                    className="w-full"
                >
                    {submitting ? (
                        <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Saving...
                        </>
                    ) : (
                        <>
                            <Save className="h-4 w-4 mr-2" />
                            {currentAnswer ? 'Update Answer' : 'Save Answer'}
                        </>
                    )}
                </Button>

                {currentAnswer && (
                    <div className="text-sm text-gray-500 text-center">
                        Last saved: {new Date(currentAnswer.updatedAt).toLocaleString()}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}