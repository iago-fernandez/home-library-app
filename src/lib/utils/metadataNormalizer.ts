import type { BookMetadataResponse } from '../types/book';
import { normalizeSubjects, type SubjectLocale } from './subjectTaxonomy';

interface FormatEntry {
    labels: Record<SubjectLocale, string>;
    aliases: string[];
}

const BOOK_FORMATS: FormatEntry[] = [
    {
        labels: { es: 'Tapa dura', en: 'Hardcover' },
        aliases: [
            'hardback',
            'hard cover',
            'hard bound',
            'hardbound',
            'cartone',
            'encuadernacion en tapa dura',
            'tela',
            'cloth',
            'library binding',
            'school and library binding',
            'relie',
            'gebundene ausgabe'
        ]
    },
    {
        labels: { es: 'Tapa blanda', en: 'Paperback' },
        aliases: [
            'softcover',
            'soft cover',
            'trade paperback',
            'tpb',
            'rustica',
            'broche',
            'taschenbuch'
        ]
    },
    {
        labels: { es: 'Bolsillo', en: 'Mass market paperback' },
        aliases: [
            'mass market',
            'pocket',
            'pocket paperback',
            'pocket book',
            'edicion de bolsillo',
            'poche',
            'livre de poche'
        ]
    },
    {
        labels: { es: 'Cartoné infantil', en: 'Board book' },
        aliases: ['boardbook', 'libro de carton', 'carton']
    },
    {
        labels: { es: 'Espiral', en: 'Spiral-bound' },
        aliases: ['spiral', 'spiral bound', 'anillas', 'encuadernacion en espiral', 'wire-o']
    },
    {
        labels: { es: 'Libro electrónico', en: 'E-book' },
        aliases: ['ebook', 'electronic resource', 'kindle', 'epub', 'pdf', 'digital']
    },
    {
        labels: { es: 'Audiolibro', en: 'Audiobook' },
        aliases: ['audio book', 'audio cd', 'mp3 cd', 'cd-audio']
    },
    {
        labels: { es: 'Revista', en: 'Magazine' },
        aliases: ['periodical']
    },
    {
        labels: { es: 'Cómic en grapa', en: 'Comic issue' },
        aliases: ['stapled', 'grapa', 'pamphlet', 'folleto']
    }
];

const LANGUAGE_ALIASES: Record<string, string> = {
    spa: 'es',
    spanish: 'es',
    espanol: 'es',
    castellano: 'es',
    eng: 'en',
    english: 'en',
    ingles: 'en',
    fra: 'fr',
    fre: 'fr',
    french: 'fr',
    frances: 'fr',
    deu: 'de',
    ger: 'de',
    german: 'de',
    aleman: 'de',
    ita: 'it',
    italian: 'it',
    italiano: 'it',
    por: 'pt',
    portuguese: 'pt',
    portugues: 'pt',
    glg: 'gl',
    galician: 'gl',
    gallego: 'gl',
    galego: 'gl',
    cat: 'ca',
    catalan: 'ca',
    eus: 'eu',
    baq: 'eu',
    basque: 'eu',
    euskera: 'eu',
    vasco: 'eu',
    jpn: 'ja',
    japanese: 'ja',
    japones: 'ja',
    zho: 'zh',
    chi: 'zh',
    chinese: 'zh',
    chino: 'zh',
    rus: 'ru',
    russian: 'ru',
    ruso: 'ru',
    lat: 'la',
    latin: 'la',
    ell: 'el',
    gre: 'el',
    greek: 'el',
    griego: 'el',
    ara: 'ar',
    arabic: 'ar',
    arabe: 'ar',
    nld: 'nl',
    dut: 'nl',
    dutch: 'nl',
    neerlandes: 'nl',
    holandes: 'nl',
    pol: 'pl',
    polish: 'pl',
    polaco: 'pl',
    swe: 'sv',
    swedish: 'sv',
    sueco: 'sv',
    nor: 'no',
    nob: 'no',
    nno: 'no',
    norwegian: 'no',
    noruego: 'no',
    dan: 'da',
    danish: 'da',
    danes: 'da',
    fin: 'fi',
    finnish: 'fi',
    fines: 'fi',
    kor: 'ko',
    korean: 'ko',
    coreano: 'ko',
    heb: 'he',
    hebrew: 'he',
    hebreo: 'he',
    hin: 'hi',
    hindi: 'hi',
    tur: 'tr',
    turkish: 'tr',
    turco: 'tr',
    ukr: 'uk',
    ukrainian: 'uk',
    ucraniano: 'uk',
    ces: 'cs',
    cze: 'cs',
    czech: 'cs',
    checo: 'cs',
    ron: 'ro',
    rum: 'ro',
    romanian: 'ro',
    rumano: 'ro',
    hun: 'hu',
    hungarian: 'hu',
    hungaro: 'hu',
    gle: 'ga',
    irish: 'ga',
    irlandes: 'ga'
};

