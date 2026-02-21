"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import PostCard from "./PostCard";
import { Post, Category } from "@/lib/types";
import { LayoutList, Grid2X2, Flame, Clock, Users } from "lucide-react";
import { authService } from "@/lib/auth";
import { supabase } from "@/lib/supabase/client";
import Link from "next/link";
import useDebounce from "@/lib/utils/useDebounce";

interface FeedManagerProps {
    initialPosts: Post[];
    categories: Category[];
    categoryParam?: string;
}

export default function FeedManager({ initialPosts, categories, categoryParam }: FeedManagerProps) {
    const router = useRouter();

    const [posts, setPosts] = useState<Post[]>(initialPosts);
    const [users, setUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [search, setSearch] = useState("");
    const debouncedSearch = useDebounce(search, 500);
    const [searchType, setSearchType] = useState<'posts' | 'users'>('posts');
    const [page, setPage] = useState(0);
    const [hasMore, setHasMore] = useState(initialPosts.length === 10);

    // Set initial selected category from param or default
    const [selectedCategory, setSelectedCategory] = useState<string>(() => {
        if (categoryParam) {
            const cat = categories.find((c: Category) => c.name.toLowerCase() === categoryParam.toLowerCase());
            if (cat) return cat.name;
        }
        return "Todos";
    });

    const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
    const [sortMode, setSortMode] = useState<'hot' | 'new' | 'following'>('hot');
    const [currentUser, setCurrentUser] = useState<any>(null);

    // Track if this is the first render to avoid redundant fetching
    const [isFirstRender, setIsFirstRender] = useState(true);

    useEffect(() => {
        authService.getUser().then(setCurrentUser);
    }, []);

    // Update category when URL param changes externally
    useEffect(() => {
        if (categoryParam) {
            const cat = categories.find((c: Category) => c.name.toLowerCase() === categoryParam.toLowerCase());
            if (cat && cat.name !== selectedCategory) {
                setSelectedCategory(cat.name);
            }
        } else if (selectedCategory !== "Todos") {
            setSelectedCategory("Todos");
        }
    }, [categoryParam, categories]);

    // Main data fetcher 
    useEffect(() => {
        if (isFirstRender) {
            setIsFirstRender(false);
            return;
        }

        async function fetchData() {
            setLoading(true);
            setPage(0);
            try {
                const params = new URLSearchParams({
                    page: "0",
                    limit: "10"
                });
                if (debouncedSearch) params.append("search", debouncedSearch);
                if (selectedCategory !== "Todos") params.append("category", selectedCategory);

                if (sortMode === 'following') {
                    if (currentUser) {
                        params.append("follower", currentUser.id);
                        params.append("sort", "new");
                    } else {
                        params.append("sort", "hot");
                    }
                } else {
                    params.append("sort", sortMode);
                }

                if (searchType === 'users') {
                    if (!debouncedSearch) {
                        setUsers([]);
                        setHasMore(false);
                    } else {
                        const { data } = await supabase
                            .from('profiles')
                            .select('*')
                            .ilike('username', `%${debouncedSearch}%`)
                            .range(0, 9);
                        setUsers(data || []);
                        setHasMore(data?.length === 10);
                    }
                } else {
                    const res = await fetch(`/api/posts?${params.toString()}`);
                    if (res.ok) {
                        const data = await res.json();
                        setPosts(data);
                        setHasMore(data.length === 10);
                    }
                }
            } catch (error) {
                console.error("Error fetching data:", error);
            } finally {
                setLoading(false);
            }
        }
        fetchData();
    }, [debouncedSearch, selectedCategory, sortMode, currentUser, searchType]);

    const handleLoadMore = async () => {
        if (loadingMore) return;
        setLoadingMore(true);
        const nextPage = page + 1;
        try {
            const params = new URLSearchParams({
                page: nextPage.toString(),
                limit: "10"
            });
            if (debouncedSearch) params.append("search", debouncedSearch);
            if (selectedCategory !== "Todos") params.append("category", selectedCategory);

            if (sortMode === 'following' && currentUser) {
                params.append("follower", currentUser.id);
                params.append("sort", "new");
            } else {
                params.append("sort", sortMode === 'following' ? 'hot' : sortMode);
            }

            if (searchType === 'users') {
                const { data } = await supabase
                    .from('profiles')
                    .select('*')
                    .ilike('username', `%${debouncedSearch}%`)
                    .range(nextPage * 10, (nextPage + 1) * 10 - 1);

                if (data && data.length > 0) {
                    setUsers(prev => [...prev, ...data]);
                    setPage(nextPage);
                    setHasMore(data.length === 10);
                } else {
                    setHasMore(false);
                }
            } else {
                const res = await fetch(`/api/posts?${params.toString()}`);
                if (res.ok) {
                    const data = await res.json();
                    if (data.length > 0) {
                        setPosts(prev => [...prev, ...data]);
                        setPage(nextPage);
                        setHasMore(data.length === 10);
                    } else {
                        setHasMore(false);
                    }
                }
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoadingMore(false);
        }
    };

    const handleCategoryChange = (catName: string) => {
        if (catName === "Todos") {
            router.push("/");
        } else {
            router.push(`/?category=${catName.toLowerCase()}`);
        }
    };

    return (
        <div className="flex flex-col gap-10 animate-in fade-in duration-700">
            {/* Header / Search */}
            <section className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-4">
                    <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl text-balance">
                        Feed de Publicaciones
                    </h1>
                    <div className="flex items-center bg-zinc-100 dark:bg-zinc-900 p-1 rounded-xl border border-zinc-200 dark:border-zinc-800">
                        <button
                            onClick={() => setViewMode('list')}
                            className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? "bg-white dark:bg-zinc-800 shadow-sm text-zinc-900 dark:text-white" : "text-zinc-400 hover:text-zinc-600"}`}
                            title="Vista de Lista"
                        >
                            <LayoutList size={18} />
                        </button>
                        <button
                            onClick={() => setViewMode('grid')}
                            className={`p-2 rounded-lg transition-all ${viewMode === 'grid' ? "bg-white dark:bg-zinc-800 shadow-sm text-zinc-900 dark:text-white" : "text-zinc-400 hover:text-zinc-600"}`}
                            title="Vista de Cuadrícula"
                        >
                            <Grid2X2 size={18} />
                        </button>
                    </div>
                </div>
                <p className="text-zinc-500 dark:text-zinc-400 max-w-xl">
                    Recursos técnicos y soluciones compartidas por el equipo.
                </p>

                <div className="relative mt-2">
                    <div className="flex items-center gap-1 mb-3 bg-zinc-100 dark:bg-zinc-800 p-1 rounded-lg w-fit">
                        <button
                            onClick={() => { setSearchType('posts'); setPage(0); }}
                            className={`px-6 text-xs font-bold uppercase tracking-widest py-2 rounded-md transition-all ${searchType === 'posts' ? "bg-white dark:bg-zinc-700 shadow-sm text-zinc-900 dark:text-white" : "text-zinc-500 hover:text-zinc-700"}`}
                        >
                            Posts
                        </button>
                        <button
                            onClick={() => { setSearchType('users'); setPage(0); }}
                            className={`px-6 text-xs font-bold uppercase tracking-widest py-2 rounded-md transition-all ${searchType === 'users' ? "bg-white dark:bg-zinc-700 shadow-sm text-zinc-900 dark:text-white" : "text-zinc-500 hover:text-zinc-700"}`}
                        >
                            Usuarios
                        </button>
                    </div>
                    <div className="relative">
                        <input
                            type="text"
                            placeholder={searchType === 'posts' ? "Buscar publicaciones..." : "Buscar usuarios..."}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full h-11 px-4 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-500 transition-all text-sm"
                        />
                        {search && (
                            <button
                                onClick={() => setSearch("")}
                                className="absolute right-3 top-2.5 text-zinc-400 hover:text-zinc-600"
                            >
                                ✕
                            </button>
                        )}
                    </div>
                </div>

                {/* Filters and Toggles Row */}
                {searchType === 'posts' && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-2">
                        {/* Categories */}
                        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide flex-1">
                            <button
                                onClick={() => handleCategoryChange("Todos")}
                                className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors whitespace-nowrap border ${selectedCategory === "Todos"
                                    ? "bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 border-zinc-900 dark:border-white"
                                    : "bg-transparent text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:border-zinc-400"
                                    }`}
                            >
                                Todos
                            </button>
                            {categories.map((cat) => (
                                <button
                                    key={cat.id}
                                    onClick={() => handleCategoryChange(cat.name)}
                                    className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors whitespace-nowrap border ${selectedCategory === cat.name
                                        ? "bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 border-zinc-900 dark:border-white"
                                        : "bg-transparent text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:border-zinc-400"
                                        }`}
                                >
                                    {cat.name}
                                </button>
                            ))}
                        </div>

                        {/* Sort Toggles */}
                        <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-1 rounded-full whitespace-nowrap self-start sm:self-auto shrink-0">
                            <button
                                onClick={() => setSortMode('hot')}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${sortMode === 'hot' ? 'bg-white dark:bg-zinc-800 text-orange-500 shadow-sm' : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'}`}
                            >
                                <Flame size={14} /> Hot
                            </button>
                            <button
                                onClick={() => setSortMode('new')}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${sortMode === 'new' ? 'bg-white dark:bg-zinc-800 text-blue-500 shadow-sm' : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'}`}
                            >
                                <Clock size={14} /> Nuevos
                            </button>
                            {currentUser && (
                                <button
                                    onClick={() => setSortMode('following')}
                                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${sortMode === 'following' ? 'bg-white dark:bg-zinc-800 text-emerald-500 shadow-sm' : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'}`}
                                >
                                    <Users size={14} /> Siguiendo
                                </button>
                            )}
                        </div>
                    </div>
                )}
            </section>

            {/* Posts List */}
            <section className={`grid gap-8 ${viewMode === 'grid'
                ? "grid-cols-1 md:grid-cols-2 xl:grid-cols-3"
                : "grid-cols-1"
                }`}>
                {loading ? (
                    // Skeletons
                    [1, 2, 3, 4, 5, 6].map((i) => (
                        <div key={i} className="h-64 w-full animate-pulse bg-zinc-100 dark:bg-zinc-900 rounded-xl" />
                    ))
                ) : searchType === 'users' ? (
                    users.length > 0 ? (
                        users.map(u => (
                            <Link key={u.id} href={`/profile/${u.username}`} className="flex items-center gap-4 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-black hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-colors shadow-sm">
                                <div className="h-16 w-16 rounded-full overflow-hidden bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center text-xl font-bold border border-zinc-300 dark:border-zinc-700">
                                    {u.avatar_url ? <img src={u.avatar_url} className="h-full w-full object-cover" /> : u.username[0].toUpperCase()}
                                </div>
                                <div className="flex flex-col">
                                    <span className="font-bold text-lg">{u.username}</span>
                                    <span className="text-zinc-500 text-sm">Miembro desde {new Date(u.created_at).toLocaleDateString()}</span>
                                </div>
                            </Link>
                        ))
                    ) : (
                        <div className="col-span-1 md:col-span-2 xl:col-span-3 py-20 flex flex-col items-center justify-center text-center gap-4 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-3xl">
                            <Users size={32} className="text-zinc-300 dark:text-zinc-700" />
                            <div>
                                <p className="font-bold text-lg text-zinc-900 dark:text-white">Agrega un parámetro de búsqueda</p>
                                <p className="text-zinc-500 text-sm mt-1">Escribe arriba para encontrar usuarios en la plataforma.</p>
                            </div>
                        </div>
                    )
                ) : posts.length > 0 ? (
                    posts.map((post) => (
                        <PostCard key={post.id} post={post} />
                    ))
                ) : (
                    <div className="col-span-1 md:col-span-2 xl:col-span-3 py-20 flex flex-col items-center justify-center text-center gap-4 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-3xl">
                        <p className="text-zinc-500">No se encontraron publicaciones que coincidan con tu búsqueda.</p>
                    </div>
                )}
            </section>

            {/* Pagination */}
            {hasMore && posts.length > 0 && (
                <div className="flex justify-center pb-20">
                    <button
                        onClick={handleLoadMore}
                        disabled={loadingMore}
                        className="px-8 py-3 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-2xl font-black text-xs uppercase tracking-widest hover:opacity-90 transition-opacity disabled:opacity-50"
                    >
                        {loadingMore ? "Cargando..." : "Cargar más publicaciones"}
                    </button>
                </div>
            )}
        </div>
    );
}
