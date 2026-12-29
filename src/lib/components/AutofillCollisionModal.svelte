<script lang="ts">
    import { t } from '#lib/i18n';
    import { X, Check } from '@lucide/svelte';
    import { createEventDispatcher } from 'svelte';

    export let isOpen = false;
    export let mode: 'conflicts' | 'review' = 'conflicts';
    export let conflicts: Array<{ field: string, label: string, current: any, fetched: any, apply: boolean }> = [];

    function isEmptyValue(val: unknown): boolean {
        return Array.isArray(val) ? val.length === 0 : val === undefined || val === null || val === '';
    }

    const dispatch = createEventDispatcher();

    function close() {
        isOpen = false;
    }

    function handleKeydown(e: KeyboardEvent) {
        if (isOpen && e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            close();
        }
    }

    function applySelected() {
        const selectedUpdates = conflicts.filter(c => c.apply).map(c => ({ field: c.field, value: c.fetched }));
        dispatch('apply', selectedUpdates);
        close();
    }

    function toggleAll(e: Event) {
        const target = e.target as HTMLInputElement;
        conflicts = conflicts.map(c => ({ ...c, apply: target.checked }));
    }

    $: allChecked = conflicts.length > 0 && conflicts.every(c => c.apply);
</script>

<svelte:window on:keydown|capture={handleKeydown} />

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
                            {#each conflicts as conflict}
                                <tr>
                                    <td>
                                        <input type="checkbox" bind:checked={conflict.apply} />
                                    </td>
                                    <td class="field-name">{conflict.label}</td>
                                    <td class="old-val" class:is-empty={isEmptyValue(conflict.current)} data-label={$t.form.colCurrent}><span class="old-val-text">{isEmptyValue(conflict.current) ? $t.common.empty : (Array.isArray(conflict.current) ? conflict.current.join(', ') : conflict.current)}</span></td>
                                    <td class="new-val" data-label={$t.form.colFetched}>{Array.isArray(conflict.fetched) ? conflict.fetched.join(', ') : conflict.fetched}</td>
                                </tr>
                            {/each}
                        </tbody>
                    </table>
                </div>
            </div>

            <div class="modal-footer">
                <button type="button" class="btn-cancel" on:click={close}>{$t.common.cancel}</button>
                <button type="button" class="btn-submit" on:click={applySelected}>
                    <Check size={18} />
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

    .new-val {
        color: var(--primary-color);
        font-weight: 500;
        overflow-wrap: anywhere;
        word-break: break-word;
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
</style>