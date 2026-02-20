import Link from "next/link";

export default function CreatePostPage() {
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
            <form className="flex flex-col gap-8">
                {/* Title Input */}
                <div className="flex flex-col gap-2">
                    <label htmlFor="title" className="text-sm font-bold uppercase tracking-wider text-zinc-500">
                        Título de la publicación
                    </label>
                    <input
                        id="title"
                        type="text"
                        placeholder="Ej: Cómo configurar Docker para Node.js"
                        className="w-full h-14 px-4 text-xl font-bold bg-white dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 focus:outline-none focus:border-zinc-500 dark:focus:border-zinc-400 transition-all placeholder:text-zinc-300 dark:placeholder:text-zinc-700"
                    />
                </div>

                {/* Categories Selection Mock */}
                <div className="flex flex-col gap-3">
                    <span className="text-sm font-bold uppercase tracking-wider text-zinc-500">
                        Categorías
                    </span>
                    <div className="flex flex-wrap gap-2">
                        {["Desarrollo", "Backend", "Frontend", "Base de Datos", "Música", "Random"].map((cat) => (
                            <button
                                key={cat}
                                type="button"
                                className="px-4 py-2 rounded-full text-xs font-bold border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
                            >
                                {cat}
                            </button>
                        ))}
                        <button type="button" className="px-4 py-2 rounded-full text-xs font-bold border border-dashed border-zinc-300 dark:border-zinc-700 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors">
                            + Nueva Categoría
                        </button>
                    </div>
                </div>

                {/* Content Editor Mock */}
                <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-bold uppercase tracking-wider text-zinc-500">
                            Contenido (Markdown)
                        </span>
                        <span className="text-xs text-zinc-400">
                            Soporta sintaxis Markdown completa
                        </span>
                    </div>
                    <textarea
                        placeholder="Describe tu solución técnica aquí..."
                        className="w-full min-h-[400px] p-6 rounded-2xl bg-zinc-50 dark:bg-zinc-900/30 border border-zinc-200 dark:border-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-500 transition-all font-mono text-sm leading-relaxed"
                    ></textarea>
                </div>

                {/* Submit */}
                <div className="flex items-center justify-end gap-4 pb-20">
                    <button type="button" className="px-6 py-2 text-sm font-bold text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">
                        Guardar Borrador
                    </button>
                    <button className="px-8 py-3 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-xl text-sm font-bold hover:opacity-90 transition-opacity shadow-lg shadow-zinc-500/10 active:scale-95 transition-transform">
                        Publicar Ahora
                    </button>
                </div>
            </form>
        </div>
    );
}
