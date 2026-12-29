import { get } from 'svelte/store';
import { apiClient } from '../api/client';
import { locale, setLocale } from '../i18n';
import type { DevicePreferences, UserPreferences } from '../types/auth';
import { authStore } from './auth';
import {
    activeColumns,
    activeDateFormat,
    activeMosaicAttributes,
    activeShortcuts,
    activeTheme,
    activeViewStore,
    appThemes,
    autocompleteLimit,
    autofillGroups,
    autofillReviewAlways,
    availableColumns,
    columnSizes,
    defaultShortcuts,
    formSectionStates,
    metadataProviders,
    resetLocalPreferences,
    sanitizeAutofillGroups,
    sanitizeColumns,
    sanitizeMetadataProviders,
    sanitizeMosaicAttributes,
    savedSortBy,
    savedSortOrder,
    sidePanelWidth,
    zoomLevel
} from './preferences';

export type DeviceBucket = 'desktop' | 'mobile';

const SYNC_DEBOUNCE_MS = 400;
const validColumnIds = new Set(availableColumns.map(c => c.id));

let initialized = false;
let isHydrating = false;
let suppressAuthSync = false;
let lastSyncedUserId: string | null = null;
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let pendingPatch: UserPreferences = {};

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function clampNumber(value: number, min: number, max: number): number {
    return Math.min(Math.max(Math.round(value), min), max);
}

export function getDeviceBucket(): DeviceBucket {
    if (typeof window !== 'undefined' && window.innerWidth <= 768) {
        return 'mobile';
    }
    return 'desktop';
}

export function buildLocalPreferencesSnapshot(bucket: DeviceBucket = getDeviceBucket()): UserPreferences {
    const devicePrefs: DevicePreferences = {
        column_sizes: get(columnSizes),
        zoom_level: get(zoomLevel),
        active_view: get(activeViewStore),
        side_panel_width: get(sidePanelWidth)
    };

    return {
        locale: get(locale),
        theme: get(activeTheme),
        date_format: get(activeDateFormat),
        active_columns: get(activeColumns),
        mosaic_attributes: get(activeMosaicAttributes),
        sort_by: get(savedSortBy),
        sort_order: get(savedSortOrder),
        autocomplete_limit: get(autocompleteLimit),
        metadata_providers: get(metadataProviders),
        autofill_groups: get(autofillGroups),
        autofill_review_always: get(autofillReviewAlways),
        shortcuts: get(activeShortcuts),
        form_sections: get(formSectionStates),
        devices: {
            [bucket]: devicePrefs
        }
    };
}

