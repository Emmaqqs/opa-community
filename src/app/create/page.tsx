"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Category } from "@/lib/types";
import MarkdownRenderer from "@/app/components/MarkdownRenderer";
import { Eye, Edit3 } from "lucide-react";

export default function CreatePostPage() {
    const router = useRouter();
    const [categories, setCategories] = useState<Category[]>([]);
    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [selectedCategories, setSelectedCategories] = useState<number[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);

    // New Category State
    const [isAddingCategory, setIsAddingCategory] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState("");

    // Preview State
    const [viewMode, setViewMode] = useState<'edit' | 'preview'>('edit');

    useEffect(() => {
        async function fetchCategories() {
            const res = await fetch("/api/categories");
            const data = await res.json();
            setCategories(data);
        }
        fetchCategories();
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title || !content || selectedCategories.length === 0) {
            alert("Por favor completa todos los campos obligatorios.");
            return;
        }

        setIsSubmitting(true);
        // Simulate API call
        await new Promise((resolve) => setTimeout(resolve, 1500));
        setIsSubmitting(false);
        setIsSuccess(true);

        // Redirect after 2 seconds
        setTimeout(() => {
            router.push("/");
        }, 2000);
    };

    const toggleCategory = (id: number) => {
        setSelectedCategories((prev) =>
            prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
        );
    };

    const handleAddCategory = () => {
        if (!newCategoryName.trim()) return;

        const newCat: Category = {
            id: Math.floor(Math.random() * 1000) + 10, // Mock ID
            name: newCategoryName.trim(),
            parent_id: null,
            created_at: new Date().toISOString()
        };

        setCategories([...categories, newCat]);
        setSelectedCategories([...selectedCategories, newCat.id]);
        setNewCategoryName("");
        setIsAddingCategory(false);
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

                {/* Categories Selection */}
                <div className="flex flex-col gap-3">
                    <span className="text-sm font-bold uppercase tracking-wider text-zinc-500">
                        Categorías <span className="text-red-500">*</span>
                    </span>
                    <div className="flex flex-wrap gap-2 items-center">
                        {categories.map((cat) => (
                            <button
                                key={cat.id}
                                type="button"
                                onClick={() => toggleCategory(cat.id)}
                                className={`px-4 py-2 rounded-full text-xs font-bold border transition-all ${selectedCategories.includes(cat.id)
                                        ? "bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 border-zinc-900 dark:border-white"
                                        : "bg-transparent border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:border-zinc-400"
                                    }`}
                            >
                                {cat.name}
                            </button>
                        ))}

                        {isAddingCategory ? (
                            <div className="flex items-center gap-2 animate-in slide-in-from-left-2 duration-300">
                                <input
                                    type="text"
                                    autoFocus
                                    placeholder="Nueva categoría..."
                                    value={newCategoryName}
                                    onChange={(e) => setNewCategoryName(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            handleAddCategory();
                                        } else if (e.key === 'Escape') {
                                            setIsAddingCategory(false);
                                        }
                                    }}
                                    className="px-4 py-2 rounded-full text-xs font-bold border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-400 w-40"
                                />
                                <button
                                    type="button"
                                    onClick={handleAddCategory}
                                    className="p-2 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:opacity-80 transition-opacity"
                                >
                                    <span className="sr-only">Añadir</span>
                                    ✓
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setIsAddingCategory(false)}
                                    className="p-2 rounded-full border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors"
                                >
                                    <span className="sr-only">Cancelar</span>
                                    ✕
                                </button>
                            </div>
                        ) : (
                            <button
                                type="button"
                                onClick={() => setIsAddingCategory(true)}
                                className="px-4 py-2 rounded-full text-xs font-bold border border-dashed border-zinc-300 dark:border-zinc-700 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors"
                            >
                                + Nueva Categoría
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
                            <textarea
                                required
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                                placeholder="Describe tu solución técnica aquí..."
                                className="w-full min-h-[400px] p-6 rounded-2xl bg-zinc-50 dark:bg-zinc-900/30 border border-zinc-200 dark:border-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-500 transition-all font-mono text-sm leading-relaxed"
                            ></textarea>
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
