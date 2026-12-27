import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatDate } from '#lib/utils/date';

describe('formatDate', () => {
    it('handles numeric and string 4-digit years for publish date fields', () => {
        assert.equal(formatDate(2020, 'dd/mm/yyyy', 'es', 'publish_date'), '2020');
        assert.equal(formatDate('2020', 'dd/mm/yyyy', 'es', 'publish_date'), '2020');
        assert.equal(formatDate('2020-01-01', 'dd/mm/yyyy', 'es', 'original_publish_date'), '2020');
    });

    it('formats pure ISO dates without timezone shift', () => {
        assert.equal(formatDate('2024-05-19', 'dd/mm/yyyy', 'es', 'purchase_date'), '19/05/2024');
        assert.equal(formatDate('2024-05-19', 'yyyy-mm-dd', 'en', 'purchase_date'), '2024-05-19');
        assert.equal(formatDate('2020', 'dd/mm/yyyy', 'es', 'purchase_date'), '01/01/2020');
    });

    it('formats timestamps containing T', () => {
        const result = formatDate('2024-05-19T12:30:45Z', 'dd/mm/yyyy hh:mm:ss', 'es', 'created_at');
        assert.match(result, /^\d{2}\/\d{2}\/2024 \d{2}:30:45$/);
    });

    it('returns empty string for null, undefined, or blank values', () => {
        assert.equal(formatDate(null, 'dd/mm/yyyy'), '');
        assert.equal(formatDate(undefined, 'dd/mm/yyyy'), '');
        assert.equal(formatDate('', 'dd/mm/yyyy'), '');
        assert.equal(formatDate('   ', 'dd/mm/yyyy'), '');
    });
});
