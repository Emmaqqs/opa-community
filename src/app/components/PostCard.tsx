"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Post } from "@/lib/types";
import { Clock, MessageSquare, ChevronUp, ChevronDown, Play, HelpCircle, CheckCircle2, FileText, Link as LinkIcon, MessageCircle, Bookmark } from "lucide-react";
import { calculateReadingTime } from "@/lib/utils/reading-time";
import { useState, useEffect } from "react";
import { authService, User } from "@/lib/auth";
import Modal from "@/app/components/Modal";
import TikTokEmbed from "./TikTokEmbed";

interface PostCardProps {
    post: Post;
}

const stripMarkdown = (text: string) => {
    if (!text) return "";
    return text
        .replace(/!\[.*?\]\(.*?\)/g, '') // Remove images completely
        .replace(/\[(.*?)\]\(.*?\)/g, '$1') // Keep link text, remove url
        .replace(/```[\s\S]*?```/g, '') // Remove code blocks completely
        .replace(/`/g, '') // Remove inline code markers
        .replace(/#{1,6}\s?/g, '') // Remove heading markers
        .replace(/(\*\*|__|\*|_|~~)/g, '') // Remove bold/italic/strikethrough markers
        .replace(/>\s?/g, '') // Remove blockquotes
        .replace(/---/g, '') // Remove horizontal rules
        .replace(/(?:^|\n)\s*[-*+]\s+/g, ' ') // Remove list markers
        .trim();
};

export default function PostCard({ post }: PostCardProps) {
    const getHoverStyles = (type?: string, accepted?: boolean) => {
        switch (type) {
            case 'discussion': return {
                title: 'group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-rose-500 group-hover:to-pink-500',
                glow: 'group-hover:from-rose-500/5'
            };
            case 'question': return accepted ? {
                title: 'group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-emerald-500 group-hover:to-teal-500',
                glow: 'group-hover:from-emerald-500/5'
            } : {
                title: 'group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-yellow-500 group-hover:to-amber-500',
                glow: 'group-hover:from-yellow-500/5'
            };
            case 'note': return {
                title: 'group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-violet-500 group-hover:to-purple-500',
                glow: 'group-hover:from-violet-500/5'
            };
            case 'resource': return {
                title: 'group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-emerald-500 group-hover:to-green-500',
                glow: 'group-hover:from-emerald-500/5'
            };
            default: return {
                title: 'group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-zinc-500 group-hover:to-zinc-400 dark:group-hover:from-zinc-300 dark:group-hover:to-zinc-500',
                glow: 'group-hover:from-zinc-500/5'
            };
        }
    };
    const hoverStyles = getHoverStyles(post.post_type, !!post.accepted_answer_id);

    const router = useRouter();
    const readingTime = calculateReadingTime(post.content);

    const getRelativeTime = (dateStr: string) => {
        const rtf = new Intl.RelativeTimeFormat('es', { numeric: 'auto', style: 'short' });
        const diffDays = Math.round((new Date().getTime() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays === 0) {
            const diffHours = Math.round((new Date().getTime() - new Date(dateStr).getTime()) / (1000 * 60 * 60));
            if (diffHours === 0) {
                const diffMins = Math.round((new Date().getTime() - new Date(dateStr).getTime()) / (1000 * 60));
                return rtf.format(-diffMins || 0, 'minute');
            }
            return rtf.format(-diffHours, 'hour');
        }
        if (diffDays < 7) return rtf.format(-diffDays, 'day');
        return new Date(dateStr).toLocaleDateString('es');
    };

    const imgMatch = post.content?.match(/!\[.*?\]\((.*?)\)/);
    const codeMatch = post.content?.match(/```(?:\w+)?\n([\s\S]*?)```/);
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

    // Sync state with incoming props
    useEffect(() => {
        setScore(post.score || 0);

        if (user && post.votes) {
            const existingVote = post.votes.find((v: any) => v.user_id === user.id);
            if (existingVote) setUserVote(existingVote.value);
            else setUserVote(0);
        } else {
            setUserVote(0);
        }
    }, [user, post.votes, post.score]);

    const [isVoting, setIsVoting] = useState(false);

    const handleVote = async (e: React.MouseEvent, value: number) => {
        e.preventDefault();
        e.stopPropagation();
        if (!user) {
            setAlertMsg("Inicia sesión para votar");
            return;
        }

        if (isVoting) return; // Prevent double clicks or rapid changes

        const newValue = userVote === value ? 0 : value;

        // Simulación visual solicitada: Siempre saltar de a 1, ignorando el salto de 2 real
        let uiDiff = 0;
        if (value === 1 && userVote !== 1) uiDiff = 1;
        else if (value === -1 && userVote !== -1) uiDiff = -1;
        else if (userVote === 1 && value === 1) uiDiff = -1; // Cancelar Upvote
        else if (userVote === -1 && value === -1) uiDiff = 1; // Cancelar Downvote

        const oldVote = userVote;

        // Optimistic update
        setScore(prev => prev + uiDiff);
        setUserVote(newValue);
        setIsVoting(true);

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

            // Ya no sobrescribimos con data.vote_score porque Next.js traería el salto real de ±2 o 0 
            // y rompería tu ilusión visual de ±1 en los milisegundos siguientes. Al recargar ya se iguala a BD.
        } catch (err: any) {
            console.error(err);
            setAlertMsg(err.message);
            // Revert on error
            setScore(prev => prev - uiDiff);
            setUserVote(oldVote);
        } finally {
            setIsVoting(false);
        }
    };

    return (
        <>
            <Link
                href={`/post/${post.slug || post.id}`}
                className="group relative flex flex-col h-full bg-white/60 dark:bg-zinc-900/40 backdrop-blur-lg rounded-3xl border border-zinc-200/50 dark:border-zinc-800/50 transition-all duration-300 hover:-translate-y-1 hover:border-zinc-300 dark:hover:border-zinc-700 hover:shadow-[0_8px_30px_rgb(0,0,0,0.06)] dark:hover:shadow-[0_8px_30px_rgba(255,255,255,0.03)] active:scale-[0.98] overflow-hidden"
            >
                {/* Subtle top glow on hover */}
                <div className={`absolute top-0 left-0 right-0 h-32 bg-gradient-to-b group-hover:to-transparent opacity-0 group-hover:opacity-100 transition-all duration-700 pointer-events-none ${hoverStyles.glow}`} />

                <div className="flex flex-1 p-4 sm:p-6 gap-3 sm:gap-6 relative z-10">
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
                        {/* Title & Author Meta Row */}
                        <div className="flex flex-col gap-1.5">
                            <h2 className={`text-2xl font-black tracking-tighter leading-tight transition-all duration-300 truncate ${hoverStyles.title}`}>
                                {post.title}
                            </h2>
                            <div className="flex items-center flex-wrap gap-1.5 text-xs text-zinc-500 font-semibold">
                                <button
                                    onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        if (post.profiles?.username) {
                                            router.push(`/profile/${post.profiles.username}`);
                                        }
                                    }}
                                    className="flex items-center gap-1.5 hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors"
                                >
                                    <div className="relative flex-shrink-0 h-5 w-5 rounded-full overflow-hidden bg-zinc-200 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center text-[8px] font-bold text-black dark:text-white">
                                        {post.profiles?.avatar_url ? (
                                            <Image src={post.profiles.avatar_url} alt={post.profiles.username || "avatar"} fill sizes="32px" className="object-cover" />
                                        ) : post.profiles?.username?.[0]?.toUpperCase() || "U"}
                                    </div>
                                    <span className="text-zinc-900 dark:text-zinc-300">{post.profiles?.username}</span>
                                </button>
                                <span>·</span>
                                <span suppressHydrationWarning>{getRelativeTime(post.created_at)}</span>
                                <span>·</span>
                                <div className="flex items-center gap-1">
                                    <Clock size={10} />
                                    <span>{readingTime} min de lectura</span>
                                </div>
                            </div>
                        </div>

                        {/* Tags & Categories Row */}
                        <div className="flex flex-wrap gap-2 items-center">
                            {post.post_type === 'discussion' && (
                                <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-md bg-rose-500/10 text-rose-700 border border-rose-500/20 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/30 shadow-sm">
                                    <MessageCircle size={12} className="text-rose-600 dark:text-rose-400" /> Discusión
                                </span>
                            )}
                            {post.post_type === 'question' && (
                                <span className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-md border shadow-sm transition-all duration-300 ${post.accepted_answer_id
                                    ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30'
                                    : 'bg-orange-500/10 text-orange-700 border-orange-500/20 dark:bg-orange-500/20 dark:text-orange-300 dark:border-orange-500/30'
                                    }`}>
                                    {post.accepted_answer_id ? <CheckCircle2 size={12} className="text-emerald-600 dark:text-emerald-400" /> : <HelpCircle size={12} className="text-orange-600 dark:text-orange-400" />}
                                    {post.accepted_answer_id ? '✓ RESUELTA' : '¿ PREGUNTA'}
                                </span>
                            )}
                            {post.post_type === 'note' && (
                                <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-md bg-purple-500/10 text-purple-700 border-purple-500/20 dark:bg-purple-500/20 dark:text-purple-300 dark:border-purple-500/30 shadow-sm">
                                    <FileText size={12} /> Nota
                                </span>
                            )}
                            {post.post_type === 'resource' && (
                                <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-md bg-blue-500/10 text-blue-700 border-blue-500/20 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500/30 shadow-sm">
                                    <LinkIcon size={12} /> Recurso
                                </span>
                            )}
                            {post.categories?.map((cat) => (
                                <span key={cat.id} className="text-[10px] font-bold uppercase tracking-widest text-zinc-600 dark:text-zinc-400 bg-white/50 dark:bg-zinc-900/50 backdrop-blur-md px-2.5 py-1 rounded-md border border-zinc-200/80 dark:border-zinc-800/80 shadow-sm">
                                    {cat.name}
                                </span>
                            ))}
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
                                    // Parse full url for component
                                    const matchedUrl = tiktokMatch[0];
                                    return <TikTokEmbed url={matchedUrl} />;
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

                        {/* Rich Preview Box */}
                        <div className="flex items-start gap-4 p-3 bg-zinc-50/50 dark:bg-zinc-900/30 rounded-2xl border border-zinc-100 dark:border-zinc-800/80">
                            <p className="text-zinc-400 dark:text-zinc-500 text-sm line-clamp-2 leading-relaxed break-words font-medium flex-1">
                                {stripMarkdown(post.content) || "Sin contenido..."}
                            </p>
                            {imgMatch ? (
                                <div className="relative w-16 h-16 rounded-xl overflow-hidden shadow-sm flex-shrink-0 border border-zinc-200 dark:border-zinc-800">
                                    <Image src={imgMatch[1]} alt="Preview" fill className="object-cover" />
                                </div>
                            ) : codeMatch ? (
                                <div className="w-20 h-16 rounded-xl overflow-hidden shadow-sm flex-shrink-0 border border-zinc-200 dark:border-zinc-800 bg-zinc-950 p-2 relative">
                                    <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-transparent to-zinc-950 px-2 py-1 pointers-event-none" />
                                    <code className="text-[6px] leading-[8px] text-zinc-400 font-mono break-all line-clamp-6">{codeMatch[1]}</code>
                                </div>
                            ) : null}
                        </div>

                        <footer className="mt-auto pt-2 flex items-center justify-between text-xs font-bold text-zinc-400">
                            <div className="flex items-center gap-5">
                                <div className="flex items-center gap-1.5 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors">
                                    <MessageSquare size={14} />
                                    <span>{post.comments_count || 0}</span>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <button className="hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors p-1" onClick={(e) => { e.preventDefault(); e.stopPropagation(); /* Bookmark toggle handler could go here */ }}>
                                    <Bookmark size={14} />
                                </button>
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
