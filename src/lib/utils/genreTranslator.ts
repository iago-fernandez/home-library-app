import { get } from 'svelte/store';
import { locale } from '#lib/i18n';
import { en } from '#lib/i18n/en';
import { es } from '#lib/i18n/es';

const IGNORED_GENERIC_SEGMENTS = new Set([
    'general',
    'miscellaneous',
    'other',
    'libros',
    'books',
    'electronic books',
    'accessible book',
    'protected daisy',
    'in library',
    'open library staff picks'
]);

function buildBidirectionalLookup(targetLocale: 'en' | 'es'): Record<string, string> {
    const dict: Record<string, string> = {};
    for (const [key, enLabel] of Object.entries(en.genres)) {
        const esLabel = es.genres[key] || enLabel;
        const targetLabel = targetLocale === 'es' ? esLabel : enLabel;

        dict[key.toLowerCase()] = targetLabel;
        dict[enLabel.toLowerCase()] = targetLabel;
        dict[esLabel.toLowerCase()] = targetLabel;
    }
    return dict;
}

function normalizeSegment(segment: string): string {
    return segment
        .replace(/^(?:spanish|español)\s*:\s*/i, '')
        .replace(/[.,;:]+$/, '')
        .trim();
}

export function translateGenres(genres: string[]): string[] {
    const activeLocale = get(locale);
    const lookup = buildBidirectionalLookup(activeLocale);

    const result: string[] = [];
    const seen = new Set<string>();

    for (const rawGenre of genres) {
        const segments = rawGenre
            .split(/\s*(?:\/|--)\s*/)
            .map((part) => normalizeSegment(part))
            .filter(Boolean);

        for (const segment of segments) {
            const lower = segment.toLowerCase();
            if (IGNORED_GENERIC_SEGMENTS.has(lower)) continue;

            const strippedSuffix = segment
                .replace(/\s*\((?:novelas|libros|novel|fiction)\)\s*$/i, '')
                .trim();

            const translated =
                lookup[lower] ||
                lookup[strippedSuffix.toLowerCase()] ||
                segment;

            const dedupeKey = translated.toLowerCase();
            if (!seen.has(dedupeKey)) {
                seen.add(dedupeKey);
                result.push(translated);
            }
        }
    }

    return result;
}
