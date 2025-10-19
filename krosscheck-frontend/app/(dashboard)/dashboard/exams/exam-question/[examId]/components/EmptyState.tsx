import { Card, CardContent } from '@/components/ui/card';
import { FileText } from 'lucide-react';

interface EmptyStateProps {
    hasQuestions: boolean;
    searchTerm: string;
}

export function EmptyState({ hasQuestions, searchTerm }: EmptyStateProps) {
    return (
        <Card>
            <CardContent className="text-center py-12">
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                    {hasQuestions ? 'No questions match your search' : 'No questions found'}
                </h3>
                <p className="text-gray-500">
                    {searchTerm ? 'Try adjusting your search term' : 'Add questions to this exam to get started'}
                </p>
            </CardContent>
        </Card>
    );
}