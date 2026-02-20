"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { User, Calendar, FileText, Settings, LogOut } from "lucide-react";
import { Post, Profile } from "@/lib/types";
import PostCard from "@/app/components/PostCard";

export default function ProfilePage() {
    const [profile, setProfile] = useState<Profile | null>(null);
    const [posts, setPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchProfileData() {
            try {
                // In a real app, this would be the session user
                const res = await fetch("/api/posts");
                const allPosts = await res.json();

                // Mock current user data
                const currentUser: Profile = {
                    id: "user-1",
                    username: "jesre",
                    avatar_url: null,
                    created_at: "2024-01-15T10:00:00Z"
                };

                setProfile(currentUser);
                // Filter posts for this user
                setPosts(allPosts.filter((p: Post) => p.user_id === currentUser.id));
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        }
        fetchProfileData();
    }, []);

    if (loading) {
        return (
            <div className="animate-pulse space-y-8">
                <div className="h-32 w-full bg-zinc-100 dark:bg-zinc-900 rounded-3xl" />
                <div className="h-64 w-full bg-zinc-100 dark:bg-zinc-900 rounded-3xl" />
            </div>
        );
    }

    if (!profile) return null;

    return (
        <div className="flex flex-col gap-10 animate-in fade-in duration-500">
            {/* Profile Header */}
            <section className="relative overflow-hidden rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/30 p-8 sm:p-12">
                <div className="relative z-10 flex flex-col sm:flex-row items-center gap-8">
                    <div className="h-24 w-24 sm:h-32 sm:w-32 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 flex items-center justify-center text-4xl font-black border-4 border-white dark:border-zinc-800 shadow-xl">
                        {profile.username[0].toUpperCase()}
                    </div>

                    <div className="flex flex-col items-center sm:items-start text-center sm:text-left gap-4">
                        <div>
                            <h1 className="text-3xl sm:text-4xl font-black tracking-tight">{profile.username}</h1>
                            <div className="flex items-center gap-2 text-zinc-500 mt-1">
                                <Calendar size={14} />
                                <span className="text-sm">Se unió el {new Date(profile.created_at).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}</span>
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-4">
                            <div className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 shadow-sm">
                                <FileText size={16} className="text-zinc-400" />
                                <span className="text-sm font-bold">{posts.length} Posts</span>
                            </div>
                            <button className="flex items-center gap-2 px-4 py-2 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-xl text-sm font-bold hover:opacity-90 transition-opacity">
                                <Settings size={16} />
                                Editar Perfil
                            </button>
                        </div>
                    </div>
                </div>

                {/* Background decorative elements */}
                <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/4 h-64 w-64 bg-zinc-200/50 dark:bg-zinc-700/10 rounded-full blur-3xl -z-0" />
            </section>

            {/* Posts Section */}
            <section className="flex flex-col gap-6">
                <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-black tracking-tight">Mis Publicaciones</h2>
                    <Link href="/create" className="text-sm font-bold text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors">
                        + Crear nuevo
                    </Link>
                </div>

                {posts.length > 0 ? (
                    <div className="grid grid-cols-1 gap-6">
                        {posts.map((post) => (
                            <PostCard key={post.id} post={post} />
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center py-20 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-3xl gap-4">
                        <div className="h-12 w-12 rounded-full bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center text-zinc-400">
                            ?
                        </div>
                        <div className="text-center">
                            <p className="font-bold">Aún no has publicado nada</p>
                            <p className="text-sm text-zinc-500">Tus soluciones técnicas aparecerán aquí.</p>
                        </div>
                    </div>
                )}
            </section>

            {/* Danger Zone */}
            <section className="border-t border-zinc-200 dark:border-zinc-800 pt-10 mb-20">
                <button className="flex items-center gap-2 text-red-500 hover:text-red-600 font-bold text-sm transition-colors">
                    <LogOut size={16} />
                    Cerrar Sesión
                </button>
            </section>
        </div>
    );
}
