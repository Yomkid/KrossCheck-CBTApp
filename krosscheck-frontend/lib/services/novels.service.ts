// lib/services/novels.service.ts
import { Novel, Chapter, ReadingProgress } from '@/types/novel';

// Mock data
const mockNovels: Novel[] = [
    {
        id: '1',
        title: 'Independence',
        description: 'A young prince discovers a hidden kingdom in the mountains and must protect it from dark forces that threaten to destroy both worlds.',
        // coverImage: '/assets/img/dashboard-preview.png',
        coverImage: '/assets/img/independence.png',
        author: 'Sarah Johnson',
        genre: 'fantasy',
        status: 'ongoing',
        chapters: [],
        totalChapters: 24,
        readChapters: 8,
        rating: 4.5,
        readCount: 12500,
        isPublished: true,
        tags: ['adventure', 'magic', 'royalty', 'quest'],
        linkedExams: ['exam1', 'exam2'],
        examCount: 2,
        createdAt: new Date('2024-01-15').toISOString(),
        updatedAt: new Date('2024-03-20').toISOString(),
    },
    {
        id: '2',
        title: 'In Dependence',
        description: 'In a futuristic world where memories can be bought and sold, a detective uncovers a conspiracy that could change humanity forever.',
        coverImage: '/assets/img/dependence.png',
        author: 'Marcus Chen',
        genre: 'sci-fi',
        status: 'completed',
        chapters: [],
        totalChapters: 32,
        readChapters: 32,
        rating: 4.8,
        readCount: 18900,
        isPublished: true,
        tags: ['cyberpunk', 'mystery', 'technology', 'conspiracy'],
        linkedExams: ['exam3'],
        examCount: 1,
        createdAt: new Date('2024-02-10').toISOString(),
        updatedAt: new Date('2024-03-25').toISOString(),
    },
    {
        id: '3',
        title: 'Unexpected Joy at Dawn',
        description: 'A romantic tale of two souls finding each other across generations in a mysterious English garden with magical properties.',
        coverImage: '/assets/img/joyatdawn.png',
        author: 'Emily Roberts',
        genre: 'romance',
        status: 'ongoing',
        chapters: [],
        totalChapters: 18,
        readChapters: 12,
        rating: 4.3,
        readCount: 8900,
        isPublished: true,
        tags: ['historical', 'magical realism', 'time travel', 'love'],
        linkedExams: ['exam4'],
        examCount: 1,
        createdAt: new Date('2024-03-01').toISOString(),
        updatedAt: new Date('2024-03-28').toISOString(),
    },
    {
        id: '4',
        title: 'Sweet Sixteen',
        description: 'An elite spy must uncover a mole within their own agency while preventing a global catastrophe in this action-packed thriller.',
        coverImage: '/assets/img/sweet16.png',
        author: 'Alex Turner',
        genre: 'mystery',
        status: 'ongoing',
        chapters: [],
        totalChapters: 28,
        readChapters: 15,
        rating: 4.6,
        readCount: 15600,
        isPublished: true,
        tags: ['espionage', 'action', 'conspiracy', 'thriller'],
        linkedExams: ['exam5', 'exam6'],
        examCount: 2,
        createdAt: new Date('2024-01-28').toISOString(),
        updatedAt: new Date('2024-03-22').toISOString(),
    },
    {
        id: '5',
        title: 'The Life Changer',
        description: 'A group of explorers discovers an ancient forest with mysterious creatures and a dark secret that threatens to consume them.',
        coverImage: '/assets/img/thelifechanger.png',
        author: 'David Park',
        genre: 'horror',
        status: 'completed',
        chapters: [],
        totalChapters: 20,
        readChapters: 20,
        rating: 4.4,
        readCount: 11200,
        isPublished: true,
        tags: ['supernatural', 'survival', 'mystery', 'creatures'],
        linkedExams: ['exam7'],
        examCount: 1,
        createdAt: new Date('2024-02-15').toISOString(),
        updatedAt: new Date('2024-03-30').toISOString(),
    },
    {
        id: '6',
        title: 'The Portal\'s Wheel',
        description: 'A space explorer travels to distant galaxies, encountering alien civilizations and uncovering the secrets of the universe.',
        coverImage: '/assets/img/theportalswheel.png',
        author: 'Lisa Zhang',
        genre: 'sci-fi',
        status: 'ongoing',
        chapters: [],
        totalChapters: 36,
        readChapters: 22,
        rating: 4.7,
        readCount: 20300,
        isPublished: true,
        tags: ['space opera', 'exploration', 'aliens', 'adventure'],
        linkedExams: ['exam8'],
        examCount: 1,
        createdAt: new Date('2024-01-05').toISOString(),
        updatedAt: new Date('2024-03-29').toISOString(),
    }
];

