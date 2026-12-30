<script lang="ts">
    import { onDestroy } from 'svelte';
    import AutocompleteDropdown from './AutocompleteDropdown.svelte';

    export let value: string = '';
    export let id: string = '';
    export let required: boolean = false;
    export let autocompleteField: string | null = null;
    export let placeholder: string = '';
    export let customStyle: string = '';
    export let customClass: string = '';

    let textareaElement: HTMLTextAreaElement;
    let isAutocompleteOpen = false;
    let autocompleteComponent: AutocompleteDropdown;
    let blurTimer: ReturnType<typeof setTimeout>;

    onDestroy(() => {
        clearTimeout(blurTimer);
    });

    function handleKeydown(event: KeyboardEvent) {
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            if (isAutocompleteOpen) {
                isAutocompleteOpen = false;
            } else {
                textareaElement.blur();
            }
            return;
        }
        if (isAutocompleteOpen && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
            if (autocompleteComponent) {
                autocompleteComponent.handleKeydown(event);
            }
            return;
        }
        if (isAutocompleteOpen && event.key === 'Enter') {
            if (autocompleteComponent) {
                autocompleteComponent.handleKeydown(event);
            }
            return;
        }
    }

    function handleInput() {
        if (autocompleteField) {
            isAutocompleteOpen = true;
        }
    }

    function handleFocus() {
        clearTimeout(blurTimer);
        if (autocompleteField) {
            isAutocompleteOpen = true;
        }
    }

    function handleBlur() {
        blurTimer = setTimeout(() => {
            isAutocompleteOpen = false;
        }, 150);
    }

    function handleSelect(event: CustomEvent<string>) {
        value = event.detail;
        isAutocompleteOpen = false;
        textareaElement.focus();
    }
</script>

<div class="textarea-wrapper">
    <div class="textarea-container" data-replicated-value={(value || '') + '\n'}>
        <textarea
                {id}
                bind:value
                {required}
                bind:this={textareaElement}
                on:input={handleInput}
                on:focus={handleFocus}
                on:blur={handleBlur}
                on:keydown={handleKeydown}
                rows="1"
                autocomplete="off"
                {placeholder}
                class={customClass}
                style={customStyle}
        ></textarea>
    </div>
    
    {#if autocompleteField}
        <AutocompleteDropdown
            bind:this={autocompleteComponent}
            field={autocompleteField}
            query={value || ''}
            bind:isOpen={isAutocompleteOpen}
            on:select={handleSelect}
        />
    {/if}
</div>

<style>
    .textarea-wrapper {
        position: relative;
        width: 100%;
        display: flex;
        flex-direction: column;
    }

    .textarea-container {
        display: grid;
        width: 100%;
    }

    .textarea-container::after {
        content: attr(data-replicated-value);
        white-space: pre-wrap;
        visibility: hidden;
        grid-area: 1 / 1 / 2 / 2;
        padding: 8px;
        border: 1px solid transparent;
        font-family: inherit;
        font-size: 13px;
        line-height: 1.45;
        overflow-wrap: break-word;
        word-break: break-word;
        min-height: 35px;
        box-sizing: border-box;
    }

    textarea {
        grid-area: 1 / 1 / 2 / 2;
        width: 100%;
        padding: 8px;
        border: 1px solid var(--border-color, #cbd5e1);
        border-radius: 4px;
        font-family: inherit;
        font-size: 13px;
        line-height: 1.45;
        overflow-wrap: break-word;
        word-break: break-word;
        box-sizing: border-box;
        background-color: var(--panel-bg, #ffffff);
        color: var(--text-main, #334155);
        resize: none;
        overflow: hidden;
        min-height: 35px;
        margin: 0;
        outline: 2px solid transparent;
        outline-offset: 0px;
        transition: border-color 0.2s, outline-color 0.2s;
    }

    textarea:focus {
        outline: 2px solid var(--focus-ring, rgba(59, 130, 246, 0.2));
        outline-offset: 0px;
        border-color: var(--input-focus, #3b82f6);
    }

    @media (max-width: 768px) {
        .textarea-container::after {
            padding: 12px;
            font-size: 16px;
            min-height: 44px;
        }
    }
</style>
