<script lang="ts">
    import { createEventDispatcher, onDestroy } from 'svelte';
    import { apiClient } from '../api/client';
    import { autocompleteLimit } from '../stores/preferences';
    
    export let field: string;
    export let query: string | null | undefined = '';
    export let isOpen: boolean = false;
    export let excludeValues: string[] = [];
    
    const dispatch = createEventDispatcher<{ select: string }>();
    
    let rawSuggestions: string[] = [];
    let suggestions: string[] = [];
    let loading = false;
    let selectedIndex = -1;
    let debounceTimer: ReturnType<typeof setTimeout>;

    function normalizeCompare(val: string): string {
        return val
            .trim()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase();
    }

    $: safeQuery = typeof query === 'string' ? query : '';
    $: excludedKeys = new Set(excludeValues.map(normalizeCompare));
    $: {
        const queryKey = normalizeCompare(safeQuery);
        suggestions = rawSuggestions.filter((item) => {
            const itemKey = normalizeCompare(item);
            if (!itemKey) return false;
            if (queryKey && itemKey === queryKey) return false;
            if (excludedKeys.has(itemKey)) return false;
            return true;
        });
        if (selectedIndex >= suggestions.length) {
            selectedIndex = -1;
        }
    }
    
    $: if (isOpen) {
        fetchSuggestions(safeQuery);
    } else {
        clearTimeout(debounceTimer);
        rawSuggestions = [];
        selectedIndex = -1;
    }

    onDestroy(() => {
        clearTimeout(debounceTimer);
    });
    
    function fetchSuggestions(q: string) {
        if ($autocompleteLimit <= 0) {
            rawSuggestions = [];
            return;
        }
        
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(async () => {
            if (!field) return;
            loading = true;
            try {
                const results = await apiClient.getAutocomplete(field, q, $autocompleteLimit);
                rawSuggestions = results;
                selectedIndex = -1;
            } catch (e) {
                console.error('Error fetching autocomplete:', e);
            } finally {
                loading = false;
            }
        }, 300);
    }
    
    export function handleKeydown(event: KeyboardEvent) {
        if (!isOpen || suggestions.length === 0) return;
        
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            selectedIndex = (selectedIndex + 1) % suggestions.length;
            return true;
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            selectedIndex = (selectedIndex - 1 + suggestions.length) % suggestions.length;
            return true;
        } else if (event.key === 'Enter' && selectedIndex >= 0) {
            event.preventDefault();
            selectSuggestion(suggestions[selectedIndex]);
            return true;
        } else if (event.key === 'Escape') {
            isOpen = false;
            return true;
        }
        return false;
    }
    
    function selectSuggestion(suggestion: string) {
        dispatch('select', suggestion);
    }
</script>

{#if isOpen && suggestions.length > 0}
    <ul class="autocomplete-dropdown" class:loading role="listbox">
        {#each suggestions as suggestion, i}
            <li 
                class:selected={i === selectedIndex}
                role="option"
                aria-selected={i === selectedIndex}
                tabindex="-1"
                on:mousedown|preventDefault={() => selectSuggestion(suggestion)}
                on:mouseenter={() => selectedIndex = i}
            >
                {suggestion}
            </li>
        {/each}
    </ul>
{/if}

<style>
    .autocomplete-dropdown {
        position: absolute;
        top: calc(100% + 2px);
        left: 0;
        right: 0;
        z-index: 50;
        background-color: var(--panel-bg);
        border: 1px solid var(--border-color);
        border-radius: 4px;
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
        max-height: 200px;
        overflow-y: auto;
        margin: 0;
        padding: 4px 0;
        list-style: none;
    }

    li {
        padding: 8px 12px;
        cursor: pointer;
        font-size: 13px;
        color: var(--text-main);
        transition: background-color 0.15s ease;
    }

    li:hover, li.selected {
        background-color: var(--bg-color);
        color: var(--primary-color);
    }
</style>
