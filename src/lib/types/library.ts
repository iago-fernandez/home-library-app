export interface Library {
    id: string;
    name: string;
    description: string | null;
    owner_id: string;
    owner_username: string;
    role: 'owner' | 'editor' | 'viewer';
    book_count: number;
    created_at: string;
    updated_at: string;
}

export interface CreateLibraryPayload {
    name: string;
    description?: string;
}

export interface UpdateLibraryPayload {
    name?: string;
    description?: string;
}

export interface TransferLibraryPayload {
    target_username: string;
    password: string;
    keep_previous_owner_as_editor: boolean;
}

export interface LibraryMember {
    library_id: string;
    user_id: string;
    role: 'owner' | 'editor' | 'viewer';
    created_at: string;
    username: string;
}

export interface ShareLibraryPayload {
    username: string;
    role: 'editor' | 'viewer';
}

export interface DuplicateBookSummary {
    id: string;
    catalog_number: number;
    title: string;
    authors: string[];
    isbn_13: string | null;
    isbn_10: string | null;
    publisher: string | null;
}

export interface DuplicateGroup {
    reason: 'isbn_13' | 'isbn_10' | 'title_author' | string;
    key: string;
    books: DuplicateBookSummary[];
}

