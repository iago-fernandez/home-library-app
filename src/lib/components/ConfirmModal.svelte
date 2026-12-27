<script lang="ts">
    import { dialogStore } from '#lib/stores/dialog';
    import { AlertTriangle, Info } from 'lucide-svelte';
    import { t } from '#lib/i18n';

    function handleConfirm() {
        dialogStore.closeChoice('confirm');
    }

    function handleDiscard() {
        dialogStore.closeChoice('discard');
    }

    function handleCancel() {
        dialogStore.closeChoice('cancel');
    }

    function handleKeydown(e: KeyboardEvent) {
        if (!$dialogStore.isOpen) return;
        if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            handleCancel();
        } else if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
            const active = document.activeElement;
            if (active instanceof HTMLButtonElement && active.closest('.modal-container')) {
                active.click();
            } else {
                handleConfirm();
            }
        }
    }
</script>

<svelte:window on:keydown|capture={handleKeydown} />

{#if $dialogStore.isOpen}
    <div class="modal-backdrop" role="presentation" on:click={handleCancel}>
        <div class="modal-container compact-modal" role="dialog" aria-modal="true" tabindex="-1" on:click|stopPropagation on:keydown|stopPropagation>
            <div class="modal-header" class:danger={$dialogStore.isDanger}>
                <div class="icon-wrapper">
                    {#if $dialogStore.isDanger}
                        <AlertTriangle size={24} />
                    {:else}
                        <Info size={24} />
                    {/if}
                </div>
                <h2>{$dialogStore.title}</h2>
            </div>
            
            <div class="modal-body">
                <p>{$dialogStore.message}</p>
            </div>
            
            <div class="modal-footer">
                <button type="button" class="btn-cancel" on:click={handleCancel}>
                    {$dialogStore.cancelText || $t.common.cancel}
                </button>
                {#if $dialogStore.discardText}
                    <button type="button" class="btn-discard" on:click={handleDiscard}>
                        {$dialogStore.discardText}
                    </button>
                {/if}
                <button type="button" class="btn-confirm" class:danger={$dialogStore.isDanger} on:click={handleConfirm}>
                    {$dialogStore.confirmText || $t.common.confirm}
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
        background-color: rgba(15, 23, 42, 0.48);
        backdrop-filter: blur(4px);
        display: flex;
        justify-content: center;
        align-items: center;
        padding: 16px;
        box-sizing: border-box;
        z-index: 9999;
        animation: backdropIn 0.15s ease-out;
    }

    .modal-container.compact-modal {
        background-color: var(--panel-bg, #ffffff);
        opacity: 1;
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 12px;
        box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.12), 0 10px 10px -5px rgba(0, 0, 0, 0.05);
        width: 100%;
        max-width: 400px;
        height: auto;
        overflow: hidden;
        animation: slideUp 0.15s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .modal-header {
        display: flex;
        flex-direction: column;
        align-items: center;
        padding: 24px 24px 8px 24px;
        text-align: center;
    }

    .icon-wrapper {
        width: 48px;
        height: 48px;
        border-radius: 50%;
        background-color: var(--secondary-color, #f0f9ff);
        color: var(--primary-color, #0ea5e9);
        display: flex;
        justify-content: center;
        align-items: center;
        margin-bottom: 16px;
    }

    .modal-header.danger .icon-wrapper {
        background-color: #fef2f2;
        color: #ef4444;
    }

    .modal-header h2 {
        margin: 0;
        font-size: 18px;
        font-weight: 600;
        color: var(--text-main, #0f172a);
    }

    .modal-body {
        padding: 0 24px 24px 24px;
        text-align: center;
    }

    .modal-body p {
        margin: 0;
        font-size: 14px;
        color: var(--text-muted, #64748b);
        line-height: 1.5;
    }

    .modal-footer {
        display: flex;
        gap: 12px;
        padding: 16px 24px;
        background-color: var(--bg-color, #f8fafc);
        border-top: 1px solid var(--border-color, #e2e8f0);
    }

    button {
        flex: 1;
        padding: 10px 16px;
        border-radius: 6px;
        font-size: 14px;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.2s;
        border: none;
    }

    .btn-cancel {
        background-color: transparent;
        color: var(--text-main, #334155);
        border: 1px solid var(--border-color, #cbd5e1);
    }

    .btn-cancel:hover {
        background-color: var(--border-color, #e2e8f0);
    }

    .btn-discard {
        background-color: transparent;
        color: #dc2626;
        border: 1px solid #fca5a5;
    }

    .btn-discard:hover {
        background-color: #fef2f2;
    }

    .btn-confirm {
        background-color: var(--primary-color, #0ea5e9);
        color: white;
    }

    .btn-confirm:hover {
        background-color: var(--primary-hover, #0284c7);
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
