"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState, useRef } from "react";
import { authService, User } from "@/lib/auth";
import { LogOut, User as UserIcon, Plus, Bell, MessageSquare, ArrowBigUp, Trash2, Search } from "lucide-react";
import { Notification } from "@/lib/types";
import { supabase } from "@/lib/supabase/client";

export default function Navbar() {
    const [user, setUser] = useState<User | null>(null);
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [showNotifications, setShowNotifications] = useState(false);
    const [isZenMode, setIsZenMode] = useState(false);
    const unreadCount = notifications.filter(n => !n.is_read).length;

    // User Search states
    const [showUserSearch, setShowUserSearch] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [userResults, setUserResults] = useState<any[]>([]);
    const [postResults, setPostResults] = useState<any[]>([]);

    const searchRef = useRef<HTMLDivElement>(null);
    const notifRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
                setShowUserSearch(false);
            }
            if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
                setShowNotifications(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    const fetchNotifications = async () => {
        const token = await authService.getToken();
        if (!token) return;
        try {
            const res = await fetch("/api/notifications", {
                headers: { "Authorization": `Bearer ${token}` }
            });
            const data = await res.json();
            if (Array.isArray(data)) setNotifications(data);
        } catch (err) {
            console.error(err);
        }
    };

    const handleDeleteNotification = async (e: React.MouseEvent, id: string) => {
        e.preventDefault();
        e.stopPropagation();
        const token = await authService.getToken();
        if (!token) return;
        try {
            await fetch("/api/notifications", {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({ id })
            });
            fetchNotifications();
        } catch (err) {
            console.error(err);
        }
    };

    const handleMarkAsRead = async (n: Notification) => {
        if (n.is_read) return;
        const token = await authService.getToken();
        await fetch("/api/notifications", {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ id: n.id, is_read: true })
        });
        fetchNotifications();
    };

    useEffect(() => {
        const checkUser = async () => {
            const userData = await authService.getUser();
            setUser(userData);
            if (userData) fetchNotifications();
        };

        checkUser();
        window.addEventListener("auth-change", checkUser);

        const handleZenChange = (e: any) => {
            setIsZenMode(e.detail.isZenMode);
        };
        window.addEventListener("zen-mode-change", handleZenChange);

        return () => {
            window.removeEventListener("auth-change", checkUser);
            window.removeEventListener("zen-mode-change", handleZenChange);
        };
    }, []);

    useEffect(() => {
        if (!searchQuery.trim()) {
            setUserResults([]);
            setPostResults([]);
            return;
        }

        const fetchResults = async () => {
            const { data: users } = await supabase
                .from('profiles')
                .select('username, avatar_url')
                .ilike('username', `%${searchQuery}%`)
                .limit(3);
            setUserResults(users || []);

            const { data: posts } = await supabase
                .from('posts')
                .select('id, title, slug')
                .ilike('title', `%${searchQuery}%`)
                .limit(5);
            setPostResults(posts || []);
        };

        const debounce = setTimeout(fetchResults, 300);
        return () => clearTimeout(debounce);
    }, [searchQuery]);

    const handleLogout = async () => {
        await authService.logout();
        window.dispatchEvent(new Event("auth-change"));
    };

    return (
        <nav className={`sticky top-0 z-50 w-full border-b border-zinc-200/50 bg-white/70 backdrop-blur-xl dark:bg-zinc-950/70 dark:border-zinc-800/50 transition-all duration-500 ease-in-out pt-[env(safe-area-inset-top)] ${isZenMode ? "-translate-y-full opacity-0 pointer-events-none" : "translate-y-0 opacity-100"}`}>
            <div className="container-custom flex h-16 items-center justify-between">
                <div className="flex flex-shrink-0 items-center gap-8">
                    <Link href="/" className="flex items-center gap-2 group">
                        <div className="relative h-8 w-8">
                            <Image src="/opa-logo.png" alt="OPA Logo" fill className="object-contain transition-all duration-300 group-hover:scale-110 drop-shadow-md" sizes="32px" />
                        </div>
                        <span className="text-xl font-black tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-zinc-900 to-zinc-600 dark:from-white dark:to-zinc-400">OPA</span>
                    </Link>
                </div>

                {/* Center Search Bar (Desktop) */}
                <div className="hidden sm:flex flex-1 max-w-xl mx-4 justify-center" ref={searchRef}>
                    <div className="relative w-full max-w-md">
                        <div className="relative flex items-center">
                            <Search className="absolute left-3 text-zinc-400" size={16} />
                            <input
                                type="text"
                                placeholder="Buscar usuarios o publicaciones..."
                                value={searchQuery}
                                onClick={() => {
                                    setShowUserSearch(true);
                                    setShowNotifications(false);
                                }}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full h-10 bg-white/50 dark:bg-zinc-900/50 border border-zinc-200/80 dark:border-zinc-800/80 rounded-full pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500/50 transition-all duration-300 font-medium shadow-sm hover:shadow-md backdrop-blur-sm placeholder:text-zinc-500/70"
                            />
                        </div>

                        {showUserSearch && (
                            <div className="absolute top-12 left-0 w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl z-50 animate-in fade-in slide-in-from-top-2 duration-200 py-2">
                                <div className="flex flex-col gap-4 max-h-[60vh] overflow-y-auto px-2 pb-2">
                                    {/* Users Section */}
                                    {userResults.length > 0 && (
                                        <div className="flex flex-col gap-1">
                                            <span className="text-[10px] font-black tracking-widest uppercase text-zinc-400 px-2 mt-1">Usuarios</span>
                                            <div className="flex flex-col">
                                                {userResults.map(s => (
                                                    <Link
                                                        key={s.username}
                                                        href={`/profile/${s.username}`}
                                                        onClick={() => { setShowUserSearch(false); setSearchQuery(''); }}
                                                        className="flex items-center gap-3 p-2 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                                                    >
                                                        <div className="h-8 w-8 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden flex-shrink-0 flex items-center justify-center text-[10px] font-bold relative">
                                                            {s.avatar_url ? <Image src={s.avatar_url} alt={s.username} fill sizes="(max-width: 768px) 100vw, 32px" className="object-cover" /> : s.username[0].toUpperCase()}
                                                        </div>
                                                        <span className="font-bold text-sm text-zinc-900 dark:text-zinc-100">{s.username}</span>
                                                    </Link>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Posts Section */}
                                    {postResults.length > 0 && (
                                        <div className="flex flex-col gap-1">
                                            <span className="text-[10px] font-black tracking-widest uppercase text-zinc-400 px-2 mt-1">Publicaciones</span>
                                            <div className="flex flex-col">
                                                {postResults.map(s => (
                                                    <Link
                                                        key={s.id}
                                                        href={`/post/${s.slug || s.id}`}
                                                        onClick={() => { setShowUserSearch(false); setSearchQuery(''); }}
                                                        className="flex items-center gap-3 p-2 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                                                    >
                                                        <div className="flex flex-col gap-1 w-full min-w-0">
                                                            <span className="font-bold text-xs text-zinc-900 dark:text-zinc-100 truncate">{s.title}</span>
                                                        </div>
                                                    </Link>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {searchQuery.trim() && userResults.length === 0 && postResults.length === 0 && (
                                        <p className="text-xs text-zinc-500 text-center py-6">No se encontraron resultados.</p>
                                    )}
                                    {!searchQuery.trim() && (
                                        <p className="text-xs text-zinc-500 text-center py-4 opacity-50">Escribe algo increíble para buscar...</p>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex flex-shrink-0 items-center gap-2 sm:gap-4">
                    {user ? (
                        <>
                            <Link
                                href="/create"
                                className="flex items-center justify-center gap-1 sm:gap-2 px-4 py-2 h-10 min-w-10 bg-white text-zinc-900 border border-zinc-200 dark:border-transparent rounded-full sm:rounded-xl text-xs font-black transition-all duration-300 shadow-lg shadow-zinc-500/10 active:scale-95 hover:shadow-zinc-500/20 hover:scale-[1.02]"
                                title="Nueva Publicación"
                            >
                                <Plus size={16} /> <span className="hidden sm:inline">NUEVA PUBLICACIÓN</span>
                            </Link>
                            {/* Search Button (Mobile Only) */}
                            <div className="sm:hidden relative">
                                <Link
                                    href="/search"
                                    className="h-10 w-10 rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-all text-zinc-500"
                                >
                                    <Search size={20} />
                                </Link>
                            </div>

                            {/* Notifications Bell */}
                            <div className="relative" ref={notifRef}>
                                <button
                                    onClick={() => {
                                        setShowNotifications(!showNotifications);
                                        setShowUserSearch(false);
                                    }}
                                    className="h-10 w-10 rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-all text-zinc-500 relative"
                                >
                                    <Bell size={20} className={unreadCount > 0 ? "animate-pulse" : ""} />
                                    {unreadCount > 0 && (
                                        <span className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 text-white text-[10px] font-black rounded-full flex items-center justify-center border-2 border-white dark:border-zinc-950">
                                            {unreadCount}
                                        </span>
                                    )}
                                </button>

                                {showNotifications && (
                                    <div className="absolute right-0 mt-4 w-80 max-h-[400px] overflow-y-auto bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                                        <div className="p-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                                            <h4 className="text-sm font-black uppercase tracking-widest text-zinc-400">Notificaciones</h4>
                                            {unreadCount > 0 && <span className="text-[10px] bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-bold">Nuevas</span>}
                                        </div>
                                        <div className="flex flex-col">
                                            {notifications.length > 0 ? (
                                                notifications.map(n => (
                                                    <div key={n.id} className="relative group/notif">
                                                        <Link
                                                            href={n.type === 'follow' && n.actor?.username ? `/profile/${n.actor.username}` : (n.post?.slug ? `/post/${n.post.slug}` : '#')}
                                                            onClick={() => {
                                                                setShowNotifications(false);
                                                                handleMarkAsRead(n);
                                                            }}
                                                            className={`p-4 pr-12 flex gap-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors border-b border-zinc-50 dark:border-zinc-800/50 last:border-0 ${!n.is_read ? "bg-zinc-50/50 dark:bg-zinc-800/20" : ""} ${!n.post?.slug && n.type !== 'follow' ? "cursor-default pointer-events-none" : ""}`}
                                                        >
                                                            <div className="h-8 w-8 rounded-full overflow-hidden bg-zinc-200 dark:bg-zinc-800 flex-shrink-0 relative">
                                                                {n.actor?.avatar_url ? (
                                                                    <Image src={n.actor.avatar_url} alt={n.actor.username || "avatar"} fill className="object-cover" sizes="(max-width: 768px) 100vw, 32px" />
                                                                ) : (
                                                                    <div className="h-full w-full flex items-center justify-center text-[10px] font-bold">
                                                                        {n.actor?.username?.[0]?.toUpperCase()}
                                                                    </div>
                                                                )}
                                                                {!n.is_read && (
                                                                    <div className="absolute -top-0.5 -right-0.5 h-3 w-3 bg-blue-500 rounded-full border-2 border-white dark:border-zinc-900" />
                                                                )}
                                                            </div>
                                                            <div className="flex flex-col gap-1">
                                                                <p className="text-xs text-zinc-600 dark:text-zinc-300">
                                                                    <span className="font-bold text-zinc-900 dark:text-white">{n.actor?.username}</span>
                                                                    {n.type === 'comment' && " comentó en tu publicación. "}
                                                                    {n.type === 'upvote' && " le dio upvote a tu publicación. "}
                                                                    {n.type === 'mention' && " te mencionó en una publicación. "}
                                                                    {n.type === 'new_post' && " ha publicado algo nuevo. "}
                                                                    {n.type === 'follow' && " ha comenzado a seguirte. "}
                                                                    {n.post?.title && <span className="font-bold underline">"{n.post?.title}"</span>}
                                                                </p>
                                                                <span className="text-[10px] text-zinc-400 flex items-center gap-1 mt-1">
                                                                    {n.type === 'comment' && <MessageSquare size={10} />}
                                                                    {n.type === 'upvote' && <ArrowBigUp size={10} className="text-orange-500" />}
                                                                    {n.type === 'mention' && <span className="text-blue-500 font-bold">@</span>}
                                                                    {n.type === 'new_post' && <span className="text-emerald-500 font-bold">📝</span>}
                                                                    {n.type === 'follow' && <span className="text-purple-500 font-bold">👥</span>}
                                                                    <span suppressHydrationWarning>{new Date(n.created_at).toLocaleDateString()}</span>
                                                                </span>
                                                            </div>
                                                        </Link>
                                                        <button
                                                            onClick={(e) => handleDeleteNotification(e, n.id)}
                                                            className="absolute right-4 top-1/2 -translate-y-1/2 p-2 text-zinc-400 hover:text-red-500 opacity-0 group-hover/notif:opacity-100 transition-all hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg"
                                                            title="Eliminar notificación"
                                                        >
                                                            <Trash2 size={14} />
                                                        </button>
                                                    </div>
                                                ))
                                            ) : (
                                                <div className="p-8 text-center text-zinc-400 text-xs italic">
                                                    No tienes notificaciones
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="group relative">
                                <Link
                                    href="/profile"
                                    className="h-10 w-10 rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center overflow-hidden hover:ring-2 hover:ring-zinc-300 transition-all text-xs font-bold relative"
                                >
                                    {user.avatar_url ? (
                                        <Image src={user.avatar_url} alt={user.username} fill sizes="(max-width: 768px) 100vw, 40px" className="object-cover" />
                                    ) : (
                                        user.username?.[0]?.toUpperCase() || "U"
                                    )}
                                </Link>

                                <div className="absolute right-0 mt-2 w-48 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 -z-10 group-hover:z-50">
                                    <Link href="/profile" className="flex items-center gap-2 px-4 py-2 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors">
                                        <UserIcon size={16} /> Perfil
                                    </Link>
                                    <button
                                        onClick={handleLogout}
                                        className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-500 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                                    >
                                        <LogOut size={16} /> Cerrar Sesión
                                    </button>
                                </div>
                            </div>
                        </>
                    ) : (
                        <Link
                            href="/login"
                            className="flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-zinc-900 to-zinc-800 dark:from-white dark:to-zinc-200 text-white dark:text-zinc-900 rounded-xl text-xs font-black transition-all duration-300 hover:scale-[1.02] hover:shadow-lg active:scale-95"
                        >
                            INICIAR SESIÓN
                        </Link>
                    )}
                </div>
            </div>
        </nav>
    );
}
