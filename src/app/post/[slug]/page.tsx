"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Post, Comment } from "@/lib/types";
import dynamic from "next/dynamic";
const MarkdownRenderer = dynamic(() => import("@/app/components/MarkdownRenderer"), {
    ssr: false,
    loading: () => <div className="animate-pulse flex space-x-4">
        <div className="flex-1 space-y-4 py-1">
            <div className="h-4 bg-zinc-200 dark:bg-zinc-800 rounded w-3/4"></div>
            <div className="space-y-3">
                <div className="h-4 bg-zinc-200 dark:bg-zinc-800 rounded"></div>
                <div className="h-4 bg-zinc-200 dark:bg-zinc-800 rounded w-5/6"></div>
            </div>
        </div>
    </div>
});
import Breadcrumbs from "@/app/components/Breadcrumbs";
import TableOfContents from "@/app/components/TableOfContents";
import PostCard from "@/app/components/PostCard";
import { calculateReadingTime } from "@/lib/utils/reading-time";
import { Bookmark, Maximize2, Minimize2, Share2, ChevronUp, ChevronDown, Trash2, Download, UserPlus, UserCheck, Edit3, CheckCircle, HelpCircle, CheckCircle2, FileText, Link as LinkIcon, MessageCircle, Clock, Menu, X, List } from "lucide-react";
import { authService } from "@/lib/auth";
import { supabase } from "@/lib/supabase/client";
import MentionTextarea from "@/app/components/MentionTextarea";
import Modal from "@/app/components/Modal";

interface CommentItemProps {
    comment: Comment;
    allComments: Comment[];
    level?: number;
    user: any;
    onReply: (parentId: string | null, content: string) => Promise<void>;
    onDelete: (id: string) => Promise<void>;
    replyingTo: string | null;
    setReplyingTo: (id: string | null) => void;
    onAlert: (message: string) => void;
    isPostAuthor?: boolean;
    isQuestion?: boolean;
    acceptedAnswerId?: string | null;
    onAcceptAnswer?: (id: string) => Promise<void>;
}

