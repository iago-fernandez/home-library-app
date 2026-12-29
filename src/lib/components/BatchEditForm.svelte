<script lang="ts">
    import { t } from '#lib/i18n';
    import { bookStore } from '#lib/stores/book';
    import { Info } from '@lucide/svelte';
    import AutoExpandTextarea from './AutoExpandTextarea.svelte';
    import ChipInput from './ChipInput.svelte';
    import DropdownSelect from './DropdownSelect.svelte';
    import CollapsibleFieldset from './CollapsibleFieldset.svelte';
    import { formSectionStates } from '#lib/stores/preferences';

    export let onCancel: () => void;
    export let onSaved: (() => void) | undefined = undefined;
    export let isDirty: boolean = false;

    let formData: Record<string, any> = {};
    let isMixed: Record<string, boolean> = {};
    let isModified: Record<string, boolean> = {};
    let errors: Record<string, string> = {};
    let initialSnapshot = "{}";

    const selectedIds = bookStore.selectedIds;

    const fields = [
        { id: 'authors', type: 'array' },
        { id: 'translators', type: 'array' },
        { id: 'illustrators', type: 'array' },
        { id: 'publisher', type: 'text' },
        { id: 'publish_date', type: 'year' },
        { id: 'original_publish_date', type: 'year' },
        { id: 'edition', type: 'text' },
        { id: 'edition_number', type: 'number' },
        { id: 'printing_number', type: 'number' },
        { id: 'original_edition', type: 'text' },
        { id: 'is_first_edition', type: 'boolean' },
        { id: 'collection_name', type: 'text' },
        { id: 'volume_in_collection', type: 'number' },
        { id: 'series_name', type: 'text' },
        { id: 'volume_in_series', type: 'number' },
        { id: 'book_format', type: 'text' },
        { id: 'page_count', type: 'number' },
        { id: 'dimension_length', type: 'number' }, { id: 'dimension_width', type: 'number' }, { id: 'dimension_depth', type: 'number' },
        { id: 'weight', type: 'number' },
        { id: 'language', type: 'text' },
        { id: 'original_language', type: 'text' },
        { id: 'subjects', type: 'array' },
        { id: 'genres', type: 'array' },
        { id: 'target_audience', type: 'text' },
        { id: 'description', type: 'text' },
        { id: 'table_of_contents', type: 'text' },
        { id: 'purchase_date', type: 'date' },
        { id: 'purchase_price', type: 'number' },
        { id: 'store_or_vendor', type: 'text' },
        { id: 'acquisition_type', type: 'text' },
        { id: 'location_property', type: 'text' },
        { id: 'location_room', type: 'text' },
        { id: 'location_bookcase', type: 'text' },
        { id: 'location_shelf', type: 'text' },
        { id: 'location_position', type: 'number' },
        { id: 'condition_state', type: 'text' }, { id: 'public_notes', type: 'text' },
        { id: 'personal_notes', type: 'text' },
        { id: 'read_status', type: 'text' },
        { id: 'rating', type: 'number' },
        { id: 'date_started', type: 'date' },
        { id: 'date_finished', type: 'date' },
        { id: 'reading_notes', type: 'text' },
        { id: 'is_loaned', type: 'boolean' },
        { id: 'loaned_to', type: 'text' },
        { id: 'loan_date', type: 'date' },
        { id: 'expected_return_date', type: 'date' }
    ];

    $: {
        const selectedBooks = $bookStore.filter(b => $selectedIds.includes(b.id));
        if (selectedBooks.length > 0 && Object.keys(formData).length === 0) {
            initializeData(selectedBooks);
        }
    }

    function evaluateModifications() {
        if (initialSnapshot === "{}") return;
        const initial = JSON.parse(initialSnapshot);
        let updatedModifiedState: Record<string, boolean> = {};
        let updatedMixedState = { ...isMixed };

        for (const field of fields) {
            const isDifferent = JSON.stringify(formData[field.id]) !== JSON.stringify(initial[field.id]);
            if (isDifferent) {
                updatedModifiedState[field.id] = true;
                updatedMixedState[field.id] = false;
            } else {
                updatedModifiedState[field.id] = false;
            }
        }
        isModified = updatedModifiedState;
        isMixed = updatedMixedState;
    }

    function normalizeYearValue(val: unknown): string {
        if (typeof val === 'string') {
            const trimmed = val.trim();
            if (/^\d{4}/.test(trimmed)) return trimmed.slice(0, 4);
            return trimmed;
        }
        if (typeof val === 'number' && !Number.isNaN(val)) {
            return String(val);
        }
        return '';
    }

    function initializeData(selectedBooks: any[]) {
        const newFormData: Record<string, any> = {};
        const newIsMixed: Record<string, boolean> = {};

        fields.forEach(f => {
            const firstBook = selectedBooks[0];
            let allSame = true;

            for (let i = 1; i < selectedBooks.length; i++) {
                const currentBook = selectedBooks[i];
                if (f.type === 'array') {
                    const arr1 = (firstBook[f.id as keyof typeof firstBook] || []) as string[];
                    const arr2 = (currentBook[f.id as keyof typeof currentBook] || []) as string[];
                    if (arr1.length !== arr2.length || !arr1.every((v, idx) => v === arr2[idx])) {
                        allSame = false;
                        break;
                    }
                } else if (f.type === 'year') {
                    const y1 = normalizeYearValue(firstBook[f.id as keyof typeof firstBook]);
                    const y2 = normalizeYearValue(currentBook[f.id as keyof typeof currentBook]);
                    if (y1 !== y2) {
                        allSame = false;
                        break;
                    }
                } else {
                    if (firstBook[f.id as keyof typeof firstBook] !== currentBook[f.id as keyof typeof currentBook]) {
                        allSame = false;
                        break;
                    }
                }
            }

            newIsMixed[f.id] = !allSame;

            if (allSame) {
                if (f.type === 'array') {
                    newFormData[f.id] = [...((firstBook[f.id as keyof typeof firstBook] as string[]) || [])];
                } else if (f.type === 'year') {
                    newFormData[f.id] = normalizeYearValue(firstBook[f.id as keyof typeof firstBook]);
                } else {
                    newFormData[f.id] = firstBook[f.id as keyof typeof firstBook];
                    if (newFormData[f.id] === null || newFormData[f.id] === undefined) {
                        newFormData[f.id] = f.type === 'boolean' ? false : '';
                    }
                }
            } else {
                newFormData[f.id] = f.type === 'array' ? [] : (f.type === 'boolean' ? false : '');
            }
        });

        formData = newFormData;
        initialSnapshot = JSON.stringify(newFormData);
        isMixed = newIsMixed;
        isModified = {};
    }

    function validateForm(): boolean {
        errors = {};

        const positiveFields = [
            'edition_number',
            'printing_number',
            'volume_in_collection',
            'volume_in_series',
            'page_count',
            'dimension_length',
            'dimension_width',
            'dimension_depth',
            'weight',
            'purchase_price',
            'location_position'
        ];
        positiveFields.forEach(field => {
            if (isModified[field]) {
                const val = formData[field];
                if (val !== undefined && val !== null && val !== '' && Number(val) < 0) {
                    errors[field] = $t.form.validationPositiveNumber;
                }
            }
        });

        if (isModified['rating'] && formData.rating !== undefined && formData.rating !== null && formData.rating !== '' && (Number(formData.rating) < 0 || Number(formData.rating) > 10)) {
            errors.rating = $t.form.validationRating;
        }

        const currentYear = new Date().getFullYear();
        const yearFields = ['publish_date', 'original_publish_date'];
        yearFields.forEach(field => {
            if (isModified[field]) {
                const rawVal = formData[field];
                if (rawVal !== undefined && rawVal !== null && String(rawVal).trim() !== '') {
                    const yearNum = Number(String(rawVal).slice(0, 4));
                    if (!Number.isNaN(yearNum) && yearNum > currentYear) {
                        errors[field] = $t.form.validationPastDate;
                    }
                }
            }
        });

        const dateFields = ['purchase_date', 'date_started', 'date_finished', 'loan_date'];
        const today = new Date().toISOString().split('T')[0];
        dateFields.forEach(field => {
            if (isModified[field]) {
                const dateVal = formData[field];
                if (dateVal && typeof dateVal === 'string' && dateVal > today) {
                    errors[field] = $t.form.validationPastDate;
                }
            }
        });

        const errorFields = Object.keys(errors);
        if (errorFields.length > 0) {
            const sectionMapping: Record<string, string> = {
                publish_date: 'pub_details',
                original_publish_date: 'pub_details',
                edition_number: 'pub_details',
                printing_number: 'pub_details',
                volume_in_collection: 'pub_details',
                volume_in_series: 'pub_details',
                page_count: 'physical_props',
                dimension_length: 'physical_props',
                dimension_width: 'physical_props',
                dimension_depth: 'physical_props',
                weight: 'physical_props',
                purchase_date: 'acquisition',
                purchase_price: 'acquisition',
                location_position: 'location',
                rating: 'reading',
                date_started: 'reading',
                date_finished: 'reading',
                loan_date: 'lending'
            };
            formSectionStates.update((states: Record<string, boolean>) => {
                const newStates = { ...states };
                errorFields.forEach(field => {
                    const sectionId = sectionMapping[field];
                    if (sectionId) newStates[sectionId] = true;
                });
                return newStates;
            });
        }

        return errorFields.length === 0;
    }

    $: if (initialSnapshot !== '{}') {
        void formData;
        evaluateModifications();
    }

    $: isDirty = Object.values(isModified).some(Boolean);

    export function submitForm(closeAfter: boolean = true): boolean {
        evaluateModifications();

        if (!validateForm()) {
            return false;
        }

        const payload: Record<string, any> = {};
        let hasChanges = false;

        fields.forEach(field => {
            if (!isModified[field.id]) return;
            const rawVal = formData[field.id];

            if (field.type === 'year') {
                const trimmed = String(rawVal ?? '').trim();
                if (/^\d{4}$/.test(trimmed)) {
                    payload[field.id] = `${trimmed}-01-01`;
                    hasChanges = true;
                }
                return;
            }
            if (field.type === 'date') {
                if (typeof rawVal === 'string' && rawVal.trim() !== '') {
                    payload[field.id] = rawVal.trim();
                    hasChanges = true;
                }
                return;
            }
            if (field.type === 'number') {
                if (rawVal === undefined || rawVal === null || rawVal === '') return;
                const num = Number(rawVal);
                if (!Number.isNaN(num)) {
                    payload[field.id] = num;
                    hasChanges = true;
                }
                return;
            }

            payload[field.id] = rawVal;
            hasChanges = true;
        });

        initialSnapshot = JSON.stringify(formData);
        isModified = {};
        isDirty = false;

        if (!hasChanges) {
            if (closeAfter) (onSaved ?? onCancel)();
            return true;
        }

        const targetIds = [...$selectedIds];

        bookStore.updateBooksBatch(targetIds, payload).catch((e: any) => {
            console.error(e);
        });

        if (closeAfter) (onSaved ?? onCancel)();
        return true;
    }

    function handleSave() {
        submitForm(true);
    }

    function handleInput(event: Event) {
        evaluateModifications();
        const target = event.target as HTMLElement;
        const id = target.id;
        if (id && errors[id]) {
            delete errors[id];
            errors = { ...errors };
        }
    }
