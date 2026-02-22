"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Calendar, FileText, Settings, LogOut, Bookmark, Users, UploadCloud, Loader2 } from "lucide-react";
import { authService, User } from "@/lib/auth";
import { Post, Profile } from "@/lib/types";
import { supabase } from "@/lib/supabase/client";
import PostCard from "@/app/components/PostCard";
import toast from "react-hot-toast";

export default function ProfilePage() {
    const router = useRouter();
    const [profile, setProfile] = useState<Profile | null>(null);
    const [posts, setPosts] = useState<Post[]>([]);
    const [bookmarkedPosts, setBookmarkedPosts] = useState<Post[]>([]);
    const [activeTab, setActiveTab] = useState<'posts' | 'bookmarks'>('posts');
    const [loading, setLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [newUsername, setNewUsername] = useState("");
    const [newAvatarUrl, setNewAvatarUrl] = useState("");
    const [saving, setSaving] = useState(false);
    const [followersList, setFollowersList] = useState<Profile[]>([]);
    const [followingList, setFollowingList] = useState<Profile[]>([]);
    const [showFollowersModal, setShowFollowersModal] = useState(false);
    const [showFollowingModal, setShowFollowingModal] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith("image/")) {
            toast.error("Solo se admiten imágenes.");
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            toast.error("La imagen no puede pesar más de 5MB.");
            return;
        }

        setIsUploading(true);

        try {
            const formData = new FormData();
            formData.append("file", file);

            const token = await authService.getToken();
            const res = await fetch("/api/upload", {
                method: "POST",
                headers: { "Authorization": `Bearer ${token}` },
                body: formData
            });

            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || "No se pudo subir la imagen.");
            }

            const { url } = await res.json();
            setNewAvatarUrl(url);

        } catch (error: any) {
            console.error(error);
            toast.error(error.message);
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    };

    const handleSaveProfile = async () => {
        setSaving(true);
        try {
            const updated = await authService.updateProfile({
                username: newUsername,
                avatar_url: newAvatarUrl
            });
            setProfile({
                ...profile!,
                username: updated.username,
                avatar_url: updated.avatar_url
            });
            setIsEditing(false);
            toast.success("Perfil actualizado correctamente");
        } catch (err: any) {
            console.error(err);
            toast.error(err.message || "No se pudo actualizar el perfil");
        } finally {
            setSaving(false);
        }
    };

    const fetchProfileData = async () => {
        try {
            const user = await authService.getUser();
            if (!user) {
                router.push("/login");
                return;
            }

            // Fetch real profile from DB
            const { data: profileData, error: profileError } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', user.id)
                .single();

            if (profileError) throw profileError;

            // Fetch all posts and filter by real user_id
            const res = await fetch("/api/posts");
            const allPosts = await res.json();

            setProfile(profileData);
            setNewUsername(profileData.username);
            setNewAvatarUrl(profileData.avatar_url || "");
            setPosts(allPosts.filter((p: Post) => p.user_id === user.id));

            // Bookmarks from localStorage (could move to DB later)
            const bookmarks = JSON.parse(localStorage.getItem("bookmarks") || "[]");
            setBookmarkedPosts(allPosts.filter((p: Post) => bookmarks.includes(p.id)));

            // Fetch followers
            const { data: followersData } = await supabase
                .from('follows')
                .select('follower:profiles!follower_id(*)')
                .eq('following_id', user.id);
            setFollowersList(followersData?.map(f => f.follower as unknown as Profile) || []);

            // Fetch following
            const { data: followingData } = await supabase
                .from('follows')
                .select('following:profiles!following_id(*)')
                .eq('follower_id', user.id);
            setFollowingList(followingData?.map(f => f.following as unknown as Profile) || []);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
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

    const currentPosts = activeTab === 'posts' ? posts : bookmarkedPosts;

    return (
        <div className="flex flex-col gap-10 animate-in fade-in duration-500">
            {/* Profile Header */}
            <section className="relative overflow-hidden rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/30 p-8 sm:p-12">
                <div className="relative z-10 flex flex-col sm:flex-row items-center gap-8">
                    <div className="h-24 w-24 sm:h-32 sm:w-32 rounded-full overflow-hidden bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 flex items-center justify-center text-4xl font-black border-4 border-white dark:border-zinc-800 shadow-xl">
                        {profile.avatar_url ? (
                            <img
                                src={profile.avatar_url}
                                alt={profile.username}
                                className="h-full w-full object-cover"
                                onError={(e) => {
                                    (e.target as HTMLImageElement).style.display = 'none';
                                    (e.target as HTMLImageElement).parentElement!.innerText = profile.username?.[0]?.toUpperCase() || "U";
                                }}
                            />
                        ) : (
                            profile.username?.[0]?.toUpperCase() || "U"
                        )}
                    </div>

                    <div className="flex flex-col items-center sm:items-start text-center sm:text-left gap-4">
                        <div>
                            {isEditing ? (
                                <input
                                    type="text"
                                    value={newUsername}
                                    onChange={(e) => setNewUsername(e.target.value)}
                                    className="text-3xl sm:text-4xl font-black tracking-tight bg-transparent border-b-2 border-zinc-300 dark:border-zinc-700 focus:outline-none focus:border-zinc-900 dark:focus:border-white transition-colors w-full max-w-[200px]"
                                    autoFocus
                                />
                            ) : (
                                <h1 className="text-3xl sm:text-4xl font-black tracking-tight">{profile.username}</h1>
                            )}

                            {isEditing && (
                                <div className="mt-4 flex flex-col gap-2">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400">URL de Avatar</label>
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="text"
                                            placeholder="https://ejemplo.com/mifoto.jpg"
                                            value={newAvatarUrl}
                                            onChange={(e) => setNewAvatarUrl(e.target.value)}
                                            className="text-xs bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg p-2 focus:outline-none focus:border-zinc-900 dark:focus:border-white transition-colors flex-1 w-full sm:min-w-[250px]"
                                        />
                                        <button
                                            type="button"
                                            disabled={isUploading}
                                            onClick={() => fileInputRef.current?.click()}
                                            className="h-8 px-3 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-600 dark:text-zinc-400 font-bold text-xs flex items-center justify-center transition-colors disabled:opacity-50"
                                            title="Subir desde archivo"
                                        >
                                            {isUploading ? <Loader2 size={16} className="animate-spin" /> : <UploadCloud size={16} />}
                                        </button>
                                        <input
                                            type="file"
                                            accept="image/png, image/jpeg, image/gif, image/webp"
                                            ref={fileInputRef}
                                            className="hidden"
                                            onChange={handleFileUpload}
                                        />
                                    </div>
                                </div>
                            )}

                            <div className="flex items-center gap-2 text-zinc-500 mt-2">
                                <Calendar size={14} />
                                <span className="text-sm">Se unió el {new Date(profile.created_at).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}</span>
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-4">
                            <div className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 shadow-sm">
                                <FileText size={16} className="text-zinc-400" />
                                <span className="text-sm font-bold">{posts.length} Posts</span>
                            </div>
                            <button
                                onClick={() => setShowFollowersModal(true)}
                                className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 shadow-sm hover:bg-zinc-50 dark:hover:bg-zinc-800/80 transition-colors"
                            >
                                <Users size={16} className="text-zinc-400" />
                                <span className="text-sm font-bold">{followersList.length} Seguidores</span>
                            </button>
                            <button
                                onClick={() => setShowFollowingModal(true)}
                                className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 shadow-sm hover:bg-zinc-50 dark:hover:bg-zinc-800/80 transition-colors"
                            >
                                <Users size={16} className="text-zinc-400" />
                                <span className="text-sm font-bold">{followingList.length} Siguiendo</span>
                            </button>
                            <div className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 shadow-sm">
                                <Bookmark size={16} className="text-zinc-400" />
                                <span className="text-sm font-bold">{bookmarkedPosts.length} Favoritos</span>
                            </div>
                            {isEditing ? (
                                <div className="flex gap-2">
                                    <button
                                        onClick={handleSaveProfile}
                                        disabled={saving}
                                        className="px-4 py-2 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-xl text-sm font-bold hover:opacity-90 transition-opacity disabled:opacity-50"
                                    >
                                        {saving ? "Guardando..." : "Guardar"}
                                    </button>
                                    <button
                                        onClick={() => {
                                            setIsEditing(false);
                                            setNewUsername(profile.username);
                                            setNewAvatarUrl(profile.avatar_url || "");
                                        }}
                                        className="px-4 py-2 bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 rounded-xl text-sm font-bold hover:bg-zinc-300 dark:hover:bg-zinc-700 transition-colors"
                                    >
                                        Cancelar
                                    </button>
                                </div>
                            ) : (
                                <button
                                    onClick={() => setIsEditing(true)}
                                    className="flex items-center gap-2 px-4 py-2 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-xl text-sm font-bold hover:opacity-90 transition-opacity"
                                >
                                    <Settings size={16} />
                                    Editar Perfil
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* Background decorative elements */}
                <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/4 h-64 w-64 bg-zinc-200/50 dark:bg-zinc-700/10 rounded-full blur-3xl -z-0" />
            </section>

            {/* Posts Section */}
            <section className="flex flex-col gap-6">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-4">
                    <div className="flex items-center gap-6">
                        <button
                            onClick={() => setActiveTab('posts')}
                            className={`text-xl font-black tracking-tight transition-colors ${activeTab === 'posts' ? "text-zinc-900 dark:text-white underline underline-offset-8 decoration-zinc-900 dark:decoration-white" : "text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-500"}`}
                        >
                            Mis Publicaciones
                        </button>
                        <button
                            onClick={() => setActiveTab('bookmarks')}
                            className={`text-xl font-black tracking-tight transition-colors ${activeTab === 'bookmarks' ? "text-zinc-900 dark:text-white underline underline-offset-8 decoration-zinc-900 dark:decoration-white" : "text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-500"}`}
                        >
                            Favoritos
                        </button>
                    </div>
                    <Link href="/create" className="text-sm font-bold text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors">
                        + Crear nuevo
                    </Link>
                </div>

                {currentPosts.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {currentPosts.map((post) => (
                            <PostCard key={post.id} post={post} />
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center py-20 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-3xl gap-4">
                        <div className="h-12 w-12 rounded-full bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center text-zinc-400">
                            {activeTab === 'posts' ? <FileText size={24} /> : <Bookmark size={24} />}
                        </div>
                        <div className="text-center">
                            <p className="font-bold">{activeTab === 'posts' ? "Aún no has publicado nada" : "No tienes nada guardado"}</p>
                            <p className="text-sm text-zinc-500">{activeTab === 'posts' ? "Tus soluciones técnicas aparecerán aquí." : "Guarda posts importantes para verlos aquí."}</p>
                        </div>
                    </div>
                )}
            </section>

            {/* Danger Zone */}
            <section className="border-t border-zinc-200 dark:border-zinc-800 pt-10 mb-20">
                <button
                    onClick={async () => {
                        await authService.logout();
                        router.push("/login");
                    }}
                    className="flex items-center gap-2 text-red-500 hover:text-red-600 font-bold text-sm transition-colors"
                >
                    <LogOut size={16} />
                    Cerrar Sesión
                </button>
            </section>

            {/* Followers Modal */}
            {
                showFollowersModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/40 backdrop-blur-sm z-50 animate-in fade-in zoom-in duration-200" onClick={() => setShowFollowersModal(false)}>
                        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 w-full max-w-sm shadow-2xl relative" onClick={e => e.stopPropagation()}>
                            <h2 className="text-xl font-black mb-4 flex items-center gap-2">
                                <Users size={20} className="text-zinc-500" />
                                Seguidores ({followersList.length})
                            </h2>
                            <div className="flex flex-col gap-2 max-h-80 overflow-y-auto pr-2">
                                {followersList.length > 0 ? followersList.map(profile => (
                                    <Link href={`/profile/${profile.username}`} key={profile.id} className="flex items-center gap-3 p-2 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors">
                                        <div className="h-10 w-10 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden flex-shrink-0">
                                            {profile.avatar_url ? (
                                                <img src={profile.avatar_url} alt={profile.username} className="h-full w-full object-cover" />
                                            ) : (
                                                <div className="flex items-center justify-center h-full w-full text-xs font-bold">{profile.username?.[0]?.toUpperCase()}</div>
                                            )}
                                        </div>
                                        <span className="font-bold text-sm">{profile.username}</span>
                                    </Link>
                                )) : (
                                    <p className="text-sm text-zinc-500 py-4 text-center">Nadie te sigue aún.</p>
                                )}
                            </div>
                            <button onClick={() => setShowFollowersModal(false)} className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors">
                                ✕
                            </button>
                        </div>
                    </div>
                )
            }

            {/* Following Modal */}
            {
                showFollowingModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/40 backdrop-blur-sm z-50 animate-in fade-in zoom-in duration-200" onClick={() => setShowFollowingModal(false)}>
                        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 w-full max-w-sm shadow-2xl relative" onClick={e => e.stopPropagation()}>
                            <h2 className="text-xl font-black mb-4 flex items-center gap-2">
                                <Users size={20} className="text-zinc-500" />
                                Siguiendo ({followingList.length})
                            </h2>
                            <div className="flex flex-col gap-2 max-h-80 overflow-y-auto pr-2">
                                {followingList.length > 0 ? followingList.map(profile => (
                                    <Link href={`/profile/${profile.username}`} key={profile.id} className="flex items-center gap-3 p-2 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors">
                                        <div className="h-10 w-10 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden flex-shrink-0">
                                            {profile.avatar_url ? (
                                                <img src={profile.avatar_url} alt={profile.username} className="h-full w-full object-cover" />
                                            ) : (
                                                <div className="flex items-center justify-center h-full w-full text-xs font-bold">{profile.username?.[0]?.toUpperCase()}</div>
                                            )}
                                        </div>
                                        <span className="font-bold text-sm">{profile.username}</span>
                                    </Link>
                                )) : (
                                    <p className="text-sm text-zinc-500 py-4 text-center">No sigues a nadie aún.</p>
                                )}
                            </div>
                            <button onClick={() => setShowFollowingModal(false)} className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors">
                                ✕
                            </button>
                        </div>
                    </div>
                )
            }
        </div >
    );
}
