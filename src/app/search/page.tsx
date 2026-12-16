"use client";

import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase/client";
import Link from "next/link";
import Image from "next/image";
import { Search, User as UserIcon, ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

export default function SearchPage() {
    const router = useRouter();
    const [searchQuery, setSearchQuery] = useState("");
    const [userResults, setUserResults] = useState<any[]>([]);
    const [postResults, setPostResults] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (inputRef.current) {
            inputRef.current.focus();
        }
    }, []);

    useEffect(() => {
        if (!searchQuery.trim()) {
            setUserResults([]);
            setPostResults([]);
            return;
        }

        setIsLoading(true);
        const fetchResults = async () => {
            const { data: users } = await supabase
                .from('profiles')
                .select('username, avatar_url')
                .ilike('username', `%${searchQuery}%`)
                .limit(5);
            setUserResults(users || []);

            const { data: posts } = await supabase
                .from('posts')
                .select('id, title, slug')
                .ilike('title', `%${searchQuery}%`)
                .limit(10);
            setPostResults(posts || []);
            setIsLoading(false);
        };

        const debounce = setTimeout(fetchResults, 300);
        return () => clearTimeout(debounce);
    }, [searchQuery]);

    return (
        <div className="fixed inset-0 z-[100] bg-zinc-50/95 sm:bg-white dark:bg-zinc-950/95 backdrop-blur-3xl animate-in fade-in zoom-in-95 duration-200 overflow-y-auto w-full h-[100dvh]">
            <div className="sticky top-0 z-10 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-xl border-b border-zinc-200/50 dark:border-zinc-800/50 pt-[env(safe-area-inset-top)]">
                <div className="flex items-center gap-2 p-3 sm:p-4 max-w-2xl mx-auto">
                    <button
                        onClick={() => router.back()}
                        className="h-10 w-10 flex items-center justify-center rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors shrink-0 text-zinc-600 dark:text-zinc-400 active:scale-95"
                    >
                        <ArrowLeft size={22} />
                    </button>
                    <div className="relative flex-1 group">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-orange-500 transition-colors" size={18} />
                        <input
                            ref={inputRef}
                            type="text"
                            placeholder="Buscar usuarios, publicaciones..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full h-12 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl pl-11 pr-10 text-sm focus:outline-none focus:ring-4 focus:ring-orange-500/10 focus:border-orange-500/30 transition-all text-zinc-900 dark:text-white placeholder:text-zinc-500 shadow-sm"
                        />
                        {searchQuery && (
                            <button
                                onClick={() => {
                                    setSearchQuery('');
                                    inputRef.current?.focus();
                                }}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 text-xs font-bold bg-zinc-100 dark:bg-zinc-800 h-6 w-6 rounded-full flex items-center justify-center transition-colors hover:scale-105 active:scale-95"
                            >
                                ✕
                            </button>
                        )}
                    </div>
                </div>
            </div>

            <div className="p-4 max-w-2xl mx-auto pb-32">
                {!searchQuery.trim() && (
                    <div className="text-center mt-[15vh] opacity-60 flex flex-col items-center justify-center gap-5 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <div className="h-24 w-24 rounded-[2rem] bg-zinc-100 dark:bg-zinc-900/50 flex items-center justify-center relative shadow-inner">
                            <Search size={36} className="text-zinc-400 dark:text-zinc-500" />
                            <div className="absolute inset-0 rounded-[2rem] border border-zinc-200/50 dark:border-zinc-800/50 scale-[1.2] opacity-50" />
                            <div className="absolute inset-0 rounded-[2rem] border border-zinc-200/30 dark:border-zinc-800/30 scale-[1.4] opacity-30" />
                        </div>
                        <div className="flex flex-col gap-1">
                            <h2 className="font-extrabold text-lg text-zinc-800 dark:text-zinc-200">Explorar OPA</h2>
                            <p className="text-sm text-zinc-500">Busca a otros miembros o explora discusiones y notas.</p>
                        </div>
                    </div>
                )}

                {isLoading && searchQuery.trim() && (
                    <div className="text-center py-16 opacity-80 flex flex-col items-center justify-center gap-4 animate-pulse">
                        <div className="w-10 h-10 border-[3px] border-orange-500 border-t-transparent rounded-full animate-spin"></div>
                        <p className="text-[10px] font-black tracking-widest uppercase text-zinc-400">Buscando...</p>
                    </div>
                )}

                {!isLoading && userResults.length > 0 && (
                    <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                        <h3 className="text-[10px] font-black tracking-widest uppercase text-zinc-400 mb-3 px-1 flex items-center gap-2">
                            Usuarios ({userResults.length})
                        </h3>
                        <div className="flex flex-col gap-2">
                            {userResults.map((s, i) => (
                                <Link
                                    key={s.username}
                                    href={`/profile/${s.username}`}
                                    className="flex items-center gap-4 p-3 rounded-2xl bg-white dark:bg-zinc-900/40 hover:bg-zinc-50 dark:hover:bg-zinc-800/80 transition-all border border-zinc-100 dark:border-zinc-800/40 shadow-sm active:scale-[0.98] group"
                                    style={{ animationDelay: `${i * 30}ms` }}
                                >
                                    <div className="h-12 w-12 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden flex-shrink-0 flex items-center justify-center text-sm font-bold relative text-zinc-500 group-hover:ring-2 ring-orange-500/50 transition-all">
                                        {s.avatar_url ? (
                                            <Image src={s.avatar_url} alt={s.username} fill sizes="48px" className="object-cover" />
                                        ) : (
                                            <UserIcon size={20} className="text-zinc-400" />
                                        )}
                                    </div>
                                    <div className="flex flex-col flex-1">
                                        <span className="font-bold text-base text-zinc-900 dark:text-zinc-100 group-hover:text-orange-500 transition-colors">{s.username}</span>
                                        <span className="text-xs text-zinc-400">@{s.username.toLowerCase()}</span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                )}

                {!isLoading && postResults.length > 0 && (
                    <div className="mt-6 animate-in fade-in slide-in-from-bottom-2 duration-300 delay-100">
                        <h3 className="text-[10px] font-black tracking-widest uppercase text-zinc-400 mb-3 px-1 flex items-center gap-2">
                            Publicaciones ({postResults.length})
                        </h3>
                        <div className="flex flex-col gap-2">
                            {postResults.map((s, i) => (
                                <Link
                                    key={s.id}
                                    href={`/post/${s.slug || s.id}`}
                                    className="flex items-start gap-4 p-4 rounded-2xl bg-white dark:bg-zinc-900/40 hover:bg-zinc-50 dark:hover:bg-zinc-800/80 transition-all border border-zinc-100 dark:border-zinc-800/40 shadow-sm active:scale-[0.98] group"
                                    style={{ animationDelay: `${i * 30}ms` }}
                                >
                                    <div className="w-10 h-10 mt-0.5 rounded-xl bg-orange-50 dark:bg-orange-500/10 flex items-center justify-center shrink-0 group-hover:bg-orange-500 group-hover:text-white transition-colors">
                                        <Search size={16} className="text-orange-500 group-hover:text-white transition-colors" />
                                    </div>
                                    <div className="flex flex-col gap-1.5 w-full min-w-0">
                                        <span className="font-bold text-[15px] leading-snug text-zinc-900 dark:text-zinc-100 line-clamp-2">{s.title}</span>
                                        <span className="text-xs font-semibold text-orange-500 flex items-center gap-1 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all">Abrir publicación →</span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                )}

                {!isLoading && searchQuery.trim() && userResults.length === 0 && postResults.length === 0 && (
                    <div className="text-center mt-[10vh] flex flex-col items-center justify-center gap-4 animate-in fade-in zoom-in duration-300">
                        <div className="w-20 h-20 bg-red-50 dark:bg-red-500/10 rounded-3xl rotate-12 flex items-center justify-center text-red-500 mb-2 shadow-inner">
                            <Search size={32} />
                        </div>
                        <div className="flex flex-col gap-1">
                            <h4 className="font-black text-xl tracking-tight text-zinc-900 dark:text-white">Sin resultados</h4>
                            <p className="text-sm text-zinc-500 font-medium max-w-[280px]">No encontramos coincidencias para "{searchQuery}". Intenta con otras palabras clave.</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