</script>

<form class="book-form" autocomplete="off" novalidate on:submit|preventDefault={() => {
    const active = document.activeElement as HTMLElement | null;
    if (active?.classList.contains('chip-input')) return;
    handleSave();
}} on:input={handleInput} on:change={handleInput}>
    <div class="form-header">
        <h3>{$t.batchEdit.title} ({$selectedIds.length})</h3>
        <div class="header-actions">
            <button type="button" class="btn-cancel" on:click={onCancel}>{$t.common.cancel}</button>
            <button type="submit" class="btn-submit">{$t.common.save}</button>
        </div>
    </div>

    <div class="form-scroll-area">
        <div class="info-banner">
            <Info size={16} color="var(--primary-color)" />
            <p>{$t.batchEdit.warning}</p>
        </div>

        <CollapsibleFieldset id="essential_info" sectionTitle={$t.form.essentialInfo}>
            <div class="input-row" class:modified={isModified['authors']}>
                <label for="authors">{$t.form.authors}</label>
                <ChipInput id="authors" bind:values={formData.authors} autocompleteField="authors" />
            </div>
            <div class="input-row" class:modified={isModified['translators']}>
                <label for="translators">{$t.form.translators}</label>
                <ChipInput id="translators" bind:values={formData.translators} autocompleteField="translators" />
            </div>
            <div class="input-row" class:modified={isModified['illustrators']}>
                <label for="illustrators">{$t.form.illustrators}</label>
                <ChipInput id="illustrators" bind:values={formData.illustrators} autocompleteField="illustrators" />
            </div>
        </CollapsibleFieldset>

        <CollapsibleFieldset id="pub_details" sectionTitle={$t.form.pubDetails}>
            <div class="input-row" class:modified={isModified['publisher']}>
                <label for="publisher">{$t.form.publisher}</label>
                <AutoExpandTextarea id="publisher" bind:value={formData.publisher} autocompleteField="publisher" />
            </div>
            <div class="input-grid">
                <div class="input-row" class:modified={isModified['publish_date']} class:error={!!errors['publish_date']}>
                    <label for="publish_date">{$t.form.pubDate}</label>
                    <input type="number" id="publish_date" bind:value={formData.publish_date} min="1000" max="2100" />
                    {#if errors['publish_date']}<span class="error-text">{errors['publish_date']}</span>{/if}
                </div>
                <div class="input-row" class:modified={isModified['original_publish_date']} class:error={!!errors['original_publish_date']}>
                    <label for="original_publish_date">{$t.form.origPubDate}</label>
                    <input type="number" id="original_publish_date" bind:value={formData.original_publish_date} min="1000" max="2100" />
                    {#if errors['original_publish_date']}<span class="error-text">{errors['original_publish_date']}</span>{/if}
                </div>
            </div>
            <div class="input-row" class:modified={isModified['edition']}>
                <label for="edition">{$t.form.edition}</label>
                <input type="text" id="edition" bind:value={formData.edition} />
            </div>
            <div class="input-grid">
                <div class="input-row" class:modified={isModified['edition_number']} class:error={!!errors['edition_number']}>
                    <label for="edition_number">{$t.form.editionNumber}</label>
                    <input type="number" id="edition_number" bind:value={formData.edition_number} min="1" />
                    {#if errors['edition_number']}<span class="error-text">{errors['edition_number']}</span>{/if}
                </div>
                <div class="input-row" class:modified={isModified['printing_number']} class:error={!!errors['printing_number']}>
                    <label for="printing_number">{$t.form.printingNumber}</label>
                    <input type="number" id="printing_number" bind:value={formData.printing_number} min="1" step="1" />
                    {#if errors['printing_number']}<span class="error-text">{errors['printing_number']}</span>{/if}
                </div>
            </div>
            <div class="input-row" class:modified={isModified['original_edition']}>
                <label for="original_edition">{$t.form.origEdition}</label>
                <AutoExpandTextarea id="original_edition" bind:value={formData.original_edition} />
            </div>
            <div class="input-row checkbox-row" class:modified={isModified['is_first_edition']}>
                <input type="checkbox" id="is_first_edition" bind:checked={formData.is_first_edition} indeterminate={isMixed['is_first_edition']} />
                <label for="is_first_edition">{$t.form.isFirstEdition}</label>
            </div>
            <div class="input-row" class:modified={isModified['collection_name']}>
                <label for="collection_name">{$t.form.collectionName}</label>
                <AutoExpandTextarea id="collection_name" bind:value={formData.collection_name} autocompleteField="collection_name" />
            </div>
            <div class="input-row" class:modified={isModified['volume_in_collection']} class:error={!!errors['volume_in_collection']}>
                <label for="volume_in_collection">{$t.form.volInCollection}</label>
                <input type="number" id="volume_in_collection" bind:value={formData.volume_in_collection} min="0" />
                {#if errors['volume_in_collection']}<span class="error-text">{errors['volume_in_collection']}</span>{/if}
            </div>
            <div class="input-row" class:modified={isModified['series_name']}>
                <label for="series_name">{$t.form.seriesName}</label>
                <AutoExpandTextarea id="series_name" bind:value={formData.series_name} autocompleteField="series_name" />
            </div>
            <div class="input-row" class:modified={isModified['volume_in_series']} class:error={!!errors['volume_in_series']}>
                <label for="volume_in_series">{$t.form.volInSeries}</label>
                <input type="number" id="volume_in_series" bind:value={formData.volume_in_series} min="0" />
                {#if errors['volume_in_series']}<span class="error-text">{errors['volume_in_series']}</span>{/if}
            </div>
        </CollapsibleFieldset>

        <CollapsibleFieldset id="physical_props" sectionTitle={$t.form.physicalProps}>
            <div class="input-row" class:modified={isModified['book_format']}>
                <label for="book_format">{$t.form.bookFormat}</label>
                <AutoExpandTextarea id="book_format" bind:value={formData.book_format} autocompleteField="book_format" />
            </div>
            <div class="input-row" class:modified={isModified['page_count']} class:error={!!errors['page_count']}>
                <label for="page_count">{$t.form.pageCount}</label>
                <input type="number" id="page_count" bind:value={formData.page_count} min="0" />
                {#if errors['page_count']}<span class="error-text">{errors['page_count']}</span>{/if}
            </div>
            <div class="input-row" class:modified={isModified['dimension_length']} class:error={!!errors['dimension_length']}>
                <label for="dimension_length">{$t.form.length}</label>
                <input type="number" id="dimension_length" bind:value={formData.dimension_length} step="0.1" min="0" />
                {#if errors['dimension_length']}<span class="error-text">{errors['dimension_length']}</span>{/if}
            </div>
            <div class="input-row" class:modified={isModified['dimension_width']} class:error={!!errors['dimension_width']}>
                <label for="dimension_width">{$t.form.width}</label>
                <input type="number" id="dimension_width" bind:value={formData.dimension_width} step="0.1" min="0" />
                {#if errors['dimension_width']}<span class="error-text">{errors['dimension_width']}</span>{/if}
            </div>
            <div class="input-row" class:modified={isModified['dimension_depth']} class:error={!!errors['dimension_depth']}>
                <label for="dimension_depth">{$t.form.depth}</label>
                <input type="number" id="dimension_depth" bind:value={formData.dimension_depth} step="0.1" min="0" />
                {#if errors['dimension_depth']}<span class="error-text">{errors['dimension_depth']}</span>{/if}
            </div>
            <div class="input-row" class:modified={isModified['weight']} class:error={!!errors['weight']}>
                <label for="weight">{$t.form.weight}</label>
                <input type="number" id="weight" bind:value={formData.weight} min="0" step="0.1" />
                {#if errors['weight']}<span class="error-text">{errors['weight']}</span>{/if}
            </div>
            <div class="input-row" class:modified={isModified['language']}>
                <label for="language">{$t.form.language}</label>
                <AutoExpandTextarea id="language" bind:value={formData.language} autocompleteField="language" />
            </div>
            <div class="input-row" class:modified={isModified['original_language']}>
                <label for="original_language">{$t.form.origLanguage}</label>
                <AutoExpandTextarea id="original_language" bind:value={formData.original_language} autocompleteField="original_language" />
            </div>
        </CollapsibleFieldset>

        <CollapsibleFieldset id="classification" sectionTitle={$t.form.classification}>
            <div class="input-row" class:modified={isModified['subjects']}>
                <label for="subjects">{$t.form.subjects}</label>
                <ChipInput id="subjects" bind:values={formData.subjects} autocompleteField="subjects" />
            </div>
            <div class="input-row" class:modified={isModified['genres']}>
                <label for="genres">{$t.form.genres}</label>
                <ChipInput id="genres" bind:values={formData.genres} autocompleteField="genres" />
            </div>
            <div class="input-row" class:modified={isModified['target_audience']}>
                <label for="target_audience">{$t.form.targetAudience}</label>
                <input type="text" id="target_audience" bind:value={formData.target_audience} />
            </div>
            <div class="input-row" class:modified={isModified['description']}>
                <label for="description">{$t.form.description}</label>
                <AutoExpandTextarea id="description" bind:value={formData.description} />
            </div>
            <div class="input-row" class:modified={isModified['table_of_contents']}>
                <label for="table_of_contents">{$t.form.tableOfContents}</label>
                <AutoExpandTextarea id="table_of_contents" bind:value={formData.table_of_contents} />
            </div>
        </CollapsibleFieldset>

        <CollapsibleFieldset id="acquisition" sectionTitle={$t.form.acquisition}>
            <div class="input-grid">
                <div class="input-row" class:modified={isModified['purchase_date']} class:error={!!errors['purchase_date']}>
                    <label for="purchase_date">{$t.form.purchaseDate}</label>
                    <input type="date" id="purchase_date" bind:value={formData.purchase_date} />
                    {#if errors['purchase_date']}<span class="error-text">{errors['purchase_date']}</span>{/if}
                </div>
                <div class="input-row" class:modified={isModified['purchase_price']} class:error={!!errors['purchase_price']}>
                    <label for="purchase_price">{$t.form.purchasePrice}</label>
                    <input type="number" step="0.01" min="0" id="purchase_price" bind:value={formData.purchase_price} />
                    {#if errors['purchase_price']}<span class="error-text">{errors['purchase_price']}</span>{/if}
                </div>
            </div>
            <div class="input-row" class:modified={isModified['store_or_vendor']}>
                <label for="store_or_vendor">{$t.form.storeOrVendor}</label>
                <AutoExpandTextarea id="store_or_vendor" bind:value={formData.store_or_vendor} autocompleteField="store_or_vendor" />
            </div>
            <div class="input-row" class:modified={isModified['acquisition_type']}>
                <label for="acquisition_type">{$t.form.acquisitionType}</label>
                <AutoExpandTextarea id="acquisition_type" bind:value={formData.acquisition_type} autocompleteField="acquisition_type" />
            </div>
        </CollapsibleFieldset>

        <CollapsibleFieldset id="location" sectionTitle={$t.form.physicalLoc}>
            <div class="input-row" class:modified={isModified['location_property']}>
                <label for="location_property">{$t.form.locationProperty}</label>
                <AutoExpandTextarea id="location_property" bind:value={formData.location_property} autocompleteField="location_property" />
            </div>
            <div class="input-row" class:modified={isModified['location_room']}>
                <label for="room">{$t.form.room}</label>
                <AutoExpandTextarea id="room" bind:value={formData.location_room} autocompleteField="location_room" />
            </div>
            <div class="input-row" class:modified={isModified['location_bookcase']}>
                <label for="bookcase">{$t.form.bookcase}</label>
                <AutoExpandTextarea id="bookcase" bind:value={formData.location_bookcase} autocompleteField="location_bookcase" />
            </div>
            <div class="input-row" class:modified={isModified['location_shelf']}>
                <label for="location_shelf">{$t.form.shelf}</label>
                <AutoExpandTextarea id="location_shelf" bind:value={formData.location_shelf} autocompleteField="location_shelf" />
            </div>
            <div class="input-row" class:modified={isModified['location_position']} class:error={errors['location_position']}>
                <label for="location_position">{$t.form.position}</label>
                <input type="number" id="location_position" bind:value={formData.location_position} min="0" />
                {#if errors['location_position']}<span class="error-text">{errors['location_position']}</span>{/if}
            </div>
        </CollapsibleFieldset>

        <CollapsibleFieldset id="condition" sectionTitle={$t.form.conditionNotes}>
            <div class="input-row" class:modified={isModified['condition_state']}>
                <label for="condition_state">{$t.form.conditionState}</label>
                <AutoExpandTextarea id="condition_state" bind:value={formData.condition_state} autocompleteField="condition_state" />
            </div>
            <div class="input-row" class:modified={isModified['public_notes']}>
                <label for="public_notes">{$t.form.publicNotes}</label>
                <AutoExpandTextarea id="public_notes" bind:value={formData.public_notes} />
            </div>
            <div class="input-row" class:modified={isModified['personal_notes']}>
                <label for="personal_notes">{$t.form.personalNotes}</label>
                <AutoExpandTextarea id="personal_notes" bind:value={formData.personal_notes} />
            </div>
        </CollapsibleFieldset>

        <CollapsibleFieldset id="reading" sectionTitle={$t.form.readingProgress}>
            <div class="input-grid">
                <div class="input-row" class:modified={isModified['read_status']}>
                    <label for="read_status">{$t.form.readStatus}</label>
                    <DropdownSelect
                        id="read_status"
                        customClass="form-select {isMixed['read_status'] ? 'mixed-input' : ''}"
                        bind:value={formData.read_status}
                        placeholder={isMixed['read_status'] ? $t.batchEdit.multipleValues : $t.common.notSet}
                        options={[
                            { value: '', label: $t.common.notSet },
                            { value: 'unread', label: $t.form.statusUnread },
                            { value: 'reading', label: $t.form.statusReading },
                            { value: 'read', label: $t.form.statusRead },
                            { value: 'dnf', label: $t.form.statusDnf }
                        ]}
                    />
                </div>
                <div class="input-row" class:modified={isModified['rating']} class:error={errors['rating']}>
                    <label for="rating">{$t.form.rating}</label>
                    <input type="number" min="0" max="10" id="rating" bind:value={formData.rating} />
                    {#if errors['rating']}<span class="error-text">{errors['rating']}</span>{/if}
                </div>
            </div>
            <div class="input-grid">
                <div class="input-row" class:modified={isModified['date_started']} class:error={errors['date_started']}>
                    <label for="date_started">{$t.form.dateStarted}</label>
                    <input type="date" id="date_started" bind:value={formData.date_started} />
                    {#if errors['date_started']}<span class="error-text">{errors['date_started']}</span>{/if}
                </div>
                <div class="input-row" class:modified={isModified['date_finished']} class:error={errors['date_finished']}>
                    <label for="date_finished">{$t.form.dateFinished}</label>
                    <input type="date" id="date_finished" bind:value={formData.date_finished} />
                    {#if errors['date_finished']}<span class="error-text">{errors['date_finished']}</span>{/if}
                </div>
            </div>
            <div class="input-row" class:modified={isModified['reading_notes']}>
                <label for="reading_notes">{$t.form.readingNotes}</label>
                <AutoExpandTextarea id="reading_notes" bind:value={formData.reading_notes} />
            </div>
        </CollapsibleFieldset>

        <CollapsibleFieldset id="lending" sectionTitle={$t.form.loanManagement}>
            <div class="input-row checkbox-row" class:modified={isModified['is_loaned']}>
                <input type="checkbox" id="is_loaned" bind:checked={formData.is_loaned} indeterminate={isMixed['is_loaned']} />
                <label for="is_loaned">{$t.form.isLoaned}</label>
            </div>
            <div class="input-row" class:modified={isModified['loaned_to']}>
                <label for="loaned_to">{$t.form.loanedTo}</label>
                <AutoExpandTextarea id="loaned_to" bind:value={formData.loaned_to} />
            </div>
            <div class="input-grid">
                <div class="input-row" class:modified={isModified['loan_date']} class:error={errors['loan_date']}>
                    <label for="loan_date">{$t.form.loanDate}</label>
                    <input type="date" id="loan_date" bind:value={formData.loan_date} />
                    {#if errors['loan_date']}<span class="error-text">{errors['loan_date']}</span>{/if}
                </div>
                <div class="input-row" class:modified={isModified['expected_return_date']}>
                    <label for="expected_return_date">{$t.form.expectedReturnDate}</label>
                    <input type="date" id="expected_return_date" bind:value={formData.expected_return_date} />
                </div>
            </div>
        </CollapsibleFieldset>
    </div>
</form>

<style>
    .book-form {
        display: flex;
        flex-direction: column;
        height: 100%;
        background-color: transparent;
    }

    .form-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding-bottom: 16px;
        border-bottom: 1px solid var(--border-color);
        margin-bottom: 16px;
    }

    .form-header h3 {
        margin: 0;
        font-size: 16px;
        color: var(--text-main);
    }

    .header-actions {
        display: flex;
        gap: 8px;
    }

    button {
        padding: 6px 12px;
        font-size: 13px;
        cursor: pointer;
        border-radius: 4px;
        border: 1px solid var(--button-border);
    }

    .btn-cancel {
        background-color: var(--button-bg);
        color: var(--text-main);
    }

    .btn-submit {
        background-color: var(--primary-color);
        color: #ffffff;
        border-color: var(--primary-color);
        font-weight: 500;
    }

    .form-scroll-area {
        flex: 1;
        overflow-y: auto;
        overflow-x: hidden;
        padding-right: 8px;
        display: flex;
        flex-direction: column;
        gap: 32px;
    }

    .info-banner {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        background-color: var(--secondary-color);
        border: 1px solid var(--border-color);
        padding: 12px;
        border-radius: 6px;
        margin-bottom: -16px;
    }

    .info-banner p {
        margin: 0;
        font-size: 12px;
        color: var(--primary-hover);
        line-height: 1.4;
        margin-top: 1px;
    }

    .input-row {
        display: block;
        position: relative;
        border-left: 2px solid transparent;
        padding-left: 6px;
        margin-left: -8px;
        transition: border-color 0.2s;
    }

    .input-row.modified {
        border-left-color: var(--primary-color);
    }

    .input-grid {
        display: flex;
        gap: 12px;
    }
    .input-grid > * {
        flex: 1;
        min-width: 0;
    }

    .checkbox-row {
        display: flex;
        flex-direction: row;
        align-items: center;
        gap: 8px;
    }

    .checkbox-row input[type="checkbox"] {
        width: 16px;
        height: 16px;
        margin: 0;
        cursor: pointer;
    }

    .checkbox-row input[type="checkbox"]:focus-visible {
        outline: 2px solid var(--primary-color);
        outline-offset: 2px;
        border-radius: 2px;
    }

    .checkbox-row label {
        margin-bottom: 0;
        display: inline-block;
    }

    label {
        display: block;
        margin-bottom: 4px;
        font-size: 13px;
        font-weight: 500;
        color: var(--text-main);
    }

    input:not([type="checkbox"]) {
        width: 100%;
        padding: 8px;
        border: 1px solid var(--input-border);
        border-radius: 4px;
        font-family: inherit;
        font-size: 13px;
        box-sizing: border-box;
        background-color: var(--panel-bg);
        color: var(--text-main);
        outline: 2px solid transparent;
        outline-offset: 0px;
        transition: border-color 0.2s, outline-color 0.2s;
    }

    input:not([type="checkbox"]):focus {
        outline: 2px solid var(--focus-ring);
        outline-offset: 0px;
        border-color: var(--input-focus);
    }

    .input-row.error :global(input),
    .input-row.error :global(textarea) {
        border-color: #ef4444 !important;
    }

    .error-text {
        color: #ef4444;
        font-size: 12px;
        margin-top: 4px;
        display: block;
        animation: fadeIn 0.2s ease-out;
    }

    @media (max-width: 768px) {
        .form-header {
            flex-shrink: 0;
            gap: 12px;
        }

        .form-header button {
            min-height: 38px;
            padding: 8px 14px;
            font-size: 14px;
        }

        .form-scroll-area {
            padding-bottom: max(24px, env(safe-area-inset-bottom));
            -webkit-overflow-scrolling: touch;
        }

        .input-grid {
            flex-direction: column !important;
        }
    }
</style>


