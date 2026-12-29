import { writable, derived } from 'svelte/store';
import type { Library } from '../types/library';
import { apiClient } from '../api/client';
import { authStore } from './auth';

interface LibraryState {
    libraries: Library[];
    activeLibraryId: string | null;
    isLoading: boolean;
    hasLoaded: boolean;
    error: string | null;
}

const initialState: LibraryState = {
    libraries: [],
    activeLibraryId: null,
    isLoading: false,
    hasLoaded: false,
    error: null
};

function createLibraryStore() {
    const { subscribe, set, update } = writable<LibraryState>(initialState);

    return {
        subscribe,
        
        async fetchLibraries() {
            update(state => ({ ...state, isLoading: true, error: null }));
            try {
                const libs = await apiClient.getLibraries();
                update(state => {
                    let activeId = state.activeLibraryId;
                    if (libs.length > 0) {
                        // Keep current active id if it still exists in the fetched list
                        if (!activeId || !libs.find(l => l.id === activeId)) {
                            activeId = libs[0].id; // default to first
                        }
                    } else {
                        activeId = null;
                    }

                    return {
                        ...state,
                        libraries: libs,
                        activeLibraryId: activeId,
                        isLoading: false,
                        hasLoaded: true
                    };
                });
            } catch (err: any) {
                update(state => ({ ...state, error: err.message, isLoading: false, hasLoaded: true }));
            }
        },

        setActiveLibrary(id: string) {
            update(state => {
                if (state.libraries.find(l => l.id === id)) {
                    return { ...state, activeLibraryId: id };
                }
                return state;
            });
        },

        reset() {
            set(initialState);
        }
    };
}

export const libraryStore = createLibraryStore();

export const activeLibrary = derived(
    libraryStore,
    ($state) => $state.libraries.find(l => l.id === $state.activeLibraryId) ?? null
);

export const canEditActiveLibrary = derived(
    activeLibrary,
    ($lib) => !$lib || $lib.role === 'owner' || $lib.role === 'editor'
);

// Watch auth store to fetch libraries on login and reset on logout
let lastAuthToken: string | null = null;
authStore.subscribe(state => {
    if (state.token) {
        if (state.token !== lastAuthToken) {
            lastAuthToken = state.token;
            void libraryStore.fetchLibraries();
        }
    } else if (lastAuthToken !== null) {
        lastAuthToken = null;
        libraryStore.reset();
    }
});
