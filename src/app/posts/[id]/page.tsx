"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Post, Comment } from "@/lib/types";

export default function PostPage() {
    const params = useParams();
    const id = params.id as string;

    const [post, setPost] = useState<(Post & { comments: Comment[] }) | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    useEffect(() => {
        async function fetchPost() {
            try {
                const res = await fetch(`/api/posts/${id}`);
                if (!res.ok) throw new Error("Not found");
                const data = await res.json();
                setPost(data);
            } catch (err) {
                console.error(err);
                setError(true);
            } finally {
                setLoading(false);
            }
        }
        if (id) fetchPost();
    }, [id]);

    if (loading) {
        return (
            <div className="flex flex-col gap-8 animate-pulse">
                <div className="h-4 w-24 bg-zinc-100 dark:bg-zinc-900 rounded" />
                <div className="h-10 w-3/4 bg-zinc-100 dark:bg-zinc-900 rounded" />
                <div className="h-4 w-1/4 bg-zinc-100 dark:bg-zinc-900 rounded" />
                <div className="h-64 w-full bg-zinc-100 dark:bg-zinc-900 rounded-xl" />
            </div>
        );
    }

    if (error || !post) {
        return (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
                <h2 className="text-2xl font-bold">Publicación no encontrada</h2>
                <Link href="/" className="text-zinc-500 hover:underline">Volver al feed</Link>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Back button */}
            <Link href="/" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors flex items-center gap-2">
                ← Volver al feed
            </Link>

            {/* Header */}
            <header className="flex flex-col gap-4">
                <div className="flex flex-wrap gap-2">
                    {post.categories?.map((cat) => (
                        <span
                            key={cat.id}
                            className="px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 text-xs font-semibold border border-zinc-200 dark:border-zinc-700 uppercase tracking-tight"
                        >
                            {cat.name}
                        </span>
                    ))}
                </div>
                <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
                    {post.title}
                </h1>
                <div className="flex items-center gap-3 text-sm text-zinc-500">
                    <div className="h-6 w-6 rounded-full bg-zinc-200 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 flex items-center justify-center text-[10px] font-bold">
                        {post.profiles?.username[0].toUpperCase()}
                    </div>
                    <span>Por <span className="font-semibold text-zinc-900 dark:text-zinc-100">{post.profiles?.username}</span></span>
                    <span>•</span>
                    <span>{new Date(post.created_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                </div>
            </header>

            <hr className="border-zinc-200 dark:border-zinc-800" />

            {/* Content */}
            <article className="prose prose-zinc dark:prose-invert max-w-none">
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
                                {comment.profiles?.username[0].toUpperCase()}
                            </div>
                            <div className="flex flex-col gap-1">
                                <div className="flex items-center gap-2">
                                    <span className="font-bold text-sm">{comment.profiles?.username}</span>
                                    <span className="text-xs text-zinc-500">
                                        {new Date(comment.created_at).toLocaleDateString()}
                                    </span>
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
