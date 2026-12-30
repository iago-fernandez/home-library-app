import { writable, derived } from 'svelte/store';
import { en } from './en';
import { es } from './es';
import type { TranslationDictionary } from './types';

export type Locale = 'en' | 'es';

const dictionaries: Record<Locale, TranslationDictionary> = {
    en,
    es
};

function detectBrowserLocale(): Locale {
    if (typeof navigator === 'undefined') return 'en';
    const candidate = (navigator.languages?.[0] || navigator.language || '').toLowerCase();
    return candidate.startsWith('es') ? 'es' : 'en';
}

const defaultLocale: Locale = 'en';
let initialLocale: Locale = defaultLocale;
if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('library_locale');
    if (saved === 'en' || saved === 'es') {
        initialLocale = saved;
    } else {
        initialLocale = detectBrowserLocale();
    }
}

export const locale = writable<Locale>(initialLocale);

if (typeof window !== 'undefined') {
    locale.subscribe((value) => {
        localStorage.setItem('library_locale', value);
    });
}

export const t = derived(locale, ($locale) => {
    return dictionaries[$locale];
});

export function setLocale(newLocale: Locale) {
    locale.set(newLocale);
}
