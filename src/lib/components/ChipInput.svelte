<script lang="ts">
    import { onDestroy } from 'svelte';
    import { X } from '@lucide/svelte';
    import { t } from '#lib/i18n';

    import AutocompleteDropdown from './AutocompleteDropdown.svelte';

    export let id: string;
    export let values: string[] = [];
    export let placeholder: string = '';
    export let autocompleteField: string | null = null;

    let inputValue = '';
    let inputElement: HTMLInputElement;
    let isAutocompleteOpen = false;
    let autocompleteComponent: AutocompleteDropdown;
    let blurTimer: ReturnType<typeof setTimeout>;

    function normalizeChipKey(val: string): string {
        return val
            .trim()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase();
    }

    function commitInputValue(): boolean {
        const trimmed = inputValue.trim();
        if (!trimmed) return false;
        const targetKey = normalizeChipKey(trimmed);
        if (!values.some((v) => normalizeChipKey(v) === targetKey)) {
            values = [...values, trimmed];
        }
        inputValue = '';
        return true;
    }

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
                inputElement.blur();
            }
            return;
        }

        if (isAutocompleteOpen && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
            if (autocompleteComponent) {
                autocompleteComponent.handleKeydown(event);
            }
            return;
        }

        if (event.key === 'Enter') {
            if (isAutocompleteOpen && autocompleteComponent) {
                const handled = autocompleteComponent.handleKeydown(event);
                if (handled) return;
            }
            event.preventDefault();
            event.stopPropagation();
            if (inputValue.trim() !== '') {
                commitInputValue();
                isAutocompleteOpen = false;
            } else {
                isAutocompleteOpen = false;
                inputElement.blur();
            }
        } else if (event.key === 'Tab') {
            if (inputValue.trim() !== '') {
                commitInputValue();
                isAutocompleteOpen = false;
            }
        } else if (event.key === 'Backspace' && inputValue === '' && values.length > 0) {
            values = values.slice(0, -1);
        }
    }

    function removeValue(indexToRemove: number) {
        values = values.filter((_, index) => index !== indexToRemove);
        inputElement.focus();
    }

    function clearAllValues() {
        values = [];
        inputValue = '';
        isAutocompleteOpen = false;
        inputElement.focus();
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

    function handleBlur(event: FocusEvent) {
        const related = event.relatedTarget as HTMLElement | null;
        if (related?.closest('.autocomplete-dropdown')) {
            // Delay closing so selection clicks inside the dropdown can fire
            blurTimer = setTimeout(() => {
                isAutocompleteOpen = false;
            }, 150);
            return;
        }
        clearTimeout(blurTimer);
        commitInputValue();
        isAutocompleteOpen = false;
    }

    function handleSelect(event: CustomEvent<string>) {
        const selected = event.detail.trim();
        if (selected) {
            const targetKey = normalizeChipKey(selected);
            if (!values.some((v) => normalizeChipKey(v) === targetKey)) {
                values = [...values, selected];
            }
        }
        inputValue = '';
        isAutocompleteOpen = false;
        inputElement.focus();
    }
</script>

<div
        class="chip-input-container"
        role="presentation"
        on:click={() => inputElement.focus()}
>
    {#each values as val, index}
        <div class="chip">
            <span class="chip-text">{val}</span>
            <button
                type="button"
                class="chip-remove"
                aria-label={`${$t.common.delete} ${val}`}
                on:click|stopPropagation={() => removeValue(index)}
            >
                <X size={12} strokeWidth={2.5} />
            </button>
        </div>
    {/each}
    <input
            bind:this={inputElement}
            {id}
            type="text"
            bind:value={inputValue}
            on:keydown={handleKeydown}
            on:keypress={(e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    e.stopPropagation();
                }
            }}
            on:input={handleInput}
            on:focus={handleFocus}
            on:blur={handleBlur}
            {placeholder}
            class="chip-input"
            autocomplete="off"
    />
    {#if values.length >= 2}
        <button
            type="button"
            class="chip-clear-all"
            on:click|stopPropagation={clearAllValues}
            title={$t.common.clear}
            aria-label={$t.common.clear}
        >
            {$t.common.clear}
        </button>
    {/if}
    {#if autocompleteField}
        <AutocompleteDropdown
            bind:this={autocompleteComponent}
            field={autocompleteField}
            query={inputValue}
            excludeValues={values}
            bind:isOpen={isAutocompleteOpen}
            on:select={handleSelect}
        />
    {/if}
</div>

<style>
    .chip-input-container {
        position: relative;
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        padding: 4px 8px;
        border: 1px solid var(--border-color);
        border-radius: 4px;
        background-color: var(--panel-bg);
        min-height: 35px;
        align-items: center;
        cursor: text;
        transition: border-color 0.2s, outline-color 0.2s;
        outline: 2px solid transparent;
        outline-offset: 0px;
    }

    .chip-input-container:focus-within {
        outline: 2px solid var(--focus-ring);
        outline-offset: 0px;
        border-color: var(--input-focus);
    }

    .chip {
        display: flex;
        align-items: center;
        background-color: var(--bg-color);
        border: 1px solid var(--border-color);
        border-radius: 4px;
        padding: 2px 6px 2px 8px;
        font-size: 12px;
        color: var(--text-main);
        gap: 4px;
    }

    .chip-text {
        word-break: break-word;
        white-space: normal;
    }

    .chip-remove {
        display: flex;
        align-items: center;
        justify-content: center;
        background: transparent;
        border: none;
        border-radius: 3px;
        width: 16px;
        height: 16px;
        color: var(--text-muted);
        cursor: pointer;
        padding: 0;
        transition: background-color 0.1s;
    }

    .chip-remove:hover {
        background-color: var(--border-color);
        color: var(--danger-color);
    }

    .chip-input {
        flex: 1;
        min-width: 120px;
        border: none;
        outline: none;
        background: transparent;
        font-family: inherit;
        font-size: 13px;
        color: var(--text-main);
        padding: 4px 0;
        margin: 0;
    }

    .chip-clear-all {
        margin-left: auto;
        align-self: center;
        background: transparent;
        border: none;
        border-radius: 4px;
        padding: 2px 6px;
        font-size: 11.5px;
        font-weight: 500;
        font-family: inherit;
        color: var(--text-muted);
        cursor: pointer;
        flex-shrink: 0;
        transition: color 0.15s ease, background-color 0.15s ease;
    }

    .chip-clear-all:hover {
        color: var(--danger-color);
        background-color: color-mix(in srgb, var(--danger-color) 8%, transparent);
    }
</style>
