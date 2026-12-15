import { get } from 'svelte/store';
import { t } from '#lib/i18n';

const IGNORED_GENERIC_SEGMENTS = new Set(['general', 'miscellaneous', 'other']);

export function translateGenres(genres: string[]): string[] {
    const translations = get(t).genres;
    const lowerDict: Record<string, string> = {};
    for (const [key, val] of Object.entries(translations)) {
        lowerDict[key.toLowerCase()] = val;
    }

    const result: string[] = [];
    const seen = new Set<string>();

    for (const rawGenre of genres) {
        // Split hierarchical categories such as "Fiction / Science Fiction / General"
        const segments = rawGenre
            .split(/\s*(?:\/|--)\s*/)
            .map((part) => part.trim())
            .filter(Boolean);

        for (const segment of segments) {
            const lower = segment.toLowerCase();
            if (IGNORED_GENERIC_SEGMENTS.has(lower)) continue;

            const translated = lowerDict[lower] || segment;
            const dedupeKey = translated.toLowerCase();
            if (!seen.has(dedupeKey)) {
                seen.add(dedupeKey);
                result.push(translated);
            }
        }
    }

    return result;
}
