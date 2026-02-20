export interface Profile {
    id: string;
    username: string;
    avatar_url: string | null;
    created_at: string;
}

export interface Category {
    id: number;
    name: string;
    parent_id: number | null;
    created_at: string;
}

export interface Post {
    id: string;
    user_id: string;
    title: string;
    content: string;
    is_deleted: boolean;
    created_at: string;
    updated_at: string;
    // Join data
    profiles?: Profile;
    categories?: Category[];
}

export interface Comment {
    id: string;
    post_id: string;
    user_id: string;
    parent_id: string | null;
    content: string;
    is_deleted: boolean;
    created_at: string;
    // Join data
    profiles?: Profile;
}

export interface PostCategory {
    post_id: string;
    category_id: number;
}
