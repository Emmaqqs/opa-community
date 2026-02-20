"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Post } from "@/lib/types";
import { Clock, MessageSquare, ChevronUp, ChevronDown, Play } from "lucide-react";
import { calculateReadingTime } from "@/lib/utils/reading-time";
import { useState, useEffect } from "react";
import { authService, User } from "@/lib/auth";
import Modal from "@/app/components/Modal";

interface PostCardProps {
    post: Post;
}

export default function PostCard({ post }: PostCardProps) {
    const router = useRouter();
    const readingTime = calculateReadingTime(post.content);
    const [score, setScore] = useState(post.score || 0);
    const [userVote, setUserVote] = useState(0);
    const [user, setUser] = useState<User | null>(null);
    const [showVideo, setShowVideo] = useState(false);
    const [alertMsg, setAlertMsg] = useState<string | null>(null);

    useEffect(() => {
        const checkUser = async () => {
            const u = await authService.getUser();
            setUser(u);
        };
        checkUser();
        window.addEventListener("auth-change", checkUser);
        return () => window.removeEventListener("auth-change", checkUser);
    }, []);

    // Sync userVote with post.votes data
    useEffect(() => {
        if (user && post.votes) {
            const existingVote = post.votes.find((v: any) => v.user_id === user.id);
            if (existingVote) setUserVote(existingVote.value);
            else setUserVote(0);
        } else {
            setUserVote(0);
        }
    }, [user, post.votes]);

    const handleVote = async (e: React.MouseEvent, value: number) => {
        e.preventDefault();
        e.stopPropagation();
        if (!user) {
            setAlertMsg("Inicia sesión para votar");
            return;
        }

        const newValue = userVote === value ? 0 : value;
        const scoreDiff = newValue - userVote;

        // Optimistic update
        setScore(prev => prev + scoreDiff);
        setUserVote(newValue);

        try {
            const token = await authService.getToken();
            const res = await fetch(`/api/posts/${post.id}/vote`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({ value: newValue, userId: user.id })
            });

            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || "Error al votar");
            }

            const data = await res.json();
            if (data.success) {
                setScore(data.vote_score);
            }
        } catch (err: any) {
            console.error(err);
            setAlertMsg(err.message);
            // Revert on error
            setScore(prev => prev - scoreDiff);
            setUserVote(userVote);
        }
    };

    return (
        <>
            <Link
                href={`/post/${post.slug || post.id}`}
                className="group flex flex-col h-full bg-white dark:bg-zinc-950 rounded-3xl border border-zinc-200 dark:border-zinc-800 transition-all hover:border-zinc-400 dark:hover:border-zinc-600 hover:shadow-2xl hover:shadow-zinc-500/5 active:scale-[0.99]"
            >
                <div className="flex flex-1 p-6 gap-6">
                    {/* Voting Column */}
                    <div className="flex flex-col items-center gap-1">
                        <button
                            onClick={(e) => handleVote(e, 1)}
                            className={`p-1.5 rounded-lg transition-colors ${userVote === 1 ? 'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400' : 'hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-400'}`}
                        >
                            <ChevronUp size={24} />
                        </button>
                        <span className={`text-sm font-black tracking-tight ${userVote === 1 ? 'text-orange-600' : userVote === -1 ? 'text-blue-600' : 'text-zinc-600 dark:text-zinc-400'}`}>
                            {score}
                        </span>
                        <button
                            onClick={(e) => handleVote(e, -1)}
                            className={`p-1.5 rounded-lg transition-colors ${userVote === -1 ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' : 'hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-400'}`}
                        >
                            <ChevronDown size={24} />
                        </button>
                    </div>

                    <div className="flex flex-col flex-1 gap-4 min-w-0">
                        <div className="flex flex-col gap-2">
                            <div className="flex flex-wrap gap-2">
                                {post.categories?.map((cat) => (
                                    <span key={cat.id} className="text-[10px] font-black uppercase tracking-widest text-zinc-400">
                                        {cat.name}
                                    </span>
                                ))}
                            </div>
                            <h2 className="text-xl font-black tracking-tight leading-tight group-hover:text-zinc-600 dark:group-hover:text-zinc-300 transition-colors truncate">
                                {post.title}
                            </h2>
                        </div>

                        {/* Auto-render videos in feed preview! */}
                        {(() => {
                            const content = post.content || '';
                            const ytMatch = content.match(/(?:https?:\/\/(?:www\.)?(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11}))/);
                            const vimeoMatch = content.match(/(?:https?:\/\/(?:www\.)?vimeo\.com\/(\d+))/);
                            const tiktokMatch = content.match(/(?:https?:\/\/(?:www\.|vt\.|vm\.)?tiktok\.com\/(?:.*\/video\/)?(\w+))/);
                            const nativeMatch = content.match(/(?:https?:\/\/\S+\.(?:mp4|webm|ogg)(?:[?#]\S*)?)/i);

                            const hasVideo = ytMatch || vimeoMatch || tiktokMatch || nativeMatch;

                            if (hasVideo) {
                                if (!showVideo) {
                                    return (
                                        <div className="w-full flex justify-center mt-2 mb-3">
                                            <button
                                                onClick={(e) => { e.preventDefault(); e.stopPropagation(); setShowVideo(true); }}
                                                className="flex items-center gap-2 px-5 py-2.5 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800/80 dark:hover:bg-zinc-700/80 rounded-full w-fit transition-colors text-zinc-900 dark:text-zinc-100 font-bold text-sm border border-zinc-200 dark:border-zinc-700 shadow-sm"
                                            >
                                                <div className="bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 p-1 rounded-full pl-1.5 pr-1 flex items-center justify-center">
                                                    <Play size={12} className="fill-current" />
                                                </div>
                                                <span>Video Incrustado</span>
                                            </button>
                                        </div>
                                    );
                                }

                                if (ytMatch) {
                                    return (
                                        <div className="w-full aspect-video rounded-xl overflow-hidden bg-black mt-1 mb-2 shadow-sm border border-zinc-200 dark:border-zinc-800" onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}>
                                            <iframe src={`https://www.youtube.com/embed/${ytMatch[1]}`} className="w-full h-full" frameBorder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen></iframe>
                                        </div>
                                    );
                                }
                                if (vimeoMatch) {
                                    return (
                                        <div className="w-full aspect-video rounded-xl overflow-hidden bg-black mt-1 mb-2 shadow-sm border border-zinc-200 dark:border-zinc-800" onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}>
                                            <iframe src={`https://player.vimeo.com/video/${vimeoMatch[1]}`} className="w-full h-full" frameBorder="0" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen></iframe>
                                        </div>
                                    );
                                }
                                if (tiktokMatch) {
                                    return (
                                        <div className="w-full flex justify-center mt-1 mb-2" onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}>
                                            <div className="w-full max-w-[300px] bg-black rounded-xl overflow-hidden shadow-sm border border-zinc-200 dark:border-zinc-800">
                                                <iframe src={`https://www.tiktok.com/embed/v2/${tiktokMatch[1]}`} style={{ width: '100%', height: '520px' }} frameBorder="0" allow="fullscreen" className="w-full"></iframe>
                                            </div>
                                        </div>
                                    );
                                }
                                if (nativeMatch) {
                                    return (
                                        <div className="w-full mt-1 mb-2 rounded-xl overflow-hidden shadow-sm border border-zinc-200 dark:border-zinc-800 bg-black flex justify-center" onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}>
                                            <video controls className="w-full max-h-[300px] object-contain">
                                                <source src={nativeMatch[0]} />
                                            </video>
                                        </div>
                                    );
                                }
                            }

                            return null;
                        })()}

                        <p className="text-zinc-500 dark:text-zinc-400 text-sm line-clamp-2 leading-relaxed break-words">
                            {post.content}
                        </p>

                        <footer className="mt-auto pt-4 flex items-center justify-between text-xs text-zinc-400">
                            <div className="flex items-center gap-3">
                                <button
                                    className="flex items-center gap-3 hover:bg-zinc-100 dark:hover:bg-zinc-800/50 p-1.5 -ml-1.5 rounded-full transition-colors"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        if (post.profiles?.username) {
                                            router.push(`/profile/${post.profiles.username}`);
                                        }
                                    }}
                                >
                                    <div className="h-10 w-10 rounded-full overflow-hidden bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-xs font-bold border border-zinc-200 dark:border-zinc-700">
                                        {post.profiles?.avatar_url ? (
                                            <img src={post.profiles.avatar_url} alt={post.profiles.username} className="h-full w-full object-cover" />
                                        ) : (
                                            post.profiles?.username?.[0]?.toUpperCase() || "U"
                                        )}
                                    </div>
                                    <span className="font-bold text-zinc-600 dark:text-zinc-300 pr-2">{post.profiles?.username}</span>
                                </button>
                                <div className="flex items-center gap-1">
                                    <Clock size={12} />
                                    <span>{readingTime} min</span>
                                </div>
                            </div>
                            <div className="flex items-center gap-1">
                                <MessageSquare size={12} />
                                <span>Comentar</span>
                            </div>
                        </footer>
                    </div>
                </div>
            </Link>
            <Modal isOpen={!!alertMsg} onClose={() => setAlertMsg(null)} title="Aviso">
                {alertMsg}
            </Modal>
        </>
    );
}
