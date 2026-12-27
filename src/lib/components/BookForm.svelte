<script lang="ts">
    import { onMount, onDestroy } from 'svelte';
    import type { CreateBookPayload, Book } from '#lib/types/book';
    import { t, locale } from '#lib/i18n';
    import CollapsibleFieldset from './CollapsibleFieldset.svelte';
    import { apiClient } from '#lib/api/client';
    import { bookStore } from '#lib/stores/book';
    import { metadataProviders, autofillGroups, autofillReviewAlways, formSectionStates } from '#lib/stores/preferences';
    import AutoExpandTextarea from './AutoExpandTextarea.svelte';
    import ChipInput from './ChipInput.svelte';
    import BookCover from './BookCover.svelte';
    import DropdownSelect from './DropdownSelect.svelte';
    import BarcodeScannerModal from './BarcodeScannerModal.svelte';
    import CameraCaptureModal from './CameraCaptureModal.svelte';
    import AutofillCollisionModal from './AutofillCollisionModal.svelte';
    import {
        areFieldValuesEquivalent,
        filterProposedMetadataByGroups,
        normalizeMetadataForForm,
        type AutofillFieldGroup
    } from '#lib/utils/metadataNormalizer';
    import {
        Search,
        DownloadCloud,
        UploadCloud,
        Camera,
        AlertTriangle,
        X,
        ChevronLeft,
        ChevronRight,
        Trash2,
        ZoomIn
    } from 'lucide-svelte';

    export let initialData: Book | null = null;
    export let onCancel: () => void;
    export let onSubmit: (payload: CreateBookPayload, imageFile?: File, scanNext?: boolean) => void;
    export let autoOpenScanner: boolean = false;
    export let isDirty: boolean = false;
    export let isSaving: boolean = false;

    let isLookingUp = false;
    let fetchId = '';
    let fetchError = '';
    let fetchSuccess = '';
    let coverCandidates: string[] = [];
    let hoveredCoverUrl: string | null = null;
    let showCoverLightbox = false;
    let lightboxIndex = 0;
    let lightboxImageLoaded = false;
    let lightboxImageError = false;
    let localObjectUrl: string | null = null;
    let showBarcodeScanner = false;
    let showCameraCapture = false;
    let showCollisionModal = false;
    let collisionModalMode: 'conflicts' | 'review' = 'conflicts';
    let currentConflicts: any[] = [];
    let autoFilledFields = new Set<string>();

    onMount(() => {
        if (autoOpenScanner && !initialData) {
            showBarcodeScanner = true;
        }
    });

    onDestroy(() => {
        if (localObjectUrl) {
            URL.revokeObjectURL(localObjectUrl);
            localObjectUrl = null;
        }
    });

    function normalizeIsbn(val?: string | null): string {
        return (val || '').replace(/[-\s]/g, '').toUpperCase();
    }

    function resolveCoverUrl(path: string | null | undefined): string {
        if (!path) return '';
        if (path.startsWith('http') || path.startsWith('blob:') || path.startsWith('data:')) {
            return path;
        }
        const cleanPath = path.startsWith('/') ? path : `/${path}`;
        let baseUrl = import.meta.env.VITE_API_URL || '';
        if (baseUrl.endsWith('/api')) {
            baseUrl = baseUrl.slice(0, -4);
        } else if (baseUrl.endsWith('/api/')) {
            baseUrl = baseUrl.slice(0, -5);
        }
        return `${baseUrl}${cleanPath}`;
    }

    function revokeLocalObjectUrl() {
        if (localObjectUrl) {
            URL.revokeObjectURL(localObjectUrl);
            localObjectUrl = null;
        }
    }

    function setLocalObjectPreview(file: File) {
        revokeLocalObjectUrl();
        localObjectUrl = URL.createObjectURL(file);
        selectedImageFile = file;
        imagePreviewUrl = localObjectUrl;
        formData.cover_url = '';
        removeHighlight('cover_url');
    }

    function selectCoverCandidate(url: string) {
        revokeLocalObjectUrl();
        formData.cover_url = url;
        imagePreviewUrl = url;
        selectedImageFile = undefined;
        if (fileInputRef) fileInputRef.value = '';
        removeHighlight('cover_url');
    }

    function removeCover() {
        revokeLocalObjectUrl();
        formData.cover_url = '';
        imagePreviewUrl = '';
        selectedImageFile = undefined;
        hoveredCoverUrl = null;
        showCoverLightbox = false;
        if (fileInputRef) fileInputRef.value = '';
        removeHighlight('cover_url');
    }

    function openCoverLightbox(targetUrl?: string) {
        if (lightboxCovers.length === 0) return;
        const desired = targetUrl || activePreviewUrl || imagePreviewUrl;
        const idx = desired ? lightboxCovers.indexOf(desired) : 0;
        lightboxIndex = idx >= 0 ? idx : 0;
        showCoverLightbox = true;
    }

    function stepLightbox(delta: number) {
        if (lightboxCovers.length <= 1) return;
        lightboxIndex = (lightboxIndex + delta + lightboxCovers.length) % lightboxCovers.length;
    }

    function handleCoverLightboxKeydown(e: KeyboardEvent) {
        if (!showCoverLightbox) return;
        if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            showCoverLightbox = false;
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            e.stopPropagation();
            stepLightbox(-1);
        } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            e.stopPropagation();
            stepLightbox(1);
        }
    }

    function buildDirtySnapshot(data: Partial<CreateBookPayload>): string {
        const normalized: Record<string, unknown> = {};
        for (const key of Object.keys(data).sort()) {
            const val = data[key as keyof CreateBookPayload];
            if (Array.isArray(val)) {
                normalized[key] = val.map((item) => String(item));
            } else if (typeof val === 'boolean') {
                normalized[key] = val;
            } else if (val === null || val === undefined || val === '') {
                normalized[key] = '';
            } else {
                normalized[key] = String(val);
            }
        }
        return JSON.stringify(normalized);
    }

    let formData: Partial<CreateBookPayload> = getInitialFormData(initialData);
    let initialSnapshot: string = buildDirtySnapshot(formData);
    let selectedImageFile: File | undefined = undefined;
    let imagePreviewUrl: string = formData.cover_url || '';
    let fileInputRef: HTMLInputElement;

    $: activePreviewUrl = hoveredCoverUrl || imagePreviewUrl;
    $: hasCover = Boolean(imagePreviewUrl || formData.cover_url || selectedImageFile);
    $: lightboxCovers = (() => {
        const list: string[] = [];
        const add = (u?: string | null) => {
            if (u && !list.includes(u)) list.push(u);
        };
        add(imagePreviewUrl);
        for (const c of coverCandidates) add(c);
        return list;
    })();
    $: if (lightboxIndex >= lightboxCovers.length) lightboxIndex = 0;
    $: lightboxCurrentUrl = lightboxCovers[lightboxIndex] || '';
    $: if (lightboxCurrentUrl !== undefined) {
        lightboxImageLoaded = false;
        lightboxImageError = false;
    }
    $: isLightboxCurrentSelected = Boolean(lightboxCurrentUrl) && lightboxCurrentUrl === imagePreviewUrl;
    $: isDirty = Boolean(selectedImageFile) || buildDirtySnapshot(formData) !== initialSnapshot;

    function trackLightboxImage(node: HTMLImageElement) {
        const handleLoad = () => {
            lightboxImageLoaded = true;
            lightboxImageError = false;
        };
        const handleError = () => {
            lightboxImageError = true;
            lightboxImageLoaded = true;
        };
        if (node.complete) {
            if (node.naturalWidth === 0) {
                handleError();
            } else {
                handleLoad();
            }
        }
        node.addEventListener('load', handleLoad);
        node.addEventListener('error', handleError);
        return {
            destroy() {
                node.removeEventListener('load', handleLoad);
                node.removeEventListener('error', handleError);
            }
        };
    }

    let errors: Record<string, string> = {};

    function validateForm(): boolean {
        errors = {};
        if (!formData.title?.trim()) {
            errors.title = $t.form.validationRequiredTitle;
        }
        if (!formData.authors || formData.authors.length === 0) {
            errors.authors = $t.form.validationRequiredAuthor;
        }

        const positiveFields = [
            'page_count',
            'volume_in_collection',
            'volume_in_series',
            'location_position',
            'edition_number',
            'printing_number',
            'weight',
            'dimension_length',
            'dimension_width',
            'dimension_depth',
            'purchase_price'
        ];
        positiveFields.forEach(field => {
            const val = formData[field as keyof CreateBookPayload];
            if (val !== undefined && val !== null && val !== '' && Number(val) < 0) {
                errors[field] = $t.form.validationPositiveNumber;
            }
        });

        if (formData.rating !== undefined && formData.rating !== null && (formData.rating < 0 || formData.rating > 10)) {
            errors.rating = $t.form.validationRating;
        }

        if (formData.isbn_13 && formData.isbn_13.replace(/[\s-]/g, '').length !== 13) {
            errors.isbn_13 = $t.form.validationIsbn;
        }
        if (formData.isbn_10 && formData.isbn_10.replace(/[\s-]/g, '').length !== 10) {
            errors.isbn_10 = $t.form.validationIsbn;
        }

        const currentYear = new Date().getFullYear();
        const yearFields = ['publish_date', 'original_publish_date'];
        yearFields.forEach(field => {
            const rawVal = formData[field as keyof CreateBookPayload];
            if (rawVal !== undefined && rawVal !== null && String(rawVal).trim() !== '') {
                const yearNum = Number(String(rawVal).slice(0, 4));
                if (!Number.isNaN(yearNum) && yearNum > currentYear) {
                    errors[field] = $t.form.validationPastDate;
                }
            }
        });

        const dateFields = ['purchase_date', 'date_started', 'date_finished', 'loan_date'];
        const today = new Date().toISOString().split('T')[0];
        dateFields.forEach(field => {
            const dateVal = formData[field as keyof CreateBookPayload];
            if (dateVal && typeof dateVal === 'string' && dateVal > today) {
                errors[field] = $t.form.validationPastDate;
            }
        });

        const errorFields = Object.keys(errors);
        if (errorFields.length > 0) {
            const sectionMapping: Record<string, string> = {
                isbn_13: 'identifiers',
                isbn_10: 'identifiers',
                title: 'core_metadata',
                authors: 'core_metadata',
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

    function getInitialFormData(data: Book | null): Partial<CreateBookPayload> {
        if (data) {
            let pd = data.publish_date || '';
            let opd = data.original_publish_date || '';
            if (pd.endsWith('-01-01')) pd = pd.substring(0, 4);
            if (opd.endsWith('-01-01')) opd = opd.substring(0, 4);
            return {
                ...data,
                publish_date: pd,
                original_publish_date: opd,
                authors: data.authors || [],
                translators: data.translators || [],
                illustrators: data.illustrators || [],
                subjects: data.subjects || [],
                genres: data.genres || []
            };
        }
        return {
            title: '', subtitle: '', original_title: '',
            authors: [], translators: [], illustrators: [],
            publisher: '', publish_date: '', original_publish_date: '',
            isbn_13: '', isbn_10: '', open_library_id: '', oclc_number: '',
            edition: '', edition_number: undefined, printing_number: undefined, original_edition: '', is_first_edition: false,
            collection_name: '', volume_in_collection: undefined, series_name: '', volume_in_series: undefined,
            book_format: '', page_count: undefined, dimension_length: undefined, dimension_width: undefined, dimension_depth: undefined, weight: undefined,
            language: '', original_language: '',
            subjects: [], genres: [], target_audience: '', description: '', table_of_contents: '',
            cover_url: '',
            purchase_date: '', purchase_price: undefined, store_or_vendor: '', acquisition_type: '',
            location_property: '', location_room: '', location_bookcase: '', location_shelf: '', location_position: undefined,
            condition_state: '', public_notes: '', personal_notes: '',
            read_status: 'unread', rating: undefined, date_started: '', date_finished: '', reading_notes: '',
            is_loaned: false, loaned_to: '', loan_date: '', expected_return_date: ''
        };
    }

    function addHighlight(field: string) {
        autoFilledFields.add(field);
        autoFilledFields = autoFilledFields; // trigger reactivity
    }

    function removeHighlight(field: string) {
        if (autoFilledFields.has(field)) {
            autoFilledFields.delete(field);
            autoFilledFields = autoFilledFields;
        }
    }

    function clearHighlightOnInteraction(node: HTMLElement) {
        const handleInteraction = (e: Event) => {
            const el = e.target as HTMLElement;
            if (el && el.id) removeHighlight(el.id);
        };
        node.addEventListener('focusin', handleInteraction);
        node.addEventListener('click', handleInteraction);
        return {
            destroy() {
                node.removeEventListener('focusin', handleInteraction);
                node.removeEventListener('click', handleInteraction);
            }
        };
    }

    async function handleAutoFill() {
        if (!fetchId) return;

        isLookingUp = true;
        fetchError = '';
        fetchSuccess = '';
        hoveredCoverUrl = null;
        try {
            const queryParam = fetchId.trim();

            const metadata = await apiClient.lookupMetadata(queryParam, {
                sources: $metadataProviders,
                lang: $locale
            });

            if (!metadata.title && !metadata.authors) {
                fetchError = $t.form.fetchErrorEmpty;
                return;
            }

            const enabledGroups = $autofillGroups as AutofillFieldGroup[];
            coverCandidates = !enabledGroups.includes('core')
                ? []
                : metadata.cover_candidates && metadata.cover_candidates.length > 0
                    ? metadata.cover_candidates
                    : metadata.cover_url
                        ? [metadata.cover_url]
                        : [];

            // Map standard field labels for collision dialog
            const labels: Record<string, string> = {
                title: $t.form.title,
                subtitle: $t.form.subtitle,
                original_title: $t.form.originalTitle,
                page_count: $t.form.pageCount,
                book_format: $t.form.bookFormat,
                weight: $t.form.weight,
                dimension_length: $t.form.length,
                dimension_width: $t.form.width,
                dimension_depth: $t.form.depth,
                publish_date: $t.form.pubDate,
                cover_url: $t.form.coverImage,
                authors: $t.form.authors,
                translators: $t.form.translators,
                publisher: $t.form.publisher,
                subjects: $t.form.subjects,
                language: $t.form.language,
                original_language: $t.form.origLanguage,
                description: $t.form.description,
                series_name: $t.form.seriesName,
                open_library_id: $t.form.openLibraryId,
                oclc_number: $t.form.oclcNumber,
                isbn_10: $t.form.isbn10,
                isbn_13: $t.form.isbn13
            };

            const rawProposed = normalizeMetadataForForm(metadata, $locale, queryParam);
            const proposed = filterProposedMetadataByGroups(rawProposed, enabledGroups);

            if ($autofillReviewAlways) {
                const reviewItems: any[] = [];
                for (const [field, val] of Object.entries(proposed)) {
                    const currentVal = formData[field as keyof typeof formData];
                    const isEmpty = Array.isArray(currentVal) ? currentVal.length === 0 : !currentVal;
                    if (isEmpty || !areFieldValuesEquivalent(field, currentVal, val)) {
                        reviewItems.push({
                            field,
                            label: labels[field] || field,
                            current: currentVal,
                            fetched: val,
                            apply: isEmpty
                        });
                    }
                }

                if (reviewItems.length > 0) {
                    currentConflicts = reviewItems;
                    collisionModalMode = 'review';
                    showCollisionModal = true;
                } else {
                    fetchSuccess = $t.form.fetchSuccess;
                }
                return;
            }

            const conflicts: any[] = [];
            let clearedAnyError = false;

            // Process proposed fields
            for (const [field, val] of Object.entries(proposed)) {
                const currentVal = formData[field as keyof typeof formData];
                const isEmpty = Array.isArray(currentVal) ? currentVal.length === 0 : !currentVal;
                const isDifferent = !isEmpty && !areFieldValuesEquivalent(field, currentVal, val);

                if (isEmpty) {
                    // Auto apply if empty
                    (formData as any)[field] = val;
                    if (field === 'cover_url' && typeof val === 'string') {
                        imagePreviewUrl = val;
                        selectedImageFile = undefined;
                    }
                    if (errors[field]) {
                        delete errors[field];
                        clearedAnyError = true;
                    }
                    addHighlight(field);
                } else if (isDifferent) {
                    // It's a conflict
                    conflicts.push({
                        field,
                        label: labels[field] || field,
                        current: currentVal,
                        fetched: val,
                        apply: false
                    });
                }
            }

            if (clearedAnyError) {
                errors = { ...errors };
            }

            if (conflicts.length > 0) {
                currentConflicts = conflicts;
                collisionModalMode = 'conflicts';
                showCollisionModal = true;
            } else {
                fetchSuccess = $t.form.fetchSuccess;
            }

        } catch (error) {
            console.error(error);
            fetchError = $t.form.fetchErrorNetwork;
        } finally {
            isLookingUp = false;
        }
    }

    function handleApplyConflicts(event: CustomEvent<any[]>) {
        const updates = event.detail;
        let clearedAnyError = false;
        for (const update of updates) {
            (formData as any)[update.field] = update.value;
            if (update.field === 'cover_url' && typeof update.value === 'string') {
                imagePreviewUrl = update.value;
                selectedImageFile = undefined;
            }
            if (errors[update.field]) {
                delete errors[update.field];
                clearedAnyError = true;
            }
            addHighlight(update.field);
        }
        if (clearedAnyError) {
            errors = { ...errors };
        }
        fetchSuccess = $t.form.fetchSuccess;
    }

    function handleBarcodeScanned(event: CustomEvent<string>) {
        fetchId = event.detail;
        showBarcodeScanner = false;
        handleAutoFill();
    }

    function handleFileSelection(event: Event) {
        const target = event.target as HTMLInputElement;
        if (target.files && target.files.length > 0) {
            setLocalObjectPreview(target.files[0]);
        }
    }

    function handleCameraCapture(event: CustomEvent<File>) {
        setLocalObjectPreview(event.detail);
    }

    function triggerFileInput() {
        fileInputRef.click();
    }

    export function submitForm(scanNext: boolean = false): boolean {
        if (validateForm()) {
            const imageFile = selectedImageFile;
            selectedImageFile = undefined;
            initialSnapshot = buildDirtySnapshot(formData);
            isDirty = false;
            onSubmit(formData as CreateBookPayload, imageFile, scanNext);
            return true;
        }
        const firstError = document.querySelector('.input-row.error');
        if (firstError) {
            firstError.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        return false;
    }

    function handleSubmit(scanNext: boolean = false) {
        submitForm(scanNext);
    }

    function handleInput(event: Event) {
        const target = event.target as HTMLElement;
        const id = target.id;
        if (id && errors[id]) {
            delete errors[id];
            errors = { ...errors };
        }
    }

    // Reactive watcher for special custom components that might not bubble Native events nicely:
    $: if (formData.title?.trim() && errors.title) {
        delete errors.title;
        errors = { ...errors };
    }

    $: if (formData.authors && formData.authors.length > 0 && errors.authors) {
        delete errors.authors;
        errors = { ...errors };
    }

    $: duplicateBook = (() => {
        const i13 = normalizeIsbn(formData.isbn_13);
        const i10 = normalizeIsbn(formData.isbn_10);
        if (!i13 && !i10) return null;
        return (
            $bookStore.find((book) => {
                if (initialData && book.id === initialData.id) return false;
                const b13 = normalizeIsbn(book.isbn_13);
                const b10 = normalizeIsbn(book.isbn_10);
                return (Boolean(i13) && b13 === i13) || (Boolean(i10) && b10 === i10);
            }) || null
        );
    })();
</script>

<svelte:window on:keydown|capture={handleCoverLightboxKeydown} />

<BarcodeScannerModal bind:isOpen={showBarcodeScanner} on:scan={handleBarcodeScanned} />
<CameraCaptureModal bind:isOpen={showCameraCapture} on:capture={handleCameraCapture} />
<AutofillCollisionModal bind:isOpen={showCollisionModal} mode={collisionModalMode} conflicts={currentConflicts} on:apply={handleApplyConflicts} />

{#if showCoverLightbox && lightboxCurrentUrl}
    <div class="cover-lightbox-backdrop" role="presentation" on:click|self={() => (showCoverLightbox = false)}>
        <div class="cover-lightbox-content" role="dialog" aria-modal="true" aria-label={$t.form.previewCover}>
            <button
                type="button"
                class="cover-lightbox-close"
                on:click={() => (showCoverLightbox = false)}
                aria-label={$t.common.close}
            >
                <X size={20} />
            </button>
            <div class="cover-lightbox-stage">
                {#if lightboxCovers.length > 1}
                    <button
                        type="button"
                        class="cover-lightbox-nav"
                        on:click={() => stepLightbox(-1)}
                        aria-label={$t.form.previousCover}
                    >
                        <ChevronLeft size={24} />
                    </button>
                {/if}
                <div class="cover-lightbox-frame">
                    {#if !lightboxImageError}
                        {#key lightboxCurrentUrl}
                            <img
                                use:trackLightboxImage
                                class="cover-lightbox-img"
                                class:loaded={lightboxImageLoaded}
                                src={resolveCoverUrl(lightboxCurrentUrl)}
                                alt={$t.form.coverPreviewAlt}
                            />
                        {/key}
                        {#if !lightboxImageLoaded}
                            <div class="cover-lightbox-loading" aria-hidden="true"></div>
                        {/if}
                    {:else}
                        <div class="cover-lightbox-error">{$t.grid.noCover}</div>
                    {/if}
                </div>
                {#if lightboxCovers.length > 1}
                    <button
                        type="button"
                        class="cover-lightbox-nav"
                        on:click={() => stepLightbox(1)}
                        aria-label={$t.form.nextCover}
                    >
                        <ChevronRight size={24} />
                    </button>
                {/if}
            </div>
            {#if lightboxCovers.length > 1}
                <div class="cover-lightbox-footer">
                    <span class="cover-lightbox-counter">{lightboxIndex + 1} / {lightboxCovers.length}</span>
                    {#if !isLightboxCurrentSelected}
                        <button
                            type="button"
                            class="cover-lightbox-select"
                            on:click={() => {
                                selectCoverCandidate(lightboxCurrentUrl);
                                showCoverLightbox = false;
                            }}
                        >
                            {$t.form.useThisCover}
                        </button>
                    {:else}
                        <span class="cover-lightbox-selected-badge">{$t.form.selectedCover}</span>
                    {/if}
                </div>
            {/if}
        </div>
    </div>
{/if}

<form class="book-form" autocomplete="off" novalidate on:submit|preventDefault={() => {
    const active = document.activeElement as HTMLElement | null;
    if (active?.id === 'smart_fetch_input' || active?.classList.contains('chip-input')) return;
    handleSubmit(false);
}} on:input={handleInput} use:clearHighlightOnInteraction>
    <div class="form-header">
        <h3>{initialData ? $t.form.editBook : $t.form.addNewBook}</h3>
        <div class="header-actions">
            <button type="button" class="btn-cancel" on:click={onCancel}>{$t.common.cancel}</button>
            {#if !initialData}
                <button type="button" class="btn-save-scan" on:click={() => handleSubmit(true)} disabled={isSaving}>
                    <Camera size={14} /> {isSaving ? $t.form.saving : $t.form.saveAndScanNext}
                </button>
            {/if}
            <button type="submit" class="btn-submit" disabled={isSaving}>{isSaving ? $t.form.saving : $t.common.save}</button>
        </div>
    </div>

    <div class="form-scroll-area">
        <div class="autofill-banner">
            <div class="autofill-header">
                <Search size={18} />
                <h4>{$t.form.autofillBannerTitle}</h4>
            </div>
            <p class="autofill-desc">{$t.form.autofillBannerDesc}</p>
            <div class="smart-fetch-container">
                <input
                        type="text"
                        id="smart_fetch_input"
                        bind:value={fetchId}
                        placeholder={$t.form.fetchPlaceholder}
                        class="fetch-input"
                        autocomplete="off"
                        spellcheck="false"
                        on:keydown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                e.stopPropagation();
                                handleAutoFill();
                            }
                        }}
                        on:keypress={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                e.stopPropagation();
                            }
                        }}
                />
                <div class="smart-fetch-actions">
                    <button type="button" class="btn-scan" on:click={() => showBarcodeScanner = true} title={$t.form.scanBarcode}>
                        <Camera size={18} /> {$t.form.scanBarcode}
                    </button>
                    <button type="button" class="btn-autofill" on:click={handleAutoFill} disabled={isLookingUp || !fetchId}>
                        <DownloadCloud size={14} />
                        {isLookingUp ? $t.form.autofillLoading : $t.form.autofill}
                    </button>
                </div>
            </div>
            {#if fetchError}
                <div class="fetch-error-message">{fetchError}</div>
            {:else if fetchSuccess}
                <div class="fetch-success-message">{fetchSuccess}</div>
            {/if}
            {#if duplicateBook}
                <div class="duplicate-isbn-warning" role="status">
                    <AlertTriangle size={14} />
                    <span>{$t.form.duplicateIsbnWarning(duplicateBook.title)}</span>
                </div>
            {/if}
        </div>

        <CollapsibleFieldset id="identifiers" sectionTitle={$t.form.identifiers}>
            <div class="input-row" class:error={!!errors.isbn_13} class:highlight-autofill={autoFilledFields.has('isbn_13')}>
                <label for="isbn_13">{$t.form.isbn13}</label>
                <input type="text" id="isbn_13" bind:value={formData.isbn_13} autocomplete="off" spellcheck="false" />
                {#if errors.isbn_13}<span class="error-text">{errors.isbn_13}</span>{/if}
            </div>
            <div class="input-row" class:error={!!errors.isbn_10} class:highlight-autofill={autoFilledFields.has('isbn_10')}>
                <label for="isbn_10">{$t.form.isbn10}</label>
                <input type="text" id="isbn_10" bind:value={formData.isbn_10} autocomplete="off" spellcheck="false" />
                {#if errors.isbn_10}<span class="error-text">{errors.isbn_10}</span>{/if}
            </div>
            <div class="input-row" class:highlight-autofill={autoFilledFields.has('open_library_id')}>
                <label for="open_library_id">{$t.form.openLibraryId}</label>
                <input type="text" id="open_library_id" bind:value={formData.open_library_id} autocomplete="off" spellcheck="false" />
            </div>
            <div class="input-row" class:highlight-autofill={autoFilledFields.has('oclc_number')}>
                <label for="oclc_number">{$t.form.oclcNumber}</label>
                <input type="text" id="oclc_number" bind:value={formData.oclc_number} autocomplete="off" spellcheck="false" />
            </div>
        </CollapsibleFieldset>

        <CollapsibleFieldset id="cover_image" sectionTitle={$t.form.coverImage}>
            <div class="cover-upload-container">
                {#if activePreviewUrl}
                    <button
                        type="button"
                        class="cover-preview has-image interactive"
                        on:click={() => openCoverLightbox(activePreviewUrl)}
                        aria-label={$t.form.previewCover}
                        title={$t.form.previewCover}
                    >
                        <BookCover src={activePreviewUrl} alt={$t.form.coverPreviewAlt} />
                    </button>
                {:else}
                    <div class="cover-preview">
                        <BookCover src={activePreviewUrl} alt={$t.form.coverPreviewAlt} />
                    </div>
                {/if}
                <div class="cover-actions">
                    <input
                            type="file"
                            id="cover_image_file"
                            accept="image/*"
                            capture="environment"
                            bind:this={fileInputRef}
                            on:change={handleFileSelection}
                            style="display: none;"
                    />
                    <div class="cover-buttons-row">
                        <button type="button" class="btn-secondary" on:click={triggerFileInput}>
                            <UploadCloud size={16} /> {$t.form.selectFileOrCamera}
                        </button>
                        <button type="button" class="btn-secondary" on:click={() => showCameraCapture = true}>
                            <Camera size={16} /> {$t.form.takePhoto}
                        </button>
                        {#if hasCover}
                            <button type="button" class="btn-remove-cover" on:click={removeCover}>
                                <Trash2 size={16} /> {$t.form.removeCover}
                            </button>
                        {/if}
                    </div>
                    <div class="input-row" style="width: 100%;" class:highlight-autofill={autoFilledFields.has('cover_url')}>
                        <label for="cover_url_manual">{$t.form.externalUrl}</label>
                        <input type="url" id="cover_url_manual" autocomplete="off" spellcheck="false" bind:value={formData.cover_url} on:input={() => { revokeLocalObjectUrl(); imagePreviewUrl = formData.cover_url || ''; selectedImageFile = undefined; if (fileInputRef) fileInputRef.value = ''; }} />
                    </div>
                </div>
            </div>
            {#if coverCandidates.length > 1}
                <div class="cover-candidates-section">
                    <div class="cover-candidates-header">
                        <span class="cover-candidates-label">{$t.form.coverCandidatesLabel}</span>
                        <button type="button" class="btn-open-gallery" on:click={() => openCoverLightbox()}>
                            <ZoomIn size={14} /> {$t.form.previewCover}
                        </button>
                    </div>
                    <div class="cover-candidates-strip">
                        {#each coverCandidates as candidate, idx}
                            <div class="cover-candidate-item">
                                <button
                                    type="button"
                                    class="cover-candidate-btn"
                                    class:selected={formData.cover_url === candidate && !selectedImageFile}
                                    on:click={() => selectCoverCandidate(candidate)}
                                    on:mouseenter={() => (hoveredCoverUrl = candidate)}
                                    on:mouseleave={() => (hoveredCoverUrl = null)}
                                    on:focus={() => (hoveredCoverUrl = candidate)}
                                    on:blur={() => (hoveredCoverUrl = null)}
                                    aria-label={$t.form.coverCandidateAlt(idx + 1)}
                                >
                                    <img src={candidate} alt={$t.form.coverCandidateAlt(idx + 1)} loading="lazy" />
                                </button>
                                <button
                                    type="button"
                                    class="cover-candidate-zoom"
                                    on:click|stopPropagation={() => openCoverLightbox(candidate)}
                                    aria-label={$t.form.zoomCover}
                                    title={$t.form.zoomCover}
                                >
                                    <ZoomIn size={13} />
                                </button>
                            </div>
                        {/each}
                    </div>
                </div>
            {/if}
        </CollapsibleFieldset>

        <CollapsibleFieldset id="core_metadata" sectionTitle={$t.form.coreMetadata}>
            <div class="input-row" class:error={!!errors.title} class:highlight-autofill={autoFilledFields.has('title')}>
                <label for="title">{$t.form.title} <span class="required">*</span></label>
                <AutoExpandTextarea id="title" bind:value={formData.title} required={true} />
                {#if errors.title}<span class="error-text">{errors.title}</span>{/if}
            </div>
            <div class="input-row" class:highlight-autofill={autoFilledFields.has('subtitle')}>
                <label for="subtitle">{$t.form.subtitle}</label>
                <AutoExpandTextarea id="subtitle" bind:value={formData.subtitle} />
            </div>
            <div class="input-row" class:highlight-autofill={autoFilledFields.has('original_title')}>
                <label for="original_title">{$t.form.originalTitle}</label>
                <AutoExpandTextarea id="original_title" bind:value={formData.original_title} />
            </div>
            <div class="input-row" class:error={!!errors.authors} class:highlight-autofill={autoFilledFields.has('authors')}>
                <label for="authors">{$t.form.authors} <span class="required">*</span></label>
                <ChipInput id="authors" bind:values={formData.authors} placeholder="..." autocompleteField="authors" />
                {#if errors.authors}<span class="error-text">{errors.authors}</span>{/if}
            </div>
            <div class="input-row" class:highlight-autofill={autoFilledFields.has('translators')}>
                <label for="translators">{$t.form.translators}</label>
                <ChipInput id="translators" bind:values={formData.translators} placeholder="..." autocompleteField="translators" />
            </div>
            <div class="input-row">
                <label for="illustrators">{$t.form.illustrators}</label>
                <ChipInput id="illustrators" bind:values={formData.illustrators} placeholder="..." autocompleteField="illustrators" />
            </div>
        </CollapsibleFieldset>

        <CollapsibleFieldset id="pub_details" sectionTitle={$t.form.pubDetails}>
            <div class="input-row" class:highlight-autofill={autoFilledFields.has('publisher')}>
                <label for="publisher">{$t.form.publisher}</label>
                <AutoExpandTextarea id="publisher" bind:value={formData.publisher} autocompleteField="publisher" />
            </div>
            <div class="input-grid">
                <div class="input-row" class:error={!!errors.publish_date} class:highlight-autofill={autoFilledFields.has('publish_date')}>
                    <label for="publish_date">{$t.form.pubDate}</label>
                    <input type="number" id="publish_date" bind:value={formData.publish_date} min="1000" max="2100" />
                    {#if errors.publish_date}<span class="error-text">{errors.publish_date}</span>{/if}
                </div>
                <div class="input-row" class:error={!!errors.original_publish_date}>
                    <label for="original_publish_date">{$t.form.origPubDate}</label>
                    <input type="number" id="original_publish_date" bind:value={formData.original_publish_date} min="1000" max="2100" />
                    {#if errors.original_publish_date}<span class="error-text">{errors.original_publish_date}</span>{/if}
                </div>
            </div>
            <div class="input-row" class:error={!!errors.edition}>
                <label for="edition">{$t.form.edition}</label>
                <input type="text" id="edition" bind:value={formData.edition} />
                {#if errors.edition}<span class="error-text">{errors.edition}</span>{/if}
            </div>
            <div class="input-grid">
                <div class="input-row" class:error={!!errors.edition_number}>
                    <label for="edition_number">{$t.form.editionNumber}</label>
                    <input type="number" id="edition_number" bind:value={formData.edition_number} min="1" />
                    {#if errors.edition_number}<span class="error-text">{errors.edition_number}</span>{/if}
                </div>
                <div class="input-row" class:error={!!errors.printing_number}>
                    <label for="printing_number">{$t.form.printingNumber}</label>
                    <input type="number" id="printing_number" bind:value={formData.printing_number} min="1" step="1" />
                    {#if errors.printing_number}<span class="error-text">{errors.printing_number}</span>{/if}
                </div>
            </div>
            <div class="input-row">
                <label for="original_edition">{$t.form.origEdition}</label>
                <AutoExpandTextarea id="original_edition" bind:value={formData.original_edition} />
            </div>
            <div class="input-row checkbox-row">
                <input type="checkbox" id="is_first_edition" bind:checked={formData.is_first_edition} />
                <label for="is_first_edition">{$t.form.isFirstEdition}</label>
            </div>
            <div class="input-row">
                <label for="collection_name">{$t.form.collectionName}</label>
                <AutoExpandTextarea id="collection_name" bind:value={formData.collection_name} autocompleteField="collection_name" />
            </div>
            <div class="input-row" class:error={!!errors.volume_in_collection}>
                <label for="volume_in_collection">{$t.form.volInCollection}</label>
                <input type="number" id="volume_in_collection" bind:value={formData.volume_in_collection} min="0" />
                {#if errors.volume_in_collection}<span class="error-text">{errors.volume_in_collection}</span>{/if}
            </div>
            <div class="input-row" class:highlight-autofill={autoFilledFields.has('series_name')}>
                <label for="series_name">{$t.form.seriesName}</label>
                <AutoExpandTextarea id="series_name" bind:value={formData.series_name} autocompleteField="series_name" />
            </div>
            <div class="input-row" class:error={!!errors.volume_in_series}>
                <label for="volume_in_series">{$t.form.volInSeries}</label>
                <input type="number" id="volume_in_series" bind:value={formData.volume_in_series} min="0" />
                {#if errors.volume_in_series}<span class="error-text">{errors.volume_in_series}</span>{/if}
            </div>
        </CollapsibleFieldset>

        <CollapsibleFieldset id="physical_props" sectionTitle={$t.form.physicalProps}>
            <div class="input-row" class:highlight-autofill={autoFilledFields.has('book_format')}>
                <label for="book_format">{$t.form.bookFormat}</label>
                <AutoExpandTextarea id="book_format" bind:value={formData.book_format} autocompleteField="book_format" />
            </div>
            <div class="input-row" class:error={!!errors.page_count} class:highlight-autofill={autoFilledFields.has('page_count')}>
                <label for="page_count">{$t.form.pageCount}</label>
                <input type="number" id="page_count" bind:value={formData.page_count} min="0" />
                {#if errors.page_count}<span class="error-text">{errors.page_count}</span>{/if}
            </div>
            <div class="input-row" class:error={!!(errors.dimension_length || errors.dimension_width || errors.dimension_depth)} class:highlight-autofill={autoFilledFields.has('dimension_length') || autoFilledFields.has('dimension_width') || autoFilledFields.has('dimension_depth')}>
                <label for="dimension_length">{$t.form.dimensions} (cm)</label>
                <div style="display: flex; gap: 8px;">
                    <input type="number" id="dimension_length" placeholder="{$t.form.length}" bind:value={formData.dimension_length} step="0.1" min="0" />
                    <input type="number" id="dimension_width" placeholder="{$t.form.width}" bind:value={formData.dimension_width} step="0.1" min="0" />
                    <input type="number" id="dimension_depth" placeholder="{$t.form.depth}" bind:value={formData.dimension_depth} step="0.1" min="0" />
                </div>
                {#if errors.dimension_length || errors.dimension_width || errors.dimension_depth}
                    <span class="error-text">{errors.dimension_length || errors.dimension_width || errors.dimension_depth}</span>
                {/if}
            </div>
            <div class="input-row" class:error={!!errors.weight} class:highlight-autofill={autoFilledFields.has('weight')}>
                <label for="weight">{$t.form.weight} (g)</label>
                <input type="number" id="weight" bind:value={formData.weight} step="0.1" min="0" />
                {#if errors.weight}<span class="error-text">{errors.weight}</span>{/if}
            </div>
            <div class="input-row" class:highlight-autofill={autoFilledFields.has('language')}>
                <label for="language">{$t.form.language}</label>
                <AutoExpandTextarea id="language" bind:value={formData.language} autocompleteField="language" />
            </div>
            <div class="input-row" class:highlight-autofill={autoFilledFields.has('original_language')}>
                <label for="original_language">{$t.form.origLanguage}</label>
                <AutoExpandTextarea id="original_language" bind:value={formData.original_language} autocompleteField="original_language" />
            </div>
        </CollapsibleFieldset>

        <CollapsibleFieldset id="classification" sectionTitle={$t.form.classification}>
            <div class="input-row" class:highlight-autofill={autoFilledFields.has('subjects')}>
                <label for="subjects">{$t.form.subjects}</label>
                <ChipInput id="subjects" bind:values={formData.subjects} placeholder="..." autocompleteField="subjects" />
            </div>
            <div class="input-row">
                <label for="genres">{$t.form.genres}</label>
                <ChipInput id="genres" bind:values={formData.genres} placeholder="..." autocompleteField="genres" />
            </div>
            <div class="input-row">
                <label for="target_audience">{$t.form.targetAudience}</label>
                <input type="text" id="target_audience" bind:value={formData.target_audience} />
            </div>
            <div class="input-row" class:highlight-autofill={autoFilledFields.has('description')}>
                <label for="description">{$t.form.description}</label>
                <AutoExpandTextarea id="description" bind:value={formData.description} />
            </div>
            <div class="input-row">
                <label for="table_of_contents">{$t.form.tableOfContents}</label>
                <AutoExpandTextarea id="table_of_contents" bind:value={formData.table_of_contents} />
            </div>
        </CollapsibleFieldset>

        <CollapsibleFieldset id="acquisition" sectionTitle={$t.form.acquisition}>
            <div class="input-grid">
                <div class="input-row" class:error={!!errors.purchase_date}>
                    <label for="purchase_date">{$t.form.purchaseDate}</label>
                    <input type="date" id="purchase_date" bind:value={formData.purchase_date} />
                    {#if errors.purchase_date}<span class="error-text">{errors.purchase_date}</span>{/if}
                </div>
                <div class="input-row" class:error={!!errors.purchase_price}>
                    <label for="purchase_price">{$t.form.purchasePrice}</label>
                    <input type="number" step="0.01" min="0" id="purchase_price" bind:value={formData.purchase_price} />
                    {#if errors.purchase_price}<span class="error-text">{errors.purchase_price}</span>{/if}
                </div>
            </div>
            <div class="input-row">
                <label for="store_or_vendor">{$t.form.storeOrVendor}</label>
                <AutoExpandTextarea id="store_or_vendor" bind:value={formData.store_or_vendor} autocompleteField="store_or_vendor" />
            </div>
            <div class="input-row">
                <label for="acquisition_type">{$t.form.acquisitionType}</label>
                <AutoExpandTextarea id="acquisition_type" bind:value={formData.acquisition_type} autocompleteField="acquisition_type" />
            </div>
        </CollapsibleFieldset>

        <CollapsibleFieldset id="location" sectionTitle={$t.form.physicalLoc}>
            <div class="input-row">
                <label for="location_property">{$t.form.locationProperty}</label>
                <AutoExpandTextarea id="location_property" bind:value={formData.location_property} autocompleteField="location_property" />
            </div>
            <div class="input-row">
                <label for="room">{$t.form.room}</label>
                <AutoExpandTextarea id="room" bind:value={formData.location_room} autocompleteField="location_room" />
            </div>
            <div class="input-row">
                <label for="bookcase">{$t.form.bookcase}</label>
                <AutoExpandTextarea id="bookcase" bind:value={formData.location_bookcase} autocompleteField="location_bookcase" />
            </div>
            <div class="input-row">
                <label for="location_shelf">{$t.form.shelf}</label>
                <AutoExpandTextarea id="location_shelf" bind:value={formData.location_shelf} autocompleteField="location_shelf" />
            </div>
            <div class="input-row" class:error={!!errors.location_position}>
                <label for="location_position">{$t.form.position}</label>
                <input type="number" id="location_position" bind:value={formData.location_position} />
                {#if errors.location_position}<span class="error-text">{errors.location_position}</span>{/if}
            </div>
        </CollapsibleFieldset>

        <CollapsibleFieldset id="condition" sectionTitle={$t.form.conditionNotes}>
            <div class="input-row">
                <label for="condition_state">{$t.form.conditionState}</label>
                <AutoExpandTextarea id="condition_state" bind:value={formData.condition_state} autocompleteField="condition_state" />
            </div>
            <div class="input-row">
                <label for="public_notes">{$t.form.publicNotes}</label>
                <AutoExpandTextarea id="public_notes" bind:value={formData.public_notes} />
            </div>
            <div class="input-row">
                <label for="personal_notes">{$t.form.personalNotes}</label>
                <AutoExpandTextarea id="personal_notes" bind:value={formData.personal_notes} />
            </div>
        </CollapsibleFieldset>

        <CollapsibleFieldset id="reading" sectionTitle={$t.form.readingProgress}>
            <div class="input-grid">
                <div class="input-row">
                    <label for="read_status">{$t.form.readStatus}</label>
                    <DropdownSelect
                        id="read_status"
                        bind:value={formData.read_status}
                        customClass="form-select"
                        placeholder={$t.common.notSet}
                        options={[
                            { value: 'unread', label: $t.form.statusUnread },
                            { value: 'reading', label: $t.form.statusReading },
                            { value: 'read', label: $t.form.statusRead },
                            { value: 'dnf', label: $t.form.statusDnf }
                        ]}
                    />
                </div>
                <div class="input-row" class:error={!!errors.rating}>
                    <label for="rating">{$t.form.rating}</label>
                    <input type="number" min="0" max="10" id="rating" bind:value={formData.rating} />
                    {#if errors.rating}<span class="error-text">{errors.rating}</span>{/if}
                </div>
            </div>
            <div class="input-grid">
                <div class="input-row" class:error={!!errors.date_started}>
                    <label for="date_started">{$t.form.dateStarted}</label>
                    <input type="date" id="date_started" bind:value={formData.date_started} />
                    {#if errors.date_started}<span class="error-text">{errors.date_started}</span>{/if}
                </div>
                <div class="input-row" class:error={!!errors.date_finished}>
                    <label for="date_finished">{$t.form.dateFinished}</label>
                    <input type="date" id="date_finished" bind:value={formData.date_finished} />
                    {#if errors.date_finished}<span class="error-text">{errors.date_finished}</span>{/if}
                </div>
            </div>
            <div class="input-row">
                <label for="reading_notes">{$t.form.readingNotes}</label>
                <AutoExpandTextarea id="reading_notes" bind:value={formData.reading_notes} />
            </div>
        </CollapsibleFieldset>

        <CollapsibleFieldset id="lending" sectionTitle={$t.form.loanManagement}>
            <div class="input-row checkbox-row">
                <input type="checkbox" id="is_loaned" bind:checked={formData.is_loaned} />
                <label for="is_loaned">{$t.form.isLoaned}</label>
            </div>
            {#if formData.is_loaned}
                <div class="input-row">
                    <label for="loaned_to">{$t.form.loanedTo}</label>
                    <AutoExpandTextarea id="loaned_to" bind:value={formData.loaned_to} />
                </div>
                <div class="input-grid">
                    <div class="input-row" class:error={!!errors.loan_date}>
                        <label for="loan_date">{$t.form.loanDate}</label>
                        <input type="date" id="loan_date" bind:value={formData.loan_date} />
                        {#if errors.loan_date}<span class="error-text">{errors.loan_date}</span>{/if}
                    </div>
                    <div class="input-row">
                        <label for="expected_return_date">{$t.form.expectedReturnDate}</label>
                        <input type="date" id="expected_return_date" bind:value={formData.expected_return_date} />
                    </div>
                </div>
            {/if}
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

    .btn-save-scan {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        background-color: var(--button-bg);
        color: var(--text-main);
        border: 1px solid var(--button-border);
        font-weight: 500;
        white-space: nowrap;
    }

    .btn-save-scan:hover {
        background-color: var(--bg-color);
        border-color: var(--primary-color);
        color: var(--primary-color);
    }

    .btn-secondary {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        background-color: var(--button-bg);
        color: var(--text-main);
        border: 1px solid var(--button-border);
        font-weight: 500;
    }

    .btn-secondary:hover {
        background-color: var(--button-hover);
        border-color: var(--accent-color);
    }

    .autofill-banner {
        background-color: var(--bg-color);
        border: 1px solid var(--border-color);
        border-radius: 8px;
        padding: 16px;
        margin-bottom: 24px;
    }

    .autofill-header {
        display: flex;
        align-items: center;
        gap: 8px;
        color: var(--text-main);
        margin-bottom: 6px;
    }

    .autofill-header h4 {
        margin: 0;
        font-size: 15px;
        font-weight: 600;
    }

    .autofill-desc {
        margin: 0 0 12px 0;
        font-size: 13px;
        color: var(--text-muted);
    }

    .smart-fetch-container {
        display: flex;
        flex-direction: column;
        gap: 10px;
        margin-bottom: 0;
    }

    .smart-fetch-actions {
        display: flex;
        gap: 8px;
    }

    .btn-scan {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 8px 16px;
        background-color: var(--panel-bg);
        border: 1px solid var(--border-color);
        border-radius: 6px;
        color: var(--text-main);
        cursor: pointer;
        transition: all 0.2s;
        font-family: inherit;
        font-weight: 500;
        white-space: nowrap;
        flex: 1;
    }

    .btn-scan:hover {
        background-color: var(--bg-color);
        color: var(--primary-color);
        border-color: var(--primary-color);
    }

    .fetch-input {
        flex: 1;
        padding: 8px 12px;
        border: 1px solid var(--border-color);
        border-radius: 4px;
        font-size: 13px;
        background-color: var(--panel-bg);
        color: var(--text-main);
    }

    .btn-autofill {
        flex: 1;
        justify-content: center;
        display: flex;
        align-items: center;
        gap: 6px;
        background-color: var(--primary-color);
        color: #ffffff;
        border: 1px solid var(--primary-hover);
        font-weight: 500;
        white-space: nowrap;
    }

    .btn-autofill:hover:not(:disabled) {
        background-color: var(--primary-hover);
    }

    .btn-autofill:disabled {
        opacity: 0.5;
        cursor: not-allowed;
    }

    .form-scroll-area {
        flex: 1;
        overflow-y: auto;
        overflow-x: hidden;
        padding-right: 8px;
        padding-left: 4px; /* for box shadow */
        padding-bottom: 4px;
        display: flex;
        flex-direction: column;
        gap: 20px; /* Reduced from 32px */
    }


    .cover-upload-container {
        display: flex;
        gap: 16px;
        align-items: center;
        background-color: var(--panel-bg);
        padding: 12px;
        border-radius: 6px;
        border: 1px solid var(--border-color);
    }

    .cover-preview {
        width: 92px;
        height: 138px;
        padding: 0;
        background-color: var(--bg-color);
        border-radius: 4px;
        border: 1px dashed var(--accent-color);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        flex-shrink: 0;
    }

    .cover-preview.has-image {
        border-style: solid;
        border-color: var(--border-color);
    }

    .cover-preview.interactive {
        cursor: zoom-in;
        transition: border-color 0.15s ease;
    }

    .cover-preview.interactive:hover {
        border-color: var(--primary-color);
    }

    .cover-actions {
        display: flex;
        flex-direction: column;
        gap: 8px;
        flex: 1;
        align-items: flex-start;
        width: 100%;
    }

    .cover-buttons-row {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        width: 100%;
    }

    .cover-buttons-row .btn-secondary {
        flex: 1 1 120px;
        justify-content: center;
        padding: 8px;
        font-size: 13px;
    }

    .btn-remove-cover {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 8px 10px;
        font-size: 13px;
        font-weight: 500;
        background-color: transparent;
        color: var(--danger-color, #dc2626);
        border: 1px solid #fca5a5;
        border-radius: 4px;
        cursor: pointer;
        flex: 1 1 120px;
        transition: background-color 0.15s ease, border-color 0.15s ease;
    }

    .btn-remove-cover:hover {
        background-color: #fef2f2;
        border-color: #ef4444;
    }

    .input-row {
        display: block;
        position: relative;
    }

    label {
        display: block;
        margin-bottom: 4px;
        font-size: 13px;
        font-weight: 500;
        color: var(--text-main);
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

    .input-row.error :global(input),
    .input-row.error :global(textarea),
    .input-row.error :global(.chip-input-container) {
        border-color: #ef4444 !important;
    }

    .error-text {
        color: #ef4444;
        font-size: 12px;
        margin-top: 4px;
        display: block;
        animation: fadeIn 0.2s ease-out;
    }

    .required {
        color: #ef4444;
        margin-left: 2px;
    }

    input:not([type="checkbox"]) {
        width: 100%;
        padding: 8px;
        margin: 0;
        border: 1px solid var(--border-color);
        border-radius: 4px;
        font-family: inherit;
        font-size: 13px;
        box-sizing: border-box;
        background-color: var(--panel-bg);
        color: var(--text-main);
        outline: 2px solid transparent;
        outline-offset: 0px;
        transition: border-color 0.2s, outline-color 0.2s;
        min-height: 35px;
    }

    input:not([type="checkbox"]):focus {
        outline: 2px solid var(--focus-ring);
        outline-offset: 0px;
        border-color: var(--input-focus);
    }

    .fetch-error-message,
    .fetch-success-message,
    .duplicate-isbn-warning {
        display: flex;
        align-items: flex-start;
        gap: 6px;
        margin-top: 10px;
        margin-bottom: 0;
        font-size: 12.5px;
        line-height: 1.45;
        font-weight: 500;
    }

    .fetch-error-message {
        color: var(--danger-color);
    }

    .fetch-success-message {
        color: #047857;
    }

    .duplicate-isbn-warning {
        color: #92400e;
    }

    .duplicate-isbn-warning :global(svg) {
        flex-shrink: 0;
        margin-top: 2px;
    }

    .cover-candidates-section {
        margin-top: 12px;
        display: flex;
        flex-direction: column;
        gap: 8px;
    }

    .cover-candidates-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
    }

    .cover-candidates-label {
        font-size: 12px;
        font-weight: 500;
        color: var(--text-muted);
    }

    .btn-open-gallery {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 4px 8px;
        font-size: 12px;
        font-weight: 500;
        background: transparent;
        border: 1px solid var(--border-color);
        border-radius: 4px;
        color: var(--text-main);
        cursor: pointer;
        transition: border-color 0.15s ease, color 0.15s ease;
    }

    .btn-open-gallery:hover {
        border-color: var(--primary-color);
        color: var(--primary-color);
    }

    .cover-candidates-strip {
        display: flex;
        gap: 8px;
        overflow-x: auto;
        padding: 4px 2px 6px 2px;
        -webkit-overflow-scrolling: touch;
    }

    .cover-candidate-item {
        position: relative;
        flex: 0 0 auto;
    }

    .cover-candidate-btn {
        width: 72px;
        height: 108px;
        padding: 0;
        border: 2px solid var(--border-color);
        border-radius: 4px;
        overflow: hidden;
        background: var(--bg-color);
        cursor: pointer;
        display: block;
        transition: border-color 0.15s ease, transform 0.15s ease;
    }

    .cover-candidate-btn:hover {
        border-color: var(--primary-color);
        transform: translateY(-1px);
    }

    .cover-candidate-btn.selected {
        border-color: var(--primary-color);
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--primary-color) 25%, transparent);
    }

    .cover-candidate-btn img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
    }

    .cover-candidate-zoom {
        position: absolute;
        top: 4px;
        right: 4px;
        width: 24px;
        height: 24px;
        padding: 0;
        border-radius: 4px;
        border: 1px solid rgba(15, 23, 42, 0.2);
        background: rgba(15, 23, 42, 0.68);
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        opacity: 0.88;
        transition: opacity 0.15s ease, background-color 0.15s ease;
    }

    .cover-candidate-zoom:hover {
        opacity: 1;
        background: rgba(15, 23, 42, 0.9);
    }

    .cover-lightbox-backdrop {
        position: fixed;
        inset: 0;
        z-index: 2500;
        background: rgba(15, 23, 42, 0.86);
        backdrop-filter: blur(4px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
    }

    .cover-lightbox-content {
        position: relative;
        max-width: min(94vw, 680px);
        max-height: 92vh;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 14px;
    }

    .cover-lightbox-stage {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 12px;
    }

    .cover-lightbox-frame {
        position: relative;
        min-width: min(56vw, 240px);
        min-height: min(44vh, 320px);
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 8px;
        background: rgba(15, 23, 42, 0.45);
    }

    .cover-lightbox-img {
        min-height: min(56vh, 480px);
        max-height: min(74vh, 660px);
        max-width: min(78vw, 520px);
        width: auto;
        height: auto;
        object-fit: contain;
        border-radius: 8px;
        box-shadow: 0 20px 45px rgba(0, 0, 0, 0.45);
        display: block;
        background: transparent;
        opacity: 0;
        transition: opacity 0.2s ease;
    }

    .cover-lightbox-img.loaded {
        opacity: 1;
    }

    .cover-lightbox-loading {
        position: absolute;
        inset: 0;
        border-radius: 8px;
        background: linear-gradient(90deg, rgba(255,255,255,0.06) 25%, rgba(255,255,255,0.14) 50%, rgba(255,255,255,0.06) 75%);
        background-size: 200% 100%;
        animation: lightboxShimmer 1.4s infinite;
    }

    .cover-lightbox-error {
        color: #e2e8f0;
        font-size: 13px;
        font-weight: 500;
        padding: 24px;
        text-align: center;
    }

    @keyframes lightboxShimmer {
        0% { background-position: 200% 0; }
        100% { background-position: -200% 0; }
    }

    .cover-lightbox-nav {
        width: 44px;
        height: 44px;
        padding: 0;
        border-radius: 50%;
        border: 1px solid rgba(255, 255, 255, 0.25);
        background: rgba(15, 23, 42, 0.72);
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        cursor: pointer;
        transition: background-color 0.15s ease, border-color 0.15s ease;
    }

    .cover-lightbox-nav:hover {
        background: rgba(15, 23, 42, 0.92);
        border-color: rgba(255, 255, 255, 0.55);
    }

    .cover-lightbox-footer {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 14px;
        flex-wrap: wrap;
    }

    .cover-lightbox-counter {
        color: #f1f5f9;
        font-size: 13px;
        font-weight: 500;
        font-variant-numeric: tabular-nums;
    }

    .cover-lightbox-select {
        padding: 8px 16px;
        border-radius: 6px;
        border: 1px solid var(--primary-color);
        background: var(--primary-color);
        color: #ffffff;
        font-size: 13px;
        font-weight: 500;
        cursor: pointer;
        transition: background-color 0.15s ease;
    }

    .cover-lightbox-select:hover {
        background: var(--primary-hover);
    }

    .cover-lightbox-selected-badge {
        padding: 6px 12px;
        border-radius: 6px;
        border: 1px solid rgba(255, 255, 255, 0.28);
        background: rgba(15, 23, 42, 0.65);
        color: #e2e8f0;
        font-size: 13px;
        font-weight: 500;
    }

    .cover-lightbox-close {
        position: absolute;
        top: -14px;
        right: -14px;
        width: 36px;
        height: 36px;
        padding: 0;
        border-radius: 50%;
        border: 1px solid var(--border-color);
        background: var(--panel-bg);
        color: var(--text-main);
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
        z-index: 2;
    }

    .cover-lightbox-close:hover {
        color: var(--danger-color);
    }

    /* Perfectly targeted highlight that avoids double-borders on nested inputs like ChipInput */
    .input-row.highlight-autofill > :global(input), 
    .input-row.highlight-autofill > :global(select), 
    .input-row.highlight-autofill :global(textarea),
    .input-row.highlight-autofill > :global(.tags-container),
    .input-row.highlight-autofill > :global(.chip-input-container) {
        border: 1px solid var(--primary-color) !important;
        background-color: var(--secondary-color) !important;
        transition: all 0.3s ease;
    }
    
    /* Explicitly prevent inner inputs inside chips from receiving the highlight */
    .input-row.highlight-autofill :global(.chip-input-container input) {
        background-color: transparent !important;
        border: none !important;
    }

    @media (max-width: 768px) {
        .form-header {
            flex-shrink: 0;
            flex-wrap: wrap;
            gap: 10px;
        }

        .header-actions {
            flex-wrap: wrap;
            justify-content: flex-end;
            margin-left: auto;
        }

        .form-header button {
            min-height: 38px;
            padding: 8px 12px;
            font-size: 13px;
        }

        .form-scroll-area {
            padding-right: 2px;
            padding-left: 2px;
            padding-bottom: max(24px, env(safe-area-inset-bottom));
            gap: 16px;
            -webkit-overflow-scrolling: touch;
        }

        .autofill-banner {
            padding: 14px;
            margin-bottom: 16px;
        }

        .smart-fetch-actions {
            flex-wrap: wrap;
        }

        .btn-scan,
        .btn-autofill {
            min-height: 40px;
            flex: 1 1 165px;
        }

        .cover-upload-container {
            flex-direction: column;
            align-items: stretch;
            gap: 12px;
        }

        .cover-preview {
            align-self: center;
        }

        .cover-buttons-row {
            flex-wrap: wrap;
        }

        .cover-buttons-row .btn-secondary,
        .btn-remove-cover {
            min-height: 40px;
            flex: 1 1 140px;
        }

        .cover-lightbox-stage {
            gap: 8px;
        }

        .cover-lightbox-img {
            min-height: min(44vh, 320px);
            max-height: 60vh;
            max-width: min(72vw, 276px);
        }

        .cover-lightbox-nav {
            width: 36px;
            height: 36px;
        }

        .cover-lightbox-close {
            top: -10px;
            right: 0;
        }

        .input-grid {
            flex-direction: column !important;
        }
    }
</style>