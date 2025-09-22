// components/AnswerSubmissionForm.tsx
'use client';

import { useState } from 'react';
import { useToast } from '@/components/ui/use-toast';
import { answersService } from '@/lib/services/answers.service';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Save, Loader2 } from 'lucide-react';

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
    const [response, setResponse] = useState<any>(currentAnswer?.response || '');
    const [note, setNote] = useState(currentAnswer?.note || '');
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async () => {
        try {
            setSubmitting(true);
            await answersService.submitAnswer(orgId, examId, attemptId, {
                questionId: question.id,
                response,
                note
            });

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

    // Helper function to format options for display
    const formatOptions = (options: any[]): { key: string; value: string }[] => {
        if (!options || !Array.isArray(options)) return [];

        return options.map((option, index) => {
            if (typeof option === 'string') {
                return { key: String.fromCharCode(65 + index), value: option };
            }
            if (typeof option === 'object' && option !== null) {
                // Handle { key: "A", value: "Option text" } format
                if (option.key && option.value) {
                    return { key: option.key, value: option.value };
                }
                // Handle { key: "A" } format (convert key to value)
                if (option.key) {
                    return { key: option.key, value: option.key };
                }
                // Handle other object formats
                return { key: String.fromCharCode(65 + index), value: JSON.stringify(option) };
            }
            return { key: String.fromCharCode(65 + index), value: String(option) };
        });
    };

    const renderInputField = () => {
        const formattedOptions = formatOptions(question.options);

        switch (question.type) {
            case 'MULTIPLE_CHOICE':
                return (
                    <RadioGroup value={response} onValueChange={setResponse}>
                        {formattedOptions.map((option) => (
                            <div key={option.key} className="flex items-center space-x-2">
                                <RadioGroupItem value={option.key} id={`option-${option.key}`} />
                                <Label htmlFor={`option-${option.key}`}>
                                    {option.key}. {option.value}
                                </Label>
                            </div>
                        ))}
                    </RadioGroup>
                );

            case 'multiple_choice': // Handle lowercase version too
                return (
                    <RadioGroup value={response} onValueChange={setResponse}>
                        {formattedOptions.map((option) => (
                            <div key={option.key} className="flex items-center space-x-2">
                                <RadioGroupItem value={option.key} id={`option-${option.key}`} />
                                <Label htmlFor={`option-${option.key}`}>
                                    {option.key}. {option.value}
                                </Label>
                            </div>
                        ))}
                    </RadioGroup>
                );

            case 'MULTIPLE_RESPONSE':
            case 'multiple_response':
                const currentResponses = Array.isArray(response) ? response : [];
                return (
                    <div className="space-y-2">
                        {formattedOptions.map((option) => (
                            <div key={option.key} className="flex items-center space-x-2">
                                <Checkbox
                                    id={`option-${option.key}`}
                                    checked={currentResponses.includes(option.key)}
                                    onCheckedChange={(checked) => {
                                        if (checked) {
                                            setResponse([...currentResponses, option.key]);
                                        } else {
                                            setResponse(currentResponses.filter((r: string) => r !== option.key));
                                        }
                                    }}
                                />
                                <Label htmlFor={`option-${option.key}`}>
                                    {option.key}. {option.value}
                                </Label>
                            </div>
                        ))}
                    </div>
                );

            case 'TRUE_FALSE':
            case 'true_false':
                return (
                    <RadioGroup value={response} onValueChange={setResponse}>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="true" id="option-true" />
                            <Label htmlFor="option-true">True</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="false" id="option-false" />
                            <Label htmlFor="option-false">False</Label>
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

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-lg">Your Answer</CardTitle>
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

                <Button onClick={handleSubmit} disabled={submitting}>
                    {submitting ? (
                        <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Saving...
                        </>
                    ) : (
                        <>
                            <Save className="h-4 w-4 mr-2" />
                            Save Answer
                        </>
                    )}
                </Button>

                {currentAnswer && (
                    <div className="text-sm text-gray-500">
                        Last saved: {new Date(currentAnswer.updatedAt).toLocaleString()}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}