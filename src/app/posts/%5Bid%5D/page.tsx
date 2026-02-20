import Link from "next/link";

const MOCK_POST = {
    id: "1",
    title: "Implementación de Supabase Auth en Next.js 14",
    author: "jesre",
    date: "19 Feb 2024",
    categories: ["Desarrollo", "Backend", "Auth"],
    content: `
# Implementación de Supabase Auth en Next.js 14

La autenticación es un pilar fundamental de cualquier aplicación moderna. En esta guía, exploraremos cómo integrar **Supabase Auth** con el nuevo **App Router** de Next.js.

## Prerrequisitos

- Cuenta en Supabase.
- Proyecto Next.js inicializado.
- Instalación de \`@supabase/supabase-js\` y \`@supabase/auth-helpers-nextjs\`.

## Configuración del Cliente

Para empezar, necesitamos configurar el cliente de Supabase en el lado del servidor para que pueda manejar las cookies de sesión automáticamente.

\`\`\`typescript
import { createServerComponentClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'

export const supabase = createServerComponentClient({ cookies })
\`\`\`

## Middleware

El middleware es crucial para proteger nuestras rutas. Permite verificar si el usuario tiene una sesión activa antes de renderizar la página.

> [!TIP]
> Asegúrate de configurar correctamente los matchers en tu middleware para evitar bucles de redirección.

## Conclusión

Integrar Supabase con Next.js es extremadamente sencillo gracias a los helpers oficiales. ¡Pruébalo en tu próximo proyecto!
  `,
    comments: [
        { id: "101", author: "admin", date: "2 horas después", content: "Excelente guía. Muy clara y al grano." },
        { id: "102", author: "dev_user", date: "5 horas después", content: "¿Podrías profundizar más en la parte del middleware en un futuro post?" }
    ]
};

export default function PostPage({ params }: { params: { id: string } }) {
    // In a real app, we would fetch the post based on params.id
    const post = MOCK_POST;

    return (
        <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Back button */}
            <Link href="/" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors flex items-center gap-2">
                ← Volver al feed
            </Link>

            {/* Header */}
            <header className="flex flex-col gap-4">
                <div className="flex flex-wrap gap-2">
                    {post.categories.map((cat) => (
                        <span
                            key={cat}
                            className="px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 text-xs font-semibold border border-zinc-200 dark:border-zinc-700 uppercase tracking-tight"
                        >
                            {cat}
                        </span>
                    ))}
                </div>
                <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
                    {post.title}
                </h1>
                <div className="flex items-center gap-3 text-sm text-zinc-500">
                    <div className="h-6 w-6 rounded-full bg-zinc-200 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 flex items-center justify-center text-[10px] font-bold">
                        {post.author[0].toUpperCase()}
                    </div>
                    <span>Por <span className="font-semibold text-zinc-900 dark:text-zinc-100">{post.author}</span></span>
                    <span>•</span>
                    <span>{post.date}</span>
                </div>
            </header>

            <hr className="border-zinc-200 dark:border-zinc-800" />

            {/* Content (Rendered as mock markdown for now) */}
            <article className="prose prose-zinc dark:prose-invert max-w-none">
                {/* Simplified rendering of markdown logic for mock purposes */}
                <div className="whitespace-pre-wrap leading-relaxed text-zinc-800 dark:text-zinc-200 text-lg">
                    {post.content}
                </div>
            </article>

            <hr className="border-zinc-200 dark:border-zinc-800" />

            {/* Comments Section */}
            <section className="flex flex-col gap-6 mb-20">
                <h3 className="text-2xl font-bold tracking-tight">Comentarios ({post.comments.length})</h3>

                <div className="flex flex-col gap-6">
                    {post.comments.map((comment) => (
                        <div key={comment.id} className="flex gap-4 p-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/30">
                            <div className="h-8 w-8 rounded-full bg-zinc-200 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 flex items-center justify-center text-xs font-bold shrink-0">
                                {comment.author[0].toUpperCase()}
                            </div>
                            <div className="flex flex-col gap-1">
                                <div className="flex items-center gap-2">
                                    <span className="font-bold text-sm">{comment.author}</span>
                                    <span className="text-xs text-zinc-500">{comment.date}</span>
                                </div>
                                <p className="text-zinc-600 dark:text-zinc-400 text-sm">
                                    {comment.content}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Comment Input Mock */}
                <div className="mt-4 flex flex-col gap-3">
                    <textarea
                        placeholder="Añade un comentario..."
                        className="w-full min-h-[100px] p-4 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-500 transition-all resize-none text-sm"
                    ></textarea>
                    <button className="self-end px-6 py-2 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-lg text-sm font-bold hover:opacity-90 transition-opacity">
                        Comentar
                    </button>
                </div>
            </section>
        </div>
    );
}
