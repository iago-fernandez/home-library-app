import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeBookPayload } from '#lib/api/sanitizer';

describe('sanitizeBookPayload', () => {
    it('preserves numeric fields including edition_number and dimensions', () => {
        const result = sanitizeBookPayload({
            title: 'Dune',
            authors: ['Frank Herbert'],
            edition_number: 2,
            printing_number: '3',
            page_count: 688,
            weight: 540.5,
            dimension_length: 23.4,
            dimension_width: 15.2,
            dimension_depth: 4.1,
            purchase_price: 24.9
        });

        assert.equal(result.edition_number, 2);
        assert.equal(result.printing_number, 3);
        assert.equal(result.page_count, 688);
        assert.equal(result.weight, 540.5);
        assert.equal(result.dimension_length, 23.4);
        assert.equal(result.dimension_width, 15.2);
        assert.equal(result.dimension_depth, 4.1);
        assert.equal(result.purchase_price, 24.9);
    });

    it('normalizes 4-digit years to YYYY-01-01 and preserves full ISO dates', () => {
        const result = sanitizeBookPayload({
            publish_date: 2021,
            original_publish_date: '1965',
            purchase_date: '2024-05-19'
        });

        assert.equal(result.publish_date, '2021-01-01');
        assert.equal(result.original_publish_date, '1965-01-01');
        assert.equal(result.purchase_date, '2024-05-19');
    });

    it('strips spaces and hyphens from ISBN values', () => {
        const result = sanitizeBookPayload({
            isbn_13: '978-84 9759-379-3',
            isbn_10: '84-9759 379-0'
        });

        assert.equal(result.isbn_13, '9788497593793');
        assert.equal(result.isbn_10, '8497593790');
    });

    it('omits empty values while preserving explicit booleans', () => {
        const result = sanitizeBookPayload({
            title: '  Solaris  ',
            subtitle: '   ',
            cover_url: '',
            authors: ['Stanislaw Lem', '  '],
            genres: [],
            page_count: '',
            rating: null,
            notes: undefined,
            is_first_edition: false,
            is_loaned: true
        });

        assert.equal(result.title, 'Solaris');
        assert.equal('subtitle' in result, false);
        assert.equal('cover_url' in result, false);
        assert.deepEqual(result.authors, ['Stanislaw Lem']);
        assert.equal('genres' in result, false);
        assert.equal('page_count' in result, false);
        assert.equal('rating' in result, false);
        assert.equal(result.is_first_edition, false);
        assert.equal(result.is_loaned, true);
    });
});
