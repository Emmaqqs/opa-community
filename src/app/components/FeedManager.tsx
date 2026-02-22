"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import PostCard from "./PostCard";
import { Post, Category } from "@/lib/types";
import { LayoutList, Grid2X2, Flame, Clock, Users, MessageCircle, HelpCircle, FileText, Link as LinkIcon, Component } from "lucide-react";
import { authService } from "@/lib/auth";
import { supabase } from "@/lib/supabase/client";
import Link from "next/link";
import useDebounce from "@/lib/utils/useDebounce";
import { useInView } from "react-intersection-observer";

// Premium Skeleton for Posts
const PostSkeleton = () => (
    <div className="flex flex-col h-full bg-white/40 dark:bg-zinc-900/20 backdrop-blur-sm rounded-3xl border border-zinc-200/30 dark:border-zinc-800/30 p-6 gap-6 animate-pulse">
        <div className="flex gap-4">
            <div className="flex flex-col items-center gap-2 pt-1">
                <div className="w-8 h-8 bg-zinc-200 dark:bg-zinc-800 rounded-lg" />
                <div className="w-4 h-4 bg-zinc-200 dark:bg-zinc-800 rounded" />
                <div className="w-8 h-8 bg-zinc-200 dark:bg-zinc-800 rounded-lg" />
            </div>
            <div className="flex flex-col flex-1 gap-4">
                <div className="flex gap-2">
                    <div className="w-16 h-5 bg-zinc-200 dark:bg-zinc-800 rounded-md" />
                    <div className="w-20 h-5 bg-zinc-200 dark:bg-zinc-800 rounded-md" />
                </div>
                <div className="w-3/4 h-6 bg-zinc-200 dark:bg-zinc-800 rounded-lg" />
                <div className="flex flex-col gap-2 mt-2">
                    <div className="w-full h-3 bg-zinc-200 dark:bg-zinc-800 rounded-full" />
                    <div className="w-full h-3 bg-zinc-200 dark:bg-zinc-800 rounded-full" />
                    <div className="w-2/3 h-3 bg-zinc-200 dark:bg-zinc-800 rounded-full" />
                </div>
                <div className="mt-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-zinc-200 dark:bg-zinc-800" />
                        <div className="w-24 h-4 bg-zinc-200 dark:bg-zinc-800 rounded-md" />
                    </div>
                </div>
            </div>
        </div>
    </div>
);

interface FeedManagerProps {
    initialPosts: Post[];
    categories: Category[];
    categoryParam?: string;
    typeParam?: string;
}