const VALID_TWO_LETTER_LANGUAGES = new Set(Object.values(LANGUAGE_ALIASES));
const IGNORED_LANGUAGE_CODES = new Set(['und', 'mul', 'zxx', 'mis', 'qaa']);

const MINOR_PUBLISHER_WORDS = new Set([
    'de', 'del', 'la', 'las', 'los', 'el', 'y', 'e', 'en',
    'of', 'the', 'and', 'for', 'in', 'on', 'by',
    'da', 'do', 'dos', 'das', 'du', 'des', 'et'
]);

const NAME_PARTICLES = new Set([
    'de', 'del', 'la', 'las', 'los', 'y', 'van', 'von',
    'da', 'do', 'dos', 'das', 'di', 'du', 'des', 'le'
]);

const PERSON_SUFFIXES = new Set(['jr', 'sr', 'ii', 'iii', 'iv', 'phd', 'sa', 'inc', 'ltd']);

const NUMERIC_FIELDS = new Set([
    'page_count',
    'weight',
    'dimension_length',
    'dimension_width',
    'dimension_depth'
]);

const YEAR_FIELDS = new Set(['publish_date', 'original_publish_date']);
const PERSON_ARRAY_FIELDS = new Set(['authors', 'translators', 'illustrators']);
const DISPLAY_NAMES_CACHE = new Map<SubjectLocale, Intl.DisplayNames>();

