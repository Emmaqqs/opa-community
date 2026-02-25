"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { Calendar, FileText, Users, UserPlus, UserCheck } from "lucide-react";
import { Post, Profile } from "@/lib/types";
import { supabase } from "@/lib/supabase/client";
import { authService, User } from "@/lib/auth";
import PostCard from "@/app/components/PostCard";
import { notFound } from "next/navigation";

interface PageProps {
    params: Promise<{ username: string }>;
}

export default function UserProfilePage({ params }: PageProps) {
    // React 19 unwrapping pattern
    const { username } = use(params);
    const decodedUsername = decodeURIComponent(username);

    const [profile, setProfile] = useState<Profile | null>(null);
    const [posts, setPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(true);
    const [followersList, setFollowersList] = useState<Profile[]>([]);
    const [followingList, setFollowingList] = useState<Profile[]>([]);
    const [showFollowersModal, setShowFollowersModal] = useState(false);
    const [showFollowingModal, setShowFollowingModal] = useState(false);

    // Auth & Follow States
    const [user, setUser] = useState<User | null>(null);
    const [isFollowing, setIsFollowing] = useState(false);
    const [followLoading, setFollowLoading] = useState(false);

    useEffect(() => {
        async function fetchProfileData() {
            try {
                // Fetch real profile from DB by username
                const { data: profileData, error: profileError } = await supabase
                    .from('profiles')
                    .select('*')
                    .eq('username', decodedUsername)
                    .single();

                if (profileError || !profileData) {
                    return notFound();
                }

                setProfile(profileData);

                // Fetch posts for this user
                const res = await fetch(`/api/posts`);
                const allPosts = await res.json();
                setPosts(allPosts.filter((p: Post) => p.user_id === profileData.id));

                // Fetch followers
                const { data: followersData } = await supabase
                    .from('follows')
                    .select('follower:profiles!follower_id(*)')
                    .eq('following_id', profileData.id);
                setFollowersList(followersData?.map(f => f.follower as unknown as Profile) || []);

                // Fetch following
                const { data: followingData } = await supabase
                    .from('follows')
                    .select('following:profiles!following_id(*)')
                    .eq('follower_id', profileData.id);
                setFollowingList(followingData?.map(f => f.following as unknown as Profile) || []);

                // Get user and check if following
                const currentUser = await authService.getUser();
                setUser(currentUser);

                if (currentUser && currentUser.id !== profileData.id) {
                    const { data: followData } = await supabase
                        .from('follows')
                        .select('follower_id')
                        .eq('follower_id', currentUser.id)
                        .eq('following_id', profileData.id)
                        .maybeSingle();
                    setIsFollowing(!!followData);
                }

            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        }
        fetchProfileData();
    }, [decodedUsername]);

    if (loading) {
        return (
            <div className="flex flex-col gap-10 animate-pulse">
                <div className="h-40 w-full bg-zinc-100 dark:bg-zinc-900 rounded-3xl" />
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {[1, 2, 3].map(i => <div key={i} className="h-64 bg-zinc-100 dark:bg-zinc-900 rounded-2xl" />)}
                </div>
            </div>
        );
    }

    if (!profile) return null;

    const handleFollow = async () => {
        if (!user || !profile) return;
        setFollowLoading(true);
        try {
            const token = await authService.getToken();
            const res = await fetch(`/api/users/${profile.id}/follow`, {
                method: isFollowing ? 'DELETE' : 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (res.ok) {
                setIsFollowing(!isFollowing);
                // Refetch followers to keep list up to date
                const { data: followersData } = await supabase
                    .from('follows')
                    .select('follower:profiles!follower_id(*)')
                    .eq('following_id', profile.id);
                setFollowersList(followersData?.map(f => f.follower as unknown as Profile) || []);
            }
        } catch (error) {
            console.error("Error toggling follow:", error);
        } finally {
            setFollowLoading(false);
        }
    };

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
                            <h1 className="text-3xl sm:text-4xl font-black tracking-tight">{profile.username}</h1>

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
                        </div>

                        {user && user.id !== profile.id && (
                            <button
                                onClick={handleFollow}
                                disabled={followLoading}
                                className={`mt-2 flex items-center justify-center gap-2 px-6 py-2 rounded-xl text-sm font-bold transition-all shadow-sm w-fit ${isFollowing
                                    ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-white border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                                    : "bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:opacity-90"
                                    }`}
                            >
                                {followLoading ? (
                                    <span className="animate-pulse">Por favor espera...</span>
                                ) : isFollowing ? (
                                    <>
                                        <UserCheck size={18} />
                                        <span>Siguiendo</span>
                                    </>
                                ) : (
                                    <>
                                        <UserPlus size={18} />
                                        <span>Seguir</span>
                                    </>
                                )}
                            </button>
                        )}
                    </div>
                </div>
            </section>

            {/* Content Tabs */}
            <section className="flex flex-col gap-6">
                <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-2">
                    <h3 className="text-xl font-black tracking-tight text-zinc-900 dark:text-white underline underline-offset-8 decoration-zinc-900 dark:decoration-white">
                        Publicaciones
                    </h3>
                </div>

                {posts.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {posts.map((post) => (
                            <PostCard key={post.id} post={post} />
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center py-20 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-3xl gap-4">
                        <div className="h-12 w-12 rounded-full bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center text-zinc-400">
                            <FileText size={24} />
                        </div>
                        <div className="text-center">
                            <p className="font-bold">Este usuario no ha publicado nada aún</p>
                            <p className="text-sm text-zinc-500">Los posts públicos aparecerán aquí.</p>
                        </div>
                    </div>
                )}
            </section>

            {/* Followers Modal */}
            {showFollowersModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/40 backdrop-blur-sm animate-in fade-in zoom-in duration-200" onClick={() => setShowFollowersModal(false)}>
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
                                <p className="text-sm text-zinc-500 py-4 text-center">Nadie sigue a este usuario aún.</p>
                            )}
                        </div>
                        <button onClick={() => setShowFollowersModal(false)} className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors">
                            ✕
                        </button>
                    </div>
                </div>
            )}

            {/* Following Modal */}
            {showFollowingModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/40 backdrop-blur-sm animate-in fade-in zoom-in duration-200" onClick={() => setShowFollowingModal(false)}>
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
                                <p className="text-sm text-zinc-500 py-4 text-center">No sigue a nadie aún.</p>
                            )}
                        </div>
                        <button onClick={() => setShowFollowingModal(false)} className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors">
                            ✕
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
