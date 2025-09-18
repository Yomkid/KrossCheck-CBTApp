// src/modules/questions/utils/normalizeOptions.ts
import { QuestionOption, Media } from '../question.types';

export function normalizeOptions(row: any): QuestionOption[] {
  const options: QuestionOption[] = [];
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

  letters.forEach((key) => {
    const text = row[`Option${key}`];
    const mediaUrl = row[`Option${key}Media`] || row[`Option${key}Image`]; // backward compatible
    if (text || mediaUrl) {
      const media: Media | undefined = mediaUrl
        ? { type: 'image', url: mediaUrl }
        : undefined;

      options.push({ key, text: text || '', media });
    }
  });

  return options;
}
