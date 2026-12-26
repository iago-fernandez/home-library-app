import { get } from 'svelte/store';
import { locale } from '#lib/i18n';
import { normalizeSubjects } from './subjectTaxonomy';

export function translateGenres(genres: string[]): string[] {
    return normalizeSubjects(genres, get(locale));
}