const mockChapters: { [novelId: string]: Chapter[] } = {
    '1': [
        {
            id: 'ch1-1',
            novelId: '1',
            title: 'The Discovery',
            content: `The rain fell in sheets, obscuring the mountain path that wound its way through the ancient forest. Prince Elian pulled his cloak tighter, the heavy wool doing little to ward off the chill that seeped into his bones. He had been traveling for weeks, following rumors and half-remembered legends told by the elders of his kingdom.

      "The Lost Kingdom lies beyond the Misty Peaks," they had said. "Guarded by magic older than time itself."
      
      Elian scoffed at the memory. Magic was for children's tales and old wives' stories. He was a man of reason, educated in the finest academies of the capital. Yet here he was, chasing shadows in a storm because his father, the king, had fallen ill to a mysterious ailment that no physician could cure.
      
      The path narrowed, and Elian's horse whinnied nervously. Through the downpour, he saw it—a shimmering veil of light hanging between two ancient stone pillars. It looked like heat haze, but it pulsed with a rhythmic glow that seemed to breathe with the mountain itself.
      
      "Impossible," he whispered, dismounting.
      
      As he approached, the air grew warm and the rain ceased to fall around the pillars. He reached out, his fingers trembling, and touched the shimmering surface.
      
      The world dissolved into light.`,
            chapterNumber: 1,
            wordCount: 2450,
            isPublished: true,
            isFree: true,
            readingTime: 12,
            createdAt: new Date('2024-01-15').toISOString(),
            updatedAt: new Date('2024-01-15').toISOString(),
        },
        {
            id: 'ch1-2',
            novelId: '1',
            title: 'The Guardian',
            content: `When Elian's vision cleared, he stood in a courtyard of impossible beauty. Flowers of colors he had never seen bloomed in perfect symmetry, their fragrance filling the air with intoxicating sweetness. Marble pathways wound through gardens where fountains danced with water that seemed to sing.

      "You are not supposed to be here, outsider."
      
      The voice came from behind him, melodic yet carrying an edge of steel. Elian turned slowly, his hand going to the sword at his hip.
      
      A woman stood before him, her silver hair flowing like moonlight and eyes the color of amethysts. She wore armor that seemed to be made of living vines and moonlight, and she held a staff that pulsed with the same energy as the portal.
      
      "I mean no harm," Elian said, raising his hands. "I seek help for my father, the king."
      
      The woman's expression softened slightly. "The sickness that plagues your world has its roots in this one. Come, Prince Elian. There is much you need to learn, and little time to teach you."`,
            chapterNumber: 2,
            wordCount: 1980,
            isPublished: true,
            isFree: true,
            readingTime: 10,
            createdAt: new Date('2024-01-22').toISOString(),
            updatedAt: new Date('2024-01-22').toISOString(),
        },
        // Add more chapters as needed...
    ],
    '2': [
        {
            id: 'ch2-1',
            novelId: '2',
            title: 'Memory Lane',
            content: `The neon signs of Neo-Tokyo reflected in the rain-slicked streets like scattered jewels. Detective Kaito Tanaka watched the memory vendors from his hovercar, their stalls glowing with the soft blue light of neural interfaces.

      "Another one, Kaito," his comm crackled. "Rich district this time. CEO of MemCorp."
      
      Kaito sighed, running a hand through his dark hair. Three executives from memory corporations, all dead within a week. The official reports called it corporate espionage, but Kaito knew better. The patterns were too clean, the timing too perfect.
      
      He stepped out into the rain, his synth-leather coat resisting the downpour. The crime scene was a penthouse apartment overlooking the city, all glass and chrome and sterile perfection. The victim lay on the floor, a peaceful expression on his face that contrasted sharply with the neural scanner still attached to his temple.
      
      "No signs of struggle," Officer Chen reported. "But look at this."
      
      She handed Kaito a data chip. On it was a single message: "The truth cannot be bought or sold."`,
            chapterNumber: 1,
            wordCount: 2150,
            isPublished: true,
            isFree: true,
            readingTime: 11,
            createdAt: new Date('2024-02-10').toISOString(),
            updatedAt: new Date('2024-02-10').toISOString(),
        },
        // Add more chapters for other novels...
    ]
};

