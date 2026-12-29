<script lang="ts">
    import { onDestroy, createEventDispatcher } from 'svelte';
    import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
    import { X } from '@lucide/svelte';
    import { t } from '#lib/i18n';

    export let isOpen: boolean = false;

    const dispatch = createEventDispatcher();
    const scannerId = 'barcode-scanner-container';
    const supportedFormats = [
        Html5QrcodeSupportedFormats.EAN_13,
        Html5QrcodeSupportedFormats.EAN_8,
        Html5QrcodeSupportedFormats.UPC_A,
        Html5QrcodeSupportedFormats.UPC_E,
        Html5QrcodeSupportedFormats.CODE_128,
        Html5QrcodeSupportedFormats.QR_CODE
    ];

    let html5QrCode: Html5Qrcode | null = null;
    let cameraError = '';
    let hasScanned = false;

    $: if (isOpen && !html5QrCode) {
        cameraError = '';
        hasScanned = false;
        setTimeout(startScanner, 80);
    } else if (!isOpen && html5QrCode) {
        stopScanner();
    }

    async function startScanner() {
        if (!isOpen || html5QrCode) return;
        try {
            html5QrCode = new Html5Qrcode(scannerId, {
                formatsToSupport: supportedFormats,
                experimentalFeatures: {
                    useBarCodeDetectorIfSupported: true
                },
                verbose: false
            });
            await html5QrCode.start(
                { facingMode: 'environment' },
                {
                    fps: 15,
                    qrbox: (viewfinderWidth: number, viewfinderHeight: number) => ({
                        width: Math.min(Math.floor(viewfinderWidth * 0.85), 320),
                        height: Math.min(Math.floor(viewfinderHeight * 0.45), 180)
                    })
                },
                (decodedText) => {
                    if (hasScanned) return;
                    hasScanned = true;
                    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
                        navigator.vibrate(60);
                    }
                    dispatch('scan', decodedText.trim());
                    close();
                },
                () => {
                    // Ignore per-frame misses while scanning
                }
            );
        } catch (err) {
            console.error('Camera access error:', err);
            cameraError = $t.form.cameraAccessError;
            html5QrCode = null;
        }
    }

    async function stopScanner() {
        if (html5QrCode) {
            try {
                if (html5QrCode.isScanning) {
                    await html5QrCode.stop();
                }
                html5QrCode.clear();
            } catch (error) {
                console.error("Failed to clear html5Qrcode.", error);
            }
            html5QrCode = null;
        }
    }

    function close() {
        isOpen = false;
        dispatch('close');
    }

    function handleKeydown(e: KeyboardEvent) {
        if (isOpen && e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            close();
        }
    }

    onDestroy(() => {
        stopScanner();
    });
</script>

<svelte:window on:keydown|capture={handleKeydown} />

{#if isOpen}
    <div class="modal-backdrop" role="presentation" on:click|self={close}>
        <div class="modal-content" role="dialog" aria-modal="true" tabindex="-1">
            <div class="modal-header">
                <h3>{$t.form.scanBarcode}</h3>
                <button type="button" class="close-btn" on:click={close} aria-label={$t.common.close}>
                    <X size={20} />
                </button>
            </div>
            
            <div class="scanner-wrapper">
                <div id={scannerId}></div>
                {#if cameraError}
                    <div class="camera-error">
                        {cameraError}
                    </div>
                {/if}
            </div>
            
            <div class="modal-footer">
                <button type="button" class="btn-cancel" on:click={close}>{$t.common.cancel}</button>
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
        animation: backdropIn 0.15s ease-out;
    }

    .modal-content {
        background-color: var(--panel-bg);
        border-radius: 8px;
        width: 100%;
        max-width: 500px;
        max-height: 90vh;
        display: flex;
        flex-direction: column;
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
    }

    .modal-header h3 {
        margin: 0;
        font-size: 18px;
        color: var(--text-main);
    }

    .close-btn {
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

    .close-btn:hover {
        background-color: var(--bg-color);
        color: var(--danger-color);
    }

    .scanner-wrapper {
        position: relative;
        background-color: #000;
        width: 100%;
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        min-height: 300px;
    }

    .camera-error {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        color: var(--danger-color);
        background: var(--panel-bg);
        padding: 16px;
        border-radius: 8px;
        text-align: center;
        width: 80%;
    }

    .modal-footer {
        display: flex;
        justify-content: flex-end;
        align-items: center;
        padding: 16px 20px;
        border-top: 1px solid var(--border-color);
        background: var(--panel-bg);
    }

    .btn-cancel {
        padding: 8px 16px;
        background-color: transparent;
        color: var(--text-main);
        border: 1px solid var(--border-color);
        border-radius: 4px;
        cursor: pointer;
        font-family: inherit;
        font-size: 14px;
        font-weight: 500;
        transition: all 0.2s;
    }

    .btn-cancel:hover {
        background-color: var(--bg-color);
    }

    @keyframes backdropIn {
        from { background-color: rgba(15, 23, 42, 0); }
        to { background-color: rgba(15, 23, 42, 0.55); }
    }

    @keyframes slideUp {
        from { transform: translateY(8px); }
        to { transform: translateY(0); }
    }

    /* Clean up html5-qrcode injected styles */
    :global(#barcode-scanner-container) {
        border: none !important;
        width: 100% !important;
    }
    :global(#barcode-scanner-container video) {
        width: 100% !important;
        max-height: 60vh !important;
        object-fit: cover !important;
    }
</style>
