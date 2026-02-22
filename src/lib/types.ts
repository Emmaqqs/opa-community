export interface Profile {
    id: string;
    username: string;
    avatar_url: string | null;
    created_at: string;
}

export interface Post {
    id: string;
    user_id: string;
    title: string;
    slug: string;
    content: string;
    is_deleted: boolean;
    vote_score: number;
    created_at: string;
    updated_at: string;
    post_type?: 'discussion' | 'question' | 'note' | 'resource';
    accepted_answer_id?: string | null;
    // Join data
    profiles?: Profile;
    categories?: Category[];
    votes?: Vote[];
    score?: number;
    comments_count?: number;
}

export interface Category {
    id: number;
    name: string;
    parent_id: number | null;
    created_at: string;
}

export interface Comment {
    id: string;
    post_id: string;
    user_id: string;
    parent_id: string | null;
    content: string;
    is_deleted: boolean;
    created_at: string;
    is_accepted?: boolean;
    // Join data
    profiles?: Profile;
}

export interface Vote {
    user_id: string;
    post_id: string;
    value: number; // 1 or -1
    created_at: string;
}

export interface Notification {
    id: string;
    user_id: string;
    actor_id: string;
    type: 'comment' | 'upvote' | 'mention' | 'new_post' | 'follow';
    post_id: string;
    comment_id?: string;
    is_read: boolean;
    created_at: string;
    actor?: Profile;
    post?: Post;
}
