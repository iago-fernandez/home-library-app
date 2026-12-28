<script lang="ts">
    import { createEventDispatcher } from 'svelte';
    import { t } from '#lib/i18n';
    import { X, Save, Trash2, UserPlus, Shield, Plus, AlertTriangle, Pencil, RefreshCw, LogOut, ArrowRightLeft } from 'lucide-svelte';
    import DropdownSelect from '#lib/components/DropdownSelect.svelte';
    import DeleteLibraryModal from '#lib/components/DeleteLibraryModal.svelte';
    import AutoExpandTextarea from '#lib/components/AutoExpandTextarea.svelte';
    import { libraryStore } from '#lib/stores/library';
    import { apiClient, ApiError } from '#lib/api/client';
    import { dialogStore } from '#lib/stores/dialog';
    import { authStore } from '#lib/stores/auth';
    import type { DuplicateGroup, Library, LibraryMember } from '#lib/types/library';
    import type { User } from '#lib/types/auth';

    const dispatch = createEventDispatcher<{
        close: void;
        focusBook: { libraryId: string; bookId: string };
    }>();
    export let isOpen = false;

    let activeTab: 'general' | 'members' | 'duplicates' = 'general';
    let localLibraries: Library[] = [];
    let selectedLibId: string | null = null;

    let newLibName = '';
    let newLibDesc = '';
    let createError = '';
    let isEditing = false;
    let activeLibDesc = '';
    let activeLibName = '';
    let updateError = '';

    let showDeleteLibConfirm = false;
    let deleteLibError = '';

    let transferTargetUsername = '';
    let transferKeepAsEditor = true;
    let transferPassword = '';
    let transferError = '';
    let transferSuccess = '';
    let isTransferring = false;

    let members: LibraryMember[] = [];
    let availableUsers: User[] = [];
    let isLoadingUsers = false;
    let newMemberUsername = '';
    let newMemberRole: 'editor' | 'viewer' = 'viewer';
    let memberError = '';

    let duplicateGroups: DuplicateGroup[] = [];
    let isLoadingDuplicates = false;
    let duplicatesError = '';
    let loadedDuplicatesForLibId: string | null = null;
    let showMobileCreate = false;

    let wasOpen = false;

    $: if (isOpen && !wasOpen) {
        wasOpen = true;
        localLibraries = [...$libraryStore.libraries];
        selectedLibId = $libraryStore.activeLibraryId || (localLibraries.length > 0 ? localLibraries[0].id : null);
        resetTransientState();
        if (selectedLibId) {
            const lib = localLibraries.find(l => l.id === selectedLibId);
            if (lib) {
                activeLibDesc = lib.description || '';
                activeLibName = lib.name || '';
            }
            activeTab = 'general';
            loadMembers();
            if (lib && lib.role === 'owner') {
                loadAvailableUsers();
            }
        }
        void libraryStore.fetchLibraries();
    } else if (!isOpen && wasOpen) {
        wasOpen = false;
    }

    $: if (isOpen) {
        localLibraries = [...$libraryStore.libraries];
    }

    $: ownedLibraries = localLibraries.filter(l => l.role === 'owner');
    $: sharedLibraries = localLibraries.filter(l => l.role !== 'owner');
    $: activeLib = localLibraries.find(l => l.id === selectedLibId) ?? null;
    $: isOwner = !!activeLib && activeLib.role === 'owner';
    $: memberIds = new Set(members.map(m => m.user_id));

    $: selectableUsers = availableUsers.filter(u => {
        if (u.id === $authStore.user?.id || u.username === $authStore.user?.username) return false;
        return !memberIds.has(u.id);
    });
    $: selectableUserOptions = selectableUsers.map(u => ({ value: u.username, label: u.username }));
    $: if (newMemberUsername && !selectableUsers.some(u => u.username === newMemberUsername)) {
        newMemberUsername = '';
    }

    $: transferUsers = availableUsers.filter(
        u => u.id !== $authStore.user?.id && u.username !== $authStore.user?.username
    );
    $: transferUserOptions = transferUsers.map(u => ({ value: u.username, label: u.username }));
    $: if (transferTargetUsername && !transferUsers.some(u => u.username === transferTargetUsername)) {
        transferTargetUsername = '';
    }

    $: mobileLibraryOptions = localLibraries.map(lib => ({
        value: lib.id,
        label:
            lib.role === 'owner'
                ? `${lib.name} (${lib.book_count})`
                : `${lib.name} (${$t.libraryManager.sharedBy(lib.owner_username)} · ${lib.book_count})`
    }));

    function resetTransientState() {
        createError = '';
        updateError = '';
        memberError = '';
        transferError = '';
        transferSuccess = '';
        transferTargetUsername = '';
        transferPassword = '';
        transferKeepAsEditor = true;
        showDeleteLibConfirm = false;
        deleteLibError = '';
        duplicatesError = '';
        loadedDuplicatesForLibId = null;
        duplicateGroups = [];
        isEditing = false;
        newMemberUsername = '';
        newMemberRole = 'viewer';
        showMobileCreate = false;
    }

    function formatBookCount(count: number): string {
        return count === 1 ? $t.libraryManager.booksCountSingular : $t.libraryManager.booksCountPlural(count);
    }

    function getRoleLabel(role: 'owner' | 'editor' | 'viewer'): string {
        if (role === 'owner') return $t.libraryManager.roleOwner;
        if (role === 'editor') return $t.libraryManager.roleEditor;
        return $t.libraryManager.roleViewer;
    }

    function getDuplicateReasonLabel(reason: string): string {
        if (reason === 'isbn_13') return $t.libraryManager.duplicateReasonIsbn13;
        if (reason === 'isbn_10') return $t.libraryManager.duplicateReasonIsbn10;
        return $t.libraryManager.duplicateReasonTitleAuthor;
    }

    async function loadAvailableUsers() {
        isLoadingUsers = true;
        try {
            availableUsers = await apiClient.listUsers('', 50);
        } catch (e) {
            console.error(e);
            availableUsers = [];
        } finally {
            isLoadingUsers = false;
        }
    }

    async function loadMembers() {
        if (!selectedLibId) return;
        try {
            members = await apiClient.getLibraryMembers(selectedLibId);
        } catch (e) {
            console.error(e);
            members = [];
        }
        const targetLib = localLibraries.find(l => l.id === selectedLibId);
        if (targetLib && targetLib.role === 'owner') {
            await loadAvailableUsers();
        }
    }

    async function loadDuplicates(force = false) {
        if (!selectedLibId) return;
        if (!force && loadedDuplicatesForLibId === selectedLibId) return;
        isLoadingDuplicates = true;
        duplicatesError = '';
        try {
            duplicateGroups = await apiClient.getLibraryDuplicates(selectedLibId);
            loadedDuplicatesForLibId = selectedLibId;
        } catch (e) {
            console.error(e);
            duplicateGroups = [];
            duplicatesError = $t.libraryManager.duplicatesError;
        } finally {
            isLoadingDuplicates = false;
        }
    }

    function selectLibrary(id: string) {
        selectedLibId = id;
        resetTransientState();
        const lib = localLibraries.find(l => l.id === id);
        if (lib) {
            activeLibDesc = lib.description || '';
            activeLibName = lib.name || '';
        }
        if (activeTab === 'members') {
            loadMembers();
        } else if (activeTab === 'duplicates') {
            loadDuplicates(true);
        } else if (lib && lib.role === 'owner') {
            loadAvailableUsers();
        }
    }

    function switchTab(tab: 'general' | 'members' | 'duplicates') {
        activeTab = tab;
        memberError = '';
        updateError = '';
        transferError = '';
        transferSuccess = '';
        newMemberUsername = '';
        newMemberRole = 'viewer';
        if (tab === 'members') {
            loadMembers();
        } else if (tab === 'duplicates') {
            loadDuplicates();
        }
    }

    function cancelEditing() {
        isEditing = false;
        updateError = '';
        if (activeLib) {
            activeLibDesc = activeLib.description || '';
            activeLibName = activeLib.name || '';
        }
    }

    async function handleCreate() {
        const trimmedName = newLibName.trim();
        if (!trimmedName) return;
        createError = '';
        try {
            const newLib = await apiClient.createLibrary({ name: trimmedName, description: newLibDesc });
            await libraryStore.fetchLibraries();
            localLibraries = [...$libraryStore.libraries];
            selectedLibId = newLib.id;
            activeLibName = newLib.name;
            activeLibDesc = newLib.description || '';
            newLibName = '';
            newLibDesc = '';
            showMobileCreate = false;
            loadedDuplicatesForLibId = null;
            if (activeTab === 'members') {
                await loadMembers();
            } else if (activeTab === 'duplicates') {
                await loadDuplicates(true);
            }
        } catch (e) {
            if (e instanceof ApiError && e.status === 409) {
                createError = $t.libraryManager.duplicateNameError;
            } else {
                createError = $t.libraryManager.createError;
            }
        }
    }

    async function handleUpdateLibDetails(id: string) {
        if (!activeLib) return;
        updateError = '';
        try {
            await apiClient.updateLibrary(id, { description: activeLibDesc, name: activeLibName });
            await libraryStore.fetchLibraries();
            localLibraries = [...$libraryStore.libraries];
            const refreshed = localLibraries.find(l => l.id === id);
            if (refreshed) {
                activeLibName = refreshed.name;
                activeLibDesc = refreshed.description || '';
            }
            isEditing = false;
        } catch (e) {
            if (e instanceof ApiError && e.status === 409) {
                updateError = $t.libraryManager.duplicateNameError;
            } else {
                updateError = $t.libraryManager.updateError;
            }
        }
    }

    async function handleDeleteWithPassword(event: CustomEvent<string>, id: string) {
        const password = event.detail;
        if (!password) {
            deleteLibError = $t.settings.passwordRequired;
            return;
        }
        try {
            if ($authStore.user) {
                const isValid = await apiClient.login({ username: $authStore.user.username, password });
                if (!isValid) throw new Error($t.settings.invalidPassword);
            }
            await apiClient.deleteLibrary(id);
            await libraryStore.fetchLibraries();
            localLibraries = [...$libraryStore.libraries];
            if (selectedLibId === id) {
                selectedLibId = localLibraries.length > 0 ? localLibraries[0].id : null;
                const nextLib = localLibraries.find(l => l.id === selectedLibId);
                activeLibName = nextLib?.name || '';
                activeLibDesc = nextLib?.description || '';
            }
            showDeleteLibConfirm = false;
            deleteLibError = '';
        } catch {
            deleteLibError = $t.settings.invalidPassword;
        }
    }

    async function handleLeaveLibrary() {
        if (!activeLib || activeLib.role === 'owner') return;
        const confirmed = await dialogStore.confirm({
            title: $t.libraryManager.leaveLibrary,
            message: $t.libraryManager.leaveLibraryConfirm(activeLib.name),
            confirmText: $t.libraryManager.leaveLibrary,
            isDanger: true
        });
        if (!confirmed) return;

        try {
            const leavingId = activeLib.id;
            await apiClient.leaveLibrary(leavingId);
            await libraryStore.fetchLibraries();
            localLibraries = [...$libraryStore.libraries];
            selectedLibId = localLibraries.length > 0 ? localLibraries[0].id : null;
            const nextLib = localLibraries.find(l => l.id === selectedLibId);
            activeLibName = nextLib?.name || '';
            activeLibDesc = nextLib?.description || '';
            resetTransientState();
            if (selectedLibId && activeTab === 'members') {
                await loadMembers();
            } else if (selectedLibId && activeTab === 'duplicates') {
                await loadDuplicates(true);
            }
        } catch (e) {
            console.error(e);
            updateError = $t.libraryManager.leaveLibraryError;
        }
    }

    async function handleTransferLibrary() {
        if (!activeLib || !isOwner || !transferTargetUsername || !transferPassword || isTransferring) return;
        transferError = '';
        transferSuccess = '';
        isTransferring = true;
        try {
            const transferredId = activeLib.id;
            await apiClient.transferLibrary(transferredId, {
                target_username: transferTargetUsername,
                password: transferPassword,
                keep_previous_owner_as_editor: transferKeepAsEditor
            });
            transferTargetUsername = '';
            transferPassword = '';
            transferKeepAsEditor = true;
            await libraryStore.fetchLibraries();
            localLibraries = [...$libraryStore.libraries];
            if (localLibraries.some(l => l.id === transferredId)) {
                selectedLibId = transferredId;
            } else {
                selectedLibId = localLibraries.length > 0 ? localLibraries[0].id : null;
            }
            const nextLib = localLibraries.find(l => l.id === selectedLibId);
            activeLibName = nextLib?.name || '';
            activeLibDesc = nextLib?.description || '';
            transferSuccess = $t.libraryManager.transferSuccess;
            if (selectedLibId) {
                await loadMembers();
            }
        } catch (e) {
            if (e instanceof ApiError && e.status === 401) {
                transferError = $t.settings.invalidPassword;
            } else if (e instanceof ApiError && e.status === 409) {
                transferError = $t.libraryManager.transferConflictError;
            } else {
                transferError = $t.libraryManager.transferError;
            }
        } finally {
            isTransferring = false;
        }
    }

    async function handleAddMember() {
        if (!selectedLibId || !newMemberUsername) return;
        memberError = '';
        if (newMemberUsername === $authStore.user?.username) {
            memberError = $t.libraryManager.cannotAddSelf;
            return;
        }
        try {
            await apiClient.addLibraryMember(selectedLibId, {
                username: newMemberUsername,
                role: newMemberRole
            });
            newMemberUsername = '';
            await loadMembers();
        } catch {
            memberError = $t.libraryManager.memberError;
        }
    }

    async function handleRemoveMember(userId: string) {
        if (!selectedLibId) return;
        try {
            await apiClient.removeLibraryMember(selectedLibId, userId);
            await loadMembers();
        } catch (e) {
            console.error(e);
        }
    }

    async function handleUpdateMemberRole(newRole: 'editor' | 'viewer', username: string) {
        if (!selectedLibId) return;
        try {
            await apiClient.addLibraryMember(selectedLibId, { username, role: newRole });
            await loadMembers();
        } catch (e) {
            console.error(e);
        }
    }

    function openDuplicateBook(bookId: string) {
        if (!activeLib) return;
        dispatch('focusBook', { libraryId: activeLib.id, bookId });
        close();
    }

    function close() {
        isOpen = false;
        dispatch('close');
    }

    function handleKeydown(e: KeyboardEvent) {
        if (!isOpen || showDeleteLibConfirm || $dialogStore.isOpen) return;
        if (typeof document !== 'undefined' && document.querySelector('.select-dropdown')) return;
        if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            close();
        }
    }
