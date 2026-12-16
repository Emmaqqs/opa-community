"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Category } from "@/lib/types";
import MarkdownRenderer from "@/app/components/MarkdownRenderer";
import MentionTextarea from "@/app/components/MentionTextarea";
import { Eye, Edit3, MessageCircle, HelpCircle, FileText, Link as LinkIcon } from "lucide-react";
import { authService } from "@/lib/auth";
import toast from "react-hot-toast";

export default function CreatePostPage() {
    const router = useRouter();
    const [categories, setCategories] = useState<Category[]>([]);
    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [selectedCategories, setSelectedCategories] = useState<number[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [postType, setPostType] = useState<'discussion' | 'question' | 'note' | 'resource'>('discussion');

    // New Category State
    const [isAddingCategory, setIsAddingCategory] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState("");
    const [parentCategoryId, setParentCategoryId] = useState<number | "none">("none");

    const DRAFT_KEY = "opa_post_draft";

    const [alertState, setAlertState] = useState<{ message: string; onConfirm?: () => void } | null>(null);

    // Preview State
    const [viewMode, setViewMode] = useState<'edit' | 'preview'>('edit');

    useEffect(() => {
        // Load draft if exists (first, so Intent can append to it)
        const savedDraft = localStorage.getItem(DRAFT_KEY);
        let draftParsed = null;
        if (savedDraft) {
            try {
                draftParsed = JSON.parse(savedDraft);
                if (draftParsed.title) setTitle(draftParsed.title);
                if (draftParsed.content) setContent(draftParsed.content);
                if (draftParsed.selectedCategories) setSelectedCategories(draftParsed.selectedCategories);
            } catch (err) {
                console.error("Error parsing draft", err);
            }
        }

        async function fetchCategories() {
            const res = await fetch("/api/categories");
            const data: Category[] = await res.json();
            setCategories(data);

            // --- NATIVE SHARE INTENT HANDLING ---
            if (typeof window !== "undefined") {
                const params = new URLSearchParams(window.location.search);
                const intentInfo = params.get("intentInfo");

                if (intentInfo) {
                    setContent(prev => {
                        if (prev && prev.includes(intentInfo)) return prev;
                        return prev ? `${prev}\n\n${intentInfo}` : intentInfo;
                    });

                    setTitle(prev => prev || "Enlace Compartido");
                    setPostType("resource");

                    const lowerIntent = intentInfo.toLowerCase();
                    const autoCategories: number[] = [];

                    // Detect if it's a video
                    const videoCat = data.find(c => c.name.toLowerCase() === "videos" || c.name.toLowerCase() === "video");
                    if (videoCat && (lowerIntent.includes("tiktok") || lowerIntent.includes("youtube") || lowerIntent.includes("youtu.be") || lowerIntent.includes("reel"))) {
                        autoCategories.push(videoCat.id);
                    }

                    if (lowerIntent.includes("tiktok")) {
                        const capCat = data.find(c => c.name.toLowerCase() === "tiktok");
                        if (capCat) autoCategories.push(capCat.id);
                    } else if (lowerIntent.includes("youtube") || lowerIntent.includes("youtu.be")) {
                        const ytCat = data.find(c => c.name.toLowerCase() === "youtube");
                        if (ytCat) autoCategories.push(ytCat.id);
                    } else if (lowerIntent.includes("reel") || lowerIntent.includes("instagram")) {
                        const reelCat = data.find(c => c.name.toLowerCase() === "reels");
                        if (reelCat) autoCategories.push(reelCat.id);
                    }

                    if (autoCategories.length > 0) {
                        setSelectedCategories(prev => Array.from(new Set([...prev, ...autoCategories])));
                    }
                }
            }
        }
        fetchCategories();
    }, []);

    // Auto-save mechanism (every 3 seconds of inactivity)
    useEffect(() => {
        if (!title && !content && selectedCategories.length === 0) return;

        const timer = setTimeout(() => {
            const draft = {
                title,
                content,
                selectedCategories,
                postType,
                lastSaved: new Date().toISOString()
            };
            localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
        }, 3000);

        return () => clearTimeout(timer);
    }, [title, content, selectedCategories, postType]);

    const saveDraft = () => {
        const draft = {
            title,
            content,
            selectedCategories,
            postType,
            lastSaved: new Date().toISOString()
        };
        localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
        toast.success("Borrador guardado localmente en tu navegador.");
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const user = await authService.getUser();

        if (!user) {
            toast.error("Debes iniciar sesión para publicar.");
            router.push("/login");
            return;
        }

        if (!title.trim() || !content.trim() || selectedCategories.length === 0) {
            toast.error("Por favor completa todos los campos obligatorios.");
            return;
        }

        setIsSubmitting(true);
        try {
            const token = await authService.getToken();
            const res = await fetch("/api/posts", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    title,
                    content,
                    user_id: user.id,
                    category_ids: selectedCategories,
                    post_type: postType
                })
            });

            if (!res.ok) throw new Error("Error al publicar");

            setIsSuccess(true);
            localStorage.removeItem(DRAFT_KEY); // Clear draft on success
            setTimeout(() => {
                router.push("/");
            }, 2000);
        } catch (error) {
            console.error(error);
            toast.error("Hubo un error al crear la publicación.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const toggleCategory = (id: number) => {
        setSelectedCategories((prev) =>
            prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
        );
    };

    const handleAddCategory = async () => {
        if (!newCategoryName.trim()) return;

        try {
            const token = await authService.getToken();
            const res = await fetch("/api/categories", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    name: newCategoryName.trim(),
                    parent_id: parentCategoryId === "none" ? null : parentCategoryId
                })
            });

            if (!res.ok) throw new Error("Error al crear categoría");

            const savedCat = await res.json();
            setCategories([...categories, savedCat]);
            setSelectedCategories([...selectedCategories, savedCat.id]);
            setNewCategoryName("");
            setParentCategoryId("none");
            setIsAddingCategory(false);
        } catch (error) {
            console.error(error);
            toast.error("No se pudo crear la categoría.");
        }
    };

    if (isSuccess) {
        return (
            <div className="flex flex-col items-center justify-center py-20 animate-in zoom-in duration-500">
                <div className="h-20 w-20 bg-green-100 dark:bg-green-900/30 text-green-600 rounded-full flex items-center justify-center text-4xl mb-6">
                    ✓
                </div>
                <h1 className="text-3xl font-bold mb-2">¡Publicación Exitosa!</h1>
                <p className="text-zinc-500">Redirigiéndote al feed...</p>
            </div>
        );
    }

    const rootCategories = categories.filter(c => !c.parent_id);

    return (
        <div className="flex flex-col gap-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Header */}
            <div className="flex flex-col gap-4">
                <Link href="/" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors flex items-center gap-2">
                    ← Volver al feed
                </Link>
                <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                    Crear Nueva Publicación
                </h1>
                <p className="text-zinc-500 dark:text-zinc-400 max-w-xl">
                    Comparte una solución técnica, un recurso o una nota importante con el grupo.
                </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="flex flex-col gap-8">
                {/* Title Input */}
                <div className="flex flex-col gap-2">
                    <label htmlFor="title" className="text-sm font-bold uppercase tracking-wider text-zinc-500">
                        Título de la publicación <span className="text-red-500">*</span>
                    </label>
                    <input
                        id="title"
                        type="text"
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Ej: Cómo configurar Docker para Node.js"
                        className="w-full h-14 px-0 text-3xl font-bold bg-transparent border-b border-zinc-200 dark:border-zinc-800 focus:outline-none focus:border-zinc-500 dark:focus:border-zinc-400 transition-all placeholder:text-zinc-200 dark:placeholder:text-zinc-800"
                    />
                </div>

                {/* Post Type Selection */}
                <div className="flex flex-col gap-4">
                    <span className="text-sm font-bold uppercase tracking-wider text-zinc-500">
                        Tipo de publicación
                    </span>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <button
                            type="button"
                            onClick={() => setPostType('discussion')}
                            className={`flex flex-col gap-2 p-4 text-left border rounded-2xl transition-all ${postType === 'discussion' ? 'bg-rose-50 dark:bg-rose-500/10 border-rose-500 dark:border-rose-500' : 'bg-transparent border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 opacity-70 hover:opacity-100'}`}
                        >
                            <MessageCircle size={24} className={postType === 'discussion' ? "text-rose-500" : "text-zinc-500"} />
                            <div>
                                <h3 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">Discusión</h3>
                                <p className="text-[10px] text-zinc-500 mt-1 leading-tight">Conversación abierta y libre con la comunidad.</p>
                            </div>
                        </button>
                        <button
                            type="button"
                            onClick={() => setPostType('question')}
                            className={`flex flex-col gap-2 p-4 text-left border rounded-2xl transition-all ${postType === 'question' ? 'bg-yellow-50 dark:bg-yellow-500/10 border-yellow-500 dark:border-yellow-500' : 'bg-transparent border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 opacity-70 hover:opacity-100'}`}
                        >
                            <HelpCircle size={24} className={postType === 'question' ? "text-yellow-500" : "text-zinc-500"} />
                            <div>
                                <h3 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">Pregunta</h3>
                                <p className="text-[10px] text-zinc-500 mt-1 leading-tight">Busca ayuda, puedes marcar y fijar una respuesta aceptada.</p>
                            </div>
                        </button>
                        <button
                            type="button"
                            onClick={() => setPostType('note')}
                            className={`flex flex-col gap-2 p-4 text-left border rounded-2xl transition-all ${postType === 'note' ? 'bg-violet-50 dark:bg-violet-500/10 border-violet-500 dark:border-violet-500' : 'bg-transparent border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 opacity-70 hover:opacity-100'}`}
                        >
                            <FileText size={24} className={postType === 'note' ? "text-violet-500" : "text-zinc-500"} />
                            <div>
                                <h3 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">Nota / Wiki</h3>
                                <p className="text-[10px] text-zinc-500 mt-1 leading-tight">Crear documentación interna, guías o minutas.</p>
                            </div>
                        </button>
                        <button
                            type="button"
                            onClick={() => setPostType('resource')}
                            className={`flex flex-col gap-2 p-4 text-left border rounded-2xl transition-all ${postType === 'resource' ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-500 dark:border-emerald-500' : 'bg-transparent border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 opacity-70 hover:opacity-100'}`}
                        >
                            <LinkIcon size={24} className={postType === 'resource' ? "text-emerald-500" : "text-zinc-500"} />
                            <div>
                                <h3 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">Recurso</h3>
                                <p className="text-[10px] text-zinc-500 mt-1 leading-tight">Compartir un recurso útil, herramienta o enlace.</p>
                            </div>
                        </button>
                    </div>
                </div>

                {/* Categories Selection */}
                <div className="flex flex-col gap-4">
                    <span className="text-sm font-bold uppercase tracking-wider text-zinc-500">
                        Categorías <span className="text-red-500">*</span>
                    </span>

                    <div className="flex flex-col gap-6">
                        {rootCategories.map(rootCat => {
                            const subs = categories.filter(c => c.parent_id === rootCat.id);
                            return (
                                <div key={rootCat.id} className="flex flex-col gap-3">
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => toggleCategory(rootCat.id)}
                                            className={`px-4 py-2 rounded-full text-xs font-bold border transition-all ${selectedCategories.includes(rootCat.id)
                                                ? "bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 border-zinc-900 dark:border-white"
                                                : "bg-transparent border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:border-zinc-400"
                                                }`}
                                        >
                                            {rootCat.name}
                                        </button>
                                        <div className="h-px flex-1 bg-zinc-100 dark:bg-zinc-800" />
                                    </div>

                                    {subs.length > 0 && (
                                        <div className="flex flex-wrap gap-2 pl-6 border-l-2 border-zinc-100 dark:border-zinc-800 ml-4 py-1">
                                            {subs.map(sub => (
                                                <button
                                                    key={sub.id}
                                                    type="button"
                                                    onClick={() => toggleCategory(sub.id)}
                                                    className={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border transition-all ${selectedCategories.includes(sub.id)
                                                        ? "bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 border-zinc-900 dark:border-white"
                                                        : "bg-zinc-50 dark:bg-zinc-900/50 border-zinc-200 dark:border-zinc-800 text-zinc-400 hover:border-zinc-400"
                                                        }`}
                                                >
                                                    {sub.name}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            );
                        })}

                        {isAddingCategory ? (
                            <div className="flex flex-col gap-3 p-6 rounded-2xl bg-zinc-50 dark:bg-zinc-900/30 border border-zinc-200 dark:border-zinc-800 max-w-md animate-in slide-in-from-top-2 duration-300">
                                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Nueva Categoría</span>
                                <input
                                    type="text"
                                    autoFocus
                                    placeholder="Nombre de la categoría..."
                                    value={newCategoryName}
                                    onChange={(e) => setNewCategoryName(e.target.value)}
                                    className="px-4 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-black focus:outline-none focus:ring-1 focus:ring-zinc-400"
                                />

                                <select
                                    value={parentCategoryId}
                                    onChange={(e) => setParentCategoryId(e.target.value === "none" ? "none" : Number(e.target.value))}
                                    className="px-4 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-black text-zinc-500"
                                >
                                    <option value="none">Sin Padre (Categoría Principal)</option>
                                    {rootCategories.map(c => (
                                        <option key={c.id} value={c.id}>Subcategoría de: {c.name}</option>
                                    ))}
                                </select>

                                <div className="flex justify-end gap-2 mt-2">
                                    <button
                                        type="button"
                                        onClick={() => setIsAddingCategory(false)}
                                        className="px-4 py-2 text-xs font-bold text-zinc-500 hover:text-zinc-900 transition-colors"
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleAddCategory}
                                        className="px-6 py-2 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-bold hover:opacity-80 transition-opacity"
                                    >
                                        Añadir
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <button
                                type="button"
                                onClick={() => setIsAddingCategory(true)}
                                className="w-full py-4 rounded-2xl text-xs font-bold border-2 border-dashed border-zinc-200 dark:border-zinc-800 text-zinc-400 hover:text-zinc-600 hover:border-zinc-400 dark:hover:text-zinc-300 transition-all flex items-center justify-center gap-2"
                            >
                                + Nueva Categoría / Subcategoría
                            </button>
                        )}
                    </div>
                </div>

                {/* Content Editor with Tabs */}
                <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-2">
                        <span className="text-sm font-bold uppercase tracking-wider text-zinc-500">
                            Contenido (Markdown) <span className="text-red-500">*</span>
                        </span>
                        <div className="flex items-center bg-zinc-100 dark:bg-zinc-900 p-1 rounded-lg">
                            <button
                                type="button"
                                onClick={() => setViewMode('edit')}
                                className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-bold transition-all ${viewMode === 'edit' ? "bg-white dark:bg-zinc-800 shadow-sm text-zinc-900 dark:text-white" : "text-zinc-500 hover:text-zinc-700"}`}
                            >
                                <Edit3 size={14} />
                                Editor
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode('preview')}
                                className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-bold transition-all ${viewMode === 'preview' ? "bg-white dark:bg-zinc-800 shadow-sm text-zinc-900 dark:text-white" : "text-zinc-500 hover:text-zinc-700"}`}
                            >
                                <Eye size={14} />
                                Vista Previa
                            </button>
                        </div>
                    </div>

                    <div className="min-h-[400px]">
                        {viewMode === 'edit' ? (
                            <MentionTextarea
                                value={content}
                                onChange={(val) => setContent(val)}
                                placeholder="Describe tu solución técnica aquí..."
                                className="w-full min-h-[400px] p-6 rounded-2xl bg-zinc-50 dark:bg-zinc-900/30 border border-zinc-200 dark:border-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-500 transition-all font-mono text-sm leading-relaxed"
                            />
                        ) : (
                            <div className="p-8 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-black min-h-[400px]">
                                {content.trim() ? (
                                    <MarkdownRenderer content={content} />
                                ) : (
                                    <div className="flex items-center justify-center h-full text-zinc-400 italic py-20">
                                        Nada que mostrar todavía... empieza a escribir en el editor.
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Submit */}
                <div className="flex items-center justify-end gap-4 pb-20">
                    <button
                        type="button"
                        onClick={saveDraft}
                        className="px-6 py-2 text-sm font-bold text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
                    >
                        Guardar Borrador
                    </button>
                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className={`px-8 py-3 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-xl text-sm font-bold hover:opacity-90 transition-all shadow-lg shadow-zinc-500/10 active:scale-95 flex items-center gap-2 ${isSubmitting ? "opacity-50 cursor-not-allowed" : ""}`}
                    >
                        {isSubmitting ? (
                            <>
                                <span className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                                Publicando...
                            </>
                        ) : "Publicar Ahora"}
                    </button>
                </div>
            </form>

        </div>
    );
}
