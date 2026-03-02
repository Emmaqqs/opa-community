"use client";

import { useEffect, useState } from "react";
import { Music, Plus, ExternalLink, X, Check } from "lucide-react";
import { authService } from "@/lib/auth";

export default function DailyJamBanner() {
    const [jam, setJam] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [currentUser, setCurrentUser] = useState<any>(null);

    // Form states
    const [url, setUrl] = useState("");
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        authService.getUser().then(setCurrentUser);
        fetchJam();
    }, []);

    const fetchJam = async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/announcements");
            const data = await res.json();
            if (data && !data.error) {
                setJam(data);
            } else {
                setJam(null);
            }
        } catch (error) {
            console.error("Error fetching jam:", error);
            setJam(null);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!url || !currentUser) return;

        setSubmitting(true);
        try {
            // Un tip: si es de Spotify, podemos extraer el ID o normalizarlo. 
            // Por ahora lo guardamos tal cual.
            const res = await fetch("/api/announcements", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    url,
                    title: "🎵 Jam de Spotify del Día",
                    user_id: currentUser.id
                })
            });
            const newJam = await res.json();
            if (!newJam.error) {
                setJam(newJam);
                setIsEditing(false);
                setUrl("");
                fetchJam(); // Re-fetch to get profile data
            }
        } catch (error) {
            console.error("Error creating jam:", error);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="w-full h-16 bg-white/40 dark:bg-zinc-900/20 backdrop-blur-sm rounded-3xl border border-zinc-200/30 dark:border-zinc-800/30 animate-pulse mb-8" />
        );
    }

    if (isEditing) {
        return (
            <div className="w-full bg-white dark:bg-zinc-900 rounded-3xl border border-emerald-500/30 shadow-sm p-4 mb-8">
                <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row items-center gap-4">
                    <div className="flex items-center gap-3 w-full">
                        <div className="p-2 bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-xl shrink-0">
                            <Music size={20} />
                        </div>
                        <input
                            type="url"
                            placeholder="Pega el enlace de la Jam de Spotify aquí..."
                            required
                            value={url}
                            onChange={(e) => setUrl(e.target.value)}
                            className="flex-1 bg-transparent border-none outline-none text-sm dark:text-white placeholder:text-zinc-400 focus:ring-0"
                            autoFocus
                        />
                    </div>
                    <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto mt-3 sm:mt-0 justify-end">
                        <button
                            type="button"
                            onClick={() => setIsEditing(false)}
                            className="p-2 text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors"
                        >
                            <X size={20} />
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl text-sm transition-colors disabled:opacity-50"
                        >
                            <Check size={16} /> {submitting ? "Guardando..." : "Fijar Jam"}
                        </button>
                    </div>
                </form>
            </div>
        );
    }

    return (
        <div className="group w-full relative flex items-center justify-between bg-gradient-to-r from-emerald-500/10 via-emerald-400/5 to-transparent dark:from-emerald-900/40 dark:via-emerald-900/10 border border-emerald-500/20 dark:border-emerald-500/20 rounded-3xl p-4 sm:px-6 mb-8 transition-all hover:border-emerald-500/40 overflow-hidden">

            {/* Background decoration */}
            <div className="absolute -right-10 top-1/2 -translate-y-1/2 w-40 h-40 bg-emerald-500/10 dark:bg-emerald-500/5 blur-3xl rounded-full pointer-events-none" />

            <div className="flex items-center gap-4 relative z-10 w-full">
                <div className="p-3 bg-white dark:bg-zinc-900 shadow-sm border border-emerald-100 dark:border-emerald-800 rounded-2xl text-emerald-600 dark:text-emerald-400">
                    <Music size={24} className="animate-pulse" />
                </div>

                <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-bold text-emerald-900 dark:text-emerald-100 truncate">
                        {jam ? jam.title : "No hay Jam activa hoy"}
                    </h3>
                    <div className="text-xs text-emerald-700/70 dark:text-emerald-400/70 flex items-center gap-1.5 mt-0.5">
                        {jam ? (
                            <>
                                <span>Por</span>
                                {jam.profiles?.avatar_url ? (
                                    <img src={jam.profiles.avatar_url} alt="avatar" className="w-4 h-4 rounded-full" />
                                ) : (
                                    <div className="w-4 h-4 rounded-full bg-emerald-200 dark:bg-emerald-800" />
                                )}
                                <span className="font-semibold">{jam.profiles?.username || "Alguien"}</span>
                            </>
                        ) : (
                            <span>Añade algo de música para el equipo</span>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-2 relative z-10">
                    {jam ? (
                        <>
                            <a
                                href={jam.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white hover:bg-emerald-600 font-bold text-sm rounded-xl shadow-sm transition-all hover:scale-105 active:scale-95"
                            >
                                <span className="hidden sm:inline">Unirse a la Jam</span>
                                <ExternalLink size={16} />
                            </a>
                            {currentUser && (
                                <button
                                    onClick={() => setIsEditing(true)}
                                    className="p-2 sm:px-3 sm:py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-white/50 dark:bg-emerald-900/30 hover:bg-white dark:hover:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-800 rounded-xl transition-colors whitespace-nowrap"
                                >
                                    <span className="hidden sm:inline">Cambiar</span>
                                    <span className="sm:hidden"><Plus size={16} /></span>
                                </button>
                            )}
                        </>
                    ) : (
                        currentUser && (
                            <button
                                onClick={() => setIsEditing(true)}
                                className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-zinc-800 border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/30 font-bold text-sm rounded-xl shadow-sm transition-all"
                            >
                                <Plus size={16} />
                                <span className="hidden sm:inline">Fijar Enlace</span>
                            </button>
                        )
                    )}
                </div>
            </div>
        </div>
    );
}