function CommentItem({ comment, allComments, level = 0, user, onReply, onDelete, replyingTo, setReplyingTo, onAlert, isPostAuthor, isQuestion, acceptedAnswerId, onAcceptAnswer }: CommentItemProps) {

    const [replyContent, setReplyContent] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const replies = allComments.filter(c => c.parent_id === comment.id);
    const isReplying = replyingTo === comment.id;

    const handleSendReply = async () => {
        if (!replyContent.trim()) return;
        setSubmitting(true);
        try {
            await onReply(comment.id, replyContent.trim());
            setReplyContent("");
            setReplyingTo(null);
        } finally {
            setSubmitting(false);
        }
    };

    const isAccepted = acceptedAnswerId === comment.id;

    return (
        <div className={`flex flex-col ${level > 0 ? "ml-4 sm:ml-10 border-l-2 border-zinc-200 dark:border-zinc-800/60 pl-4 sm:pl-8 pb-2" : "gap-4"}`}>
            <div className={`flex flex-col gap-3 p-5 rounded-2xl border transition-all relative ${isAccepted ? 'bg-green-50/50 dark:bg-green-900/10 border-green-500 shadow-[0_0_15px_rgba(34,197,94,0.1)]' : 'bg-zinc-50 dark:bg-zinc-900/30 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800/50'}`}>
                {isAccepted && (
                    <div className="absolute -top-3 left-6 bg-green-500 text-white text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full flex items-center gap-1 shadow-sm">
                        <CheckCircle size={12} />
                        Solución Aceptada
                    </div>
                )}

                <Link href={`/profile/${comment.profiles?.username}`} className="flex items-center gap-2 text-sm hover:underline hover:text-blue-500 w-fit mt-1">
                    <div className="h-6 w-6 rounded-full overflow-hidden bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center text-[10px] font-bold">
                        {comment.profiles?.avatar_url ? (
                            <img src={comment.profiles.avatar_url} alt={comment.profiles.username} className="h-full w-full object-cover" />
                        ) : (
                            comment.profiles?.username?.[0]?.toUpperCase() || "U"
                        )}
                    </div>
                    <span className="font-bold">{comment.profiles?.username}</span>
                    <span suppressHydrationWarning className="text-zinc-400 text-xs no-underline">{new Date(comment.created_at).toLocaleDateString()}</span>
                </Link>
                <MarkdownRenderer content={comment.content} />
                <div className="flex items-center gap-4 mt-2">
                    {!acceptedAnswerId && (
                        <button
                            onClick={() => user ? setReplyingTo(isReplying ? null : comment.id) : onAlert("Inicia sesión para responder")}
                            className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors"
                        >
                            {isReplying ? "Cancelar" : "Responder"}
                        </button>
                    )}
                    {isQuestion && isPostAuthor && !acceptedAnswerId && level === 0 && (
                        <button
                            onClick={() => onAcceptAnswer && onAcceptAnswer(comment.id)}
                            className="text-[10px] font-bold uppercase tracking-widest text-green-600 dark:text-green-400 hover:text-green-700 dark:hover:text-green-300 transition-colors flex items-center gap-1"
                        >
                            ✓ Marcar como Solución
                        </button>
                    )}
                    {user?.id === comment.user_id && (
                        <button
                            onClick={() => onDelete(comment.id)}
                            className="text-[10px] font-bold uppercase tracking-widest text-red-400 hover:text-red-500 transition-colors"
                        >
                            Eliminar
                        </button>
                    )}
                </div>

                {isReplying && (
                    <div className="mt-4 flex flex-col gap-3 animate-in fade-in slide-in-from-top-2 duration-300">
                        <MentionTextarea
                            placeholder="Escribe tu respuesta..."
                            value={replyContent}
                            onChange={(val) => setReplyContent(val)}
                            className="w-full min-h-[80px] p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-500 transition-all resize-none text-xs"
                        />
                        <button
                            onClick={handleSendReply}
                            disabled={submitting || !replyContent.trim()}
                            className="self-end px-4 py-1.5 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-lg text-[10px] font-black uppercase tracking-widest hover:opacity-90 transition-opacity disabled:opacity-50"
                        >
                            {submitting ? "Enviando..." : "Responder"}
                        </button>
                    </div>
                )}
            </div>

            {replies.length > 0 && (
                <div className="flex flex-col gap-6 mt-4">
                    {replies.map(reply => (
                        <CommentItem
                            key={reply.id}
                            comment={reply}
                            allComments={allComments}
                            level={level + 1}
                            user={user}
                            onReply={onReply}
                            onDelete={onDelete}
                            replyingTo={replyingTo}
                            setReplyingTo={setReplyingTo}
                            onAlert={onAlert}
                            isPostAuthor={isPostAuthor}
                            isQuestion={isQuestion}
                            acceptedAnswerId={acceptedAnswerId}
                            onAcceptAnswer={onAcceptAnswer}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

export default function PostPage() {
    const params = useParams();
    const slug = params.slug as string;

    const [post, setPost] = useState<(Post & { comments: Comment[] }) | null>(null);
    const [relatedPosts, setRelatedPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    // UX Features States
    const [isZenMode, setIsZenMode] = useState(false);
    const [isBookmarked, setIsBookmarked] = useState(false);
    const [score, setScore] = useState(0);
    const [userVote, setUserVote] = useState(0);
    const [user, setUser] = useState<any>(null);
    const [commentContent, setCommentContent] = useState("");
    const [submittingComment, setSubmittingComment] = useState(false);
    const [shareTooltip, setShareTooltip] = useState(false);
    const [replyingTo, setReplyingTo] = useState<string | null>(null);
    const [isFollowing, setIsFollowing] = useState(false);
    const [followLoading, setFollowLoading] = useState(false);
    const [isVoting, setIsVoting] = useState(false);

    const [alertState, setAlertState] = useState<{ message: string; onConfirm?: () => void } | null>(null);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isTOCDrawerOpen, setIsTOCDrawerOpen] = useState(false);
    const sentinelRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const checkUser = async () => {
            const u = await authService.getUser();
            setUser(u);
        };
        checkUser();
        window.addEventListener("auth-change", checkUser);
        return () => window.removeEventListener("auth-change", checkUser);
    }, []);

    useEffect(() => {
        const event = new CustomEvent("zen-mode-change", { detail: { isZenMode } });
        window.dispatchEvent(event);
    }, [isZenMode]);

    useEffect(() => {
        if (!isZenMode || !sentinelRef.current) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsZenMode(false);
                }
            },
            { threshold: 0.1 } // Detect as soon as 10% is visible
        );

        observer.observe(sentinelRef.current);
        return () => observer.disconnect();
    }, [isZenMode]);

    // Sync userVote with post.votes data
    useEffect(() => {
        if (user && post?.votes) {
            const existingVote = post.votes.find((v: any) => v.user_id === user.id);
            if (existingVote) setUserVote(existingVote.value);
            else setUserVote(0);
        } else {
            setUserVote(0);
        }
    }, [user, post?.votes]);

    useEffect(() => {
        async function checkFollow() {
            if (!user || !post) return;
            try {
                const { data } = await supabase
                    .from('follows')
                    .select('*')
                    .eq('follower_id', user.id)
                    .eq('following_id', post.user_id)
                    .maybeSingle();
                if (data) setIsFollowing(true);
            } catch (e) { }
        }
        checkFollow();
    }, [user, post]);

    useEffect(() => {
        const controller = new AbortController();
        const signal = controller.signal;

        async function fetchData() {
            try {
                const [postRes, allPostsRes] = await Promise.all([
                    fetch(`/api/posts/${slug}`, { signal }),
                    fetch("/api/posts", { signal })
                ]);

                if (!postRes.ok) throw new Error("Not found");

                const postData = await postRes.json();
                const allPostsData = await allPostsRes.json();

                setPost(postData);
                setScore(postData.score || 0);

                // Find related posts (same category, excluding current)
                const currentCatIds = postData.categories?.map((c: any) => c.id) || [];
                const related = Array.isArray(allPostsData)
                    ? allPostsData.filter((p: Post) => p.id !== postData.id && p.categories?.some(c => currentCatIds.includes(c.id))).slice(0, 2)
                    : [];
                setRelatedPosts(related);

                // Check bookmark status
                const bookmarks = JSON.parse(localStorage.getItem("bookmarks") || "[]");
                setIsBookmarked(bookmarks.includes(postData.id));
            } catch (err: any) {
                if (err.name === "AbortError") return; // Petición cancelada, ignorar
                console.error(err);
                setError(true);
            } finally {
                if (!signal.aborted) setLoading(false);
            }
        }
        if (slug) fetchData();

        return () => controller.abort();
    }, [slug]);

    const handleVote = async (value: number) => {
        if (!user) {
            setAlertState({ message: "Inicia sesión para votar" });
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
            const res = await fetch(`/api/posts/${post!.id}/vote`, {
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
            setAlertState({ message: err.message });
            // Revert on error
            setScore(prev => prev - uiDiff);
            setUserVote(oldVote);
        } finally {
            setIsVoting(false);
        }
    };

    const handleShare = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href);
            setShareTooltip(true);
            setTimeout(() => setShareTooltip(false), 2000);
        } catch (err) {
            console.error("Error al copiar enlace:", err);
        }
    };

    const exportToMarkdown = () => {
        if (!post) return;
        const frontmatter = `---
title: ${post.title}
author: ${post.profiles?.username || 'Unknown'}
categories: ${post.categories?.map(c => c.name).join(', ') || 'None'}
date: ${new Date(post.created_at).toISOString()}
---

`;
        const fullContent = frontmatter + post.content;
        const blob = new Blob([fullContent], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${post.slug || 'post'}.md`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const toggleFollow = async () => {
        if (!user) {
            setAlertState({ message: "Inicia sesión para seguir a este usuario" });
            return;
        }
        if (user.id === post?.user_id) return;

        setFollowLoading(true);
        try {
            const token = await authService.getToken();
            const method = isFollowing ? 'DELETE' : 'POST';
            const res = await fetch(`/api/users/${post!.user_id}/follow`, {
                method,
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                setIsFollowing(!isFollowing);
            }
        } catch (e) {
            console.error(e);
        } finally {
            setFollowLoading(false);
        }
    };

    const handleComment = async (parentId: string | null = null, contentOverride: string | null = null) => {
        if (!user) {
            setAlertState({ message: "Inicia sesión para comentar" });
            return;
        }

        const finalContent = contentOverride || commentContent;
        if (!finalContent.trim()) return;

        if (!contentOverride) setSubmittingComment(true);
        try {
            const token = await authService.getToken();
            const res = await fetch("/api/comments", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    post_id: post!.id,
                    content: finalContent.trim(),
                    parent_id: parentId,
                    user_id: user.id
                })
            });

            if (!res.ok) throw new Error("Error al guardar comentario");

            const newComment = await res.json();
            setPost({
                ...post!,
                comments: [newComment, ...post!.comments]
            });
            if (!contentOverride) setCommentContent("");
        } catch (err: any) {
            console.error(err);
            setAlertState({ message: err.message });
        } finally {
            if (!contentOverride) setSubmittingComment(false);
        }
    };

    const toggleBookmark = () => {
        const bookmarks = JSON.parse(localStorage.getItem("bookmarks") || "[]");
        let newBookmarks;
        if (isBookmarked) {
            newBookmarks = bookmarks.filter((b: string) => b !== post?.id);
        } else {
            newBookmarks = [...bookmarks, post?.id];
        }
        localStorage.setItem("bookmarks", JSON.stringify(newBookmarks));
        setIsBookmarked(!isBookmarked);
    };

    const handleDeletePost = async () => {
        setAlertState({
            message: "¿Estás seguro de que deseas eliminar esta publicación? Esta acción no se puede deshacer.",
            onConfirm: async () => {
                try {
                    const token = await authService.getToken();
                    const res = await fetch(`/api/posts/${post!.id}`, {
                        method: "DELETE",
                        headers: { "Authorization": `Bearer ${token}` }
                    });
                    if (!res.ok) {
                        const data = await res.json().catch(() => ({}));
                        throw new Error(data.error || "Error al eliminar la publicación");
                    }
                    window.location.href = "/";
                } catch (err: any) {
                    console.error(err);
                    setAlertState({ message: err.message || "No se pudo eliminar." });
                }
            }
        });
    };

    const handleDeleteComment = async (commentId: string) => {
        setAlertState({
            message: "¿Estás seguro de que deseas eliminar este comentario?",
            onConfirm: async () => {
                try {
                    const token = await authService.getToken();
                    const res = await fetch(`/api/comments/${commentId}`, {
                        method: "DELETE",
                        headers: { "Authorization": `Bearer ${token}` }
                    });
                    if (!res.ok) {
                        const data = await res.json().catch(() => ({}));
                        throw new Error(data.error || "Error al eliminar el comentario");
                    }
                    setPost({
                        ...post!,
                        comments: post!.comments.filter((c) => c.id !== commentId)
                    });
                } catch (err: any) {
                    console.error(err);
                    setAlertState({ message: err.message || "Error al borrar comentario." });
                }
            }
        });
    };

    const handleAcceptAnswer = async (commentId: string) => {
        setAlertState({
            message: "¿Marcar este comentario como la solución definitiva? Esto cerrará la discusión.",
            onConfirm: async () => {
                try {
                    const token = await authService.getToken();
                    const res = await fetch(`/api/posts/${post!.id}/accept-answer`, {
                        method: "POST",
                        headers: {
                            "Authorization": `Bearer ${token}`,
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({ comment_id: commentId })
                    });

                    if (!res.ok) {
                        const data = await res.json().catch(() => ({}));
                        throw new Error(data.error || "Error al aceptar la respuesta");
                    }

                    setPost({
                        ...post!,
                        accepted_answer_id: commentId
                    });
                } catch (err: any) {
                    console.error(err);
                    setAlertState({ message: err.message || "Error al aceptar respuesta." });
                }
            }
        });
    };

    if (loading) {
        return (
            <div className="flex flex-col gap-8 animate-pulse container-narrow">
                <div className="h-4 w-48 bg-zinc-100 dark:bg-zinc-900 rounded" />
                <div className="h-10 w-3/4 bg-zinc-100 dark:bg-zinc-900 rounded" />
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

    const readingTime = calculateReadingTime(post.content);

    // Sort root comments to show accepted answer first
    const rootComments = post.comments
        .filter(c => !c.parent_id)
        .sort((a, b) => {
            if (a.id === post.accepted_answer_id) return -1;
            if (b.id === post.accepted_answer_id) return 1;
            return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        });

    return (
        <div className={`flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500 w-full overflow-x-hidden ${isZenMode
            ? "max-w-3xl mx-auto px-4"
            : "max-w-6xl mx-auto px-4 sm:px-6 lg:px-8"}`}>

            {/* Navigation & Controls */}
            <div className={`flex items-center justify-between min-w-0 px-4 sm:px-0 ${isZenMode ? "hidden" : ""}`}>
                <Breadcrumbs items={[
                    { label: post.categories?.[0]?.name || "Posts", href: `/?category=${post.categories?.[0]?.name.toLowerCase()}` },
                    { label: post.title, href: `/post/${post.slug}` }
                ]} />

                {/* Desktop Controls Only */}
                <div className="hidden sm:flex items-center gap-2">
                    <button
                        onClick={() => setIsZenMode(true)}
                        className="p-2 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 transition-colors"
                        title="Modo Enfoque (Zen)"
                    >
                        <Maximize2 size={18} />
                    </button>
                    <button
                        onClick={exportToMarkdown}
                        className="p-2 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 transition-colors"
                        title="Exportar como .md"
                    >
                        <Download size={18} />
                    </button>
                    <button
                        onClick={toggleBookmark}
                        className={`p-2 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors ${isBookmarked ? "text-yellow-500" : "text-zinc-500"}`}
                        title="Guardar en favoritos"
                    >
                        <Bookmark size={18} fill={isBookmarked ? "currentColor" : "none"} />
                    </button>

                    {user?.id === post.user_id && (
                        <div className="flex items-center gap-1 border-l pl-2 ml-2 border-zinc-200 dark:border-zinc-800">
                            <Link
                                href={`/edit/${post.id}`}
                                className="p-2 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 transition-colors"
                                title="Editar publicación"
                            >
                                <Edit3 size={18} />
                            </Link>
                            <button
                                onClick={handleDeletePost}
                                className="p-2 rounded-full hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500 transition-colors"
                                title="Eliminar publicación"
                            >
                                <Trash2 size={18} />
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Mobile Bottom Floating Dock (Glass-Dock) */}
            <div className={`sm:hidden fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-32px)] max-w-md transition-all duration-500 ease-out ${isZenMode ? "translate-y-24 opacity-0" : "translate-y-0 opacity-100"}`}>
                <div className="bg-zinc-950/90 dark:bg-zinc-900/95 backdrop-blur-2xl border border-white/10 rounded-[28px] h-14 px-3 flex items-center justify-between shadow-[0_20px_50px_rgba(0,0,0,0.5)]">

                    {/* Voting Unit (No score for space) */}
                    <div className="flex items-center gap-1 bg-white/5 rounded-full p-1 border border-white/5">
                        <button
                            onClick={(e) => { e.stopPropagation(); handleVote(1); }}
                            className={`p-1.5 rounded-full transition-all active:scale-75 ${userVote === 1 ? 'bg-orange-500 text-white shadow-lg' : 'text-zinc-400 hover:text-white'}`}
                        >
                            <ChevronUp size={20} />
                        </button>
                        <button
                            onClick={(e) => { e.stopPropagation(); handleVote(-1); }}
                            className={`p-1.5 rounded-full transition-all active:scale-75 ${userVote === -1 ? 'bg-blue-500 text-white shadow-lg' : 'text-zinc-400 hover:text-white'}`}
                        >
                            <ChevronDown size={20} />
                        </button>
                    </div>

                    {/* Quick Actions Docked */}
                    <div className="flex items-center gap-0.5">
                        <button
                            onClick={() => setIsZenMode(true)}
                            className="p-2 rounded-full text-zinc-400 hover:text-white hover:bg-white/5 transition-all"
                            title="Modo Zen"
                        >
                            <Maximize2 size={18} />
                        </button>
                        <button
                            onClick={toggleBookmark}
                            className={`p-2 rounded-full transition-all ${isBookmarked ? "text-yellow-500" : "text-zinc-400 hover:text-zinc-200"}`}
                            title="Favoritos"
                        >
                            <Bookmark size={18} fill={isBookmarked ? "currentColor" : "none"} />
                        </button>
                        <button
                            onClick={() => document.getElementById('comments-section')?.scrollIntoView({ behavior: 'smooth' })}
                            className="p-2 rounded-full text-zinc-400 hover:text-white transition-all relative"
                            title="Comentarios"
                        >
                            <MessageCircle size={18} />
                            {(post.comments_count || 0) > 0 && (
                                <span className="absolute top-1 right-1 bg-white text-black text-[7px] font-black w-3 h-3 rounded-full flex items-center justify-center">
                                    {post.comments_count}
                                </span>
                            )}
                        </button>
                        <button
                            onClick={() => setIsTOCDrawerOpen(true)}
                            className={`p-2 rounded-full transition-all group ${isTOCDrawerOpen ? "text-white bg-white/10" : "text-zinc-400 hover:text-white"}`}
                            title="Tabla de Contenidos"
                        >
                            <List size={18} className="group-active:scale-95 transition-transform" />
                        </button>
                    </div>

                    <div className="w-[1px] h-6 bg-white/10 mx-1" />

                    {/* Expand More Options Button */}
                    <button
                        onClick={() => setIsMobileMenuOpen(true)}
                        className="w-10 h-10 flex items-center justify-center bg-white/10 text-white rounded-2xl active:scale-90 transition-all hover:bg-white/20"
                        title="Más opciones"
                    >
                        <Menu size={20} />
                    </button>
                </div>
            </div>

            {/* Mobile Bottom Sheet Menu */}
            {isMobileMenuOpen && !isZenMode && (
                <div className="sm:hidden fixed inset-0 z-[60] animate-in fade-in duration-300">
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setIsMobileMenuOpen(false)} />
                    <div className="absolute bottom-0 left-0 right-0 bg-white dark:bg-zinc-950 rounded-t-[32px] border-t border-zinc-200 dark:border-zinc-800 p-8 pt-10 shadow-3xl animate-in slide-in-from-bottom-full duration-500 max-h-[90vh] overflow-y-auto">
                        {/* Drag Handle */}
                        <div className="absolute top-4 left-1/2 -translate-x-1/2 w-12 h-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-full" />

                        <div className="flex flex-col gap-10">
                            <div className="flex flex-col gap-4">
                                <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-400 px-1">Opciones</h3>
                                <div className="grid grid-cols-2 gap-3">
                                    <button
                                        onClick={() => { exportToMarkdown(); setIsMobileMenuOpen(false); }}
                                        className="flex items-center gap-3 p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm font-bold active:scale-95 transition-all group"
                                    >
                                        <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 group-active:scale-90 transition-transform">
                                            <Download size={18} />
                                        </div>
                                        <span className="truncate">Exportar MD</span>
                                    </button>

                                    {user?.id === post.user_id && (
                                        <Link
                                            href={`/edit/${post.id}`}
                                            className="flex items-center gap-3 p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm font-bold active:scale-95 transition-all"
                                        >
                                            <div className="w-10 h-10 rounded-full bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 flex items-center justify-center shrink-0">
                                                <Edit3 size={18} />
                                            </div>
                                            <span className="truncate">Editar</span>
                                        </Link>
                                    )}

                                    {user?.id === post.user_id && (
                                        <button
                                            onClick={() => { handleDeletePost(); setIsMobileMenuOpen(false); }}
                                            className="flex items-center gap-3 p-4 rounded-2xl bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/50 text-sm font-bold text-red-600 dark:text-red-400 active:scale-95 col-span-2 transition-all"
                                        >
                                            <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                                                <Trash2 size={18} />
                                            </div>
                                            <span>Eliminar Publicación</span>
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Dedicated Mobile TOC Drawer */}
            {isTOCDrawerOpen && !isZenMode && (
                <div className="sm:hidden fixed inset-0 z-[60] animate-in fade-in duration-300">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsTOCDrawerOpen(false)} />
                    <div className="absolute bottom-4 left-4 right-4 bg-white dark:bg-zinc-950 rounded-[32px] border border-zinc-200 dark:border-zinc-800 p-8 pt-12 shadow-3xl animate-in slide-in-from-bottom-full duration-500 ease-out max-h-[80vh] overflow-y-auto scrollbar-hide">
                        {/* Drag Handle */}
                        <div className="absolute top-5 left-1/2 -translate-x-1/2 w-12 h-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-full" />

                        <div className="flex flex-col gap-6">
                            <div className="flex items-center justify-between px-1">
                                <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-400">Tabla de Contenido</h3>
                                <button onClick={() => setIsTOCDrawerOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-900 text-zinc-500">
                                    <X size={14} />
                                </button>
                            </div>
                            <div className="px-1 pb-4">
                                <TableOfContents onItemClick={() => setIsTOCDrawerOpen(false)} />
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {isZenMode && (
                <button
                    onClick={() => setIsZenMode(false)}
                    className="fixed bottom-8 right-8 p-4 bg-zinc-950/70 backdrop-blur-xl border border-white/10 text-white rounded-2xl shadow-2xl z-50 hover:scale-105 active:scale-95 transition-all flex items-center gap-2 text-[10px] font-black uppercase tracking-widest"
                >
                    <Minimize2 size={18} />
                    <span>Salir de Zen</span>
                </button>
            )}

            <div className={`flex gap-0 sm:gap-8 lg:gap-16 px-0 min-w-0 ${isZenMode ? "justify-center" : ""}`}>
                {/* Voting Sidebar (Static on Desktop) */}
                <div className="hidden sm:flex flex-col items-center gap-2 pt-16">
                    <button
                        onClick={() => handleVote(1)}
                        className={`p-2 rounded-xl border transition-all ${userVote === 1 ? 'bg-orange-100 border-orange-200 text-orange-600 dark:bg-orange-900/30 dark:border-orange-800 dark:text-orange-400' : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-400 hover:border-zinc-400'}`}
                    >
                        <ChevronUp size={28} />
                    </button>
                    <span className={`text-xl font-black tracking-tight ${userVote === 1 ? 'text-orange-600' : userVote === -1 ? 'text-blue-600' : 'text-zinc-900 dark:text-zinc-100'}`}>
                        {score}
                    </span>
                    <button
                        onClick={() => handleVote(-1)}
                        className={`p-2 rounded-xl border transition-all ${userVote === -1 ? 'bg-blue-100 border-blue-200 text-blue-600 dark:bg-blue-900/30 dark:border-blue-800 dark:text-blue-400' : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-400 hover:border-zinc-400'}`}
                    >
                        <ChevronDown size={28} />
                    </button>
                </div>

                {/* Main Content */}
                <div className={`flex-1 flex flex-col gap-8 min-w-0 ${isZenMode ? "max-w-2xl" : "max-w-full lg:max-w-3xl xl:max-w-4xl"}`}>
                    <header className="flex flex-col gap-6">
                        <div className="flex flex-wrap gap-2 items-center">
                            {post.post_type === 'question' && (
                                <span className={`flex items-center gap-1 text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full border ${post.accepted_answer_id ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-green-200 dark:border-green-800' : 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 border-orange-200 dark:border-orange-800'}`}>
                                    {post.accepted_answer_id ? <CheckCircle2 size={12} /> : <HelpCircle size={12} />}
                                    {post.accepted_answer_id ? 'Resuelta' : 'Pregunta'}
                                </span>
                            )}
                            {post.post_type === 'note' && (
                                <span className="flex items-center gap-1 text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full border bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-400 dark:border-purple-800">
                                    <FileText size={12} /> Nota
                                </span>
                            )}
                            {post.post_type === 'resource' && (
                                <span className="flex items-center gap-1 text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full border bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800">
                                    <LinkIcon size={12} /> Recurso
                                </span>
                            )}
                            {post.categories?.map((cat) => (
                                <Link
                                    key={cat.id}
                                    href={`/?category=${cat.name.toLowerCase()}`}
                                    className="px-3 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 text-[10px] font-black tracking-widest border border-zinc-200 dark:border-zinc-700 uppercase hover:border-zinc-400 transition-colors"
                                >
                                    {cat.name}
                                </Link>
                            ))}
                        </div>
                        <h1 className="text-4xl font-black tracking-tighter sm:text-5xl lg:text-7xl text-balance leading-[1.1]">
                            {post.title}
                        </h1>

                        {/* Mobile Voting & Meta */}
                        <div className="flex items-center justify-between sm:justify-start sm:gap-8 gap-4 px-1">
                            <div className="flex items-center gap-3 text-sm">
                                <Link
                                    href={`/profile/${post.profiles?.username}`}
                                    className="h-10 w-10 rounded-full overflow-hidden bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 border border-zinc-300 dark:border-zinc-700 flex items-center justify-center text-sm font-black hover:scale-105 transition-transform"
                                >
                                    {post.profiles?.avatar_url ? (
                                        <img src={post.profiles.avatar_url} alt={post.profiles.username} className="h-full w-full object-cover" />
                                    ) : (
                                        post.profiles?.username?.[0]?.toUpperCase() || "U"
                                    )}
                                </Link>
                                <div className="flex flex-col">
                                    <div className="flex items-center gap-2">
                                        <Link href={`/profile/${post.profiles?.username}`} className="font-bold text-zinc-900 dark:text-zinc-100 leading-tight hover:underline">
                                            {post.profiles?.username}
                                        </Link>
                                        {user && user.id !== post.user_id && (
                                            <button
                                                onClick={toggleFollow}
                                                disabled={followLoading}
                                                className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full border transition-colors flex items-center gap-1 ${isFollowing ? 'bg-zinc-100 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300' : 'bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50'}`}
                                            >
                                                {isFollowing ? <><UserCheck size={12} /> Siguiendo</> : <><UserPlus size={12} /> Seguir</>}
                                            </button>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-1.5 text-xs text-zinc-500 font-medium">
                                        <span suppressHydrationWarning>{new Date(post.created_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}</span>
                                        <span>•</span>
                                        <div className="flex items-center gap-1">
                                            <Clock size={10} />
                                            <span>{readingTime} min de lectura</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                        </div>
                    </header>

                    <hr className="border-zinc-200 dark:border-zinc-800" />

                    <article>
                        <MarkdownRenderer content={post.content} />
                    </article>

                    {/* Sentinel to exit Zen Mode automatically at the end */}
                    <div ref={sentinelRef} className="h-20 w-full" />

                    <div className={isZenMode ? "hidden" : ""}>
                        <hr className="border-zinc-200 dark:border-zinc-800" />

                        {/* Related Posts */}
                        {relatedPosts.length > 0 && (
                            <section className="my-12 flex flex-col gap-6">
                                <h3 className="text-xl font-black tracking-tight">Post Relacionados</h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {relatedPosts.map(p => (
                                        <PostCard key={p.id} post={p} />
                                    ))}
                                </div>
                            </section>
                        )}

                        <hr className="border-zinc-200 dark:border-zinc-800" />

                        {/* Comments Section */}
                        <section id="comments-section" className="flex flex-col gap-8 mb-24">
                            <h3 className="text-2xl font-black tracking-tight">Comentarios ({post.comments.length})</h3>

                            <div className="flex flex-col gap-6">
                                {rootComments.length > 0 ? (
                                    rootComments.map((comment) => (
                                        <CommentItem
                                            key={comment.id}
                                            comment={comment}
                                            allComments={post.comments}
                                            user={user}
                                            onReply={handleComment}
                                            onDelete={handleDeleteComment}
                                            replyingTo={replyingTo}
                                            setReplyingTo={setReplyingTo}
                                            onAlert={(msg) => setAlertState({ message: msg })}
                                            isPostAuthor={user?.id === post.user_id}
                                            isQuestion={post.post_type === 'question'}
                                            acceptedAnswerId={post.accepted_answer_id}
                                            onAcceptAnswer={handleAcceptAnswer}
                                        />
                                    ))
                                ) : (
                                    <p className="text-zinc-500 italic text-sm">No hay comentarios aún. ¡Sé el primero en comentar!</p>
                                )}
                            </div>

                            {/* Comment Input */}
                            {!post.accepted_answer_id || post.post_type !== 'question' ? (
                                <div className="mt-8 flex flex-col gap-3">
                                    <MentionTextarea
                                        placeholder={user ? "Añade un comentario..." : "Inicia sesión para comentar"}
                                        disabled={!user || submittingComment}
                                        value={commentContent}
                                        onChange={(val) => setCommentContent(val)}
                                        className="w-full min-h-[100px] p-4 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-500 transition-all resize-none text-sm disabled:opacity-50"
                                    />
                                    <button
                                        onClick={() => handleComment()}
                                        disabled={!user || submittingComment || !commentContent.trim()}
                                        className="self-end px-6 py-2 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-lg text-sm font-bold hover:opacity-90 transition-opacity disabled:opacity-50"
                                    >
                                        {submittingComment ? "Enviando..." : "Comentar"}
                                    </button>
                                </div>
                            ) : (
                                <div className="mt-10 p-6 rounded-2xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex flex-col items-center justify-center text-center gap-2">
                                    <CheckCircle size={24} className="text-green-500" />
                                    <span className="font-bold text-zinc-900 dark:text-zinc-100">Discusión Cerrada</span>
                                    <span className="text-sm text-zinc-500">El autor ha marcado una solución a esta pregunta.</span>
                                </div>
                            )}
                        </section>
                    </div>
                </div>

                {/* Sidebar TOC */}
                {
                    !isZenMode && (
                        <aside className="hidden lg:block w-64 sticky top-24 self-start">
                            <TableOfContents />

                            <div className="mt-12 flex flex-col gap-4 p-6 rounded-2xl bg-zinc-50 dark:bg-zinc-900/30 border border-zinc-200 dark:border-zinc-800">
                                <span className="text-xs font-black uppercase tracking-widest text-zinc-400">Acciones</span>
                                <button
                                    onClick={toggleBookmark}
                                    className="flex items-center gap-2 text-sm font-bold hover:text-zinc-600 transition-colors"
                                >
                                    <Bookmark size={16} fill={isBookmarked ? "currentColor" : "none"} className={isBookmarked ? "text-yellow-500" : ""} />
                                    {isBookmarked ? "Ya en Favoritos" : "Guardar para después"}
                                </button>
                                <button
                                    onClick={handleShare}
                                    className="relative flex items-center gap-2 text-sm font-bold hover:text-zinc-600 transition-colors"
                                >
                                    <Share2 size={16} />
                                    {shareTooltip ? "¡Copiado!" : "Compartir"}
                                </button>
                            </div>
                        </aside>
                    )
                }
            </div >

            <Modal isOpen={!!alertState} onClose={() => setAlertState(null)} title="Aviso" actions={
                alertState?.onConfirm && (
                    <div className="flex w-full items-center justify-end gap-2 text-xs font-bold uppercase tracking-widest mt-2">
                        <button onClick={() => setAlertState(null)} className="px-4 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors">Cancelar</button>
                        <button onClick={() => {
                            if (alertState.onConfirm) alertState.onConfirm();
                            setAlertState(null);
                        }} className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors shadow-lg">Confirmar</button>
                    </div>
                )
            }>
                {alertState?.message}
            </Modal>
        </div >
    );
}