function normalizeLookupKey(value: string): string {
    return value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/&/g, ' and ')
        .replace(/^[\s.,;:'"()-]+|[\s.,;:'"()-]+$/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}

const FORMAT_LOOKUP = new Map<string, FormatEntry>();
for (const entry of BOOK_FORMATS) {
    FORMAT_LOOKUP.set(normalizeLookupKey(entry.labels.es), entry);
    FORMAT_LOOKUP.set(normalizeLookupKey(entry.labels.en), entry);
    for (const alias of entry.aliases) {
        FORMAT_LOOKUP.set(normalizeLookupKey(alias), entry);
    }
}

function getDisplayNames(targetLocale: SubjectLocale): Intl.DisplayNames {
    let cached = DISPLAY_NAMES_CACHE.get(targetLocale);
    if (!cached) {
        cached = new Intl.DisplayNames([targetLocale], { type: 'language' });
        DISPLAY_NAMES_CACHE.set(targetLocale, cached);
    }
    return cached;
}

function capitalizeFirstLetter(value: string): string {
    return value.replace(/\p{L}/u, (char) => char.toUpperCase());
}

function capitalizeHyphenatedWord(word: string): string {
    return word
        .split('-')
        .map((segment) => (segment ? capitalizeFirstLetter(segment.toLowerCase()) : segment))
        .join('-');
}

function countLetters(value: string): number {
    return value.match(/\p{L}/gu)?.length ?? 0;
}

function hasDiacritics(value: string): boolean {
    return value !== value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function normalizeBookFormat(
    raw: string | undefined | null,
    targetLocale: SubjectLocale
): string | undefined {
    if (!raw) return undefined;
    const direct = FORMAT_LOOKUP.get(normalizeLookupKey(raw));
    if (direct) return direct.labels[targetLocale];

    const withoutParens = raw.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
    const cleanedMatch = FORMAT_LOOKUP.get(normalizeLookupKey(withoutParens));
    if (cleanedMatch) return cleanedMatch.labels[targetLocale];

    if (/[,;/]/.test(withoutParens)) {
        for (const part of withoutParens.split(/[,;/]/)) {
            const match = FORMAT_LOOKUP.get(normalizeLookupKey(part));
            if (match) return match.labels[targetLocale];
        }
    }

    return undefined;
}

export function normalizeLanguage(
    raw: string | undefined | null,
    targetLocale: SubjectLocale
): string | undefined {
    if (!raw) return undefined;
    const stripped = raw
        .trim()
        .replace(/^\/languages\//i, '')
        .replace(/^[\s.,;:'"()-]+|[\s.,;:'"()-]+$/g, '');
    if (!stripped || /\d/.test(stripped)) return undefined;

    const key = normalizeLookupKey(stripped);
    if (!key || IGNORED_LANGUAGE_CODES.has(key)) return undefined;

    let bcp47 = LANGUAGE_ALIASES[key];
    if (!bcp47) {
        const regionMatch = key.match(/^([a-z]{2,3})[-_][a-z]{2,}$/);
        if (regionMatch) {
            const primary = regionMatch[1];
            if (IGNORED_LANGUAGE_CODES.has(primary)) return undefined;
            bcp47 = LANGUAGE_ALIASES[primary] ?? (VALID_TWO_LETTER_LANGUAGES.has(primary) ? primary : undefined);
        } else if (VALID_TWO_LETTER_LANGUAGES.has(key)) {
            bcp47 = key;
        }
    }

    if (!bcp47) return undefined;

    try {
        const localized = getDisplayNames(targetLocale).of(bcp47);
        if (!localized || localized.toLowerCase() === bcp47) return undefined;
        return capitalizeFirstLetter(localized);
    } catch {
        return undefined;
    }
}

export function normalizeTitleCasing(raw: string | undefined | null): string | undefined {
    if (!raw) return undefined;
    const cleaned = raw.replace(/\s+/g, ' ').replace(/\s*[/;:]+$/, '').trim();
    if (!cleaned) return undefined;

    const letters = countLetters(cleaned);
    if (letters >= 4 && cleaned === cleaned.toUpperCase()) {
        return capitalizeFirstLetter(cleaned.toLowerCase());
    }

    const firstLetterMatch = cleaned.match(/\p{L}/u);
    if (firstLetterMatch && firstLetterMatch[0] === firstLetterMatch[0].toLowerCase()) {
        return capitalizeFirstLetter(cleaned);
    }

    return cleaned;
}

export function normalizePublisher(raw: string | undefined | null): string | undefined {
    if (!raw) return undefined;
    const cleaned = raw.replace(/\s+/g, ' ').replace(/[,;:/]+$/, '').trim();
    if (!cleaned) return undefined;

    const letters = countLetters(cleaned);
    const isAllUpper = letters > 0 && cleaned === cleaned.toUpperCase() && cleaned.length >= 5;
    const isAllLower = letters > 0 && cleaned === cleaned.toLowerCase();

    if (!isAllUpper && !isAllLower) return cleaned;

    return cleaned
        .split(' ')
        .map((word, index) => {
            const lower = word.toLowerCase();
            if (index > 0 && MINOR_PUBLISHER_WORDS.has(lower)) {
                return lower;
            }
            return capitalizeHyphenatedWord(word);
        })
        .join(' ');
}

export function normalizeDescription(raw: string | undefined | null): string | undefined {
    if (!raw) return undefined;
    const cleaned = raw
        .replace(/\r\n?/g, '\n')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/p>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/\*\*([^*\n]+)\*\*/g, '$1')
        .replace(/(^|[\s([{"'¡¿])\*([^*\n]+)\*(?=$|[\s.,;:!?)\]}"'])/g, '$1$2')
        .replace(/__([^_\n]+)__/g, '$1')
        .replace(/(^|[\s([{"'¡¿])_([^_\n]+)_(?=$|[\s.,;:!?)\]}"'])/g, '$1$2')
        .split('\n')
        .map((line) => line.replace(/[ \t]+/g, ' ').trim())
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();

    return cleaned || undefined;
}

function cleanSinglePersonName(raw: string): string | undefined {
    let cleaned = raw
        .replace(/\s+/g, ' ')
        .replace(/(?:,\s*)?\b\d{4}\s*-\s*(?:\d{4})?\b.*$/, '')
        .replace(/\s*[([](?:author|autor|translator|traductor|editor|illustrator|ilustrador|prologo|prólogo|foreword|introduction)[)\]]\s*$/i, '')
        .replace(/^[\s,;]+|[\s,;]+$/g, '')
        .trim();

    if (cleaned.endsWith('.') && !/\b\p{L}\.$/u.test(cleaned)) {
        cleaned = cleaned.slice(0, -1).trim();
    }
    if (!cleaned) return undefined;

    const commaParts = cleaned.split(',');
    if (commaParts.length === 2) {
        const left = commaParts[0].trim();
        const right = commaParts[1].trim();
        const rightKey = normalizeLookupKey(right).replace(/\./g, '');
        if (left && right && !PERSON_SUFFIXES.has(rightKey)) {
            cleaned = `${right} ${left}`;
        }
    }

    cleaned = cleaned.replace(/\b(\p{L})\.(?=\p{L})/gu, '$1. ').replace(/\s+/g, ' ').trim();

    const letters = countLetters(cleaned);
    const isAllUpper = letters > 0 && cleaned === cleaned.toUpperCase();
    const isAllLower = letters > 0 && cleaned === cleaned.toLowerCase();

    if (isAllUpper || isAllLower) {
        cleaned = cleaned
            .split(' ')
            .map((word, index) => {
                const lower = word.toLowerCase();
                if (index > 0 && NAME_PARTICLES.has(lower)) {
                    return lower;
                }
                return capitalizeHyphenatedWord(word);
            })
            .join(' ');
    }

    return cleaned;
}

function tokenizePersonName(name: string): string[] {
    return name
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .split(/[\s.]+/)
        .map((token) => token.replace(/[^a-z0-9-]/g, ''))
        .filter(Boolean);
}

function tokenMatches(a: string, b: string): { match: boolean; usedInitial: boolean } {
    if (a === b) return { match: true, usedInitial: false };
    if (a.length === 1 && b.length > 1 && b.startsWith(a)) return { match: true, usedInitial: true };
    if (b.length === 1 && a.length > 1 && a.startsWith(b)) return { match: true, usedInitial: true };
    return { match: false, usedInitial: false };
}

function arePersonTokensSame(a: string[], b: string[]): boolean {
    if (a.length === 0 || b.length === 0) return false;
    if (a.length === b.length && a.every((token, index) => token === b[index])) return true;

    const shorter = a.length <= b.length ? a : b;
    const longer = a.length <= b.length ? b : a;
    if (shorter.length < 2) return false;

    const firstCheck = tokenMatches(shorter[0], longer[0]);
    if (!firstCheck.match) return false;

    let usedInitial = firstCheck.usedInitial;
    let longIndex = 1;

    for (let shortIndex = 1; shortIndex < shorter.length; shortIndex++) {
        let matched = false;
        while (longIndex < longer.length) {
            const check = tokenMatches(shorter[shortIndex], longer[longIndex]);
            longIndex++;
            if (check.match) {
                if (check.usedInitial) usedInitial = true;
                matched = true;
                break;
            }
        }
        if (!matched) return false;
    }

    return !usedInitial || shorter[shorter.length - 1] === longer[longer.length - 1];
}

function isRicherPersonName(
    candidate: { name: string; tokens: string[]; nonInitials: number; accented: boolean },
    existing: { name: string; tokens: string[]; nonInitials: number; accented: boolean }
): boolean {
    if (candidate.nonInitials !== existing.nonInitials) {
        return candidate.nonInitials > existing.nonInitials;
    }
    if (candidate.tokens.length !== existing.tokens.length) {
        return candidate.tokens.length > existing.tokens.length;
    }
    return candidate.accented && !existing.accented;
}

export function normalizePersonNames(names: string[] | undefined | null): string[] {
    if (!names || names.length === 0) return [];

    const kept: Array<{ name: string; tokens: string[]; nonInitials: number; accented: boolean }> = [];

    for (const rawName of names) {
        const cleaned = cleanSinglePersonName(rawName);
        if (!cleaned) continue;
        const tokens = tokenizePersonName(cleaned);
        if (tokens.length === 0) continue;

        const candidate = {
            name: cleaned,
            tokens,
            nonInitials: tokens.filter((t) => t.length > 1).length,
            accented: hasDiacritics(cleaned)
        };

        const matchIndex = kept.findIndex((existing) => arePersonTokensSame(existing.tokens, candidate.tokens));
        if (matchIndex === -1) {
            kept.push(candidate);
        } else if (isRicherPersonName(candidate, kept[matchIndex])) {
            kept[matchIndex] = candidate;
        }
    }

    return kept.map((entry) => entry.name);
}

export function normalizePositiveNumber(
    raw: unknown,
    options: { integer?: boolean; min?: number; max: number; decimals?: number }
): number | undefined {
    let value: number;
    if (typeof raw === 'number') {
        value = raw;
    } else if (typeof raw === 'string') {
        if (!/^\s*\d+(?:[.,]\d+)?\s*$/.test(raw)) return undefined;
        value = Number(raw.trim().replace(',', '.'));
    } else {
        return undefined;
    }

    const min = options.min ?? 0.0001;
    if (!Number.isFinite(value) || value < min || value > options.max) return undefined;

    if (options.integer) return Math.round(value);
    if (options.decimals !== undefined) {
        const factor = 10 ** options.decimals;
        return Math.round(value * factor) / factor;
    }
    return value;
}

export function normalizePublishYear(raw: string | undefined | null): string | undefined {
    if (!raw) return undefined;
    const maxYear = new Date().getUTCFullYear() + 1;

    const yearMatch = raw.match(/\b(1\d{3}|20\d{2})\b/);
    if (yearMatch) {
        const year = Number(yearMatch[1]);
        if (year >= 1000 && year <= maxYear) return String(year);
    }

    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) {
        const year = parsed.getUTCFullYear();
        if (year >= 1000 && year <= maxYear) return String(year);
    }

    return undefined;
}

export function normalizeComparableText(value: string): string {
    return value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function normalizeComparableArray(field: string, items: unknown[]): string {
    const normalized = PERSON_ARRAY_FIELDS.has(field)
        ? items.map((item) => {
              const cleaned = cleanSinglePersonName(String(item)) ?? String(item);
              return tokenizePersonName(cleaned).join(' ');
          })
        : items.map((item) => normalizeComparableText(String(item)));

    return [...new Set(normalized.filter(Boolean))].sort().join('|');
}

export function areFieldValuesEquivalent(field: string, current: unknown, fetched: unknown): boolean {
    if (field === 'cover_url') {
        return String(current ?? '').trim() === String(fetched ?? '').trim();
    }

    if (field === 'isbn_13' || field === 'isbn_10') {
        const normCurrent = String(current ?? '').replace(/[-\s]/g, '').toUpperCase();
        const normFetched = String(fetched ?? '').replace(/[-\s]/g, '').toUpperCase();
        return normCurrent === normFetched;
    }

    if (NUMERIC_FIELDS.has(field)) {
        const numCurrent = Number(current);
        const numFetched = Number(fetched);
        if (Number.isFinite(numCurrent) && Number.isFinite(numFetched)) {
            return numCurrent === numFetched;
        }
    }

    if (YEAR_FIELDS.has(field)) {
        const yearCurrent = normalizePublishYear(String(current ?? ''));
        const yearFetched = normalizePublishYear(String(fetched ?? ''));
        if (yearCurrent && yearFetched) {
            return yearCurrent === yearFetched;
        }
        return String(current ?? '').trim() === String(fetched ?? '').trim();
    }

    if (Array.isArray(current) && Array.isArray(fetched)) {
        return normalizeComparableArray(field, current) === normalizeComparableArray(field, fetched);
    }

    return normalizeComparableText(String(current ?? '')) === normalizeComparableText(String(fetched ?? ''));
}

export function normalizeMetadataForForm(
    metadata: BookMetadataResponse,
    targetLocale: SubjectLocale,
    queryParam?: string
): Record<string, unknown> {
    const proposed: Record<string, unknown> = {};

    const title = normalizeTitleCasing(metadata.title);
    if (title) proposed.title = title;

    const subtitle = normalizeTitleCasing(metadata.subtitle);
    if (subtitle) proposed.subtitle = subtitle;

    const originalTitle = normalizeTitleCasing(metadata.original_title);
    if (originalTitle && (!title || !areFieldValuesEquivalent('title', title, originalTitle))) {
        proposed.original_title = originalTitle;
    }

    const pageCount = normalizePositiveNumber(metadata.page_count, { integer: true, min: 1, max: 20000 });
    if (pageCount !== undefined) proposed.page_count = pageCount;

    const bookFormat = normalizeBookFormat(metadata.physical_format, targetLocale);
    if (bookFormat) proposed.book_format = bookFormat;

    const weight = normalizePositiveNumber(metadata.weight, { min: 1, max: 50000, decimals: 1 });
    if (weight !== undefined) proposed.weight = weight;

    const length = normalizePositiveNumber(metadata.dimension_length, { min: 0.1, max: 200, decimals: 2 });
    if (length !== undefined) proposed.dimension_length = length;

    const width = normalizePositiveNumber(metadata.dimension_width, { min: 0.1, max: 200, decimals: 2 });
    if (width !== undefined) proposed.dimension_width = width;

    const depth = normalizePositiveNumber(metadata.dimension_depth, { min: 0.1, max: 200, decimals: 2 });
    if (depth !== undefined) proposed.dimension_depth = depth;

    const description = normalizeDescription(metadata.description);
    if (description) proposed.description = description;

    const seriesName = normalizeTitleCasing(metadata.series_name);
    if (seriesName) proposed.series_name = seriesName;

    const publishDate = normalizePublishYear(metadata.publish_date);
    if (publishDate) proposed.publish_date = publishDate;

    const coverUrl = metadata.cover_url?.trim();
    if (coverUrl) proposed.cover_url = coverUrl;

    const authors = normalizePersonNames(metadata.authors);
    if (authors.length > 0) proposed.authors = authors;

    const translators = normalizePersonNames(metadata.translators);
    if (translators.length > 0) proposed.translators = translators;

    if (metadata.publishers && metadata.publishers.length > 0) {
        for (const rawPublisher of metadata.publishers) {
            const publisher = normalizePublisher(rawPublisher);
            if (publisher) {
                proposed.publisher = publisher;
                break;
            }
        }
    }

    if (metadata.subjects && metadata.subjects.length > 0) {
        const subjects = normalizeSubjects(metadata.subjects, targetLocale);
        if (subjects.length > 0) proposed.subjects = subjects;
    }

    let resolvedLanguage: string | undefined;
    if (metadata.languages && metadata.languages.length > 0) {
        for (const rawLang of metadata.languages) {
            const normalized = normalizeLanguage(rawLang, targetLocale);
            if (normalized) {
                resolvedLanguage = normalized;
                proposed.language = normalized;
                break;
            }
        }
    }

    const originalLanguage = normalizeLanguage(metadata.original_language, targetLocale);
    if (
        originalLanguage &&
        (!resolvedLanguage || !areFieldValuesEquivalent('language', resolvedLanguage, originalLanguage))
    ) {
        proposed.original_language = originalLanguage;
    }

    if (metadata.isbn_13) proposed.isbn_13 = metadata.isbn_13;
    if (metadata.isbn_10) proposed.isbn_10 = metadata.isbn_10;
    if (metadata.open_library_id) proposed.open_library_id = metadata.open_library_id;
    if (metadata.oclc_number) proposed.oclc_number = metadata.oclc_number;

    if (queryParam) {
        const cleanQuery = queryParam.replace(/[-\s]/g, '');
        const upperQuery = cleanQuery.toUpperCase();
        if (!proposed.open_library_id && upperQuery.startsWith('OL')) {
            proposed.open_library_id = queryParam;
        } else if (
            !proposed.oclc_number &&
            (upperQuery.startsWith('OCLC') || (cleanQuery.length !== 10 && cleanQuery.length !== 13))
        ) {
            proposed.oclc_number = queryParam.replace(/oclc/i, '').trim();
        } else if (!proposed.isbn_10 && cleanQuery.length === 10) {
            proposed.isbn_10 = queryParam;
        } else if (!proposed.isbn_13 && cleanQuery.length === 13) {
            proposed.isbn_13 = queryParam;
        }
    }

    return proposed;
}

export type AutofillFieldGroup = 'core' | 'edition' | 'physical' | 'description' | 'subjects';

export const AUTOFILL_FIELD_GROUP_MAP: Record<string, AutofillFieldGroup> = {
    title: 'core',
    subtitle: 'core',
    original_title: 'core',
    authors: 'core',
    translators: 'core',
    cover_url: 'core',
    isbn_13: 'core',
    isbn_10: 'core',
    open_library_id: 'core',
    oclc_number: 'core',
    publisher: 'edition',
    publish_date: 'edition',
    series_name: 'edition',
    language: 'edition',
    original_language: 'edition',
    book_format: 'physical',
    page_count: 'physical',
    weight: 'physical',
    dimension_length: 'physical',
    dimension_width: 'physical',
    dimension_depth: 'physical',
    description: 'description',
    subjects: 'subjects'
};

export function filterProposedMetadataByGroups(
    proposed: Record<string, unknown>,
    enabledGroups: readonly AutofillFieldGroup[]
): Record<string, unknown> {
    const allowed = new Set<AutofillFieldGroup>(enabledGroups);
    const filtered: Record<string, unknown> = {};

    for (const [field, value] of Object.entries(proposed)) {
        const group = AUTOFILL_FIELD_GROUP_MAP[field];
        if (!group || allowed.has(group)) {
            filtered[field] = value;
        }
    }

    return filtered;
}

export function mergeMultiValueSelection(
    current: unknown,
    selectedFetched: readonly string[],
    mode: 'merge' | 'replace'
): string[] {
    const result: string[] = [];
    const seen = new Set<string>();

    const appendUnique = (items: readonly unknown[]) => {
        for (const item of items) {
            if (typeof item !== 'string') continue;
            const trimmed = item.trim();
            if (!trimmed) continue;
            const key = normalizeLookupKey(trimmed);
            if (!seen.has(key)) {
                seen.add(key);
                result.push(trimmed);
            }
        }
    };

    if (mode === 'merge' && Array.isArray(current)) {
        appendUnique(current);
    }
    appendUnique(selectedFetched);
    return result;
}
