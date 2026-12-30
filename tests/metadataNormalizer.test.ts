import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    AUTOFILL_FIELD_GROUP_MAP,
    areFieldValuesEquivalent,
    filterProposedMetadataByGroups,
    mergeMultiValueSelection,
    normalizeBookFormat,
    normalizeComparableText,
    normalizeDescription,
    normalizeLanguage,
    normalizeMetadataForForm,
    normalizePersonNames,
    normalizePositiveNumber,
    normalizePublisher,
    normalizePublishYear,
    normalizeTitleCasing
} from '#lib/utils/metadataNormalizer';

describe('normalizeBookFormat', () => {
    it('translates known formats and strips parentheticals', () => {
        assert.equal(normalizeBookFormat('mass market paperback', 'es'), 'Bolsillo');
        assert.equal(normalizeBookFormat('mass market paperback', 'en'), 'Mass market paperback');
        assert.equal(normalizeBookFormat('Hardcover', 'es'), 'Tapa dura');
        assert.equal(normalizeBookFormat('Hardcover', 'en'), 'Hardcover');
        assert.equal(normalizeBookFormat('Cartoné', 'es'), 'Tapa dura');
        assert.equal(normalizeBookFormat('paperback', 'es'), 'Tapa blanda');
        assert.equal(normalizeBookFormat('Trade paperback (US)', 'es'), 'Tapa blanda');
    });

    it('rejects measurement units and unknown values', () => {
        assert.equal(normalizeBookFormat('22 cm', 'es'), undefined);
        assert.equal(normalizeBookFormat('128 p.', 'es'), undefined);
        assert.equal(normalizeBookFormat('unknown', 'es'), undefined);
        assert.equal(normalizeBookFormat('', 'es'), undefined);
    });
});

describe('normalizeLanguage', () => {
    it('localizes ISO codes, OpenLibrary paths, region tags, and names', () => {
        assert.equal(normalizeLanguage('es', 'es'), 'Español');
        assert.equal(normalizeLanguage('spa', 'es'), 'Español');
        assert.equal(normalizeLanguage('/languages/spa', 'es'), 'Español');
        assert.equal(normalizeLanguage('es-ES', 'es'), 'Español');
        assert.equal(normalizeLanguage('Spanish', 'es'), 'Español');
        assert.equal(normalizeLanguage('Spanish', 'en'), 'Spanish');
        assert.equal(normalizeLanguage('fre', 'es'), 'Francés');
        assert.equal(normalizeLanguage('fre', 'en'), 'French');
        assert.equal(normalizeLanguage('eng', 'es'), 'Inglés');
        assert.equal(normalizeLanguage('ger', 'es'), 'Alemán');
    });

    it('rejects invalid or undetermined language codes', () => {
        assert.equal(normalizeLanguage('und', 'es'), undefined);
        assert.equal(normalizeLanguage('xyz', 'es'), undefined);
        assert.equal(normalizeLanguage('123', 'es'), undefined);
    });
});

describe('normalizeTitleCasing and normalizePublisher', () => {
    it('normalizes title casing and strips trailing MARC punctuation', () => {
        assert.equal(normalizeTitleCasing('LA HISTORIA INTERMINABLE'), 'La historia interminable');
        assert.equal(normalizeTitleCasing('el extranjero /'), 'El extranjero');
        assert.equal(normalizeTitleCasing('¡viven!'), '¡Viven!');
        assert.equal(normalizeTitleCasing('El Señor de los Anillos'), 'El Señor de los Anillos');
        assert.equal(normalizeTitleCasing('1984'), '1984');
        assert.equal(normalizeTitleCasing('   '), undefined);
    });

    it('normalizes publisher casing while preserving short acronyms and mixed case', () => {
        assert.equal(normalizePublisher('LITERATURA RANDOM HOUSE'), 'Literatura Random House');
        assert.equal(normalizePublisher('debolsillo'), 'Debolsillo');
        assert.equal(normalizePublisher('RBA'), 'RBA');
        assert.equal(normalizePublisher('SM'), 'SM');
        assert.equal(normalizePublisher('MIT'), 'MIT');
        assert.equal(normalizePublisher('McGraw-Hill'), 'McGraw-Hill');
        assert.equal(normalizePublisher('ediciones de la torre'), 'Ediciones de la Torre');
    });
});

describe('normalizeDescription', () => {
    it('cleans HTML and Markdown wrappers without altering snake_case tokens', () => {
        assert.equal(normalizeDescription("*L'Étranger* es una novela."), "L'Étranger es una novela.");
        assert.equal(normalizeDescription('Texto **importante** y _enfatizado_.'), 'Texto importante y enfatizado.');
        assert.equal(normalizeDescription('snake_case_name stays intact'), 'snake_case_name stays intact');
        assert.equal(normalizeDescription('<p>Line 1<br>Line 2</p><p>Line 3</p>'), 'Line 1\nLine 2\nLine 3');
        assert.equal(normalizeDescription('   '), undefined);
    });
});

