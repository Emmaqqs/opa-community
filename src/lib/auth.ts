export interface User {
    id: string;
    email: string;
    username: string;
}

export type AuthState = {
    user: User | null;
    loading: boolean;
};

// Mock Auth Service for MVP
export const authService = {
    getUser: (): User | null => {
        if (typeof window === "undefined") return null;
        const userStr = localStorage.getItem("auth_user");
        return userStr ? JSON.parse(userStr) : null;
    },

    login: async (email: string, password: string): Promise<User> => {
        // Simulate API delay
        await new Promise((resolve) => setTimeout(resolve, 1000));

        if (email === "demo@example.com" && password === "demo-password") {
            const user: User = {
                id: "user-1",
                email: "demo@example.com",
                username: "jesre",
            };
            localStorage.setItem("auth_user", JSON.stringify(user));
            window.dispatchEvent(new Event("auth-change"));
            return user;
        }
        throw new Error("Credenciales inválidas");
    },

    register: async (username: string, email: string, password: string): Promise<User> => {
        await new Promise((resolve) => setTimeout(resolve, 1000));

        const user: User = {
            id: `user-${Math.random().toString(36).substr(2, 9)}`,
            email,
            username,
        };
        localStorage.setItem("auth_user", JSON.stringify(user));
        window.dispatchEvent(new Event("auth-change"));
        return user;
    },

    logout: () => {
        localStorage.removeItem("auth_user");
        window.dispatchEvent(new Event("auth-change"));
    },

    updateProfile: async (updates: Partial<User>): Promise<User> => {
        await new Promise((resolve) => setTimeout(resolve, 800));
        const currentUser = authService.getUser();
        if (!currentUser) throw new Error("No hay una sesión activa");

        const updatedUser = { ...currentUser, ...updates };
        localStorage.setItem("auth_user", JSON.stringify(updatedUser));
        window.dispatchEvent(new Event("auth-change"));
        return updatedUser;
    }
};