</script>

<svelte:window on:keydown|capture={handleKeydown} />

{#if isOpen}
    <div class="modal-backdrop" role="presentation" on:click|self={close}>
        <div class="modal-content" role="dialog" aria-modal="true" tabindex="-1" on:click|stopPropagation on:keydown|stopPropagation>
            <header class="modal-header">
                <h2>{$t.libraryManager.title}</h2>
                <button type="button" class="close-btn" on:click={close} aria-label={$t.common.close}><X size={20} /></button>
            </header>

            <div class="modal-body">
                <div class="mobile-library-bar">
                    <div class="mobile-library-selector-row">
                        <div class="mobile-library-picker">
                            <DropdownSelect
                                value={selectedLibId || ''}
                                options={mobileLibraryOptions}
                                placeholder={$t.libraryManager.selectLibrary}
                                on:change={(e) => selectLibrary(e.detail.value)}
                                customClass="mobile-library-dropdown"
                            />
                        </div>
                        <button
                            type="button"
                            class="mobile-create-toggle"
                            class:active={showMobileCreate}
                            on:click={() => { showMobileCreate = !showMobileCreate; createError = ''; }}
                            aria-label={$t.libraryManager.createNew}
                            title={$t.libraryManager.createNew}
                        >
                            {#if showMobileCreate}
                                <X size={18} />
                            {:else}
                                <Plus size={18} />
                            {/if}
                        </button>
                    </div>
                    {#if showMobileCreate}
                        <div class="mobile-create-form">
                            <input
                                type="text"
                                bind:value={newLibName}
                                on:input={() => { createError = ''; }}
                                on:keydown={(e) => e.key === 'Enter' && newLibName.trim() && handleCreate()}
                                placeholder={$t.libraryManager.libraryName}
                                class="form-input mobile-create-input"
                                autocomplete="off"
                            />
                            <button class="btn-create mobile-create-submit" on:click={handleCreate} disabled={!newLibName.trim()}>
                                {$t.libraryManager.create}
                            </button>
                        </div>
                        {#if createError}
                            <p class="inline-error mobile-create-error">{createError}</p>
                        {/if}
                    {/if}
                </div>

                <div class="sidebar">
                    <div class="library-list">
                        {#if ownedLibraries.length > 0}
                            <div class="list-header">{$t.libraryManager.myLibraries}</div>
                            {#each ownedLibraries as lib (lib.id)}
                                <div class="lib-item" class:active={selectedLibId === lib.id} on:click={() => selectLibrary(lib.id)} role="button" tabindex="0" on:keydown={(e) => e.key === 'Enter' && selectLibrary(lib.id)}>
                                    <div class="lib-item-main">
                                        <span class="lib-item-name">{lib.name}</span>
                                        <span class="lib-item-count">{lib.book_count}</span>
                                    </div>
                                </div>
                            {/each}
                        {/if}

                        {#if sharedLibraries.length > 0}
                            <div class="list-header shared-header">{$t.libraryManager.sharedLibraries}</div>
                            {#each sharedLibraries as lib (lib.id)}
                                <div class="lib-item" class:active={selectedLibId === lib.id} on:click={() => selectLibrary(lib.id)} role="button" tabindex="0" on:keydown={(e) => e.key === 'Enter' && selectLibrary(lib.id)}>
                                    <div class="lib-item-main">
                                        <span class="lib-item-name">{lib.name}</span>
                                        <span class="lib-item-count">{lib.book_count}</span>
                                    </div>
                                    <span class="lib-item-meta">{$t.libraryManager.sharedBy(lib.owner_username)} · {getRoleLabel(lib.role)}</span>
                                </div>
                            {/each}
                        {/if}
                    </div>

                    <div class="create-section">
                        <h4>{$t.libraryManager.createNew}</h4>
                        <input
                            type="text"
                            bind:value={newLibName}
                            on:input={() => { createError = ''; }}
                            on:keydown={(e) => e.key === 'Enter' && newLibName.trim() && handleCreate()}
                            placeholder={$t.libraryManager.libraryName}
                            class="form-input"
                            autocomplete="off"
                        />
                        {#if createError}
                            <p class="inline-error">{createError}</p>
                        {/if}
                        <button class="btn-create" on:click={handleCreate} disabled={!newLibName.trim()}>
                            <Plus size={16} /> {$t.libraryManager.create}
                        </button>
                    </div>
                </div>

                <div class="main-content">
                    {#if activeLib}
                        <div class="tabs">
                            <button class="tab" class:active={activeTab === 'general'} on:click={() => switchTab('general')}>{$t.libraryManager.generalTab}</button>
                            <button class="tab" class:active={activeTab === 'members'} on:click={() => switchTab('members')}>{$t.libraryManager.membersTab}</button>
                            <button class="tab" class:active={activeTab === 'duplicates'} on:click={() => switchTab('duplicates')}>{$t.libraryManager.duplicatesTab}</button>
                        </div>

                        {#if activeTab === 'general'}
                            <div class="tab-pane">
                                <div class="header-section">
                                    {#if isEditing}
                                        <div class="title-edit-wrapper">
                                            <AutoExpandTextarea
                                                bind:value={activeLibName}
                                                customStyle="font-size: 1.35rem; font-weight: 600; padding: 7px 12px; margin-bottom: 0; background: transparent;"
                                            />
                                        </div>
                                    {:else}
                                        <div class="title-summary">
                                            <h3>{activeLib.name}</h3>
                                            <p class="lib-meta-line">
                                                {#if isOwner}
                                                    {getRoleLabel(activeLib.role)} · {formatBookCount(activeLib.book_count)}
                                                {:else}
                                                    {$t.libraryManager.sharedBy(activeLib.owner_username)} · {getRoleLabel(activeLib.role)} · {formatBookCount(activeLib.book_count)}
                                                {/if}
                                            </p>
                                        </div>
                                        {#if isOwner}
                                            <button class="btn-icon" on:click={() => { isEditing = true; updateError = ''; }} title={$t.libraryManager.editLibrary}>
                                                <Pencil size={17} />
                                            </button>
                                        {/if}
                                    {/if}
                                </div>

                                <div class="description-section">
                                    {#if isEditing}
                                        <AutoExpandTextarea
                                            bind:value={activeLibDesc}
                                            placeholder={$t.libraryManager.noDescription}
                                        />
                                        {#if updateError}
                                            <div class="feedback-line error">
                                                <AlertTriangle size={15} />
                                                <span>{updateError}</span>
                                            </div>
                                        {/if}
                                        <div class="edit-actions">
                                            <button class="btn-cancel" on:click={cancelEditing}>
                                                {$t.common.cancel}
                                            </button>
                                            <button class="btn-primary" on:click={() => handleUpdateLibDetails(activeLib.id)}>
                                                <Save size={15} /> {$t.libraryManager.saveChanges}
                                            </button>
                                        </div>
                                    {:else}
                                        <p class="description-text" class:muted={!activeLib.description}>
                                            {activeLib.description || $t.libraryManager.noDescription}
                                        </p>
                                        {#if updateError}
                                            <div class="feedback-line error">
                                                <AlertTriangle size={15} />
                                                <span>{updateError}</span>
                                            </div>
                                        {/if}
                                    {/if}
                                </div>

                                {#if isOwner}
                                    <section class="panel-section">
                                        <h4 class="section-title">{$t.libraryManager.transferTitle}</h4>
                                        <p class="section-desc">{$t.libraryManager.transferDesc}</p>
                                        {#if transferUserOptions.length > 0}
                                            <div class="transfer-grid">
                                                <div class="field-group">
                                                    <span class="field-label">{$t.libraryManager.transferTargetUser}</span>
                                                    <DropdownSelect
                                                        value={transferTargetUsername}
                                                        options={transferUserOptions}
                                                        placeholder={$t.libraryManager.selectUserPlaceholder}
                                                        on:change={(e) => { transferTargetUsername = e.detail.value; transferError = ''; transferSuccess = ''; }}
                                                    />
                                                </div>
                                                <div class="field-group">
                                                    <label class="field-label" for="transfer-password">{$t.libraryManager.transferPasswordLabel}</label>
                                                    <input
                                                        id="transfer-password"
                                                        type="password"
                                                        bind:value={transferPassword}
                                                        on:input={() => { transferError = ''; transferSuccess = ''; }}
                                                        class="form-input compact-input"
                                                        placeholder={$t.form.passwordPlaceholder}
                                                        autocomplete="current-password"
                                                    />
                                                </div>
                                            </div>
                                            <div class="transfer-footer">
                                                <label class="checkbox-row">
                                                    <input type="checkbox" bind:checked={transferKeepAsEditor} />
                                                    <span>{$t.libraryManager.transferKeepEditor}</span>
                                                </label>
                                                <button
                                                    type="button"
                                                    class="btn-secondary"
                                                    on:click={handleTransferLibrary}
                                                    disabled={!transferTargetUsername || !transferPassword || isTransferring}
                                                >
                                                    <ArrowRightLeft size={15} />
                                                    {isTransferring ? $t.auth.processing : $t.libraryManager.transferBtn}
                                                </button>
                                            </div>
                                        {:else if !isLoadingUsers}
                                            <p class="section-muted">{$t.libraryManager.noUsersAvailable}</p>
                                        {/if}
                                        {#if transferError}
                                            <div class="feedback-line error">
                                                <AlertTriangle size={15} />
                                                <span>{transferError}</span>
                                            </div>
                                        {:else if transferSuccess}
                                            <p class="feedback-line success">{transferSuccess}</p>
                                        {/if}
                                    </section>

                                    <section class="panel-section">
                                        <h4 class="section-title danger-title">{$t.libraryManager.dangerZone}</h4>
                                        <div class="danger-row">
                                            <p class="section-desc">{$t.libraryManager.deleteDesc}</p>
                                            <button class="btn-delete" on:click={() => { showDeleteLibConfirm = true; deleteLibError = ''; }}>
                                                <Trash2 size={15} /> {$t.libraryManager.deleteLibrary}
                                            </button>
                                        </div>

                                        {#if showDeleteLibConfirm}
                                            <DeleteLibraryModal
                                                error={deleteLibError}
                                                on:confirm={(e) => handleDeleteWithPassword(e, activeLib.id)}
                                                on:cancel={() => { showDeleteLibConfirm = false; deleteLibError = ''; }}
                                            />
                                        {/if}
                                    </section>
                                {:else}
                                    <section class="panel-section">
                                        <h4 class="section-title danger-title">{$t.libraryManager.leaveLibrary}</h4>
                                        <div class="danger-row">
                                            <p class="section-desc">{$t.libraryManager.leaveLibraryDesc}</p>
                                            <button class="btn-delete" on:click={handleLeaveLibrary}>
                                                <LogOut size={15} /> {$t.libraryManager.leaveLibrary}
                                            </button>
                                        </div>
                                    </section>
                                {/if}
                            </div>
                        {:else if activeTab === 'members'}
                            <div class="tab-pane">
                                {#if isOwner && (selectableUserOptions.length > 0 || memberError)}
                                    <div class="add-member-section">
                                        {#if selectableUserOptions.length > 0}
                                            <div class="add-member-bar">
                                                <div class="user-picker">
                                                    <DropdownSelect
                                                        value={newMemberUsername}
                                                        options={selectableUserOptions}
                                                        placeholder={$t.libraryManager.selectUserPlaceholder}
                                                        on:change={(e) => { newMemberUsername = e.detail.value; memberError = ''; }}
                                                        customClass="member-user-dropdown"
                                                    />
                                                </div>
                                                <DropdownSelect
                                                    value={newMemberRole}
                                                    on:change={(e) => newMemberRole = e.detail.value}
                                                    options={[
                                                        { value: 'viewer', label: $t.libraryManager.roleViewer },
                                                        { value: 'editor', label: $t.libraryManager.roleEditor }
                                                    ]}
                                                    customClass="member-dropdown"
                                                />
                                                <button class="btn-primary" on:click={handleAddMember} disabled={!newMemberUsername}>
                                                    <UserPlus size={15} /> {$t.libraryManager.addMember}
                                                </button>
                                            </div>
                                        {/if}
                                        {#if memberError}
                                            <div class="feedback-line error">
                                                <AlertTriangle size={15} />
                                                <span>{memberError}</span>
                                            </div>
                                        {/if}
                                    </div>
                                {/if}

                                <div class="list-container">
                                    <ul class="member-list">
                                        {#each members as member (member.user_id)}
                                            <li class="member-item">
                                                <span class="member-name">{member.username}</span>
                                                {#if isOwner && member.role !== 'owner'}
                                                    <div class="member-controls">
                                                        <DropdownSelect
                                                            value={member.role}
                                                            on:change={(e) => handleUpdateMemberRole(e.detail.value, member.username)}
                                                            options={[
                                                                { value: 'viewer', label: $t.libraryManager.roleViewer },
                                                                { value: 'editor', label: $t.libraryManager.roleEditor }
                                                            ]}
                                                            customClass="member-role-dropdown"
                                                        />
                                                        <button class="btn-icon danger" on:click={() => handleRemoveMember(member.user_id)} title={$t.libraryManager.removeMember}>
                                                            <Trash2 size={15} />
                                                        </button>
                                                    </div>
                                                {:else}
                                                    <span class="role-label">
                                                        {#if member.role === 'owner'}<Shield size={13} />{/if}
                                                        {getRoleLabel(member.role)}
                                                    </span>
                                                {/if}
                                            </li>
                                        {:else}
                                            <li class="empty-row">{$t.libraryManager.noMembers}</li>
                                        {/each}
                                    </ul>
                                </div>

                                {#if isOwner && !isLoadingUsers && selectableUserOptions.length === 0}
                                    <p class="section-muted add-member-empty">{$t.libraryManager.noUsersAvailable}</p>
                                {/if}
                            </div>
                        {:else if activeTab === 'duplicates'}
                            <div class="tab-pane">
                                <div class="duplicates-toolbar">
                                    <p class="section-desc">{$t.libraryManager.duplicatesDesc}</p>
                                    <button class="btn-secondary" on:click={() => loadDuplicates(true)} disabled={isLoadingDuplicates}>
                                        <RefreshCw size={14} class={isLoadingDuplicates ? 'spin' : ''} />
                                        {$t.libraryManager.duplicatesRefresh}
                                    </button>
                                </div>

                                {#if duplicatesError}
                                    <div class="feedback-line error">
                                        <AlertTriangle size={15} />
                                        <span>{duplicatesError}</span>
                                    </div>
                                {:else if isLoadingDuplicates}
                                    <p class="empty-row standalone">{$t.auth.processing}</p>
                                {:else if duplicateGroups.length === 0}
                                    <p class="empty-row standalone">{$t.libraryManager.duplicatesEmpty}</p>
                                {:else}
                                    <div class="duplicates-list">
                                        {#each duplicateGroups as group (`${group.reason}:${group.key}`)}
                                            <div class="duplicate-group">
                                                <div class="duplicate-group-header">
                                                    <span>{getDuplicateReasonLabel(group.reason)}</span>
                                                    {#if group.reason !== 'title_author'}
                                                        <span class="duplicate-key">{group.key}</span>
                                                    {/if}
                                                </div>
                                                <ul class="duplicate-books">
                                                    {#each group.books as book (book.id)}
                                                        <li class="duplicate-book-row">
                                                            <div class="duplicate-book-info">
                                                                <span class="duplicate-book-title">
                                                                    <span class="catalog-num">#{book.catalog_number}</span>
                                                                    {book.title}
                                                                </span>
                                                                <span class="duplicate-book-meta">
                                                                    {book.authors.join(', ')}{book.publisher ? ` · ${book.publisher}` : ''}
                                                                </span>
                                                            </div>
                                                            <button type="button" class="btn-link" on:click={() => openDuplicateBook(book.id)}>
                                                                {$t.libraryManager.viewInLibrary}
                                                            </button>
                                                        </li>
                                                    {/each}
                                                </ul>
                                            </div>
                                        {/each}
                                    </div>
                                {/if}
                            </div>
                        {/if}
                    {/if}
                </div>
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
        background: rgba(15, 23, 42, 0.45);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 2000;
        animation: fadeIn 0.15s ease-out;
    }

    .modal-content {
        background: var(--panel-bg);
        color: var(--text-main);
        width: 840px;
        max-width: 95vw;
        height: 620px;
        max-height: 90vh;
        border-radius: 12px;
        border: 1px solid var(--border-color);
        display: flex;
        flex-direction: column;
        overflow: hidden;
        box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
    }

    .modal-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 16px 24px;
        border-bottom: 1px solid var(--border-color);
        background: var(--panel-bg);
    }

    .modal-header h2 {
        margin: 0;
        font-size: 1.15rem;
        font-weight: 600;
        color: var(--text-main);
    }

    .close-btn {
        background: none;
        border: none;
        cursor: pointer;
        color: var(--text-muted);
        padding: 4px;
        border-radius: 6px;
        display: flex;
        align-items: center;
        justify-content: center;
    }

    .close-btn:hover {
        background: var(--bg-color);
        color: var(--text-main);
    }

    .modal-body {
        width: 100%;
        display: flex;
        flex-grow: 1;
        overflow: hidden;
    }

    .mobile-library-bar {
        display: none;
    }

    .sidebar {
        width: 248px;
        border-right: 1px solid var(--border-color);
        display: flex;
        flex-direction: column;
        background: var(--bg-color);
        flex-shrink: 0;
    }

    .library-list {
        flex-grow: 1;
        overflow-y: auto;
        padding: 16px 0;
    }

    .list-header {
        font-size: 0.7rem;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--text-muted);
        font-weight: 600;
        margin-bottom: 8px;
        padding: 0 20px;
    }

    .shared-header {
        margin-top: 20px;
    }

    .lib-item {
        padding: 10px 20px;
        border-radius: 0;
        border-right: 3px solid transparent;
        cursor: pointer;
        margin-bottom: 0;
        color: var(--text-main);
        font-size: 0.875rem;
        transition: background-color 0.12s ease, color 0.12s ease;
    }

    .lib-item:hover {
        background: rgba(15, 23, 42, 0.04);
    }

    .lib-item.active {
        background: var(--secondary-color);
        color: var(--primary-color);
        border-right-color: var(--primary-color);
    }

    .lib-item-main {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
    }

    .lib-item-name {
        font-weight: 500;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .lib-item.active .lib-item-name {
        font-weight: 600;
    }

    .lib-item-count {
        font-size: 0.75rem;
        color: var(--text-muted);
        flex-shrink: 0;
    }

    .lib-item.active .lib-item-count {
        color: var(--primary-color);
        opacity: 0.85;
    }

    .lib-item-meta {
        display: block;
        font-size: 0.75rem;
        color: var(--text-muted);
        margin-top: 2px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .lib-item.active .lib-item-meta {
        color: var(--text-muted);
    }

    .create-section {
        padding: 16px 20px;
        border-top: 1px solid var(--border-color);
        background: var(--bg-color);
    }

    .create-section h4 {
        margin: 0 0 8px 0;
        font-size: 0.8rem;
        font-weight: 600;
        color: var(--text-muted);
    }

    .form-input {
        width: 100%;
        height: 36px;
        padding: 0 10px;
        border: 1px solid var(--border-color);
        border-radius: 6px;
        background: var(--panel-bg);
        color: var(--text-main);
        margin-bottom: 8px;
        font-size: 0.85rem;
        box-sizing: border-box;
    }

    .compact-input {
        margin-bottom: 0;
        height: 36px;
    }

    .form-input:focus {
        outline: none;
        border-color: var(--primary-color);
    }

    .inline-error {
        margin: 0 0 8px 0;
        font-size: 0.78rem;
        color: var(--danger-color, #dc2626);
    }

    .btn-create,
    .btn-primary {
        background: var(--primary-color);
        color: #ffffff;
        border: none;
        height: 36px;
        padding: 0 14px;
        border-radius: 6px;
        cursor: pointer;
        font-weight: 500;
        display: inline-flex;
        justify-content: center;
        align-items: center;
        gap: 6px;
        font-size: 0.85rem;
        box-sizing: border-box;
    }

    .btn-create {
        width: 100%;
    }

    .btn-create:hover:not(:disabled),
    .btn-primary:hover:not(:disabled) {
        background: var(--primary-hover);
    }

    .btn-create:disabled,
    .btn-primary:disabled,
    .btn-secondary:disabled {
        opacity: 0.5;
        cursor: not-allowed;
    }

    .btn-secondary {
        background: var(--panel-bg);
        color: var(--text-main);
        border: 1px solid var(--border-color);
        height: 36px;
        padding: 0 12px;
        border-radius: 6px;
        cursor: pointer;
        font-size: 0.85rem;
        font-weight: 500;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        white-space: nowrap;
        box-sizing: border-box;
    }

    .btn-secondary:hover:not(:disabled) {
        background: var(--bg-color);
    }

    .btn-cancel {
        background: transparent;
        color: var(--text-main);
        border: 1px solid var(--border-color);
        padding: 7px 14px;
        border-radius: 6px;
        cursor: pointer;
        font-size: 0.875rem;
    }

    .btn-cancel:hover {
        background: var(--bg-color);
    }

    .main-content {
        flex-grow: 1;
        display: flex;
        flex-direction: column;
        background: var(--panel-bg);
        overflow: hidden;
    }

    .tabs {
        display: flex;
        border-bottom: 1px solid var(--border-color);
        padding: 0 32px;
        background: var(--panel-bg);
        gap: 8px;
        flex-shrink: 0;
    }

    .tab {
        padding: 13px 14px;
        background: none;
        border: none;
        cursor: pointer;
        border-bottom: 2px solid transparent;
        color: var(--text-muted);
        font-size: 0.875rem;
        font-weight: 500;
    }

    .tab:hover {
        color: var(--text-main);
    }

    .tab.active {
        border-bottom-color: var(--primary-color);
        color: var(--primary-color);
        font-weight: 600;
    }

    .tab-pane {
        padding: 28px 32px;
        flex-grow: 1;
        overflow-y: auto;
    }

    .header-section {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;
        margin-bottom: 14px;
    }

    .title-edit-wrapper {
        flex-grow: 1;
        min-width: 0;
    }

    .title-summary {
        min-width: 0;
    }

    .title-summary h3 {
        margin: 0;
        font-size: 1.35rem;
        font-weight: 600;
        color: var(--text-main);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .lib-meta-line {
        margin: 4px 0 0 0;
        font-size: 0.82rem;
        color: var(--text-muted);
    }

    .description-section {
        padding-bottom: 24px;
    }

    .description-text {
        margin: 0;
        font-size: 0.9rem;
        line-height: 1.5;
        white-space: pre-wrap;
        color: var(--text-main);
    }

    .description-text.muted {
        color: var(--text-muted);
    }

    .edit-actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 12px;
    }

    .panel-section {
        border-top: 1px solid var(--border-color);
        padding: 24px 0;
    }

    .section-title {
        margin: 0 0 6px 0;
        font-size: 0.92rem;
        font-weight: 600;
        color: var(--text-main);
    }

    .danger-title {
        color: var(--danger-color, #dc2626);
    }

    .section-desc {
        margin: 0;
        font-size: 0.84rem;
        color: var(--text-muted);
        line-height: 1.45;
    }

    .section-muted {
        margin: 8px 0 0 0;
        font-size: 0.84rem;
        color: var(--text-muted);
    }

    .transfer-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 16px;
        margin-top: 16px;
    }

    .transfer-grid :global(.custom-select .select-button) {
        height: 36px;
        padding: 0 10px;
        border-radius: 6px;
        font-size: 0.85rem;
        box-sizing: border-box;
    }

    .field-group {
        display: flex;
        flex-direction: column;
        gap: 6px;
        min-width: 0;
    }

    .field-label {
        font-size: 0.8rem;
        font-weight: 500;
        color: var(--text-main);
    }

    .transfer-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        margin-top: 16px;
    }

    .checkbox-row {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 0.85rem;
        color: var(--text-main);
        cursor: pointer;
    }

    .danger-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 16px;
        margin-top: 6px;
    }

    .btn-delete {
        background: transparent;
        color: var(--danger-color, #dc2626);
        border: 1px solid rgba(239, 68, 68, 0.35);
        padding: 7px 12px;
        border-radius: 6px;
        font-weight: 500;
        font-size: 0.85rem;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        cursor: pointer;
        flex-shrink: 0;
    }

    .btn-delete:hover {
        background: #dc2626;
        border-color: #dc2626;
        color: #ffffff;
    }

    .feedback-line {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-top: 10px;
        font-size: 0.83rem;
        line-height: 1.4;
    }

    .feedback-line.error {
        color: #dc2626;
    }

    .feedback-line.success {
        margin: 10px 0 0 0;
        color: #059669;
    }

    .add-member-section {
        margin-bottom: 20px;
    }

    .add-member-bar {
        display: flex;
        gap: 8px;
        align-items: center;
    }

    .add-member-empty {
        margin: 12px 0 0 0;
        font-size: 0.82rem;
    }

    .user-picker {
        flex: 1 1 200px;
        min-width: 0;
    }

    .list-container {
        border: 1px solid var(--border-color);
        border-radius: 6px;
        overflow: visible;
    }

    .member-list {
        list-style: none;
        padding: 0;
        margin: 0;
    }

    .member-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 10px 14px;
        border-bottom: 1px solid var(--border-color);
        font-size: 0.875rem;
        gap: 12px;
    }

    .member-item:last-child {
        border-bottom: none;
    }

    .member-name {
        font-weight: 500;
        color: var(--text-main);
    }

    .member-controls {
        display: flex;
        gap: 6px;
        align-items: center;
    }

    .role-label {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-size: 0.82rem;
        font-weight: 500;
        color: var(--text-muted);
        padding: 0;
        border: none;
        background: transparent;
    }

    .btn-icon {
        background: none;
        border: none;
        cursor: pointer;
        padding: 6px;
        border-radius: 6px;
        color: var(--text-muted);
        display: inline-flex;
        align-items: center;
        justify-content: center;
    }

    .btn-icon:hover {
        background: var(--bg-color);
        color: var(--text-main);
    }

    .btn-icon.danger {
        color: #dc2626;
    }

    .btn-icon.danger:hover {
        background: rgba(239, 68, 68, 0.08);
    }

    .duplicates-toolbar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 16px;
        margin-bottom: 20px;
    }

    .duplicates-list {
        display: flex;
        flex-direction: column;
        gap: 16px;
    }

    .duplicate-group {
        border: 1px solid var(--border-color);
        border-radius: 6px;
        overflow: hidden;
    }

    .duplicate-group-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 10px 14px 8px;
        background: transparent;
        border-bottom: 1px solid var(--border-color);
        font-size: 0.78rem;
        font-weight: 600;
        color: var(--text-muted);
    }

    .duplicate-key {
        font-weight: 400;
        color: var(--text-muted);
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 0.78rem;
    }

    .duplicate-books {
        list-style: none;
        padding: 0;
        margin: 0;
    }

    .duplicate-book-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        padding: 12px 14px;
        border-bottom: 1px solid var(--border-color);
    }

    .duplicate-book-row:last-child {
        border-bottom: none;
    }

    .duplicate-book-info {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
    }

    .duplicate-book-title {
        font-size: 0.875rem;
        font-weight: 500;
        color: var(--text-main);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .catalog-num {
        color: var(--text-muted);
        font-weight: 400;
        margin-right: 6px;
        font-size: 0.8rem;
    }

    .duplicate-book-meta {
        font-size: 0.78rem;
        color: var(--text-muted);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .btn-link {
        background: none;
        border: none;
        color: var(--primary-color);
        font-size: 0.82rem;
        font-weight: 500;
        cursor: pointer;
        padding: 4px 8px;
        border-radius: 4px;
        flex-shrink: 0;
    }

    .btn-link:hover {
        background: var(--bg-color);
    }

    .empty-row {
        padding: 20px 14px;
        text-align: center;
        color: var(--text-muted);
        font-size: 0.875rem;
        margin: 0;
    }

    .empty-row.standalone {
        border: 1px solid var(--border-color);
        border-radius: 6px;
    }

    .add-member-bar :global(.custom-select.member-dropdown) {
        flex: 0 0 120px;
        width: 120px;
    }

    .add-member-bar :global(.custom-select.member-dropdown .select-button),
    .add-member-bar :global(.custom-select.member-user-dropdown .select-button) {
        height: 36px;
        padding: 0 10px;
        border-radius: 6px;
        font-size: 0.85rem;
        box-sizing: border-box;
    }

    :global(.custom-select.member-role-dropdown) {
        width: 112px;
    }

    :global(.member-role-dropdown .select-button) {
        padding: 4px 8px;
        background: var(--bg-color);
        border-radius: 4px;
        font-size: 0.82rem;
        height: 28px;
    }

    :global(.spin) {
        animation: spin 0.9s linear infinite;
    }

    @media (max-width: 768px) {
        .modal-body {
            flex-direction: column;
            overflow-y: auto;
        }

        .modal-header {
            padding: 14px 16px;
        }

        .sidebar {
            display: none;
        }

        .mobile-library-bar {
            display: flex;
            flex-direction: column;
            gap: 10px;
            padding: 12px 16px;
            border-bottom: 1px solid var(--border-color);
            background: var(--bg-color);
            flex-shrink: 0;
        }

        .mobile-library-selector-row {
            display: flex;
            align-items: center;
            gap: 8px;
        }

        .mobile-library-picker {
            flex: 1 1 0;
            min-width: 0;
        }

        .mobile-create-toggle {
            flex: 0 0 44px;
            width: 44px;
            height: 44px;
            border-radius: 6px;
            border: 1px solid var(--border-color);
            background: var(--panel-bg);
            color: var(--text-main);
            display: inline-flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            padding: 0;
        }

        .mobile-create-toggle.active {
            border-color: var(--primary-color);
            color: var(--primary-color);
        }

        .mobile-create-form {
            display: flex;
            gap: 8px;
            align-items: center;
        }

        .mobile-create-input {
            margin-bottom: 0;
            flex: 1 1 0;
            min-width: 0;
            height: 44px;
        }

        .mobile-create-submit {
            width: auto;
            flex-shrink: 0;
            height: 44px;
            padding: 0 16px;
        }

        .mobile-create-error {
            margin: 0;
        }

        .modal-body :global(.custom-select .select-button) {
            min-height: 44px;
            height: auto;
            padding: 10px 12px;
            font-size: 15px;
            border-radius: 6px;
        }

        :global(.member-role-dropdown .select-button) {
            min-height: 36px !important;
            height: 36px !important;
            padding: 0 10px !important;
            font-size: 14px !important;
        }

        .tabs {
            padding: 0 12px;
            gap: 0;
        }

        .tab {
            flex: 1;
            text-align: center;
            padding: 12px 8px;
        }

        .main-content,
        .tab-pane {
            overflow: visible;
        }

        .tab-pane {
            padding: 20px 16px;
        }

        .transfer-grid {
            grid-template-columns: 1fr;
        }

        .transfer-footer,
        .danger-row,
        .duplicates-toolbar {
            flex-direction: column;
            align-items: flex-start;
        }

        .add-member-bar {
            flex-direction: column;
            align-items: stretch;
        }

        .user-picker,
        .add-member-bar :global(.custom-select.member-dropdown),
        .add-member-bar .btn-primary {
            flex: 0 0 auto;
            width: 100%;
        }
    }

    @keyframes fadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
    }

    @keyframes spin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
    }
</style>
