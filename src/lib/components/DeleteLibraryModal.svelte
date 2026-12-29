<script lang="ts">
    import { t } from '#lib/i18n';
    import { createEventDispatcher, onMount } from 'svelte';
    import { X } from '@lucide/svelte';

    export let error: string = '';
    
    let password = '';
    let inputRef: HTMLInputElement;
    const dispatch = createEventDispatcher();

    function handleConfirm() {
        dispatch('confirm', password);
    }

    function handleCancel() {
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
            <h2>{$t.settings.dangerZone}</h2>
            <button type="button" class="btn-close" on:click={handleCancel} aria-label={$t.common.close}><X size={20} /></button>
        </div>
        
        <div class="modal-body">
            <p>{$t.libraryManager.confirmDeleteLibrary}</p>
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
            <button type="button" class="btn-cancel" on:click={handleCancel}>
                {$t.common.cancel}
            </button>
            <button type="button" class="btn-confirm danger" on:click={handleConfirm}>
                {$t.common.confirm}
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
        padding: 18px 22px 10px 22px;
        text-align: left;
    }

    .btn-close {
        background: transparent;
        border: none;
        color: var(--text-muted);
        cursor: pointer;
        padding: 4px;
        border-radius: 4px;
        display: flex;
        align-items: center;
        justify-content: center;
    }

    .btn-close:hover {
        background-color: var(--bg-color);
        color: var(--text-main);
    }

    .modal-header h2 {
        margin: 0;
        font-size: 17px;
        font-weight: 600;
        color: var(--danger-color, #dc2626);
    }

    .modal-body {
        padding: 0 22px 20px 22px;
        text-align: left;
    }

    .modal-body p {
        margin: 0 0 16px 0;
        font-size: 14px;
        color: var(--text-muted);
        line-height: 1.5;
    }

    .password-input {
        width: 100%;
        padding: 10px;
        border: 1px solid var(--border-color);
        border-radius: 6px;
        font-family: inherit;
        font-size: 14px;
        background-color: var(--bg-color);
        color: var(--text-main);
        outline: none;
        transition: border-color 0.2s, box-shadow 0.2s;
        box-sizing: border-box;
    }

    .password-input:focus {
        border-color: var(--primary-color);
        box-shadow: 0 0 0 2px var(--focus-ring);
    }

    .error-text {
        color: #ef4444;
        font-size: 12px;
        margin: 8px 0 0 0 !important;
    }

    .modal-footer {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        padding: 14px 22px;
        background-color: var(--bg-color);
        border-top: 1px solid var(--border-color);
    }

    .modal-footer button {
        padding: 8px 16px;
        border-radius: 6px;
        font-size: 13.5px;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.2s;
        border: none;
    }

    @media (max-width: 640px) {
        .modal-footer button {
            flex: 1;
        }
    }

    .btn-cancel {
        background-color: transparent;
        color: var(--text-main);
        border: 1px solid var(--border-color);
    }

    .btn-cancel:hover {
        background-color: var(--border-color);
    }

    .btn-confirm {
        background-color: var(--primary-color);
        color: white;
    }

    .btn-confirm.danger {
        background-color: #ef4444;
    }

    .btn-confirm.danger:hover {
        background-color: #dc2626;
    }

    @keyframes backdropIn {
        from { background-color: rgba(15, 23, 42, 0); }
        to { background-color: rgba(15, 23, 42, 0.48); }
    }

    @keyframes slideUp {
        from { transform: translateY(8px) scale(0.98); }
        to { transform: translateY(0) scale(1); }
    }
</style>
