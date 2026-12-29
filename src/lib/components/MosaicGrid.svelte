<script lang="ts">
    import { bookStore } from '#lib/stores/book';
    import { canEditActiveLibrary } from '#lib/stores/library';
    import { activeMosaicAttributes, zoomLevel } from '#lib/stores/preferences';
    import BookCover from './BookCover.svelte';
    import { Search, ChevronUp, ChevronDown, X, CaseSensitive, Settings2, ArrowDownAZ, ArrowUpAZ } from '@lucide/svelte';
    import DropdownSelect from './DropdownSelect.svelte';
    import { t, locale } from '#lib/i18n';
    import { activeColumns, availableColumns, activeDateFormat } from '#lib/stores/preferences';
    import { tick, onMount, createEventDispatcher } from 'svelte';
    import { createVirtualizer } from '@tanstack/svelte-virtual';
    import { dialogStore } from '#lib/stores/dialog';
    import { formatDate } from '#lib/utils/date';

    $: books = $bookStore;
    const selectedIds = bookStore.selectedIds;
    const multiSelectMode = bookStore.multiSelectMode;
    const focusBookId = bookStore.focusBookId;


    const dispatch = createEventDispatcher();
    const sortConfig = bookStore.sortConfig;
    const orderConfig = bookStore.orderConfig;

    $: sortOptions = [{ value: 'none', label: $t.grid.defaultSort }, ...availableColumns.filter(col => $activeMosaicAttributes.includes(col.id)).map(col => ({ value: col.id, label: ($t.grid as Record<string, string>)['col_' + col.id] || col.label }))];
    let currentSort = 'none';
    let currentOrder: 'asc' | 'desc' = 'asc';

    $: {
        if ($sortConfig) currentSort = $sortConfig;
        if ($orderConfig) currentOrder = $orderConfig;
    }


    
    function toggleSortOrder() {
        const newOrder = currentOrder === 'asc' ? 'desc' : 'asc';
        bookStore.applySort(currentSort, newOrder);
    }

    let editingCellId: string | null = null;
    let editValue: any = '';
    let justFinishedEditing = false;

    function getInputType(colId: string) {
        if (['volume_in_collection', 'volume_in_series', 'page_count', 'purchase_price', 'location_position', 'rating', 'edition_number', 'printing_number', 'weight', 'dimension_length', 'dimension_width', 'dimension_depth'].includes(colId)) return 'number';
        if (['purchase_date', 'date_started', 'date_finished', 'loan_date', 'expected_return_date'].includes(colId)) return 'date';
        if (['publish_date', 'original_publish_date'].includes(colId)) return 'text';
        if (['is_first_edition', 'is_loaned'].includes(colId)) return 'checkbox';
        return 'text';
    }

    const PERSONAL_EDITABLE_FIELDS = new Set([
        'read_status',
        'rating',
        'personal_notes',
        'reading_notes',
        'date_started',
        'date_finished'
    ]);

    function startEdit(bookId: string, colId: string, value: any) {
        if (['cover_url', 'catalog_number', 'created_at', 'updated_at'].includes(colId)) return;
        if (!$canEditActiveLibrary && !PERSONAL_EDITABLE_FIELDS.has(colId)) return;
        editingCellId = `${bookId}-${colId}`;
        
        const type = getInputType(colId);

        if (colId === 'publish_date' || colId === 'original_publish_date') {
            if (value && !isNaN(new Date(value).getTime())) {
                const d = new Date(value);
                const isPureDate = !String(value).includes('T');
                editValue = (isPureDate ? d.getUTCFullYear() : d.getFullYear()).toString();
            } else {
                editValue = value !== null && value !== undefined ? String(value) : '';
            }
        } else if (Array.isArray(value)) {
            editValue = value.join(', ');
        } else if (type === 'checkbox') {
            editValue = !!value;
        } else if (type === 'date' && value) {
            try { editValue = new Date(value).toISOString().split('T')[0]; }
            catch(e) { editValue = ''; }
        } else if (type === 'number') {
            editValue = value !== null && value !== undefined ? Number(value) : null;
        } else {
            editValue = value !== null && value !== undefined ? String(value) : '';
        }
    }

    async function saveEdit(bookId: string, colId: string) {
        if (!editingCellId) return;
        editingCellId = null;
        justFinishedEditing = true;
        setTimeout(() => { justFinishedEditing = false; }, 150);
        
        const book = books.find(b => b.id === bookId);
        if (!book) return;
        const rawValue = book[colId as keyof typeof book];
        const type = getInputType(colId);
        
        let finalValue: any = editValue;
        if (colId === 'publish_date' || colId === 'original_publish_date') {
            if (/^\d{4}$/.test(editValue)) {
                finalValue = `${editValue}-01-01`;
            } else {
                finalValue = editValue;
            }
        } else if (type === 'number') {
            finalValue = editValue === '' ? null : Number(editValue);
        } else if (type === 'date') {
            finalValue = editValue === '' ? null : new Date(editValue).toISOString();
        } else if (type === 'checkbox') {
            finalValue = !!editValue;
        } else if (colId === 'authors' || colId === 'tags') {
            finalValue = editValue.split(',').map((s: string) => s.trim()).filter(Boolean);
        }

        if (JSON.stringify(rawValue) !== JSON.stringify(finalValue)) {
            try {
                await bookStore.updateBooksBatch([bookId], { [colId]: finalValue } as any);
            } catch (error) {
                console.error("Failed to update book", error);
            }
        }
    }

    function cancelEdit() {
        editingCellId = null;
        justFinishedEditing = true;
        setTimeout(() => { justFinishedEditing = false; }, 150);
    }

    function focusInput(node: HTMLElement) {
        setTimeout(() => {
            if (node instanceof HTMLInputElement && node.type !== 'checkbox') {
                node.focus();
                node.select();
            } else {
                node.focus();
            }
        }, 10);
    }

    let lastSelectedIndex = -1;

    function handleSelect(event: MouseEvent | KeyboardEvent, id: string, index: number) {
        if (editingCellId || justFinishedEditing) return;
        const isCtrl = event.ctrlKey || event.metaKey || $multiSelectMode;
        const isShift = event.shiftKey;
        let newSelection = [...$selectedIds];

        if (isShift && lastSelectedIndex !== -1) {
            if (event instanceof MouseEvent) event.preventDefault();
            const start = Math.min(lastSelectedIndex, index);
            const end = Math.max(lastSelectedIndex, index);
            const rangeIds = books.slice(start, end + 1).map(b => b.id);
            if (isCtrl) {
                const idSet = new Set([...newSelection, ...rangeIds]);
                newSelection = Array.from(idSet);
            } else {
                newSelection = rangeIds;
            }
        } else if (isCtrl) {
            if (newSelection.includes(id)) {
                newSelection = newSelection.filter(selectedId => selectedId !== id);
            } else {
                newSelection.push(id);
            }
            lastSelectedIndex = index;
        } else {
            if (newSelection.length === 1 && newSelection[0] === id) {
                newSelection = [];
                lastSelectedIndex = -1;
            } else {
                newSelection = [id];
                lastSelectedIndex = index;
            }
        }
        
        bookStore.selectedIds.set(newSelection);
        bookStore.selectedId.set(newSelection.length === 1 ? newSelection[0] : null);
    }

    function formatAttribute(book: any, attrId: string): string {
        const val = book[attrId];
        
        if (['publish_date', 'original_publish_date', 'purchase_date', 'date_started', 'date_finished', 'loan_date', 'expected_return_date', 'created_at', 'updated_at'].includes(attrId)) {
            return formatDate(val, $activeDateFormat, $locale || 'en', attrId);
        }

        if (attrId === 'read_status' && typeof val === 'string') {
            const statusMap: Record<string, string> = {
                unread: $t.form.statusUnread,
                reading: $t.form.statusReading,
                read: $t.form.statusRead,
                dnf: $t.form.statusDnf
            };
            return statusMap[val] || val;
        }
        if (Array.isArray(val)) return val.join(', ');
        if (typeof val === 'boolean') return val ? $t.common.yes : $t.common.no;
        if (val === null || val === undefined || val === '') return '';
        return String(val);
    }

    const localSearchActive = bookStore.localSearchActive;
    let localSearchQuery = '';
    let localSearchColumn = 'all';
    let isCaseSensitive = false;
    let matchIndices: number[] = [];
    let currentMatchIndex = -1;
    let localSearchInput: HTMLInputElement;
    
    let isMounted = false;
    let isMobile = false;
    let scrollContainer: HTMLDivElement | undefined;
    let containerWidth = 1000;
    
    $: itemsPerRow = isMobile
        ? (containerWidth < 540 ? 2 : Math.max(2, Math.floor(containerWidth / 176)))
        : Math.max(1, Math.floor(containerWidth / (160 + 16)));
    $: gridGap = isMobile ? 10 : 16;
    $: gridPadding = isMobile ? 10 : 16;
    
    $: rowChunks = books.reduce((resultArray, item, index) => { 
        const chunkIndex = Math.floor(index / itemsPerRow);
        if(!resultArray[chunkIndex]) {
            resultArray[chunkIndex] = [];
        }
        resultArray[chunkIndex].push(item);
        return resultArray;
    }, [] as any[][]);

    $: rowHeight = (isMobile ? 186 : 220) + ($activeMosaicAttributes.length * (isMobile ? 22 : 24));
    
    let virtualizerOptions: any;
    $: virtualizerOptions = {
        count: rowChunks.length,
        getScrollElement: () => scrollContainer,
        estimateSize: () => rowHeight,
        overscan: 10,
    };

    $: virtualizer = createVirtualizer(virtualizerOptions);
    $: virtualItems = $virtualizer.getVirtualItems();