const mockExams = [
    {
        id: 'exam1',
        title: 'The Lost Kingdom - Chapters 1-5 Quiz',
        description: 'Test your understanding of the first five chapters with this comprehensive quiz.',
        questionCount: 25,
        duration: 45,
        difficulty: 'medium'
    },
    {
        id: 'exam2',
        title: 'The Lost Kingdom - Final Exam',
        description: 'Complete assessment covering all chapters of The Lost Kingdom.',
        questionCount: 50,
        duration: 90,
        difficulty: 'hard'
    },
    {
        id: 'exam3',
        title: 'Echoes of Tomorrow - Memory Systems',
        description: 'Focus on the memory technology and its implications in the story.',
        questionCount: 30,
        duration: 60,
        difficulty: 'medium'
    }
];

class NovelsService {
    async listNovels(params?: {
        genre?: string;
        status?: string;
        search?: string;
        page?: number;
        limit?: number;
    }): Promise<{ novels: Novel[]; total: number }> {
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 500));

        let filteredNovels = [...mockNovels];

        // Apply filters
        if (params?.genre && params.genre !== 'all') {
            filteredNovels = filteredNovels.filter(novel => novel.genre === params.genre);
        }

        if (params?.status && params.status !== 'all') {
            filteredNovels = filteredNovels.filter(novel => novel.status === params.status);
        }

        if (params?.search) {
            const searchLower = params.search.toLowerCase();
            filteredNovels = filteredNovels.filter(
                novel =>
                    novel.title.toLowerCase().includes(searchLower) ||
                    novel.author.toLowerCase().includes(searchLower) ||
                    novel.description.toLowerCase().includes(searchLower) ||
                    novel.tags.some(tag => tag.toLowerCase().includes(searchLower))
            );
        }

        return {
            novels: filteredNovels,
            total: filteredNovels.length
        };
    }

    async getNovel(id: string): Promise<Novel> {
        await new Promise(resolve => setTimeout(resolve, 300));

        const novel = mockNovels.find(n => n.id === id);
        if (!novel) {
            throw new Error('Novel not found');
        }

        return novel;
    }

    async getNovelChapters(novelId: string): Promise<Chapter[]> {
        await new Promise(resolve => setTimeout(resolve, 200));

        return mockChapters[novelId] || [];
    }

    async getChapter(novelId: string, chapterId: string): Promise<Chapter> {
        await new Promise(resolve => setTimeout(resolve, 200));

        const chapters = mockChapters[novelId] || [];
        const chapter = chapters.find(c => c.id === chapterId);

        if (!chapter) {
            throw new Error('Chapter not found');
        }

        return chapter;
    }

    async getNovelWithExams(id: string): Promise<{ novel: Novel; exams: any[] }> {
        await new Promise(resolve => setTimeout(resolve, 400));

        const novel = mockNovels.find(n => n.id === id);
        if (!novel) {
            throw new Error('Novel not found');
        }

        const exams = mockExams.filter(exam => novel.linkedExams.includes(exam.id));

        return { novel, exams };
    }

    async saveReadingProgress(progress: Partial<ReadingProgress>): Promise<ReadingProgress> {
        await new Promise(resolve => setTimeout(resolve, 200));

        // In a real app, this would save to a database
        // For now, we'll just return the progress
        return {
            novelId: progress.novelId!,
            chapterId: progress.chapterId!,
            currentChapter: progress.currentChapter!,
            progress: progress.progress!,
            lastReadAt: new Date().toISOString()
        };
    }

    async getReadingProgress(novelId: string): Promise<ReadingProgress | null> {
        await new Promise(resolve => setTimeout(resolve, 200));

        // Mock some reading progress
        if (novelId === '1') {
            return {
                novelId: '1',
                chapterId: 'ch1-2',
                currentChapter: 2,
                progress: 33,
                lastReadAt: new Date('2024-03-25').toISOString()
            };
        }

        return null;
    }


    async createNovel(novelData: Omit<Novel, 'id' | 'createdAt' | 'updatedAt'>): Promise<Novel> {
        await new Promise(resolve => setTimeout(resolve, 1000));

        const newNovel: Novel = {
            id: Date.now().toString(),
            ...novelData,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };

        // Add to mock data
        mockNovels.push(newNovel);

        return newNovel;
    }

    async updateNovel(id: string, updates: Partial<Novel>): Promise<Novel> {
        await new Promise(resolve => setTimeout(resolve, 800));

        const index = mockNovels.findIndex(novel => novel.id === id);
        if (index === -1) {
            throw new Error('Novel not found');
        }

        mockNovels[index] = {
            ...mockNovels[index],
            ...updates,
            updatedAt: new Date().toISOString(),
        };

        return mockNovels[index];
    }

    async deleteNovel(id: string): Promise<void> {
        await new Promise(resolve => setTimeout(resolve, 600));

        const index = mockNovels.findIndex(novel => novel.id === id);
        if (index === -1) {
            throw new Error('Novel not found');
        }

        mockNovels.splice(index, 1);
    }





    async linkExamToNovel(novelId: string, examId: string): Promise<Novel> {
        await new Promise(resolve => setTimeout(resolve, 500));

        const novel = mockNovels.find(n => n.id === novelId);
        if (!novel) {
            throw new Error('Novel not found');
        }

        // Add exam to novel's linked exams if not already linked
        if (!novel.linkedExams.includes(examId)) {
            novel.linkedExams.push(examId);
            novel.examCount = novel.linkedExams.length;
            novel.updatedAt = new Date().toISOString();
        }

        return novel;
    }

    async unlinkExamFromNovel(novelId: string, examId: string): Promise<Novel> {
        await new Promise(resolve => setTimeout(resolve, 500));

        const novel = mockNovels.find(n => n.id === novelId);
        if (!novel) {
            throw new Error('Novel not found');
        }

        // Remove exam from novel's linked exams
        novel.linkedExams = novel.linkedExams.filter(id => id !== examId);
        novel.examCount = novel.linkedExams.length;
        novel.updatedAt = new Date().toISOString();

        return novel;
    }



    async addChapter(novelId: string, chapterData: Omit<Chapter, 'id' | 'createdAt' | 'updatedAt'>): Promise<Chapter> {
        await new Promise(resolve => setTimeout(resolve, 1000));

        const novel = mockNovels.find(n => n.id === novelId);
        if (!novel) {
            throw new Error('Novel not found');
        }

        const newChapter: Chapter = {
            id: `ch${novelId}-${Date.now()}`,
            ...chapterData,
            // Ensure content is empty initially
            content: '',
            wordCount: 0,
            readingTime: 0,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };

        // Initialize chapters array if it doesn't exist
        if (!novel.chapters) {
            novel.chapters = [];
        }

        // Add chapter to novel
        novel.chapters.push(newChapter);
        novel.totalChapters = novel.chapters.length;
        novel.updatedAt = new Date().toISOString();

        // Also update mockChapters for the reading page
        if (!mockChapters[novelId]) {
            mockChapters[novelId] = [];
        }
        mockChapters[novelId].push(newChapter);

        return newChapter;
    }

    async updateChapter(novelId: string, chapterId: string, updates: Partial<Chapter>): Promise<Chapter> {
        await new Promise(resolve => setTimeout(resolve, 800));

        // Update in novel chapters
        const novel = mockNovels.find(n => n.id === novelId);
        if (novel?.chapters) {
            const chapterIndex = novel.chapters.findIndex(ch => ch.id === chapterId);
            if (chapterIndex !== -1) {
                novel.chapters[chapterIndex] = {
                    ...novel.chapters[chapterIndex],
                    ...updates,
                    updatedAt: new Date().toISOString(),
                };
            }
        }

        // Update in mockChapters
        if (mockChapters[novelId]) {
            const chapterIndex = mockChapters[novelId].findIndex(ch => ch.id === chapterId);
            if (chapterIndex !== -1) {
                mockChapters[novelId][chapterIndex] = {
                    ...mockChapters[novelId][chapterIndex],
                    ...updates,
                    updatedAt: new Date().toISOString(),
                };
                return mockChapters[novelId][chapterIndex];
            }
        }

        throw new Error('Chapter not found');
    }

    async deleteChapter(novelId: string, chapterId: string): Promise<void> {
        await new Promise(resolve => setTimeout(resolve, 600));

        // Remove from novel chapters
        const novel = mockNovels.find(n => n.id === novelId);
        if (novel?.chapters) {
            novel.chapters = novel.chapters.filter(ch => ch.id !== chapterId);
            novel.totalChapters = novel.chapters.length;
        }

        // Remove from mockChapters
        if (mockChapters[novelId]) {
            mockChapters[novelId] = mockChapters[novelId].filter(ch => ch.id !== chapterId);
        }
    }



    async linkContentToChapter(novelId: string, chapterId: string, content: any): Promise<Chapter> {
        await new Promise(resolve => setTimeout(resolve, 500));

        const novel = mockNovels.find(n => n.id === novelId);
        if (!novel) {
            throw new Error('Novel not found');
        }

        // Find the chapter
        const chapter = novel.chapters?.find(ch => ch.id === chapterId);
        if (!chapter) {
            throw new Error('Chapter not found');
        }

        // Update chapter with content
        chapter.content = content.content;
        chapter.wordCount = content.wordCount;
        chapter.readingTime = content.readingTime;
        chapter.updatedAt = new Date().toISOString();

        // Also update in mockChapters
        if (mockChapters[novelId]) {
            const chapterIndex = mockChapters[novelId].findIndex(ch => ch.id === chapterId);
            if (chapterIndex !== -1) {
                mockChapters[novelId][chapterIndex] = chapter;
            }
        }

        return chapter;
    }

    async unlinkContentFromChapter(novelId: string, chapterId: string): Promise<Chapter> {
        await new Promise(resolve => setTimeout(resolve, 500));

        const novel = mockNovels.find(n => n.id === novelId);
        if (!novel) {
            throw new Error('Novel not found');
        }

        // Find the chapter
        const chapter = novel.chapters?.find(ch => ch.id === chapterId);
        if (!chapter) {
            throw new Error('Chapter not found');
        }

        // Remove content from chapter
        chapter.content = '';
        chapter.wordCount = 0;
        chapter.readingTime = 0;
        chapter.updatedAt = new Date().toISOString();

        // Also update in mockChapters
        if (mockChapters[novelId]) {
            const chapterIndex = mockChapters[novelId].findIndex(ch => ch.id === chapterId);
            if (chapterIndex !== -1) {
                mockChapters[novelId][chapterIndex] = chapter;
            }
        }

        return chapter;
    }
}

export const novelsService = new NovelsService();