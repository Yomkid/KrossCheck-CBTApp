// lib/services/novels.service.ts
import { Novel, Chapter, ReadingProgress } from '@/types/novel';

class NovelsService {
    private baseUrl = '/api/novels';

    async listNovels(params?: {
        genre?: string;
        status?: string;
        search?: string;
        page?: number;
        limit?: number;
    }): Promise<{ novels: Novel[]; total: number }> {
        const queryParams = new URLSearchParams();
        if (params?.genre) queryParams.append('genre', params.genre);
        if (params?.status) queryParams.append('status', params.status);
        if (params?.search) queryParams.append('search', params.search);
        if (params?.page) queryParams.append('page', params.page.toString());
        if (params?.limit) queryParams.append('limit', params.limit.toString());

        const response = await fetch(`${this.baseUrl}?${queryParams}`);
        if (!response.ok) throw new Error('Failed to fetch novels');
        return response.json();
    }

    async getNovel(id: string): Promise<Novel> {
        const response = await fetch(`${this.baseUrl}/${id}`);
        if (!response.ok) throw new Error('Failed to fetch novel');
        return response.json();
    }

    async getNovelChapters(novelId: string): Promise<Chapter[]> {
        const response = await fetch(`${this.baseUrl}/${novelId}/chapters`);
        if (!response.ok) throw new Error('Failed to fetch chapters');
        return response.json();
    }

    async getChapter(novelId: string, chapterId: string): Promise<Chapter> {
        const response = await fetch(`${this.baseUrl}/${novelId}/chapters/${chapterId}`);
        if (!response.ok) throw new Error('Failed to fetch chapter');
        return response.json();
    }

    async saveReadingProgress(progress: Partial<ReadingProgress>): Promise<ReadingProgress> {
        const response = await fetch(`${this.baseUrl}/progress`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(progress)
        });
        if (!response.ok) throw new Error('Failed to save progress');
        return response.json();
    }

    async getReadingProgress(novelId: string): Promise<ReadingProgress | null> {
        const response = await fetch(`${this.baseUrl}/${novelId}/progress`);
        if (!response.ok) return null;
        return response.json();
    }

    async getNovelWithExams(id: string): Promise<{ novel: Novel; exams: any[] }> {
        const response = await fetch(`${this.baseUrl}/${id}/with-exams`);
        if (!response.ok) throw new Error('Failed to fetch novel with exams');
        return response.json();
    }

    async linkExamToNovel(novelId: string, examId: string): Promise<Novel> {
        const response = await fetch(`${this.baseUrl}/${novelId}/exams`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ examId })
        });
        if (!response.ok) throw new Error('Failed to link exam to novel');
        return response.json();
    }

    async unlinkExamFromNovel(novelId: string, examId: string): Promise<Novel> {
        const response = await fetch(`${this.baseUrl}/${novelId}/exams/${examId}`, {
            method: 'DELETE'
        });
        if (!response.ok) throw new Error('Failed to unlink exam from novel');
        return response.json();
    }
}

export const novelsService = new NovelsService();