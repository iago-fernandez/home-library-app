<script lang="ts">
    import { t } from '#lib/i18n';
    import { createEventDispatcher, onMount } from 'svelte';
    import { X } from '@lucide/svelte';

    export let libraryName: string = '';
    export let targetUsername: string = '';
    export let error: string = '';
    export let isSubmitting: boolean = false;

    let password = '';
    let inputRef: HTMLInputElement;
    const dispatch = createEventDispatcher<{ confirm: string; cancel: void }>();

    function handleConfirm() {
        if (isSubmitting) return;
        dispatch('confirm', password);
    }

    function handleCancel() {
        if (isSubmitting) return;
        dispatch('cancel');
    }

    function handleKeydown(e: KeyboardEvent) {
        if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            handleCancel();
        }
    }

    onMount(() => {
        if (inputRef) {
            inputRef.focus();
        }
    });
</script>

<svelte:window on:keydown|capture={handleKeydown} />

<div class="modal-backdrop" role="presentation" on:click|self={handleCancel}>
    <div class="modal-container compact-modal" role="dialog" aria-modal="true" tabindex="-1">
        <div class="modal-header">
            <h2>{$t.libraryManager.transferTitle}</h2>
            <button type="button" class="btn-close" on:click={handleCancel} aria-label={$t.common.close}><X size={20} /></button>
        </div>

        <div class="modal-body">
            <p>{$t.libraryManager.confirmTransferLibrary(libraryName, targetUsername)}</p>
            <input
                type="password"
                bind:this={inputRef}
                bind:value={password}
                class="password-input"
                placeholder={$t.form.passwordPlaceholder}
                autocomplete="current-password"
                on:keydown={(e) => e.key === 'Enter' && handleConfirm()}
            />
            {#if error}
                <p class="error-text">{error}</p>
            {/if}
        </div>

        <div class="modal-footer">
            <button type="button" class="btn-cancel" on:click={handleCancel} disabled={isSubmitting}>
                {$t.common.cancel}
            </button>
            <button type="button" class="btn-confirm" on:click={handleConfirm} disabled={isSubmitting}>
                {isSubmitting ? $t.auth.processing : $t.libraryManager.transferBtn}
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
        background-color: rgba(15, 23, 42, 0.48);
        backdrop-filter: blur(4px);
        display: flex;
        justify-content: center;
        align-items: center;
        padding: 16px;
        box-sizing: border-box;
        z-index: 10000;
        animation: backdropIn 0.15s ease-out;
    }

    .modal-container.compact-modal {
        background-color: var(--panel-bg, #ffffff);
        opacity: 1;
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 12px;
        box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
        width: 100%;
        max-width: 400px;
        height: auto;
        overflow: hidden;
        animation: slideUp 0.15s cubic-bezier(0.16, 1, 0.3, 1);
        display: flex;
        flex-direction: column;
    }

    .modal-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 18px 20px 14px 20px;
        border-bottom: 1px solid var(--border-color, #e2e8f0);
    }

    .modal-header h2 {
        margin: 0;
        font-size: 16px;
        font-weight: 600;
        color: var(--text-main, #0f172a);
    }

    .btn-close {
        background: transparent;
        border: none;
        padding: 4px;
        border-radius: 6px;
        color: var(--text-muted, #64748b);
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
    }

    .btn-close:hover {
        background-color: var(--bg-color, #f1f5f9);
        color: var(--text-main, #0f172a);
    }

    .modal-body {
        padding: 18px 20px 20px 20px;
        display: flex;
        flex-direction: column;
        gap: 12px;
    }

    .modal-body p {
        margin: 0;
        font-size: 14px;
        line-height: 1.5;
        color: var(--text-muted, #475569);
    }

    .password-input {
        width: 100%;
        padding: 9px 12px;
        border: 1px solid var(--border-color, #cbd5e1);
        border-radius: 6px;
        font-size: 14px;
        font-family: inherit;
        color: var(--text-main, #0f172a);
        background-color: var(--panel-bg, #ffffff);
        box-sizing: border-box;
        transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }

    .password-input:focus {
        outline: none;
        border-color: var(--primary-color, #2563eb);
        box-shadow: 0 0 0 2px var(--focus-ring, rgba(37, 99, 235, 0.2));
    }

    .error-text {
        margin: 0;
        font-size: 13px;
        color: var(--danger-color, #dc2626);
    }

    .modal-footer {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        padding: 12px 20px 16px 20px;
        border-top: 1px solid var(--border-color, #e2e8f0);
        background-color: var(--bg-color, #f8fafc);
    }

    .btn-cancel,
    .btn-confirm {
        padding: 8px 14px;
        border-radius: 6px;
        font-size: 13px;
        font-weight: 500;
        cursor: pointer;
        border: 1px solid transparent;
        transition: background-color 0.15s ease, border-color 0.15s ease;
    }

    .btn-cancel {
        background-color: var(--panel-bg, #ffffff);
        border-color: var(--border-color, #cbd5e1);
        color: var(--text-main, #334155);
    }

    .btn-cancel:hover:not(:disabled) {
        background-color: var(--bg-color, #f1f5f9);
    }

    .btn-confirm {
        background-color: var(--primary-color, #2563eb);
        color: #ffffff;
    }

    .btn-confirm:hover:not(:disabled) {
        background-color: var(--primary-hover, #1d4ed8);
    }

    .btn-cancel:disabled,
    .btn-confirm:disabled {
        opacity: 0.6;
        cursor: not-allowed;
    }

    @keyframes backdropIn {
        from { background-color: rgba(15, 23, 42, 0); }
        to { background-color: rgba(15, 23, 42, 0.48); }
    }

    @keyframes slideUp {
        from { transform: translateY(8px); }
        to { transform: translateY(0); }
    }
</style>