$: searchColumns = [
        { value: 'all', label: $t.grid.allColumns },
        ...$activeMosaicAttributes.map(id => {
            const key = `col_${id}` as keyof typeof $t.grid;
            return { value: id, label: $t.grid[key] || id };
        })
    ];

    $: if ($localSearchActive && isMounted) {
        tick().then(() => { localSearchInput?.focus(); });
    } else {
        localSearchQuery = ''; matchIndices = []; currentMatchIndex = -1;
    }

    onMount(() => {
        isMounted = true;
        const mediaQuery = window.matchMedia('(max-width: 768px)');
        const updateMobile = () => {
            isMobile = mediaQuery.matches;
        };
        updateMobile();
        mediaQuery.addEventListener('change', updateMobile);
        return () => {
            mediaQuery.removeEventListener('change', updateMobile);
        };
    });

    function toggleLocalSearch() { bookStore.toggleLocalSearch(); }
    function toggleCaseSensitivity() { isCaseSensitive = !isCaseSensitive; executeLocalSearch(); }

    function executeLocalSearch() {
        if (!localSearchQuery.trim()) {
            matchIndices = []; currentMatchIndex = -1; return;
        }
        const query = isCaseSensitive ? localSearchQuery : localSearchQuery.toLowerCase();
        matchIndices = books.reduce((acc: number[], book, index) => {
            let matches = false;
            if (localSearchColumn === 'all') {
                const searchableFields = $activeColumns.map(id => formatAttribute(book, id));
                matches = searchableFields.some(field => {
                    const target = isCaseSensitive ? field : field.toLowerCase();
                    return target.includes(query);
                });
            } else {
                const fieldVal = formatAttribute(book, localSearchColumn);
                const target = isCaseSensitive ? fieldVal : fieldVal.toLowerCase();
                matches = target.includes(query);
            }
            if (matches) acc.push(index);
            return acc;
        }, []);
        if (matchIndices.length > 0) { currentMatchIndex = 0; scrollToMatch(); }
        else { currentMatchIndex = -1; }
    }

    function nextMatch() {
        if (matchIndices.length === 0) return;
        currentMatchIndex = (currentMatchIndex + 1) % matchIndices.length;
        scrollToMatch();
    }

    function prevMatch() {
        if (matchIndices.length === 0) return;
        currentMatchIndex = (currentMatchIndex - 1 + matchIndices.length) % matchIndices.length;
        scrollToMatch();
    }

    function scrollToMatch() {
        if (currentMatchIndex >= 0 && currentMatchIndex < matchIndices.length) {
            const index = matchIndices[currentMatchIndex];
            $virtualizer.scrollToIndex(Math.floor(index / itemsPerRow), { align: 'center' });
            bookStore.selectedIds.set([books[index].id]);
            bookStore.selectedId.set(books[index].id);
            tick().then(() => {
                const card = document.getElementById(`mosaic-card-${books[index].id}`);
                if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
            });
        }
    }

    $: if ($focusBookId) {
        const targetId = $focusBookId;
        const idx = books.findIndex(b => b.id === targetId);
        if (idx !== -1) {
            $virtualizer?.scrollToIndex(Math.floor(idx / itemsPerRow), { align: 'center' });
            bookStore.selectedId.set(targetId);
            bookStore.selectedIds.set([targetId]);
            bookStore.clearFocusBook();
            tick().then(() => {
                document.getElementById(`mosaic-card-${targetId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            });
        }
    }
    

    function handleEmptySpaceClick(e: MouseEvent) {
        const target = e.target as HTMLElement;
        if (target.classList.contains('mosaic-wrapper') || target.classList.contains('mosaic-container')) {
            bookStore.clearSelection();
        }
    }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="mosaic-wrapper" on:click={handleEmptySpaceClick}>
    
    
    <div class="mosaic-header-container">
        <div class="sort-controls">
            <span class="sort-label">{$t.grid.sortBy}:</span>
            <div class="sort-select-wrapper">
                <DropdownSelect
                    options={sortOptions}
                    bind:value={currentSort}
                    on:change={(e) => bookStore.applySort(e.detail.value === 'none' ? undefined : e.detail.value, currentOrder)}
                />
            </div>
            <button class="icon-btn-small" on:click={toggleSortOrder} title={$t.grid.sortOrder}>
                {#if currentOrder === 'asc'}
                    <ArrowDownAZ size={16} />
                {:else}
                    <ArrowUpAZ size={16} />
                {/if}
            </button>
        </div>
        <button class="icon-btn-small" on:click={() => dispatch('openSettings', 'workspace')} style="height: 100%; padding: 0 12px; border-radius: 0; display: flex; align-items: center; justify-content: center; background: transparent; border: none; border-left: 1px solid var(--border-color); cursor: pointer; color: var(--text-muted);" title="{$t.menu.settings}">
            <Settings2 size={16} />
        </button>
    </div>

    <div class="mosaic-container" bind:this={scrollContainer} bind:clientWidth={containerWidth} style={isMobile ? '' : `zoom: ${$zoomLevel / 100}`}>
        {#if books.length === 0}
            <div class="empty-state">
                <p>{$t.common.emptyLibrary}</p>
            </div>
        {:else}
            <div style="height: {$virtualizer.getTotalSize() + (isMobile ? 84 : 0)}px; width: 100%; position: relative;">
                {#each virtualItems as virtualRow (virtualRow.index)}
                    {@const row = rowChunks[virtualRow.index]}
                    <div 
                        style="position: absolute; top: 0; left: 0; width: 100%; transform: translateY({virtualRow.start}px); display: grid; grid-template-columns: repeat({itemsPerRow}, minmax(0, 1fr)); gap: {gridGap}px; padding: {gridPadding}px; box-sizing: border-box;"
                        data-index={virtualRow.index}
                    >
                        {#each row as book (book.id)}
                            {@const index = books.indexOf(book)}
                            <!-- svelte-ignore a11y_click_events_have_key_events -->
                            <!-- svelte-ignore a11y_no_static_element_interactions -->
                            <div
                                    id="mosaic-card-{book.id}"
                                    class="book-card"
                                class:selected={$selectedIds.includes(book.id)}
                                on:click={(e) => handleSelect(e, book.id, index)}
                                on:keydown={(e) => e.key === 'Enter' && handleSelect(e, book.id, index)}
                                role="button"
                                tabindex="0"
                            >
                                <div class="cover-wrapper">
                                    <BookCover src={book.cover_url} alt={book.title} />
                                </div>
                                <div class="info">
                                    <div class="attributes-list">
                                        {#each $activeMosaicAttributes as attrId}
                                            {#if attrId === 'title'}
                                                {#if editingCellId === `${book.id}-title`}
                                                    <input type="text" autocomplete="off" class="inline-edit-input title-edit" bind:value={editValue} on:blur={() => saveEdit(book.id, 'title')} on:keydown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); e.preventDefault(); e.currentTarget.blur(); } else if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); cancelEdit(); } }} on:click={(e) => e.stopPropagation()} use:focusInput />
                                                {:else}
                                                    <h4 title={book.title || ''} on:dblclick={(e) => { e.stopPropagation(); startEdit(book.id, 'title', book.title); }}>{book.title || '\u00A0'}</h4>
                                                {/if}
                                            {:else if attrId === 'authors'}
                                                {#if editingCellId === `${book.id}-authors`}
                                                    <input type="text" autocomplete="off" class="inline-edit-input author-edit" bind:value={editValue} on:blur={() => saveEdit(book.id, 'authors')} on:keydown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); e.preventDefault(); e.currentTarget.blur(); } else if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); cancelEdit(); } }} on:click={(e) => e.stopPropagation()} use:focusInput />
                                                {:else}
                                                    <p class="attr-text authors-text" title={formatAttribute(book, 'authors')} on:dblclick={(e) => { e.stopPropagation(); startEdit(book.id, 'authors', book.authors); }}>{formatAttribute(book, 'authors') || '\u00A0'}</p>
                                                {/if}
                                            {:else}
                                                {#if editingCellId === `${book.id}-${attrId}`}
                                                    {#if getInputType(attrId) === 'checkbox'}
                                                        <div class="inline-edit-checkbox-wrapper" on:click={(e) => e.stopPropagation()}>
                                                            <input type="checkbox" bind:checked={editValue} on:blur={() => saveEdit(book.id, attrId)} on:keydown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); e.preventDefault(); e.currentTarget.blur(); } else if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); cancelEdit(); } }} on:click={(e) => e.stopPropagation()} use:focusInput />
                                                        </div>
                                                    {:else}
                                                        <input type={getInputType(attrId)} autocomplete="off" class="inline-edit-input" bind:value={editValue} on:blur={() => saveEdit(book.id, attrId)} on:keydown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); e.preventDefault(); e.currentTarget.blur(); } else if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); cancelEdit(); } }} on:click={(e) => e.stopPropagation()} use:focusInput />
                                                    {/if}
                                                {:else}
                                                    <p class="attr-text" title={formatAttribute(book, attrId)} on:dblclick={(e) => { e.stopPropagation(); startEdit(book.id, attrId, book[attrId]); }}>{formatAttribute(book, attrId) || '\u00A0'}</p>
                                                {/if}
                                            {/if}
                                        {/each}
                                    </div>
                                </div>
                            </div>
                        {/each}
                    </div>
                {/each}
            </div>
        {/if}
    </div>

    {#if $localSearchActive}
        <div class="local-search-bar">
            <span class="search-bar-icon"><Search size={16} color="var(--text-muted)" /></span>
            <div class="search-column-select">
                <DropdownSelect
                    options={searchColumns}
                    bind:value={localSearchColumn}
                    on:change={executeLocalSearch}
                    direction="up"
                />
            </div>
            <input bind:this={localSearchInput} type="text" autocomplete="off" spellcheck="false" placeholder={$t.grid.findPlaceholder} bind:value={localSearchQuery} on:input={executeLocalSearch} on:keydown={(e) => {
                if (e.key === 'Enter') {
                    nextMatch();
                } else if (e.key === 'Escape') {
                    e.preventDefault();
                    e.stopPropagation();
                    toggleLocalSearch();
                }
            }}/>
            <button class="icon-btn-small search-case-btn {isCaseSensitive ? 'active' : ''}" title={$t.filters.caseSensitive} on:click={toggleCaseSensitivity}><CaseSensitive size={16} /></button>
            {#if matchIndices.length > 0} <span class="match-count">{currentMatchIndex + 1} {$t.grid.of} {matchIndices.length}</span>
            {:else if localSearchQuery} <span class="match-count no-matches">{$t.grid.noMatches}</span> {/if}
            <div class="nav-buttons">
                <button class="icon-btn-small" on:click={prevMatch} disabled={matchIndices.length === 0}><ChevronUp size={16} /></button>
                <button class="icon-btn-small" on:click={nextMatch} disabled={matchIndices.length === 0}><ChevronDown size={16} /></button>
            </div>
            <div class="divider"></div>
            <button class="icon-btn-small close-search" on:click={toggleLocalSearch}><X size={16} /></button>
        </div>
    {/if}
</div>

<style>
    .mosaic-wrapper {
        display: flex;
        flex-direction: column;
        flex: 1;
        min-height: 0;
        height: 100%;
        background-color: var(--bg-color);
        border: 1px solid var(--border-color);
        border-radius: 4px;
        overflow: hidden;
        transition: border-color 0.2s;
    }
    .mosaic-container {
        display: grid;
        /* Layout managed by virtualizer */
        overflow-y: auto;
        flex: 1;
        background-color: var(--bg-color);
        box-sizing: border-box;
    }
    .empty-state {
        display: flex;
        justify-content: center;
        align-items: center;
        padding: 48px 24px;
        color: var(--text-muted);
        font-size: 14px;
        text-align: center;
        height: 100%;
        min-height: 200px;
    }
    .book-card {
        background: var(--panel-bg);
        border: 1px solid var(--border-color);
        border-radius: 6px;
        overflow: hidden;
        cursor: pointer;
        transition: transform 0.15s ease, box-shadow 0.15s ease;
        display: flex;
        flex-direction: column;
        box-sizing: border-box;
        outline: none;
        height: 100%;
    }
    .book-card:hover {
        border-color: var(--primary-color);
        box-shadow: 0 4px 12px rgba(79, 70, 229, 0.15);
    }
    .book-card:focus { outline: none; }
    .book-card:focus-visible {
        outline: 2px solid var(--primary-color);
        outline-offset: 2px;
    }
    .book-card.selected {
        border-color: var(--primary-color);
        background-color: var(--secondary-color);
        box-shadow: 0 0 0 1px var(--primary-color);
    }
    .local-search-bar { display: flex; align-items: center; background-color: var(--bg-color); border-top: 1px solid var(--border-color); padding: 4px 8px; gap: 8px; box-shadow: 0 -2px 4px rgba(0,0,0,0.02); z-index: 10; flex-shrink: 0; min-width: 0; overflow: hidden; }
    .search-bar-icon { display: flex; align-items: center; flex-shrink: 0; }
    .search-column-select { width: clamp(120px, 24%, 190px); min-width: 110px; flex-shrink: 1; }
    .local-search-bar input { border: none; outline: none; flex: 1 1 80px; min-width: 0; font-family: inherit; font-size: 13px; padding: 4px; background-color: transparent; color: var(--text-main); }
    .match-count { font-size: 12px; color: var(--text-muted); white-space: nowrap; flex-shrink: 0; }
    .no-matches { color: var(--danger-color); }
    .nav-buttons { display: flex; flex-shrink: 0; }
    .icon-btn-small { background: transparent; border: none; cursor: pointer; padding: 4px; color: var(--text-muted); border-radius: 4px; display: flex; align-items: center; justify-content: center; transition: background-color 0.1s; flex-shrink: 0; }
    .icon-btn-small:hover:not(:disabled) { background-color: var(--secondary-color); }
    .icon-btn-small.active { background-color: var(--primary-color); color: #ffffff; }
    .icon-btn-small.active:hover { background-color: var(--primary-hover); }
    .icon-btn-small:disabled { opacity: 0.3; cursor: not-allowed; }
    .divider { width: 1px; height: 16px; background-color: var(--border-color); margin: 0 4px; }
    .cover-wrapper {
        height: 200px;
        width: 100%;
        flex-shrink: 0;
        border-bottom: 1px solid var(--border-color);
    }
    .info {
        padding: 10px;
        flex: 1;
        display: flex;
        flex-direction: column;
        justify-content: flex-start;
        overflow: hidden;
    }
    .info h4 {
        margin: 0;
        font-size: 14px;
        font-weight: 600;
        color: var(--text-main);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
    .authors-text {
        font-weight: 500;
        color: var(--primary-color) !important;
        margin-bottom: 0 !important;
    }
    .attributes-list {
        display: flex;
        flex-direction: column;
        gap: 2px;
    }
    .attr-text {
        margin: 0;
        font-size: 11px;
        color: var(--text-muted);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .mosaic-header-container {
        display: flex;
        justify-content: space-between;
        align-items: center;
        background-color: var(--bg-color);
        border-bottom: 1px solid var(--border-color);
        padding-left: 12px;
        padding-right: 0;
        flex-shrink: 0;
        height: 40px;
        box-sizing: border-box;
        z-index: 10;
    }
    .sort-controls {
        display: flex;
        align-items: center;
        gap: 8px;
    }
    .sort-select-wrapper {
        width: 180px;
    }
    .sort-label {
        font-size: 13px;
        color: var(--text-muted);
        font-weight: 500;
        margin-left: 4px;
    }
    
    .inline-edit-input {
        width: 100%;
        background: var(--bg-color);
        border: none;
        color: var(--text-main);
        font-family: inherit;
        font-size: 13px;
        outline: none !important;
        box-shadow: inset 0 0 0 2px var(--primary-color), 0 2px 5px rgba(0,0,0,0.1);
        border-radius: 4px;
        padding: 4px 6px;
        margin: -4px -6px;
        box-sizing: border-box;
    }
    .inline-edit-input.title-edit {
        font-size: 14px;
        font-weight: 600;
        margin: 0;
    }
    .inline-edit-input.author-edit {
        font-size: 11px;
        font-weight: 500;
        color: var(--primary-color);
        margin-bottom: 8px;
    }
    .inline-edit-checkbox-wrapper {
        display: flex;
        align-items: center;
        justify-content: flex-start;
        height: 18px;
        padding-left: 4px;
    }

    @media (max-width: 768px) {
        .mosaic-container {
            -webkit-overflow-scrolling: touch;
        }
        .sort-controls {
            flex: 1;
            min-width: 0;
        }
        .sort-select-wrapper {
            flex: 1;
            min-width: 0;
            max-width: 180px;
        }
        .cover-wrapper {
            height: 156px;
        }
        .info {
            padding: 8px;
        }
        .info h4 {
            font-size: 13px;
        }
        .local-search-bar {
            flex-wrap: wrap;
            padding: 8px;
            gap: 6px;
        }
        .search-bar-icon {
            display: none;
        }
        .local-search-bar input {
            order: 1;
            flex: 1 1 160px;
            min-width: 0;
            min-height: 36px;
            padding: 6px 10px !important;
            font-size: 14px !important;
            background-color: var(--panel-bg);
            border: 1px solid var(--border-color);
            border-radius: 6px;
        }
        .local-search-bar .close-search {
            order: 2;
        }
        .search-column-select {
            order: 3;
            flex: 1 1 120px;
            width: auto;
            min-width: 0;
        }
        .local-search-bar .search-case-btn {
            order: 4;
        }
        .local-search-bar .match-count {
            order: 5;
        }
        .local-search-bar .nav-buttons {
            order: 6;
            gap: 2px;
        }
        .local-search-bar .divider {
            display: none;
        }
        .local-search-bar .icon-btn-small {
            min-width: 34px;
            min-height: 34px;
        }
    }

    @media (max-width: 420px) {
        .sort-label {
            display: none;
        }
    }

</style>