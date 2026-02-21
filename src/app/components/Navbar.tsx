"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { authService, User } from "@/lib/auth";
import { LogOut, User as UserIcon, Plus, Bell, MessageSquare, ArrowBigUp, Trash2, Search } from "lucide-react";
import { Notification } from "@/lib/types";
import { supabase } from "@/lib/supabase/client";

export default function Navbar() {
    const [user, setUser] = useState<User | null>(null);
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [showNotifications, setShowNotifications] = useState(false);
    const unreadCount = notifications.filter(n => !n.is_read).length;

    // User Search states
    const [showUserSearch, setShowUserSearch] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [searchType, setSearchType] = useState<'users' | 'posts'>('users');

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

        return () => {
            window.removeEventListener("auth-change", checkUser);
        };
    }, [user?.id]);

    useEffect(() => {
        if (!searchQuery.trim()) {
            setSearchResults([]);
            return;
        }

        const fetchResults = async () => {
            if (searchType === 'users') {
                const { data } = await supabase
                    .from('profiles')
                    .select('username, avatar_url')
                    .ilike('username', `%${searchQuery}%`)
                    .limit(5);
                setSearchResults(data || []);
            } else {
                const { data } = await supabase
                    .from('posts')
                    .select('id, title, slug')
                    .ilike('title', `%${searchQuery}%`)
                    .limit(5);
                setSearchResults(data || []);
            }
        };

        const debounce = setTimeout(fetchResults, 300);
        return () => clearTimeout(debounce);
    }, [searchQuery, searchType]);

    const handleLogout = async () => {
        await authService.logout();
        window.dispatchEvent(new Event("auth-change"));
    };

    return (
        <nav className="sticky top-0 z-50 w-full border-b bg-white/80 backdrop-blur-md dark:bg-zinc-950/80 dark:border-zinc-800">
            <div className="container-custom flex h-16 items-center justify-between">
                <div className="flex items-center gap-8">
                    <Link href="/" className="flex items-center gap-2 group">
                        <div className="h-8 w-8 bg-black dark:bg-white rounded-lg flex items-center justify-center text-white dark:text-black font-black transition-transform group-hover:scale-110">O</div>
                        <span className="text-xl font-black tracking-tighter">OPA</span>
                    </Link>
                    <div className="hidden sm:flex items-center gap-6">
                        <Link href="/" className="text-sm font-bold text-zinc-500 hover:text-black dark:hover:text-white transition-colors">Feed</Link>
                    </div>
                </div>
                <div className="flex items-center gap-2 sm:gap-4">
                    {user ? (
                        <>
                            <Link
                                href="/create"
                                className="flex items-center justify-center gap-1 sm:gap-2 px-3 sm:px-4 py-2 h-10 min-w-10 bg-black dark:bg-white text-white dark:text-black rounded-full sm:rounded-xl text-xs font-black hover:opacity-90 transition-all shadow-lg shadow-zinc-500/10 active:scale-95"
                                title="Nueva Publicación"
                            >
                                <Plus size={16} /> <span className="hidden sm:inline">NUEVA PUBLICACIÓN</span>
                            </Link>
                            {/* Search Dropdown */}
                            <div className="relative">
                                <button
                                    onClick={() => {
                                        setShowUserSearch(!showUserSearch);
                                        setShowNotifications(false);
                                    }}
                                    className="h-10 w-10 rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-all text-zinc-500"
                                >
                                    <Search size={20} />
                                </button>

                                {showUserSearch && (
                                    <div className="absolute right-[-10px] sm:right-0 mt-4 w-[calc(100vw-1rem)] sm:w-[450px] md:w-[500px] bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl z-50 animate-in fade-in slide-in-from-top-2 duration-200 p-2">
                                        <div className="mb-2 p-2 pb-0 flex flex-col gap-3">
                                            <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 p-1.5 rounded-xl">
                                                <button
                                                    onClick={() => { setSearchType('users'); setSearchResults([]); }}
                                                    className={`flex-1 text-xs font-bold uppercase tracking-widest py-2 rounded-lg transition-all ${searchType === 'users' ? "bg-white dark:bg-zinc-700 shadow-sm text-zinc-900 dark:text-white" : "text-zinc-500 hover:text-zinc-700"}`}
                                                >
                                                    Usuarios
                                                </button>
                                                <button
                                                    onClick={() => { setSearchType('posts'); setSearchResults([]); }}
                                                    className={`flex-1 text-xs font-bold uppercase tracking-widest py-2 rounded-lg transition-all ${searchType === 'posts' ? "bg-white dark:bg-zinc-700 shadow-sm text-zinc-900 dark:text-white" : "text-zinc-500 hover:text-zinc-700"}`}
                                                >
                                                    Posts
                                                </button>
                                            </div>
                                            <input
                                                autoFocus
                                                type="text"
                                                placeholder={searchType === 'users' ? "Buscar usuarios..." : "Buscar posts..."}
                                                value={searchQuery}
                                                onChange={(e) => setSearchQuery(e.target.value)}
                                                className="w-full bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-500 transition-all font-medium"
                                            />
                                        </div>
                                        <div className="flex flex-col gap-1 max-h-60 overflow-y-auto px-2 pb-2">
                                            {searchResults.length > 0 ? (
                                                searchResults.map(s => (
                                                    <Link
                                                        key={s.id || s.username}
                                                        href={searchType === 'users' ? `/profile/${s.username}` : `/post/${s.slug || s.id}`}
                                                        onClick={() => setShowUserSearch(false)}
                                                        className="flex items-center gap-3 p-2 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                                                    >
                                                        {searchType === 'users' ? (
                                                            <>
                                                                <div className="h-8 w-8 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden flex-shrink-0 flex items-center justify-center text-[10px] font-bold">
                                                                    {s.avatar_url ? <img src={s.avatar_url} className="h-full w-full object-cover" /> : s.username[0].toUpperCase()}
                                                                </div>
                                                                <span className="font-bold text-sm text-zinc-900 dark:text-zinc-100">{s.username}</span>
                                                            </>
                                                        ) : (
                                                            <div className="flex flex-col gap-1 w-full min-w-0">
                                                                <span className="font-bold text-xs text-zinc-900 dark:text-zinc-100 truncate">{s.title}</span>
                                                            </div>
                                                        )}
                                                    </Link>
                                                ))
                                            ) : searchQuery.trim() ? (
                                                <p className="text-xs text-zinc-500 text-center py-4">No se encontraron resultados.</p>
                                            ) : (
                                                <p className="text-xs text-zinc-500 text-center py-4">Escribe para buscar...</p>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Notifications Bell */}
                            <div className="relative">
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
                                                                    <img src={n.actor.avatar_url} alt={n.actor.username} className="h-full w-full object-cover" />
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
                                                                    {new Date(n.created_at).toLocaleDateString()}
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
                                    className="h-10 w-10 rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center overflow-hidden hover:ring-2 hover:ring-zinc-300 transition-all text-xs font-bold"
                                >
                                    {user.avatar_url ? (
                                        <img src={user.avatar_url} alt={user.username} className="h-full w-full object-cover" />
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
                            className="flex items-center gap-2 px-6 py-2 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-xl text-xs font-black hover:opacity-90 transition-all active:scale-95"
                        >
                            INICIAR SESIÓN
                        </Link>
                    )}
                </div>
            </div>
        </nav>
    );
}