describe('normalizePersonNames', () => {
    it('cleans MARC metadata, reorders names, and merges same-person variants', () => {
        assert.deepEqual(normalizePersonNames(['Jose Rodríguez', 'Jose Rodríguez López']), ['Jose Rodríguez López']);
        assert.deepEqual(normalizePersonNames(['J.R.R. Tolkien', 'J. R. R. Tolkien']), ['J. R. R. Tolkien']);
        assert.deepEqual(normalizePersonNames(['J. R. R. Tolkien', 'John Ronald Reuel Tolkien']), [
            'John Ronald Reuel Tolkien'
        ]);
        assert.deepEqual(normalizePersonNames(['García Márquez, Gabriel, 1927-2014']), ['Gabriel García Márquez']);
        assert.deepEqual(normalizePersonNames(['GABRIEL GARCÍA MÁRQUEZ', 'Gabriel Garcia Marquez']), [
            'Gabriel García Márquez'
        ]);
        assert.deepEqual(normalizePersonNames(['Carlos Ruiz', 'Carlos Ruiz Zafón']), ['Carlos Ruiz Zafón']);
        assert.deepEqual(normalizePersonNames(['Martin Luther King, Jr.']), ['Martin Luther King, Jr']);
    });

    it('keeps distinct authors separate', () => {
        assert.deepEqual(normalizePersonNames(['John Smith', 'Jane Smith']), ['John Smith', 'Jane Smith']);
        assert.deepEqual(normalizePersonNames(['A. García', 'A. Gómez']), ['A. García', 'A. Gómez']);
    });
});

describe('numeric, year, and equivalence helpers', () => {
    it('validates positive numeric values and rejects units', () => {
        assert.equal(normalizePositiveNumber('12 cm', { max: 200 }), undefined);
        assert.equal(normalizePositiveNumber('300g', { max: 50000 }), undefined);
        assert.equal(normalizePositiveNumber(-5, { max: 200 }), undefined);
        assert.equal(normalizePositiveNumber(0, { max: 200 }), undefined);
        assert.equal(normalizePositiveNumber(NaN, { max: 200 }), undefined);
        assert.equal(normalizePositiveNumber(Infinity, { max: 200 }), undefined);
        assert.equal(normalizePositiveNumber(345.678, { min: 1, max: 50000, decimals: 1 }), 345.7);
        assert.equal(normalizePositiveNumber(14.567, { min: 0.1, max: 200, decimals: 2 }), 14.57);
        assert.equal(normalizePositiveNumber(320.2, { integer: true, min: 1, max: 20000 }), 320);
        assert.equal(normalizePositiveNumber('21,5', { min: 0.1, max: 200, decimals: 2 }), 21.5);
    });

    it('extracts valid publish years and normalizes comparable text', () => {
        assert.equal(normalizePublishYear('2020-01-01'), '2020');
        assert.equal(normalizePublishYear('March 15, 1998'), '1998');
        assert.equal(normalizePublishYear('invalid'), undefined);
        assert.equal(normalizeComparableText('  El   Extranjero! '), 'el extranjero');
        assert.equal(normalizeComparableText('García-Márquez'), 'garcia marquez');
    });

    it('compares field values tolerantly while preserving real differences', () => {
        assert.equal(areFieldValuesEquivalent('isbn_13', '978-84-233-6349-0', '9788423363490'), true);
        assert.equal(areFieldValuesEquivalent('title', 'el extranjero', 'El Extranjero'), true);
        assert.equal(areFieldValuesEquivalent('title', 'Cien años de soledad', 'Cien anos de soledad'), true);
        assert.equal(areFieldValuesEquivalent('authors', ['J.R.R. Tolkien'], ['J. R. R. Tolkien']), true);
        assert.equal(areFieldValuesEquivalent('authors', ['Tolkien, J.R.R.'], ['J. R. R. Tolkien']), true);
        assert.equal(areFieldValuesEquivalent('subjects', ['Fantasía', 'Aventura'], ['Aventura', 'Fantasia']), true);
        assert.equal(areFieldValuesEquivalent('cover_url', 'https://a.test/1.jpg', 'https://a.test/2.jpg'), false);
        assert.equal(areFieldValuesEquivalent('publish_date', '2020', '2020-01-01'), true);
        assert.equal(areFieldValuesEquivalent('dimension_length', 21, '21.0'), true);
        assert.equal(areFieldValuesEquivalent('language', 'es', 'Español'), false);
        assert.equal(areFieldValuesEquivalent('book_format', 'Paperback', 'Tapa blanda'), false);
        assert.equal(areFieldValuesEquivalent('authors', ['Jose Rodríguez'], ['Jose Rodríguez López']), false);
    });
});