export function applyRemotePreferences(
    prefs: UserPreferences | null | undefined,
    bucket: DeviceBucket = getDeviceBucket()
): void {
    if (!isPlainObject(prefs)) return;

    isHydrating = true;
    try {
        if (prefs.locale === 'en' || prefs.locale === 'es') {
            setLocale(prefs.locale);
        }

        if (typeof prefs.theme === 'string' && Object.prototype.hasOwnProperty.call(appThemes, prefs.theme)) {
            activeTheme.set(prefs.theme);
        }

        if (typeof prefs.date_format === 'string' && prefs.date_format.trim().length > 0) {
            activeDateFormat.set(prefs.date_format);
        }

        if (Array.isArray(prefs.active_columns)) {
            activeColumns.set(sanitizeColumns(prefs.active_columns));
        }

        if (Array.isArray(prefs.mosaic_attributes)) {
            activeMosaicAttributes.set(sanitizeMosaicAttributes(prefs.mosaic_attributes));
        }

        if (prefs.sort_by === null) {
            savedSortBy.set(null);
        } else if (typeof prefs.sort_by === 'string' && validColumnIds.has(prefs.sort_by)) {
            savedSortBy.set(prefs.sort_by);
        }

        if (prefs.sort_order === null || prefs.sort_order === 'asc' || prefs.sort_order === 'desc') {
            savedSortOrder.set(prefs.sort_order);
        }

        if (typeof prefs.autocomplete_limit === 'number' && Number.isFinite(prefs.autocomplete_limit)) {
            autocompleteLimit.set(clampNumber(prefs.autocomplete_limit, 0, 100));
        }

        if (Array.isArray(prefs.metadata_providers)) {
            metadataProviders.set(sanitizeMetadataProviders(prefs.metadata_providers));
        }

        if (Array.isArray(prefs.autofill_groups)) {
            autofillGroups.set(sanitizeAutofillGroups(prefs.autofill_groups));
        }

        if (typeof prefs.autofill_review_always === 'boolean') {
            autofillReviewAlways.set(prefs.autofill_review_always);
        }

        if (isPlainObject(prefs.shortcuts)) {
            const nextShortcuts: Record<string, string> = { ...defaultShortcuts };
            for (const [key, val] of Object.entries(prefs.shortcuts)) {
                if (typeof val === 'string') {
                    nextShortcuts[key] = val;
                }
            }
            activeShortcuts.set(nextShortcuts);
        }

        if (isPlainObject(prefs.form_sections)) {
            const nextSections: Record<string, boolean> = {};
            for (const [key, val] of Object.entries(prefs.form_sections)) {
                if (typeof val === 'boolean') {
                    nextSections[key] = val;
                }
            }
            formSectionStates.set(nextSections);
        }

        const devicePrefs = isPlainObject(prefs.devices) ? prefs.devices[bucket] : undefined;
        if (isPlainObject(devicePrefs)) {
            if (isPlainObject(devicePrefs.column_sizes)) {
                const nextSizes: Record<string, number> = {};
                for (const [col, width] of Object.entries(devicePrefs.column_sizes)) {
                    if (typeof width === 'number' && Number.isFinite(width) && width > 0) {
                        nextSizes[col] = width;
                    }
                }
                columnSizes.set(nextSizes);
            }

            if (typeof devicePrefs.zoom_level === 'number' && Number.isFinite(devicePrefs.zoom_level)) {
                zoomLevel.set(clampNumber(devicePrefs.zoom_level, 50, 200));
            }

            if (devicePrefs.active_view === 'table' || devicePrefs.active_view === 'mosaic') {
                activeViewStore.set(devicePrefs.active_view);
            }

            if (typeof devicePrefs.side_panel_width === 'number' && Number.isFinite(devicePrefs.side_panel_width)) {
                sidePanelWidth.set(clampNumber(devicePrefs.side_panel_width, 300, 1000));
            }
        }
    } finally {
        isHydrating = false;
    }
}

function clearPendingPatch(): void {
    if (flushTimer !== null) {
        clearTimeout(flushTimer);
        flushTimer = null;
    }
    pendingPatch = {};
}

function mergeIntoPending(patch: UserPreferences): void {
    if (patch.devices) {
        const nextDevices = { ...(pendingPatch.devices || {}) };
        if (patch.devices.desktop) {
            nextDevices.desktop = { ...(nextDevices.desktop || {}), ...patch.devices.desktop };
        }
        if (patch.devices.mobile) {
            nextDevices.mobile = { ...(nextDevices.mobile || {}), ...patch.devices.mobile };
        }
        pendingPatch = { ...pendingPatch, ...patch, devices: nextDevices };
    } else {
        pendingPatch = { ...pendingPatch, ...patch };
    }
}

async function flushPendingPatch(keepalive = false): Promise<void> {
    if (flushTimer !== null) {
        clearTimeout(flushTimer);
        flushTimer = null;
    }
    if (!get(authStore).token || Object.keys(pendingPatch).length === 0) {
        pendingPatch = {};
        return;
    }

    const payload = pendingPatch;
    pendingPatch = {};

    try {
        await apiClient.patchPreferences(payload, { keepalive });
    } catch (error) {
        console.error('Failed to sync preferences', error);
    }
}

function enqueuePatch(patch: UserPreferences): void {
    if (isHydrating || !get(authStore).token) return;
    mergeIntoPending(patch);
    if (flushTimer !== null) {
        clearTimeout(flushTimer);
    }
    flushTimer = setTimeout(() => {
        void flushPendingPatch();
    }, SYNC_DEBOUNCE_MS);
}

