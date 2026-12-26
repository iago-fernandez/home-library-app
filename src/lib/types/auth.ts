export interface DevicePreferences {
    column_sizes?: Record<string, number>;
    zoom_level?: number;
    active_view?: 'table' | 'mosaic';
    side_panel_width?: number;
}

export interface UserPreferences {
    locale?: 'en' | 'es';
    theme?: string;
    date_format?: string;
    active_columns?: string[];
    mosaic_attributes?: string[];
    sort_by?: string | null;
    sort_order?: 'asc' | 'desc' | null;
    autocomplete_limit?: number;
    metadata_providers?: string[];
    autofill_groups?: string[];
    autofill_review_always?: boolean;
    shortcuts?: Record<string, string>;
    form_sections?: Record<string, boolean>;
    devices?: {
        desktop?: DevicePreferences;
        mobile?: DevicePreferences;
    };
}

export interface User {
    id: string;
    username: string;
}

export interface AuthResponse {
    token: string;
    user: User;
    preferences?: UserPreferences;
}

export interface AuthRequest {
    username: string;
    password?: string;
}
