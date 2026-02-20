"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Category } from "@/lib/types";

export default function CreatePostPage() {
    const router = useRouter();
    const [categories, setCategories] = useState<Category[]>([]);
    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [selectedCategories, setSelectedCategories] = useState<number[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);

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
                        className="w-full h-14 px-0 text-xl font-bold bg-transparent border-b border-zinc-200 dark:border-zinc-800 focus:outline-none focus:border-zinc-500 dark:focus:border-zinc-400 transition-all placeholder:text-zinc-300 dark:placeholder:text-zinc-700"
                    />
                </div>

                {/* Categories Selection */}
                <div className="flex flex-col gap-3">
                    <span className="text-sm font-bold uppercase tracking-wider text-zinc-500">
                        Categorías <span className="text-red-500">*</span>
                    </span>
                    <div className="flex flex-wrap gap-2">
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
                    </div>
                </div>

                {/* Content Editor */}
                <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-bold uppercase tracking-wider text-zinc-500">
                            Contenido (Markdown) <span className="text-red-500">*</span>
                        </span>
                        <span className="text-xs text-zinc-400">
                            Soporta sintaxis Markdown completa
                        </span>
                    </div>
                    <textarea
                        required
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        placeholder="Describe tu solución técnica aquí..."
                        className="w-full min-h-[400px] p-6 rounded-2xl bg-zinc-50 dark:bg-zinc-900/30 border border-zinc-200 dark:border-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-500 transition-all font-mono text-sm leading-relaxed"
                    ></textarea>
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