export default function FeedManager({ initialPosts, categories, categoryParam, typeParam }: FeedManagerProps) {
    const router = useRouter();

    const [posts, setPosts] = useState<Post[]>(initialPosts);
    const [users, setUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [search, setSearch] = useState("");
    const debouncedSearch = useDebounce(search, 500);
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
    const [selectedType, setSelectedType] = useState<string>(typeParam || "Todos");
    const [currentUser, setCurrentUser] = useState<any>(null);

    // Track if this is the first render to avoid redundant fetching
    const [isFirstRender, setIsFirstRender] = useState(true);

    const { ref, inView } = useInView({
        threshold: 0,
        rootMargin: "200px", // Trigger slightly before it comes into view
    });

    useEffect(() => {
        authService.getUser().then(setCurrentUser);
    }, []);

    // Infinite Scroll trigger
    useEffect(() => {
        if (inView && hasMore && !loading && !loadingMore) {
            handleLoadMore();
        }
    }, [inView, hasMore, loading, loadingMore]);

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

    // Update type when URL param changes externally
    useEffect(() => {
        if (typeParam && typeParam !== selectedType) {
            setSelectedType(typeParam);
        } else if (!typeParam && selectedType !== "Todos") {
            setSelectedType("Todos");
        }
    }, [typeParam]);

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
                if (selectedType !== "Todos") params.append("type", selectedType);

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

                const res = await fetch(`/api/posts?${params.toString()}`);
                if (res.ok) {
                    const data = await res.json();
                    setPosts(data);
                    setHasMore(data.length === 10);
                }
            } catch (error) {
                console.error("Error fetching data:", error);
            } finally {
                setLoading(false);
            }
        }
        fetchData();
    }, [debouncedSearch, selectedCategory, sortMode, currentUser, selectedType]);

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
            if (selectedType !== "Todos") params.append("type", selectedType);

            if (sortMode === 'following' && currentUser) {
                params.append("follower", currentUser.id);
                params.append("sort", "new");
            } else {
                params.append("sort", sortMode === 'following' ? 'hot' : sortMode);
            }

            const res = await fetch(`/api/posts?${params.toString()}`);
            if (res.ok) {
                const data = await res.json();
                if (data.length > 0) {
                    setPosts(prev => {
                        // Evitar posts duplicados debido a la paginación por offset y nuevos posts
                        const newPosts = data.filter((newPost: Post) => !prev.some(p => p.id === newPost.id));
                        return [...prev, ...newPosts];
                    });
                    setPage(nextPage);
                    setHasMore(data.length === 10);
                } else {
                    setHasMore(false);
                }
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoadingMore(false);
        }
    };

    const handleCategoryChange = (catName: string) => {
        const params = new URLSearchParams(window.location.search);
        if (catName === "Todos") {
            params.delete('category');
        } else {
            params.set('category', catName.toLowerCase());
        }
        router.push(`/?${params.toString()}`);
    };

    const handleTypeChange = (typeKey: string) => {
        const params = new URLSearchParams(window.location.search);
        if (typeKey === "Todos") {
            params.delete('type');
        } else {
            params.set('type', typeKey);
        }
        router.push(`/?${params.toString()}`);
    };

    return (
        <div className="flex flex-col gap-10 animate-in fade-in duration-700">
            {/* Header / Search */}
            <section className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-4">
                    <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl text-balance bg-clip-text text-transparent bg-gradient-to-r from-zinc-900 via-zinc-700 to-zinc-800 dark:from-white dark:via-zinc-300 dark:to-zinc-500 py-1">
                        Feed de Publicaciones
                    </h1>
                    <div className="flex items-center bg-white/60 dark:bg-zinc-900/60 backdrop-blur-md p-1.5 rounded-2xl border border-zinc-200/50 dark:border-zinc-800/50 shadow-sm">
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
                    <div className="relative">
                        <input
                            type="text"
                            placeholder="Buscar publicaciones..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full h-12 px-5 rounded-2xl bg-white/60 dark:bg-zinc-900/60 backdrop-blur-sm border border-zinc-200/80 dark:border-zinc-800/80 focus:outline-none focus:ring-2 focus:ring-orange-500/50 focus:border-orange-500/50 transition-all duration-300 text-sm shadow-sm hover:shadow-md dark:shadow-none placeholder:text-zinc-400"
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
                <div className="flex flex-col gap-4 mt-2">
                    {/* Type Row */}
                    <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                        {[
                            { id: 'Todos', label: 'Todo', icon: <Component size={14} /> },
                            { id: 'discussion', label: 'Discusiones', icon: <MessageCircle size={14} className="text-rose-500" /> },
                            { id: 'question', label: 'Preguntas', icon: <HelpCircle size={14} className="text-yellow-500" /> },
                            { id: 'note', label: 'Notas', icon: <FileText size={14} className="text-violet-500" /> },
                            { id: 'resource', label: 'Recursos', icon: <LinkIcon size={14} className="text-emerald-500" /> }
                        ].map((t) => (
                            <button
                                key={t.id}
                                onClick={() => handleTypeChange(t.id)}
                                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all duration-300 whitespace-nowrap border ${selectedType === t.id
                                    ? "bg-gradient-to-r from-zinc-900 to-zinc-800 border-transparent text-white dark:from-white dark:to-zinc-200 dark:text-zinc-900 shadow-md scale-[1.02]"
                                    : "bg-white/50 border-zinc-200/80 text-zinc-600 hover:bg-white hover:border-zinc-300 hover:shadow-sm dark:bg-zinc-900/50 dark:border-zinc-800/80 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 backdrop-blur-sm"
                                    }`}
                            >
                                {t.icon}
                                {t.label}
                            </button>
                        ))}
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-zinc-100 dark:border-zinc-800 pt-4">
                        {/* Categories */}
                        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide flex-1">
                            <button
                                onClick={() => handleCategoryChange("Todos")}
                                className={`px-5 py-2 rounded-full text-sm font-bold transition-all duration-300 whitespace-nowrap border ${selectedCategory === "Todos"
                                    ? "bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 border-transparent shadow-md scale-[1.02]"
                                    : "bg-transparent text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 hover:bg-zinc-50 dark:hover:bg-zinc-900/50"
                                    }`}
                            >
                                Todos
                            </button>
                            {categories.map((cat) => (
                                <button
                                    key={cat.id}
                                    onClick={() => handleCategoryChange(cat.name)}
                                    className={`px-5 py-2 rounded-full text-sm font-bold transition-all duration-300 whitespace-nowrap border ${selectedCategory === cat.name
                                        ? "bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 border-transparent shadow-md scale-[1.02]"
                                        : "bg-transparent text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 hover:bg-zinc-50 dark:hover:bg-zinc-900/50"
                                        }`}
                                >
                                    {cat.name}
                                </button>
                            ))}
                        </div>

                        {/* Sort Toggles */}
                        <div className="flex items-center gap-1 bg-white/60 dark:bg-zinc-900/60 backdrop-blur-md border border-zinc-200/50 dark:border-zinc-800/50 p-1.5 rounded-full whitespace-nowrap self-start sm:self-auto shrink-0 shadow-sm">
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
                </div>
            </section>

            {/* Posts List */}
            <section className={`grid gap-8 ${viewMode === 'grid'
                ? "grid-cols-1 md:grid-cols-2 xl:grid-cols-3"
                : "grid-cols-1"
                }`}>
                {loading ? (
                    // Skeletons
                    [1, 2, 3, 4, 5, 6].map((i) => (
                        <PostSkeleton key={`initial-skeleton-${i}`} />
                    ))
                ) : posts.length > 0 ? (
                    <>
                        {posts.map((post) => (
                            <PostCard key={post.id} post={post} />
                        ))}
                        {loadingMore && (
                            [1, 2, 3].map((i) => (
                                <PostSkeleton key={`more-skeleton-${i}`} />
                            ))
                        )}
                        {/* Invisible trigger for Infinite Scroll */}
                        <div ref={ref} className="h-10 w-full" />
                    </>
                ) : (
                    <div className="col-span-1 md:col-span-2 xl:col-span-3 py-20 flex flex-col items-center justify-center text-center gap-4 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-3xl">
                        <p className="text-zinc-500">No se encontraron publicaciones que coincidan con tu búsqueda.</p>
                    </div>
                )}
            </section>
        </div>
    );
}