describe('normalizeMetadataForForm and autofill groups', () => {
    it('omits redundant original_title and original_language and normalizes all fields', () => {
        const result = normalizeMetadataForForm(
            {
                title: 'LA ESPECIE ELEGIDA',
                original_title: 'La especie elegida',
                authors: ['Juan Luis Arsuaga', 'Ignacio Martínez'],
                publishers: ['DEBOLSILLO'],
                publish_date: '2019-05-01',
                physical_format: 'mass market paperback',
                languages: ['es'],
                original_language: 'spa',
                page_count: 352.4,
                weight: 345.678,
                dimension_length: 19.04,
                description: '*La especie elegida* cuenta la historia humana.',
                subjects: ['Evolución humana', 'Antropología Física', '5.8', 'open_syllabus_project'],
                cover_url: ' https://covers.test/especie.jpg '
            },
            'es',
            '978-84-233-6349-0'
        );

        assert.equal(result.title, 'La especie elegida');
        assert.equal(result.original_title, undefined);
        assert.equal(result.publisher, 'Debolsillo');
        assert.equal(result.publish_date, '2019');
        assert.equal(result.book_format, 'Bolsillo');
        assert.equal(result.language, 'Español');
        assert.equal(result.original_language, undefined);
        assert.equal(result.page_count, 352);
        assert.equal(result.weight, 345.7);
        assert.equal(result.dimension_length, 19.04);
        assert.equal(result.description, 'La especie elegida cuenta la historia humana.');
        assert.deepEqual(result.subjects, ['Evolución', 'Antropología']);
        assert.equal(result.cover_url, 'https://covers.test/especie.jpg');
        assert.equal(result.isbn_13, '978-84-233-6349-0');
    });

    it('keeps distinct original values and maps every field to an autofill group', () => {
        const result = normalizeMetadataForForm(
            {
                title: 'el extranjero /',
                subtitle: 'Edición comentada',
                original_title: "l'étranger",
                authors: ['CAMUS, ALBERT, 1913-1960', 'Albert Camus'],
                translators: ['José Ángel Valente'],
                cover_url: 'https://covers.test/extranjero.jpg',
                isbn_13: '9788466356138',
                isbn_10: '8466356134',
                oclc_number: '123456',
                publishers: ['LITERATURA RANDOM HOUSE'],
                publish_date: '2020',
                series_name: 'clásicos modernos',
                languages: ['es'],
                original_language: 'fre',
                physical_format: 'paperback',
                page_count: 184,
                weight: 210,
                dimension_length: 19,
                dimension_width: 12,
                dimension_depth: 1.5,
                description: 'Novela de Albert Camus.',
                subjects: ['Classics', 'Psychological', 'Relatos de aventura', 'Relatos de aventuras']
            },
            'es',
            'OL12345M'
        );

        assert.equal(result.original_title, "L'étranger");
        assert.equal(result.original_language, 'Francés');
        assert.equal(result.open_library_id, 'OL12345M');
        assert.deepEqual(result.authors, ['Albert Camus']);
        assert.deepEqual(result.subjects, ['Aventura', 'Literatura clásica', 'Ficción psicológica']);

        for (const key of Object.keys(result)) {
            assert.ok(key in AUTOFILL_FIELD_GROUP_MAP, `Missing AUTOFILL_FIELD_GROUP_MAP entry for "${key}"`);
        }

        const filtered = filterProposedMetadataByGroups(result, ['core', 'edition', 'physical']);
        assert.equal('description' in filtered, false);
        assert.equal('subjects' in filtered, false);
        assert.equal(filtered.title, 'El extranjero');
        assert.equal(filtered.publisher, 'Literatura Random House');
        assert.equal(filtered.page_count, 184);
    });
});

describe('mergeMultiValueSelection', () => {
    it('merges selected items while deduplicating case and diacritics', () => {
        const merged = mergeMultiValueSelection(
            ['Ficción', 'Gabriel García Márquez'],
            ['ficcion', 'Clásicos', 'Gabriel Garcia Marquez', 'Novela'],
            'merge'
        );
        assert.deepEqual(merged, ['Ficción', 'Gabriel García Márquez', 'Clásicos', 'Novela']);
    });

    it('replaces existing values when replace mode is chosen', () => {
        const replaced = mergeMultiValueSelection(
            ['Antiguo'],
            ['Nuevo', 'nuevo', '  ', 'Segundo'],
            'replace'
        );
        assert.deepEqual(replaced, ['Nuevo', 'Segundo']);
    });

    it('handles empty or non-array current values cleanly', () => {
        assert.deepEqual(mergeMultiValueSelection(undefined, ['Historia', 'Ensayo'], 'merge'), ['Historia', 'Ensayo']);
        assert.deepEqual(mergeMultiValueSelection([], ['Historia'], 'merge'), ['Historia']);
    });
});
