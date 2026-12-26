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
    'open library staff picks',
    'open library',
    'overdrive',
    'large type books',
    'long now manual for civilization',
    'internet archive wishlist',
    'new york times bestseller',
    'new york times reviewed',
    'staff picks',
    'lending library',
    'fiction, general',
    'nonfiction'
]);

const NOISY_PREFIX_PATTERN =
    /^(?:genre|intended\s+public|audience|nyt|award|reading\s+level|collection|language|oclc|lcc|ddc|series|place|person|time|subject)\s*[:=-]/i;
const LCC_CODE_PATTERN = /^[A-Z]{1,3}\d{2,5}(?:\.[A-Z0-9]+)*$/i;
const DEWEY_CODE_PATTERN = /^\d{3}(?:[./]\d+)+$/;
const BISAC_CODE_PATTERN = /^[A-Z]{3}\d{6}$/;

function isNoisySubject(segment: string): boolean {
    const trimmed = segment.trim();
    if (!trimmed) return true;
    const lower = trimmed.toLowerCase();
    return (
        IGNORED_GENERIC_SEGMENTS.has(lower) ||
        NOISY_PREFIX_PATTERN.test(trimmed) ||
        LCC_CODE_PATTERN.test(trimmed) ||
        DEWEY_CODE_PATTERN.test(trimmed) ||
        BISAC_CODE_PATTERN.test(trimmed)
    );
}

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
            if (isNoisySubject(segment)) continue;
            const lower = segment.toLowerCase();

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
