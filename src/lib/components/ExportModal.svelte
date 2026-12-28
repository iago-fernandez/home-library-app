<script lang="ts">
    import { createEventDispatcher } from 'svelte';
    import { bookStore } from '#lib/stores/book';
    import { activeColumns, availableColumns, activeDateFormat } from '#lib/stores/preferences';
    import { apiClient } from '#lib/api/client';
    import { X, AlertTriangle, GripVertical } from 'lucide-svelte';
    import { t, locale } from '#lib/i18n';
    import { formatDate } from '#lib/utils/date';

    const dispatch = createEventDispatcher();

    let selectedFormat: 'csv' | 'xml' | 'pdf' = 'csv';
    const selectedIds = bookStore.selectedIds;
    const filterConfig = bookStore.filterConfig;
    const sortConfig = bookStore.sortConfig;
    const orderConfig = bookStore.orderConfig;

    let exportScope: 'view' | 'selected' = $selectedIds.length > 0 ? 'selected' : 'view';

    $: availableColumnsFiltered = availableColumns.filter(c => c.id !== 'cover_url');
    let columnsToExport = $activeColumns.filter(c => c !== 'cover_url');
    let isExporting = false;

    $: previewData = exportScope === 'selected'
        ? $bookStore.filter(b => $selectedIds.includes(b.id)).slice(0, 3)
        : $bookStore.slice(0, 3);

    $: isPdfLimitExceeded = selectedFormat === 'pdf' && columnsToExport.length > 7;

    function handleKeydown(e: KeyboardEvent) {
        if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            dispatch('close');
        }
    }

    function toggleColumn(colId: string) {
        if (columnsToExport.includes(colId)) {
            columnsToExport = columnsToExport.filter(id => id !== colId);
        } else {
            columnsToExport = [...columnsToExport, colId];
        }
    }

    function getColumnLabel(id: string, tObj: any): string {
        const key = 'col_' + id;
        return (tObj.grid && tObj.grid[key]) || availableColumnsFiltered.find(c => c.id === id)?.label || id;
    }

    function getCellData(book: any, colId: string, tObj: any): string {
        if (!book) return '';
        const val = book[colId];
        if (colId === 'read_status' && typeof val === 'string' && tObj.form) {
            const statusMap: Record<string, string> = {
                unread: tObj.form.statusUnread,
                reading: tObj.form.statusReading,
                read: tObj.form.statusRead,
                dnf: tObj.form.statusDnf
            };
            return statusMap[val] || val;
        }
        if (Array.isArray(val)) return val.join(', ');
        if (typeof val === 'boolean') return val ? tObj.common.yes : tObj.common.no;
        if (val && (colId.includes('date') || colId.endsWith('_at'))) {
            return formatDate(val, $activeDateFormat, $locale || 'en', colId);
        }
        return val ? String(val) : '';
    }

    async function executeExport() {
        isExporting = true;
        try {
            const payload = {
                filters: {
                    limit: exportScope === 'selected' ? $selectedIds.length : 100000,
                    offset: 0,
                    sort_by: $sortConfig,
                    sort_order: $orderConfig,
                    query: $filterConfig || undefined
                },
                columns: columnsToExport,
                specific_ids: exportScope === 'selected' && $selectedIds.length > 0 ? $selectedIds : null,
                column_labels: Object.fromEntries(columnsToExport.map(id => [id, getColumnLabel(id, $t)])),
                date_format: $activeDateFormat
            };

            const now = new Date();
            const pad = (n: number) => n.toString().padStart(2, '0');
            const dateStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}`;
            const prefix = $t.exportManager?.filenamePrefix || 'export';
            const filename = `${prefix}-${dateStr}`;

            await apiClient.exportData(selectedFormat, payload, filename);
            dispatch('close');
        } catch (error) {
            console.error(error);
        } finally {
            isExporting = false;
        }
    }

    let draggedIndex: number | null = null;

    function handleDragStart(e: DragEvent, index: number) {
        draggedIndex = index;
        if (e.dataTransfer) {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', index.toString());
        }
    }

    function handleDragOver(e: DragEvent) {
        e.preventDefault();
        if (e.dataTransfer) {
            e.dataTransfer.dropEffect = 'move';
        }
    }

    function handleDrop(e: DragEvent, targetIndex: number) {
        e.preventDefault();
        if (draggedIndex === null || draggedIndex === targetIndex) return;

        const newCols = [...columnsToExport];
        const [removed] = newCols.splice(draggedIndex, 1);
        newCols.splice(targetIndex, 0, removed);
        columnsToExport = newCols;
        
        draggedIndex = null;
    }
</script>

<svelte:window on:keydown|capture={handleKeydown} />

<div class="modal-backdrop" on:click|self={() => dispatch('close')} role="presentation">
    <div class="modal-content" role="dialog" aria-modal="true" tabindex="-1">
        <div class="modal-header">
            <h2>{$t.exportManager.title}</h2>
            <button type="button" class="icon-btn" on:click={() => dispatch('close')} aria-label={$t.common.close}><X size={20} /></button>
        </div>

        <div class="modal-body">
            <div class="config-section">
                <div class="export-cfg-box">
                    <h3>{$t.exportManager.format}</h3>
                    <div class="export-btn-group">
                        <button type="button" class="toggle-btn" class:active={selectedFormat === 'csv'} on:click={() => selectedFormat = 'csv'}>CSV</button>
                        <button type="button" class="toggle-btn" class:active={selectedFormat === 'xml'} on:click={() => selectedFormat = 'xml'}>XML</button>
                        <button type="button" class="toggle-btn" class:active={selectedFormat === 'pdf'} on:click={() => selectedFormat = 'pdf'}>PDF</button>
                    </div>

                    {#if selectedFormat === 'pdf'}
                        <div class="pdf-warning" class:critical={isPdfLimitExceeded}>
                            <AlertTriangle size={16} />
                            <p>{$t.exportManager.pdfWarningPrefix} <strong>{columnsToExport.length}</strong> {$t.exportManager.pdfWarningSuffix}</p>
                        </div>
                    {/if}
                </div>

                <div class="export-cfg-box">
                    <h3>{$t.exportManager.scope}</h3>
                    <div class="export-btn-group">
                        <button type="button" class="toggle-btn" class:active={exportScope === 'view'} on:click={() => exportScope = 'view'}>{$t.exportManager.currentView}</button>
                        <button type="button" class="toggle-btn" class:active={exportScope === 'selected'} disabled={$selectedIds.length === 0} on:click={() => exportScope = 'selected'}>
                            {$t.exportManager.selectedScope} ({$selectedIds.length})
                        </button>
                    </div>
                </div>
            </div>

            <div class="export-cols-wrapper">
                <h3>{$t.exportManager.activeColumns}</h3>
                <div class="columns-list">
                    {#each columnsToExport as colId, index}
                        <div class="column-item"
                             role="button"
                             tabindex="0"
                             draggable="true"
                             on:dragstart={(e) => handleDragStart(e, index)}
                             on:dragover={handleDragOver}
                             on:drop={(e) => handleDrop(e, index)}
                             class:dragging={draggedIndex === index}>
                            <div class="drag-handle" title={$t.grid?.dragToReorder || 'Drag to reorder'}>
                                <GripVertical size={16} />
                                {getColumnLabel(colId, $t)}
                            </div>
                            <button type="button" class="icon-btn-small remove" on:click={() => toggleColumn(colId)}><X size={14} /></button>
                        </div>
                    {/each}
                </div>

                <h3>{$t.exportManager.availableColumns}</h3>
                <div class="available-columns">
                    {#each availableColumnsFiltered.filter(c => !columnsToExport.includes(c.id)) as col}
                        <button type="button" class="chip-btn" on:click={() => toggleColumn(col.id)}>+ {getColumnLabel(col.id, $t)}</button>
                    {/each}
                </div>
            </div>

            <div class="preview-section">
                <h3>{$t.exportManager.dataMatrixPreview}</h3>
                <div class="table-container">
                    <table>
                        <thead>
                        <tr>
                            {#each columnsToExport as colId}
                                <th>{getColumnLabel(colId, $t)}</th>
                            {/each}
                        </tr>
                        </thead>
                        <tbody>
                        {#each previewData as row}
                            <tr>
                                {#each columnsToExport as colId}
                                    <td>{getCellData(row, colId, $t)}</td>
                                {/each}
                            </tr>
                        {/each}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>

        <div class="modal-footer">
            <button type="button" class="btn-secondary" on:click={() => dispatch('close')}>{$t.common.cancel}</button>
            <button type="button" class="btn-primary" on:click={executeExport} disabled={isExporting || columnsToExport.length === 0}>
                {isExporting ? $t.exportManager.exportingState : $t.exportManager.exportAction}
            </button>
        </div>
    </div>
</div>

<style>
    .modal-backdrop {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.5);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 2000;
    }

    .modal-content {
        background: var(--panel-bg);
        width: 900px;
        max-width: 95vw;
        height: 80vh;
        border-radius: 8px;
        display: flex;
        flex-direction: column;
        box-shadow: 0 10px 25px rgba(0,0,0,0.2);
        overflow: hidden;
    }

    .modal-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 16px 24px;
        border-bottom: 1px solid var(--border-color);
    }

    .modal-header h2 {
        margin: 0;
        font-size: 18px;
        color: var(--text-main);
    }

    .icon-btn {
        background: none;
        border: none;
        cursor: pointer;
        color: var(--text-muted);
        display: flex;
        padding: 4px;
        border-radius: 4px;
    }

    .icon-btn:hover {
        background: var(--bg-color);
        color: var(--text-main);
    }

    .modal-body {
        flex: 1;
        overflow-y: auto;
        padding: 24px;
        display: grid;
        grid-template-columns: 300px minmax(0, 1fr);
        gap: 24px;
    }

    .config-section {
        display: flex;
        flex-direction: column;
        gap: 24px;
        min-width: 0;
        max-width: 100%;
        box-sizing: border-box;
    }

    .export-cols-wrapper {
        min-width: 0;
        max-width: 100%;
    }

    .export-cfg-box h3, .export-cols-wrapper h3, .preview-section h3 {
        margin: 0 0 12px 0;
        font-size: 14px;
        color: var(--text-main);
        text-transform: uppercase;
        letter-spacing: 0.5px;
    }

    .export-btn-group {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
    }

    .toggle-btn {
        flex: 1;
        padding: 8px;
        border: 1px solid var(--button-border);
        background: var(--button-bg);
        border-radius: 4px;
        cursor: pointer;
        font-size: 13px;
        color: var(--text-main);
        transition: all 0.2s;
    }

    .toggle-btn.active {
        background: var(--primary-color);
        color: white;
        border-color: var(--primary-color);
    }

    .toggle-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
    }

    .pdf-warning {
        background-color: #FEF3C7; /* Amber 100 */
        border: 1px solid #FCD34D; /* Amber 300 */
        padding: 6px 10px;
        margin-top: 12px;
        font-size: 11px;
        font-weight: 500;
        color: #92400E; /* Amber 800 */
        display: flex;
        gap: 12px;
        align-items: center;
        border-radius: 8px;
    }
    
    .pdf-warning :global(svg) {
        color: #D97706; /* Amber 600 */
        flex-shrink: 0;
    }

    .pdf-warning p {
        margin: 0;
        line-height: 1.4;
    }

    .pdf-warning.critical {
        background-color: #FEE2E2; /* Red 100 */
        border-color: #FCA5A5; /* Red 300 */
        color: #991B1B; /* Red 800 */
    }
    
    .pdf-warning.critical :global(svg) {
        color: #DC2626; /* Red 600 */
    }

    .columns-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-bottom: 24px;
    }

    .column-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 8px 12px;
        background: var(--panel-bg);
        border: 1px solid var(--border-color);
        border-radius: 4px;
        font-size: 13px;
        color: var(--text-main);
        transition: transform 0.2s, box-shadow 0.2s;
    }

    .column-item.dragging {
        opacity: 0.5;
        background-color: var(--secondary-color);
        border-style: dashed;
    }

    .drag-handle {
        display: flex;
        align-items: center;
        gap: 8px;
        cursor: grab;
        color: var(--text-main);
    }

    .drag-handle:active {
        cursor: grabbing;
    }

    .icon-btn-small {
        background: none;
        border: none;
        cursor: pointer;
        color: var(--text-muted);
        padding: 2px;
        border-radius: 2px;
    }

    .icon-btn-small:hover:not(:disabled) {
        background: var(--bg-color);
        color: var(--text-main);
    }

    .icon-btn-small.remove:hover {
        color: var(--danger-color);
    }

    .icon-btn-small:disabled {
        opacity: 0.3;
        cursor: default;
    }

    .available-columns {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
    }

    .chip-btn {
        background: var(--bg-color);
        border: 1px solid var(--border-color);
        padding: 4px 10px;
        border-radius: 4px;
        font-size: 12px;
        cursor: pointer;
        color: var(--text-muted);
    }

    .chip-btn:hover {
        background: var(--secondary-color);
        border-color: var(--primary-color);
        color: var(--primary-color);
    }

    .preview-section {
        grid-column: 1 / -1;
        min-width: 0;
        max-width: 100%;
        margin-top: 12px;
        border-top: 1px solid var(--border-color);
        padding-top: 24px;
    }

    .table-container {
        max-width: 100%;
        overflow-x: auto;
        border: 1px solid var(--border-color);
        border-radius: 4px;
    }

    table {
        width: 100%;
        border-collapse: collapse;
        font-size: 12px;
        text-align: left;
    }

    th, td {
        padding: 8px 12px;
        border-bottom: 1px solid var(--border-color);
        white-space: nowrap;
        max-width: 200px;
        overflow: hidden;
        text-overflow: ellipsis;
        color: var(--text-main);
    }

    th {
        background: var(--bg-color);
        font-weight: 600;
        color: var(--text-main);
    }

    .modal-footer {
        display: flex;
        justify-content: flex-end;
        gap: 12px;
        padding: 16px 24px;
        border-top: 1px solid var(--border-color);
        background: var(--panel-bg);
    }

    .btn-secondary {
        padding: 8px 16px;
        border: 1px solid var(--button-border);
        background: var(--button-bg);
        color: var(--text-main);
        border-radius: 4px;
        cursor: pointer;
        font-size: 14px;
    }

    .btn-secondary:hover {
        background: var(--button-hover);
        border-color: var(--accent-color);
    }

    .btn-primary {
        padding: 8px 16px;
        border: none;
        background: var(--primary-color);
        color: white;
        border-radius: 4px;
        cursor: pointer;
        font-size: 14px;
    }

    .btn-primary:disabled {
        opacity: 0.6;
        cursor: not-allowed;
    }

    @media (max-width: 768px) {
        .modal-header {
            padding: 14px 16px;
        }

        .modal-body {
            grid-template-columns: minmax(0, 1fr);
            height: auto;
            padding: 16px;
            gap: 0;
            overflow-x: hidden;
        }

        .config-section {
            gap: 0;
        }

        .export-btn-group {
            background-color: var(--bg-color);
            padding: 4px;
            border-radius: 8px;
            gap: 4px;
            width: 100%;
            flex-wrap: wrap;
            box-sizing: border-box;
        }

        .toggle-btn {
            flex: 1;
            padding: 8px 4px;
            background: transparent;
            border: none;
            justify-content: center;
            border-radius: 6px;
            box-shadow: none;
            text-align: center;
            min-width: 0;
            color: var(--text-main);
        }

        .toggle-btn.active {
            background: var(--panel-bg);
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
            color: var(--primary-color);
            border: none;
        }

        .export-cfg-box,
        .export-cols-wrapper {
            background: transparent;
            border: none;
            border-bottom: 1px solid var(--border-color);
            border-radius: 0;
            box-shadow: none;
            padding: 16px 0;
            box-sizing: border-box;
            max-width: 100%;
        }

        .export-cfg-box:first-child {
            padding-top: 4px;
        }

        .modal-footer {
            padding: 16px;
            flex-direction: row;
            width: 100%;
            box-sizing: border-box;
        }

        .modal-footer button {
            flex: 1;
        }
    }
</style>