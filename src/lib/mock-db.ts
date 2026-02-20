import { Profile, Category, Post, Comment } from "./types";

export const MOCK_PROFILES: Profile[] = [
    {
        id: "user-1",
        username: "jesre",
        avatar_url: null,
        created_at: "2024-01-01T00:00:00Z",
    },
    {
        id: "user-2",
        username: "admin",
        avatar_url: null,
        created_at: "2024-01-01T00:00:00Z",
    },
];

export const MOCK_CATEGORIES: Category[] = [
    { id: 1, name: "Desarrollo", parent_id: null, created_at: "2024-01-01T00:00:00Z" },
    { id: 2, name: "Backend", parent_id: 1, created_at: "2024-01-01T00:00:00Z" },
    { id: 3, name: "Frontend", parent_id: 1, created_at: "2024-01-01T00:00:00Z" },
    { id: 4, name: "Base de Datos", parent_id: null, created_at: "2024-01-01T00:00:00Z" },
    { id: 5, name: "Música", parent_id: null, created_at: "2024-01-01T00:00:00Z" },
    { id: 6, name: "Random", parent_id: null, created_at: "2024-01-01T00:00:00Z" },
];

export const MOCK_POSTS: Post[] = [
    {
        id: "post-1",
        user_id: "user-1",
        title: "Implementación de Supabase Auth en Next.js 14",
        slug: "implementacion-de-supabase-auth-en-nextjs-14",
        content: "# Implementación de Supabase Auth en Next.js 14\n\nGuía paso a paso sobre cómo configurar el middleware de Supabase y las rutas de autenticación para un flujo de login seguro.",
        is_deleted: false,
        vote_score: 10,
        created_at: "2024-02-19T10:00:00Z",
        updated_at: "2024-02-19T10:00:00Z",
        profiles: MOCK_PROFILES[0],
        categories: [MOCK_CATEGORIES[0], MOCK_CATEGORIES[1]],
    },
    {
        id: "post-2",
        user_id: "user-2",
        title: "Optimización de Consultas con Índices en PostgreSQL",
        slug: "optimizacion-de-consultas-con-indices-en-postgresql",
        content: "# Optimización de Consultas con Índices en PostgreSQL\n\nAnalizamos cómo el uso estratégico de índices puede reducir drásticamente los tiempos de respuesta en tablas con millones de registros.",
        is_deleted: false,
        vote_score: 5,
        created_at: "2024-02-18T15:30:00Z",
        updated_at: "2024-02-18T15:30:00Z",
        profiles: MOCK_PROFILES[1],
        categories: [MOCK_CATEGORIES[3]],
    },
];

export const MOCK_COMMENTS: Comment[] = [
    {
        id: "comm-1",
        post_id: "post-1",
        user_id: "user-2",
        parent_id: null,
        content: "Excelente guía. Muy clara y al grano.",
        is_deleted: false,
        created_at: "2024-02-19T12:00:00Z",
        profiles: MOCK_PROFILES[1],
    },
    {
        id: "comm-2",
        post_id: "post-1",
        user_id: "user-1",
        parent_id: "comm-1",
        content: "Gracias! Me alegra que te sirva. ¿Has probado a implementarlo con el nuevo App Router?",
        is_deleted: false,
        created_at: "2024-02-19T12:05:00Z",
        profiles: MOCK_PROFILES[0],
    },
    {
        id: "comm-3",
        post_id: "post-1",
        user_id: "user-2",
        parent_id: "comm-2",
        content: "Justo en eso estoy. El middleware parece ser la clave.",
        is_deleted: false,
        created_at: "2024-02-19T12:10:00Z",
        profiles: MOCK_PROFILES[1],
    },
];
