<script lang="ts">
    import { t } from '#lib/i18n';
    import { mergeMultiValueSelection } from '#lib/utils/metadataNormalizer';
    import { X, ZoomIn, ChevronLeft, ChevronRight } from '@lucide/svelte';
    import { createEventDispatcher } from 'svelte';

    export let isOpen = false;
    export let mode: 'conflicts' | 'review' = 'conflicts';
    export let conflicts: Array<{ field: string, label: string, current: any, fetched: any, apply: boolean }> = [];
    export let coverCandidates: string[] = [];

    let wasOpen = false;
    let arraySelections: Record<string, string[]> = {};
    let arrayModes: Record<string, 'merge' | 'replace'> = {};

    $: if (isOpen && !wasOpen) {
        wasOpen = true;
        const nextSelections: Record<string, string[]> = {};
        const nextModes: Record<string, 'merge' | 'replace'> = {};
        for (const conflict of conflicts) {
            if (Array.isArray(conflict.fetched)) {
                nextSelections[conflict.field] = conflict.apply ? [...conflict.fetched] : [];
                nextModes[conflict.field] = isEmptyValue(conflict.current) ? 'replace' : 'merge';
            }
        }
        arraySelections = nextSelections;
        arrayModes = nextModes;
    } else if (!isOpen && wasOpen) {
        wasOpen = false;
    }

    let showCoverLightbox = false;
    let lightboxCovers: string[] = [];
    let lightboxIndex = 0;
    let lightboxCanSelect = false;
    let lightboxConflictIndex = -1;
    let lightboxImageLoaded = false;
    let lightboxImageError = false;

    const dispatch = createEventDispatcher();

    function isEmptyValue(val: unknown): boolean {
        return Array.isArray(val) ? val.length === 0 : val === undefined || val === null || val === '';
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

    function getCoverOptions(fetched: unknown): string[] {
        const list: string[] = [];
        const add = (url: unknown) => {
            if (typeof url === 'string' && url.trim() && !list.includes(url)) {
                list.push(url);
            }
        };
        for (const candidate of coverCandidates) add(candidate);
        add(fetched);
        return list;
    }

    function selectCoverOption(conflictIndex: number, url: string) {
        if (conflictIndex < 0 || conflictIndex >= conflicts.length) return;
        conflicts[conflictIndex] = {
            ...conflicts[conflictIndex],
            fetched: url,
            apply: true
        };
        conflicts = conflicts;
    }

    function openLightbox(covers: string[], index: number, canSelect: boolean, conflictIndex: number) {
        if (covers.length === 0) return;
        lightboxCovers = covers;
        lightboxIndex = Math.max(0, Math.min(index, covers.length - 1));
        lightboxCanSelect = canSelect;
        lightboxConflictIndex = conflictIndex;
        lightboxImageLoaded = false;
        lightboxImageError = false;
        showCoverLightbox = true;
    }

    function closeLightbox() {
        showCoverLightbox = false;
    }

    function stepLightbox(delta: number) {
        if (lightboxCovers.length <= 1) return;
        lightboxIndex = (lightboxIndex + delta + lightboxCovers.length) % lightboxCovers.length;
        lightboxImageLoaded = false;
        lightboxImageError = false;
    }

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

    function close() {
        showCoverLightbox = false;
        isOpen = false;
    }

    function handleKeydown(e: KeyboardEvent) {
        if (!isOpen) return;
        if (showCoverLightbox) {
            if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                closeLightbox();
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                e.stopPropagation();
                stepLightbox(-1);
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                e.stopPropagation();
                stepLightbox(1);
            }
            return;
        }
        if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            close();
        }
    }

    function toggleRowApply(conflictIndex: number, e: Event) {
        const checked = (e.target as HTMLInputElement).checked;
        const conflict = conflicts[conflictIndex];
        if (!conflict) return;
        conflict.apply = checked;
        if (Array.isArray(conflict.fetched)) {
            arraySelections = {
                ...arraySelections,
                [conflict.field]: checked ? [...conflict.fetched] : []
            };
        }
        conflicts = conflicts;
    }

    function toggleArrayItem(conflictIndex: number, item: string) {
        const conflict = conflicts[conflictIndex];
        if (!conflict || !Array.isArray(conflict.fetched)) return;
        const current = arraySelections[conflict.field] || [];
        const exists = current.includes(item);
        const next = exists ? current.filter((v) => v !== item) : [...current, item];
        arraySelections = {
            ...arraySelections,
            [conflict.field]: next
        };
        conflict.apply = next.length > 0;
        conflicts = conflicts;
    }

    function setArrayMode(field: string, modeValue: 'merge' | 'replace') {
        arrayModes = {
            ...arrayModes,
            [field]: modeValue
        };
    }

    function applySelected() {
        const selectedUpdates: Array<{ field: string, value: unknown }> = [];
        for (const c of conflicts) {
            if (!c.apply) continue;
            if (Array.isArray(c.fetched)) {
                const chosen = arraySelections[c.field] || [];
                if (chosen.length === 0) continue;
                selectedUpdates.push({
                    field: c.field,
                    value: mergeMultiValueSelection(c.current, chosen, arrayModes[c.field] || 'replace')
                });
            } else {
                selectedUpdates.push({ field: c.field, value: c.fetched });
            }
        }
        dispatch('apply', selectedUpdates);
        close();
    }

    function toggleAll(e: Event) {
        const checked = (e.target as HTMLInputElement).checked;
        const nextSelections: Record<string, string[]> = { ...arraySelections };
        conflicts = conflicts.map(c => {
            if (Array.isArray(c.fetched)) {
                nextSelections[c.field] = checked ? [...c.fetched] : [];
            }
            return { ...c, apply: checked };
        });
        arraySelections = nextSelections;
    }

    $: allChecked = conflicts.length > 0 && conflicts.every(c => c.apply);
    $: lightboxCurrentUrl = lightboxCovers[lightboxIndex] || '';
    $: isLightboxSelected = lightboxCanSelect && lightboxConflictIndex >= 0 && Boolean(conflicts[lightboxConflictIndex]?.apply) && conflicts[lightboxConflictIndex]?.fetched === lightboxCurrentUrl;
