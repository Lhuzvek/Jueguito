export const SUPPORTED_LANGUAGES = ['es', 'en', 'pt'] as const;

export type Language = (typeof SUPPORTED_LANGUAGES)[number];

export type TranslationParams = Record<string, string | number>;
