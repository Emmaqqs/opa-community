import { supabase } from "./supabase/client";

export interface User {
    id: string;
    email: string;
    username: string;
    avatar_url?: string | null;
}

export const authService = {
    getToken: async (): Promise<string | null> => {
        const { data: { session } } = await supabase.auth.getSession();
        return session?.access_token || null;
    },

    getUser: async (): Promise<User | null> => {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) return null;

        // Fetch profile data for the username and avatar
        const { data: profile } = await supabase
            .from('profiles')
            .select('username, avatar_url')
            .eq('id', session.user.id)
            .single();

        return {
            id: session.user.id,
            email: session.user.email || '',
            username: profile?.username || 'Anónimo',
            avatar_url: profile?.avatar_url
        };
    },

    login: async (email: string, password: string): Promise<any> => {
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        if (error) throw error;
        return data.user;
    },

    register: async (username: string, email: string, password: string): Promise<any> => {
        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: {
                    username,
                },
                emailRedirectTo: `${window.location.origin}/`,
            },
        });

        if (error) throw error;
        return data.user;
    },

    logout: async () => {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
    },

    updateProfile: async (updates: Partial<User>): Promise<any> => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("No hay una sesión activa");

        const { data, error } = await supabase
            .from('profiles')
            .update(updates)
            .eq('id', user.id)
            .select()
            .single();

        if (error) throw error;
        return data;
    }
};