</script>

<svelte:window on:keydown|capture={handleKeydown} />

{#if showCoverLightbox && lightboxCurrentUrl}
    <div class="cover-lightbox-backdrop" role="presentation" on:click|self={closeLightbox}>
        <div class="cover-lightbox-content" role="dialog" aria-modal="true" aria-label={$t.form.previewCover}>
            <button
                type="button"
                class="cover-lightbox-close"
                on:click={closeLightbox}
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
                <div class="cover-lightbox-frame" class:loading={!lightboxImageLoaded}>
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
            {#if lightboxCovers.length > 1 || lightboxCanSelect}
                <div class="cover-lightbox-footer">
                    {#if lightboxCovers.length > 1}
                        <span class="cover-lightbox-counter">{lightboxIndex + 1} / {lightboxCovers.length}</span>
                    {/if}
                    {#if lightboxCanSelect}
                        {#if !isLightboxSelected}
                            <button
                                type="button"
                                class="cover-lightbox-select"
                                on:click={() => {
                                    selectCoverOption(lightboxConflictIndex, lightboxCurrentUrl);
                                    closeLightbox();
                                }}
                            >
                                {$t.form.useThisCover}
                            </button>
                        {:else}
                            <span class="cover-lightbox-selected-badge">{$t.form.selectedCover}</span>
                        {/if}
                    {/if}
                </div>
            {/if}
        </div>
    </div>
{/if}

{#if isOpen}
    <div class="modal-backdrop" role="presentation" on:click|self={close}>
        <div class="modal-content" role="dialog" aria-modal="true" tabindex="-1">
            <div class="modal-header">
                <h3>{mode === 'review' ? $t.form.autofillReviewTitle : $t.form.autofillConflictsTitle}</h3>
                <button type="button" class="btn-close" on:click={close} aria-label={$t.common.close}>
                    <X size={20} />
                </button>
            </div>
            
            <div class="modal-body">
                <p class="description">{mode === 'review' ? $t.form.autofillReviewDesc : $t.form.autofillConflictsDesc}</p>
                <div class="table-container">
                    <table class="conflict-table">
                        <thead>
                            <tr>
                                <th>
                                    <input type="checkbox" checked={allChecked} on:change={toggleAll} />
                                </th>
                                <th>{$t.form.colField}</th>
                                <th>{$t.form.colCurrent}</th>
                                <th>{$t.form.colFetched}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {#each conflicts as conflict, idx}
                                <tr>
                                    <td>
                                        <input type="checkbox" checked={conflict.apply} on:change={(e) => toggleRowApply(idx, e)} />
                                    </td>
                                    <td class="field-name">{conflict.label}</td>
                                    {#if conflict.field === 'cover_url'}
                                        {@const coverOptions = getCoverOptions(conflict.fetched)}
                                        <td class="old-val" class:is-empty={isEmptyValue(conflict.current)} data-label={$t.form.colCurrent}>
                                            {#if isEmptyValue(conflict.current)}
                                                <span class="old-val-text">{$t.common.empty}</span>
                                            {:else}
                                                <button
                                                    type="button"
                                                    class="cover-thumb-btn"
                                                    on:click={() => openLightbox([String(conflict.current)], 0, false, idx)}
                                                    aria-label={$t.form.previewCover}
                                                    title={$t.form.previewCover}
                                                >
                                                    <img src={resolveCoverUrl(String(conflict.current))} alt={$t.form.coverPreviewAlt} loading="lazy" />
                                                    <span class="cover-thumb-zoom-hint" aria-hidden="true">
                                                        <ZoomIn size={13} />
                                                    </span>
                                                </button>
                                            {/if}
                                        </td>
                                        <td class="new-val" data-label={$t.form.colFetched}>
                                            <div class="cover-picker-cell">
                                                <div class="cover-options-strip">
                                                    {#each coverOptions as url, optIdx}
                                                        <div class="cover-option-item">
                                                            <button
                                                                type="button"
                                                                class="cover-option-btn"
                                                                class:selected={conflict.apply && conflict.fetched === url}
                                                                on:click={() => {
                                                                    if (coverOptions.length === 1) {
                                                                        openLightbox(coverOptions, optIdx, true, idx);
                                                                    } else {
                                                                        selectCoverOption(idx, url);
                                                                    }
                                                                }}
                                                                aria-label={$t.form.coverCandidateAlt(optIdx + 1)}
                                                                title={coverOptions.length === 1 ? $t.form.previewCover : $t.form.coverCandidateAlt(optIdx + 1)}
                                                            >
                                                                <img src={resolveCoverUrl(url)} alt={$t.form.coverCandidateAlt(optIdx + 1)} loading="lazy" />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                class="cover-option-zoom"
                                                                on:click|stopPropagation={() => openLightbox(coverOptions, optIdx, true, idx)}
                                                                aria-label={$t.form.zoomCover}
                                                                title={$t.form.zoomCover}
                                                            >
                                                                <ZoomIn size={13} />
                                                            </button>
                                                        </div>
                                                    {/each}
                                                </div>
                                                {#if coverOptions.length > 1}
                                                    <button
                                                        type="button"
                                                        class="btn-preview-covers"
                                                        on:click={() => openLightbox(coverOptions, Math.max(0, coverOptions.indexOf(String(conflict.fetched))), true, idx)}
                                                    >
                                                        <ZoomIn size={13} />
                                                        {$t.form.previewCover}
                                                    </button>
                                                {/if}
                                            </div>
                                        </td>
                                    {:else if Array.isArray(conflict.fetched)}
                                        {@const selectedItems = arraySelections[conflict.field] || []}
                                        {@const hasExisting = !isEmptyValue(conflict.current)}
                                        {@const fieldMode = arrayModes[conflict.field] || (hasExisting ? 'merge' : 'replace')}
                                        <td class="old-val" class:is-empty={!hasExisting} class:keep-existing={hasExisting && fieldMode === 'merge'} data-label={$t.form.colCurrent}>
                                            <span class="old-val-text">{hasExisting ? (Array.isArray(conflict.current) ? conflict.current.join(', ') : conflict.current) : $t.common.empty}</span>
                                        </td>
                                        <td class="new-val" data-label={$t.form.colFetched}>
                                            <div class="multi-chip-list">
                                                {#each conflict.fetched as item}
                                                    {@const isItemSelected = selectedItems.includes(item)}
                                                    <button
                                                        type="button"
                                                        class="multi-chip"
                                                        class:selected={isItemSelected}
                                                        aria-pressed={isItemSelected}
                                                        on:click={() => toggleArrayItem(idx, item)}
                                                    >
                                                        {item}
                                                    </button>
                                                {/each}
                                            </div>
                                            {#if hasExisting}
                                                <div class="array-mode-toggle" role="group" aria-label={conflict.label}>
                                                    <button
                                                        type="button"
                                                        class="mode-btn"
                                                        class:active={fieldMode === 'merge'}
                                                        on:click={() => setArrayMode(conflict.field, 'merge')}
                                                    >
                                                        {$t.form.autofillModeAdd}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        class="mode-btn"
                                                        class:active={fieldMode === 'replace'}
                                                        on:click={() => setArrayMode(conflict.field, 'replace')}
                                                    >
                                                        {$t.form.autofillModeReplace}
                                                    </button>
                                                </div>
                                            {/if}
                                        </td>
                                    {:else}
                                        <td class="old-val" class:is-empty={isEmptyValue(conflict.current)} data-label={$t.form.colCurrent}><span class="old-val-text">{isEmptyValue(conflict.current) ? $t.common.empty : conflict.current}</span></td>
                                        <td class="new-val" data-label={$t.form.colFetched}>{conflict.fetched}</td>
                                    {/if}
                                </tr>
                            {/each}
                        </tbody>
                    </table>
                </div>
            </div>

            <div class="modal-footer">
                <button type="button" class="btn-cancel" on:click={close}>{$t.common.cancel}</button>
                <button type="button" class="btn-submit" on:click={applySelected}>
                    {$t.form.applySelected}
                </button>
            </div>
        </div>
    </div>
{/if}

<style>
    .modal-backdrop {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background-color: rgba(15, 23, 42, 0.55);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 2000;
        padding: 20px;
        animation: backdropIn 0.15s ease-out;
    }

    .modal-content {
        background-color: var(--panel-bg);
        border-radius: 12px;
        width: 100%;
        max-width: min(860px, 92vw);
        max-height: 90vh;
        display: flex;
        flex-direction: column;
        color: var(--text-main);
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
        animation: slideUp 0.15s cubic-bezier(0.16, 1, 0.3, 1);
        overflow: hidden;
    }

    .modal-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 16px 20px;
        border-bottom: 1px solid var(--border-color);
        background-color: var(--panel-bg);
    }

    .modal-header h3 {
        margin: 0;
        font-size: 18px;
        color: var(--text-main);
        font-weight: 600;
    }

    .btn-close {
        background: transparent;
        border: none;
        color: var(--text-muted);
        cursor: pointer;
        padding: 4px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 4px;
        transition: all 0.2s;
    }

    .btn-close:hover {
        background-color: var(--bg-color);
        color: var(--danger-color);
    }

    .modal-body {
        padding: 20px;
        overflow-y: auto;
        background-color: var(--bg-color);
    }

    .description {
        margin: 0 0 16px 0;
        color: var(--text-muted);
        font-size: 14px;
        line-height: 1.5;
    }

    .table-container {
        background: var(--panel-bg);
        border: 1px solid var(--border-color);
        border-radius: 6px;
        overflow-x: auto;
    }

    .conflict-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 14px;
        text-align: left;
    }

    .conflict-table th {
        background: var(--bg-color);
        padding: 12px 16px;
        color: var(--text-muted);
        font-weight: 600;
        border-bottom: 1px solid var(--border-color);
    }

    .conflict-table td {
        padding: 12px 16px;
        border-bottom: 1px solid var(--border-color);
        vertical-align: top;
        color: var(--text-main);
    }

    .conflict-table tr:last-child td {
        border-bottom: none;
    }

    .field-name {
        font-weight: 500;
        color: var(--text-main);
    }

    .old-val {
        color: var(--text-muted);
        overflow-wrap: anywhere;
        word-break: break-word;
    }

    .old-val-text {
        text-decoration: line-through;
        opacity: 0.8;
    }

    .old-val.is-empty .old-val-text {
        text-decoration: none;
        font-style: italic;
    }

    .old-val.keep-existing .old-val-text {
        text-decoration: none;
        opacity: 0.95;
    }

    .new-val {
        color: var(--primary-color);
        font-weight: 500;
        overflow-wrap: anywhere;
        word-break: break-word;
    }

    .multi-chip-list {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
    }

    .multi-chip {
        appearance: none;
        border: 1px solid var(--border-color);
        background-color: var(--bg-color);
        color: var(--text-muted);
        border-radius: 4px;
        padding: 3px 8px;
        font-size: 12px;
        font-weight: 500;
        font-family: inherit;
        cursor: pointer;
        transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
    }

    .multi-chip:hover {
        border-color: var(--primary-color);
        color: var(--text-main);
    }

    .multi-chip.selected {
        background-color: var(--secondary-color);
        border-color: var(--primary-color);
        color: var(--primary-color);
    }

    .array-mode-toggle {
        display: inline-flex;
        margin-top: 8px;
        border: 1px solid var(--border-color);
        border-radius: 4px;
        overflow: hidden;
    }

    .mode-btn {
        appearance: none;
        border: none;
        background: var(--panel-bg);
        color: var(--text-muted);
        padding: 3px 8px;
        font-size: 11.5px;
        font-weight: 500;
        font-family: inherit;
        cursor: pointer;
        transition: background-color 0.15s ease, color 0.15s ease;
    }

    .mode-btn + .mode-btn {
        border-left: 1px solid var(--border-color);
    }

    .mode-btn.active {
        background-color: var(--primary-color);
        color: #ffffff;
    }

    .cover-picker-cell {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 8px;
    }

    .cover-options-strip {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
    }

    .cover-option-item {
        position: relative;
        flex: 0 0 auto;
    }

    .cover-thumb-btn,
    .cover-option-btn {
        padding: 0;
        border: 2px solid var(--border-color);
        border-radius: 4px;
        overflow: hidden;
        background: var(--bg-color);
        cursor: pointer;
        display: block;
        position: relative;
        transition: border-color 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease;
    }

    .cover-thumb-btn {
        width: 56px;
        height: 84px;
    }

    .cover-option-btn {
        width: 60px;
        height: 90px;
    }

    .cover-thumb-btn:hover,
    .cover-option-btn:hover {
        border-color: var(--primary-color);
        transform: translateY(-1px);
    }

    .cover-option-btn.selected {
        border-color: var(--primary-color);
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--primary-color) 25%, transparent);
    }

    .cover-thumb-btn img,
    .cover-option-btn img {
        width: 100%;
        height: 100%;
        object-fit: contain;
        display: block;
    }

    .cover-thumb-zoom-hint,
    .cover-option-zoom {
        position: absolute;
        top: 4px;
        right: 4px;
        width: 22px;
        height: 22px;
        padding: 0;
        border-radius: 4px;
        border: 1px solid rgba(15, 23, 42, 0.2);
        background: rgba(15, 23, 42, 0.7);
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: opacity 0.15s ease, background-color 0.15s ease;
    }

    .cover-option-zoom {
        cursor: pointer;
        opacity: 0.88;
    }

    .cover-option-zoom:hover {
        opacity: 1;
        background: rgba(15, 23, 42, 0.92);
    }

    .btn-preview-covers {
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

    .btn-preview-covers:hover {
        border-color: var(--primary-color);
        color: var(--primary-color);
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
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 6px;
        background: transparent;
    }

    .cover-lightbox-frame.loading {
        min-width: 240px;
        min-height: 320px;
        background: rgba(15, 23, 42, 0.45);
    }

    .cover-lightbox-img {
        max-height: 82vh;
        max-width: min(86vw, 680px);
        width: auto;
        height: auto;
        object-fit: contain;
        border-radius: 6px;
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

    .modal-footer {
        display: flex;
        justify-content: flex-end;
        align-items: center;
        padding: 16px 20px;
        border-top: 1px solid var(--border-color);
        gap: 12px;
        background-color: var(--panel-bg);
    }

    .btn-cancel {
        padding: 8px 16px;
        background-color: transparent;
        color: var(--text-main);
        border: 1px solid var(--border-color);
        border-radius: 4px;
        cursor: pointer;
        font-size: 14px;
        font-weight: 500;
        transition: all 0.2s;
    }

    .btn-cancel:hover {
        background-color: var(--bg-color);
    }

    .btn-submit {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 20px;
        background-color: var(--primary-color);
        color: white;
        border: none;
        border-radius: 4px;
        cursor: pointer;
        font-size: 14px;
        font-weight: 500;
        transition: all 0.2s;
    }

    .btn-submit:hover {
        filter: brightness(1.1);
    }

    @media (min-width: 641px) {
        .conflict-table {
            table-layout: fixed;
        }

        .conflict-table th:nth-child(1) {
            width: 44px;
        }

        .conflict-table th:nth-child(2) {
            width: 20%;
        }

        .conflict-table th:nth-child(3) {
            width: 34%;
        }

        .conflict-table th:nth-child(4) {
            width: calc(46% - 44px);
        }
    }

    @media (max-width: 768px) {
        .modal-backdrop {
            padding: 0;
        }

        .modal-header {
            padding: 14px 16px;
        }

        .modal-body {
            padding: 12px 16px;
        }

        .modal-footer {
            padding: 12px 16px;
        }

        .modal-footer button {
            flex: 1;
            justify-content: center;
        }

        .cover-lightbox-stage {
            gap: 8px;
        }

        .cover-lightbox-img {
            max-height: 72vh;
            max-width: 84vw;
        }

        .cover-lightbox-nav {
            width: 36px;
            height: 36px;
        }

        .cover-lightbox-close {
            top: -10px;
            right: 0;
        }
    }

    @media (max-width: 640px) {
        .conflict-table,
        .conflict-table thead,
        .conflict-table tbody {
            display: block;
            width: 100%;
        }

        .conflict-table thead tr {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 10px 12px;
            background: var(--bg-color);
            border-bottom: 1px solid var(--border-color);
        }

        .conflict-table thead th {
            padding: 0;
            border-bottom: none;
            background: transparent;
        }

        .conflict-table thead th:nth-child(3),
        .conflict-table thead th:nth-child(4) {
            display: none;
        }

        .conflict-table tbody tr {
            display: grid;
            grid-template-columns: auto minmax(0, 1fr);
            gap: 6px 10px;
            padding: 12px;
            border-bottom: 1px solid var(--border-color);
        }

        .conflict-table tbody tr:last-child {
            border-bottom: none;
        }

        .conflict-table tbody td {
            display: block;
            padding: 0;
            border-bottom: none;
        }

        .conflict-table tbody td.old-val,
        .conflict-table tbody td.new-val {
            grid-column: 1 / -1;
            font-size: 13px;
        }

        .conflict-table tbody td.old-val::before,
        .conflict-table tbody td.new-val::before {
            content: attr(data-label);
            display: block;
            font-size: 11px;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.03em;
            color: var(--text-muted);
            margin-bottom: 2px;
        }
    }

    @keyframes backdropIn {
        from { background-color: rgba(15, 23, 42, 0); }
        to { background-color: rgba(15, 23, 42, 0.55); }
    }

    @keyframes slideUp {
        from { transform: translateY(8px); }
        to { transform: translateY(0); }
    }

    @keyframes lightboxShimmer {
        0% { background-position: 200% 0; }
        100% { background-position: -200% 0; }
    }
</style>
