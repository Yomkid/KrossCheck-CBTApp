// utils/question-normalizers.ts
import { OptionDto } from '../dto/option.dto';
import { MediaDto } from '../dto/media.dto';
import { CreateQuestionDto, QuestionType, DifficultyLevel } from '../dto/create-question.dto';

/**
 * Normalize options into consistent format
 */
// export function normalizeOptions(options?: OptionDto[] | string): any[] {
//     if (!options) return [];

//     // If it's a string (e.g. "A;B;C;D"), split into array
//     if (typeof options === "string") {
//         return options.split(/[,;|]/).map((opt, idx) => ({
//             key: String.fromCharCode(65 + idx), // A, B, C, D
//             text: opt.trim(),
//             media: undefined,
//         }));
//     }

//     // If it's already an array, map normally
//     return options.map((opt) => ({
//         key: opt.key,
//         text: opt.text,
//         media: opt.media ? normalizeMedia(opt.media) : undefined,
//     }));
// }

export function normalizeOptions(options?: Array<{ key: string; text: string; media?: any }>): any {
    if (!options || options.length === 0) return null;

    // Return as array format (what you're already storing)
    return options.map(option => ({
        key: option.key,
        text: option.text,
        media: normalizeMedia(option.media) || null
    }));
}





/**
 * Normalize answer field (string | string[])
 */
export function normalizeAnswer(answer?: string | string[]): string[] {
    if (!answer) return [];

    if (Array.isArray(answer)) return answer;

    if (typeof answer === 'string' && answer.includes(',')) {
        return answer.split(',').map((a) => a.trim());
    }

    return [answer]; // wrap single string in array
}

/**
 * Normalize media
 */
export function normalizeMedia(media?: MediaDto | null): any {
    if (!media) return undefined;
    return {
        type: media.type,
        url: media.url,
    };
}

/**
 * Normalize difficulty string into enum
 */
export function normalizeDifficulty(val?: string): DifficultyLevel | undefined {
    if (!val) return undefined;
    const upper = val.trim().toUpperCase();
    if (Object.values(DifficultyLevel).includes(upper as DifficultyLevel)) {
        return upper as DifficultyLevel;
    }
    return undefined; // fallback if invalid
}

/**
 * Normalize type string into enum
 */
export function normalizeType(val?: string): QuestionType {
    if (!val) return QuestionType.MULTIPLE_CHOICE;
    const upper = val.trim().toUpperCase().replace(/ /g, '_');
    if (Object.values(QuestionType).includes(upper as QuestionType)) {
        return upper as QuestionType;
    }
    return QuestionType.MULTIPLE_CHOICE;
}

/**
 * Normalize full Question DTO into persistence-ready object
 */
export function normalizeQuestionDto(dto: CreateQuestionDto, userId: string, orgId: string) {
    return {
        orgId,
        text: dto.text,
        type: normalizeType(dto.type as string),
        options: normalizeOptions(dto.options),
        correctAnswer: normalizeAnswer(dto.answer), // always string[]
        explanation: dto.explanation ?? null,
        difficulty: normalizeDifficulty(dto.difficulty as string),
        tags: dto.tags ?? [],
        media: normalizeMedia(dto.media),
        createdBy: userId,
        updatedBy: userId,
    };
}

