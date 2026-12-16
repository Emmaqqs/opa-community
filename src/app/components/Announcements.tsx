"use client";

import { useEffect, useState } from "react";
import { Music, Plus, ExternalLink, X, Check, Megaphone, Calendar, AlertTriangle, Pencil, Trash2 } from "lucide-react";
import { authService } from "@/lib/auth";
import { supabase } from "@/lib/supabase/client";

export default function Announcements() {
    const [announcements, setAnnouncements] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentUser, setCurrentUser] = useState<any>(null);

    // General Announcements Form States
    const [isEditingNotice, setIsEditingNotice] = useState(false);
    const [formType, setFormType] = useState("info");
    const [formTitle, setFormTitle] = useState("");
    const [formContent, setFormContent] = useState("");
    const [formUrl, setFormUrl] = useState("");
    const [formExpiresAt, setFormExpiresAt] = useState("");
    const [noticeNotify, setNoticeNotify] = useState(false);

    // Jam Form States
    const [isEditingJam, setIsEditingJam] = useState(false);
    const [jamUrl, setJamUrl] = useState("");
    const [jamNotify, setJamNotify] = useState(false);

    // Editing state
    const [editingId, setEditingId] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        authService.getUser().then(setCurrentUser);
        fetchAnnouncements();

        // AUTO-DETECT JAM URL FROM PARAM
        const params = new URLSearchParams(window.location.search);
        const jamUrlParam = params.get("jamUrl");
        if (jamUrlParam) {
            setJamUrl(decodeURIComponent(jamUrlParam));
            setIsEditingJam(true);
            // Clean URL and scroll
            window.history.replaceState({}, "", window.location.pathname);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }, []);

    const fetchAnnouncements = async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/announcements");
            const data = await res.json();
            if (Array.isArray(data)) {
                setAnnouncements(data);
            }
        } catch (error) {
            console.error("Error fetching announcements:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateJam = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!jamUrl || !currentUser) return;

        setSubmitting(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            const res = await fetch("/api/announcements", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...(session?.access_token ? { "Authorization": `Bearer ${session.access_token}` } : {})
                },
                body: JSON.stringify({
                    url: jamUrl,
                    title: "🎵 Jam de Spotify del Día",
                    type: "jam",
                    user_id: currentUser.id,
                    notify_all: jamNotify
                })
            });
            const newJam = await res.json();
            if (!newJam.error) {
                // Remove previous jam locally
                const filtered = announcements.filter(a => a.type !== 'jam');
                // Ad new jam
                setAnnouncements([newJam, ...filtered]);
                setIsEditingJam(false);
                setJamUrl("");
                setJamNotify(false);
            }
        } catch (error) {
            console.error("Error creating Jam:", error);
        } finally {
            setSubmitting(false);
        }
    };

    const handleCreateNotice = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formTitle || !currentUser) return;

        setSubmitting(true);
        try {
            const payload: any = {
                title: formTitle,
                content: formContent,
                url: formUrl,
                type: formType,
                user_id: currentUser.id,
                notify_all: noticeNotify
            };

            if (formExpiresAt) {
                payload.expires_at = new Date(formExpiresAt).toISOString();
            }

            const { data: { session } } = await supabase.auth.getSession();
            const token = session?.access_token;

            if (editingId) {
                // UPDATE logic
                const res = await fetch(`/api/announcements/${editingId}`, {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        ...(token ? { "Authorization": `Bearer ${token}` } : {})
                    },
                    body: JSON.stringify({
                        id: editingId,
                        ...payload
                    })
                });
                const updatedNotice = await res.json();
                if (!updatedNotice.error) {
                    setAnnouncements(prev => prev.map(a => a.id === editingId ? updatedNotice : a));
                    resetForm();
                }
            } else {
                // CREATE logic
                const res = await fetch("/api/announcements", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        ...(token ? { "Authorization": `Bearer ${token}` } : {})
                    },
                    body: JSON.stringify(payload)
                });
                const newNotice = await res.json();
                if (!newNotice.error) {
                    setAnnouncements([newNotice, ...announcements]);
                    resetForm();
                }
            }
        } catch (error) {
            console.error("Error saving announcement:", error);
        } finally {
            setSubmitting(false);
        }
    };

    const resetForm = () => {
        setIsEditingNotice(false);
        setEditingId(null);
        setFormTitle("");
        setFormContent("");
        setFormUrl("");
        setFormExpiresAt("");
        setFormType("info");
        setNoticeNotify(false);
    };

    const handleDelete = async (id: string) => {
        if (!confirm("¿Estás seguro de que quieres eliminar este anuncio?")) return;

        try {
            const { data: { session } } = await supabase.auth.getSession();
            const token = session?.access_token;
            const res = await fetch(`/api/announcements/${id}?id=${id}`, {
                method: "DELETE",
                headers: {
                    ...(token ? { "Authorization": `Bearer ${token}` } : {})
                }
            });

            if (res.ok) {
                setAnnouncements(prev => prev.filter(a => a.id !== id));
            }
        } catch (error) {
            console.error("Error deleting announcement:", error);
        }
    };

    const startEdit = (ann: any) => {
        setEditingId(ann.id);
        setFormTitle(ann.title);
        setFormContent(ann.content || "");
        setFormUrl(ann.url || "");
        setFormType(ann.type);
        setFormExpiresAt(ann.expires_at ? new Date(ann.expires_at).toISOString().slice(0, 16) : "");
        setIsEditingNotice(true);
    };

    const getTypeConfig = (type: string) => {
        switch (type) {
            case 'event':
                return {
                    icon: <Calendar size={24} />,
                    bg: 'bg-gradient-to-r from-blue-500/10 via-blue-400/5 to-transparent dark:from-blue-900/40 dark:via-blue-900/10',
                    border: 'border-blue-500/20 dark:border-blue-500/20',
                    text: 'text-blue-900 dark:text-blue-100',
                    iconBg: 'bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-800',
                    btn: 'bg-blue-500 hover:bg-blue-600 text-white'
                };
            case 'warning':
                return {
                    icon: <AlertTriangle size={24} />,
                    bg: 'bg-gradient-to-r from-orange-500/10 via-orange-400/5 to-transparent dark:from-orange-900/40 dark:via-orange-900/10',
                    border: 'border-orange-500/20 dark:border-orange-500/20',
                    text: 'text-orange-900 dark:text-orange-100',
                    iconBg: 'bg-white dark:bg-zinc-900 text-orange-600 dark:text-orange-400 border border-orange-100 dark:border-orange-800',
                    btn: 'bg-orange-500 hover:bg-orange-600 text-white'
                };
            default: // info
                return {
                    icon: <Megaphone size={24} />,
                    bg: 'bg-gradient-to-r from-zinc-200/50 via-zinc-200/20 to-transparent dark:from-zinc-800/50 dark:via-zinc-800/20',
                    border: 'border-zinc-300 dark:border-zinc-700',
                    text: 'text-zinc-900 dark:text-zinc-100',
                    iconBg: 'bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700',
                    btn: 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200'
                };
        }
    };

    if (loading) {
        return (
            <div className="w-full flex flex-col gap-4 mb-4">
                <div className="w-full h-20 bg-white/40 dark:bg-zinc-900/20 backdrop-blur-sm rounded-3xl border border-zinc-200/30 dark:border-zinc-800/30 animate-pulse" />
            </div>
        );
    }

    // Splitting Logic
    const activeJam = announcements.find(a => a.type === 'jam');
    const notices = announcements.filter(a => a.type !== 'jam');

    return (
        <div className="w-full flex flex-col gap-4 mb-8">

            {/* =============== SECCIÓN: SPOTIFY JAM =============== */}
            <div className="mb-2">
                {!activeJam && !isEditingJam && currentUser && (
                    <button
                        onClick={() => setIsEditingJam(true)}
                        className="w-full flex items-center justify-center gap-2 py-4 border-2 border-dashed border-emerald-200 dark:border-emerald-900/50 text-emerald-600 dark:text-emerald-500 rounded-3xl hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors font-bold text-sm"
                    >
                        <Plus size={18} /> Iniciar Jam de Spotify del Día
                    </button>
                )}

                {isEditingJam && (
                    <div className="w-full bg-white dark:bg-zinc-900 rounded-3xl border border-emerald-500/30 shadow-sm p-4 animate-in fade-in zoom-in-95 duration-200">
                        <form onSubmit={handleCreateJam} className="flex flex-col sm:flex-row items-center gap-4">
                            <div className="flex items-center gap-3 w-full">
                                <div className="p-2 bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-xl shrink-0">
                                    <Music size={20} />
                                </div>
                                <input
                                    type="url"
                                    placeholder="Pega el enlace de la Jam aquí..."
                                    required
                                    value={jamUrl}
                                    onChange={(e) => setJamUrl(e.target.value)}
                                    className="flex-1 bg-transparent border-none outline-none text-sm dark:text-white placeholder:text-zinc-400 focus:ring-0"
                                    autoFocus
                                />
                            </div>
                            <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto mt-3 sm:mt-0 justify-end">
                                <button
                                    type="button"
                                    onClick={() => setIsEditingJam(false)}
                                    className="p-2 text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors"
                                >
                                    <X size={20} />
                                </button>
                                <label className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-zinc-500 cursor-pointer mr-2">
                                    <input
                                        type="checkbox"
                                        checked={jamNotify}
                                        onChange={e => setJamNotify(e.target.checked)}
                                        className="rounded border-zinc-300 text-emerald-500 focus:ring-emerald-500"
                                    />
                                    Notificar al equipo
                                </label>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-xl text-sm transition-colors disabled:opacity-50"
                                >
                                    <Check size={16} /> {submitting ? "Publicando..." : "Fijar Jam"}
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {activeJam && !isEditingJam && (
                    <div className="group w-full relative flex items-center justify-between bg-gradient-to-r from-emerald-500/10 via-emerald-400/5 to-transparent dark:from-emerald-900/40 dark:via-emerald-900/10 border border-emerald-500/20 dark:border-emerald-500/20 rounded-3xl p-4 sm:px-6 transition-all hover:border-emerald-500/40 overflow-hidden">

                        {/* Background decoration */}
                        <div className="absolute -right-10 top-1/2 -translate-y-1/2 w-40 h-40 bg-emerald-500/10 dark:bg-emerald-500/5 blur-3xl rounded-full pointer-events-none" />

                        <div className="flex items-center gap-4 relative z-10 w-full">
                            <div className="p-3 bg-white dark:bg-zinc-900 shadow-sm border border-emerald-100 dark:border-emerald-800 rounded-2xl text-emerald-600 dark:text-emerald-400 shrink-0">
                                <Music size={24} className="animate-pulse" />
                            </div>

                            <div className="flex-1 min-w-0">
                                <h3 className="text-sm font-bold text-emerald-900 dark:text-emerald-100 truncate">
                                    {activeJam.title}
                                </h3>
                                <div className="text-xs text-emerald-700/70 dark:text-emerald-400/70 flex items-center gap-1.5 mt-0.5">
                                    <span>Por</span>
                                    {activeJam.profiles?.avatar_url ? (
                                        <img src={activeJam.profiles.avatar_url} alt="avatar" className="w-4 h-4 rounded-full" />
                                    ) : (
                                        <div className="w-4 h-4 rounded-full bg-emerald-200 dark:bg-emerald-800" />
                                    )}
                                    <span className="font-semibold">{activeJam.profiles?.username || "Alguien"}</span>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 relative z-10 shrink-0">
                                <a
                                    href={activeJam.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white hover:bg-emerald-600 font-bold text-sm rounded-xl shadow-sm transition-all hover:scale-105 active:scale-95"
                                >
                                    <span className="hidden sm:inline">Unirse a la Jam</span>
                                    <ExternalLink size={16} />
                                </a>
                                {currentUser && (
                                    <button
                                        onClick={() => setIsEditingJam(true)}
                                        className="p-2 sm:px-3 sm:py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-white/50 dark:bg-emerald-900/30 hover:bg-white dark:hover:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-800 rounded-xl transition-colors whitespace-nowrap"
                                    >
                                        <span className="hidden sm:inline">Cambiar</span>
                                        <span className="sm:hidden"><Plus size={16} /></span>
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* =============== SECCIÓN: ANUNCIOS GENERALES =============== */}
            {/* Header controls for General Notices */}
            <div className="flex justify-between items-center mt-2 mb-1">
                <h3 className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest pl-2">Tablón Comunitario</h3>
                {currentUser && !isEditingNotice && (
                    <button
                        onClick={() => setIsEditingNotice(true)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 dark:hover:text-white transition-colors"
                    >
                        <Plus size={14} /> Crear Anuncio
                    </button>
                )}
            </div>

            {/* Creation Form para Anuncios Generales */}
            {isEditingNotice && (
                <div className="w-full bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-sm p-5 animate-in fade-in zoom-in-95 duration-200">
                    <form onSubmit={handleCreateNotice} className="flex flex-col gap-4">
                        <div className="flex items-center justify-between">
                            <h4 className="font-bold text-sm">{editingId ? "Editar Anuncio" : "Nuevo Anuncio Comunitario"}</h4>
                            <button type="button" onClick={resetForm} className="text-zinc-400 hover:text-zinc-600"><X size={18} /></button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-semibold text-zinc-500">Tipo</label>
                                <select
                                    value={formType}
                                    onChange={(e) => setFormType(e.target.value)}
                                    className="h-10 px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-500"
                                >
                                    <option value="info">📢 Info General</option>
                                    <option value="event">📅 Evento</option>
                                    <option value="warning">⚠️ Aviso Importante</option>
                                </select>
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-semibold text-zinc-500">Expira (Opcional)</label>
                                <input
                                    type="datetime-local"
                                    value={formExpiresAt}
                                    onChange={(e) => setFormExpiresAt(e.target.value)}
                                    className="h-10 px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-500"
                                />
                            </div>
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-semibold text-zinc-500">Título / Tema</label>
                            <input
                                type="text"
                                required
                                placeholder="Fiesta de la empresa, Cambios en el servidor..."
                                value={formTitle}
                                onChange={(e) => setFormTitle(e.target.value)}
                                className="h-10 px-3 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-500"
                            />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-semibold text-zinc-500">URL o Enlace (Opcional)</label>
                            <input
                                type="url"
                                placeholder="https://..."
                                value={formUrl}
                                onChange={(e) => setFormUrl(e.target.value)}
                                className="h-10 px-3 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-500"
                            />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-semibold text-zinc-500">Detalles adicionales (Opcional)</label>
                            <textarea
                                placeholder="Agrega un pequeño contexto o mensaje..."
                                value={formContent}
                                onChange={(e) => setFormContent(e.target.value)}
                                className="h-20 px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-500 resize-none"
                            />
                        </div>

                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mt-2 gap-4">
                            <label className="flex items-center gap-2 text-xs font-semibold text-zinc-500 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={noticeNotify}
                                    onChange={e => setNoticeNotify(e.target.checked)}
                                    className="rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900"
                                />
                                Notificar por correo a todos los miembros de Opa
                            </label>
                            <button
                                type="submit"
                                disabled={submitting}
                                className="flex items-center gap-2 px-5 py-2.5 bg-zinc-900 dark:bg-white hover:bg-zinc-800 dark:hover:bg-zinc-100 text-white dark:text-zinc-900 font-bold rounded-xl text-sm transition-colors disabled:opacity-50 shadow-sm shrink-0"
                            >
                                <Check size={16} /> {submitting ? "Guardando..." : "Publicar"}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* List General Announcements */}
            <div className="flex flex-col gap-3">
                {notices.map((ann) => {
                    const config = getTypeConfig(ann.type);
                    return (
                        <div
                            key={ann.id}
                            className={`group w-full relative ${config.bg} border ${config.border} rounded-3xl p-5 transition-all hover:bg-opacity-80 overflow-hidden`}
                        >
                            <div className="flex flex-col sm:flex-row gap-4 relative z-10">
                                <div className="flex items-start gap-4 flex-1 min-w-0">
                                    <div className={`p-3 shadow-sm rounded-2xl shrink-0 ${config.iconBg}`}>
                                        {config.icon}
                                    </div>

                                    <div className="flex-1 min-w-0 pt-1">
                                        <h3 className={`text-base sm:text-lg font-bold ${config.text} leading-tight`}>
                                            {ann.title}
                                        </h3>
                                        {ann.content && (
                                            <p className="text-sm mt-1 text-zinc-600 dark:text-zinc-300 line-clamp-3 sm:line-clamp-none">
                                                {ann.content}
                                            </p>
                                        )}
                                        <div className="text-xs text-zinc-500 dark:text-zinc-400 flex flex-wrap items-center gap-2 mt-3">
                                            <div className="flex items-center gap-1.5 bg-zinc-100 dark:bg-zinc-800/50 px-2 py-1 rounded-lg">
                                                {ann.profiles?.avatar_url ? (
                                                    <img src={ann.profiles.avatar_url} alt="avatar" className="w-4 h-4 rounded-full" />
                                                ) : (
                                                    <div className="w-4 h-4 rounded-full bg-zinc-200 dark:bg-zinc-700" />
                                                )}
                                                <span className="font-semibold text-zinc-700 dark:text-zinc-300">{ann.profiles?.username || "Alguien"}</span>
                                            </div>
                                            {ann.expires_at && (
                                                <div suppressHydrationWarning className="flex items-center gap-1 opacity-80 bg-zinc-100 dark:bg-zinc-800/50 px-2 py-1 rounded-lg">
                                                    <Calendar size={12} />
                                                    <span>{new Date(ann.expires_at).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {ann.url && (
                                    <div className="shrink-0 pt-2 sm:pt-0 sm:self-center flex flex-col sm:flex-row gap-2">
                                        {currentUser?.id === ann.user_id && (
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => startEdit(ann)}
                                                    className="p-3 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 rounded-2xl hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-all active:scale-95 border border-zinc-200 dark:border-zinc-700"
                                                    title="Editar"
                                                >
                                                    <Pencil size={18} />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(ann.id)}
                                                    className="p-3 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 rounded-2xl hover:bg-rose-100 dark:hover:bg-rose-900/40 transition-all active:scale-95 border border-rose-100 dark:border-rose-900/30"
                                                    title="Eliminar"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        )}
                                        <a
                                            href={ann.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className={`flex items-center justify-center gap-2 px-6 py-3 ${config.btn} font-bold text-sm rounded-2xl shadow-sm transition-all hover:scale-[1.02] active:scale-95 w-full sm:w-auto`}
                                        >
                                            <span>Ver Enlace</span>
                                            <ExternalLink size={16} />
                                        </a>
                                    </div>
                                )}
                                {!ann.url && currentUser?.id === ann.user_id && (
                                    <div className="shrink-0 pt-4 sm:pt-0 sm:self-center flex gap-3 justify-end">
                                        <button
                                            onClick={() => startEdit(ann)}
                                            className="p-3 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 rounded-2xl hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-all active:scale-95 border border-zinc-200 dark:border-zinc-700"
                                            title="Editar"
                                        >
                                            <Pencil size={18} />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(ann.id)}
                                            className="p-3 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 rounded-2xl hover:bg-rose-100 dark:hover:bg-rose-900/40 transition-all active:scale-95 border border-rose-100 dark:border-rose-900/30"
                                            title="Eliminar"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