function watchStore<T>(
    store: { subscribe: (run: (value: T) => void) => () => void },
    toPatch: (value: T) => UserPreferences
): void {
    let ready = false;
    store.subscribe((value) => {
        if (!ready) {
            ready = true;
            return;
        }
        enqueuePatch(toPatch(value));
    });
}

export async function syncPreferencesOnAuth(initialPrefs?: UserPreferences): Promise<void> {
    clearPendingPatch();
    if (!get(authStore).token) return;

    const bucket = getDeviceBucket();
    try {
        const remote = initialPrefs !== undefined ? initialPrefs : await apiClient.getPreferences();
        if (!isPlainObject(remote) || Object.keys(remote).length === 0) {
            const snapshot = buildLocalPreferencesSnapshot(bucket);
            await apiClient.updatePreferences(snapshot);
            return;
        }

        applyRemotePreferences(remote, bucket);

        const remoteDevice = isPlainObject(remote.devices) ? remote.devices[bucket] : undefined;
        if (!isPlainObject(remoteDevice) || Object.keys(remoteDevice).length === 0) {
            const snapshot = buildLocalPreferencesSnapshot(bucket);
            const deviceSnapshot = snapshot.devices?.[bucket];
            if (deviceSnapshot) {
                await apiClient.patchPreferences({
                    devices: {
                        [bucket]: deviceSnapshot
                    }
                });
            }
        }
    } catch (error) {
        console.error('Failed to load remote preferences', error);
    }
}

export function setLoginSyncGuard(active: boolean): void {
    suppressAuthSync = active;
}

export function hydratePreferencesFromLogin(userId: string, prefs?: UserPreferences): void {
    lastSyncedUserId = userId;
    void syncPreferencesOnAuth(prefs);
}

export function initPreferencesSync(): void {
    if (initialized || typeof window === 'undefined') return;
    initialized = true;

    watchStore(locale, (value) => ({ locale: value }));
    watchStore(activeTheme, (value) => ({ theme: value }));
    watchStore(activeDateFormat, (value) => ({ date_format: value }));
    watchStore(activeColumns, (value) => ({ active_columns: value }));
    watchStore(activeMosaicAttributes, (value) => ({ mosaic_attributes: value }));
    watchStore(savedSortBy, (value) => ({ sort_by: value }));
    watchStore(savedSortOrder, (value) => ({ sort_order: value }));
    watchStore(autocompleteLimit, (value) => ({ autocomplete_limit: value }));
    watchStore(metadataProviders, (value) => ({ metadata_providers: value }));
    watchStore(autofillGroups, (value) => ({ autofill_groups: value }));
    watchStore(autofillReviewAlways, (value) => ({ autofill_review_always: value }));
    watchStore(activeShortcuts, (value) => ({ shortcuts: value }));
    watchStore(formSectionStates, (value) => ({ form_sections: value }));

    watchStore(columnSizes, (value) => ({ devices: { [getDeviceBucket()]: { column_sizes: value } } }));
    watchStore(zoomLevel, (value) => ({ devices: { [getDeviceBucket()]: { zoom_level: value } } }));
    watchStore(activeViewStore, (value) => ({ devices: { [getDeviceBucket()]: { active_view: value } } }));
    watchStore(sidePanelWidth, (value) => ({ devices: { [getDeviceBucket()]: { side_panel_width: value } } }));

    window.addEventListener('pagehide', () => {
        void flushPendingPatch(true);
    });
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
            void flushPendingPatch(true);
        }
    });

    let hadSession = Boolean(get(authStore).token && get(authStore).user);
    authStore.subscribe((state) => {
        if (!state.token || !state.user) {
            clearPendingPatch();
            lastSyncedUserId = null;
            if (hadSession) {
                hadSession = false;
                isHydrating = true;
                try {
                    resetLocalPreferences();
                } finally {
                    isHydrating = false;
                }
            }
            return;
        }
        hadSession = true;
        if (suppressAuthSync) return;
        if (state.user.id !== lastSyncedUserId) {
            lastSyncedUserId = state.user.id;
            void syncPreferencesOnAuth();
        }
    });
}
