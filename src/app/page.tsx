import PostCard from "./components/PostCard";

const MOCK_POSTS = [
  {
    id: "1",
    title: "Implementación de Supabase Auth en Next.js 14",
    author: "jesre",
    date: "19 Feb 2024",
    categories: ["Desarrollo", "Backend", "Auth"],
    preview: "Guía paso a paso sobre cómo configurar el middleware de Supabase y las rutas de autenticación para un flujo de login seguro."
  },
  {
    id: "2",
    title: "Optimización de Consultas con Índices en PostgreSQL",
    author: "admin",
    date: "18 Feb 2024",
    categories: ["Base de Datos", "Performance"],
    preview: "Analizamos cómo el uso estratégico de índices puede reducir drásticamente los tiempos de respuesta en tablas con millones de registros."
  },
  {
    id: "3",
    title: "Novedades en React 19: Actions y UseOptimistic",
    author: "dev_user",
    date: "15 Feb 2024",
    categories: ["Frontend", "React"],
    preview: "Un vistazo a las nuevas APIs que simplifican el manejo de estados mutables y actualizaciones optimistas en la UI."
  }
];

export default function Home() {
  return (
    <div className="flex flex-col gap-10">
      {/* Header / Search */}
      <section className="flex flex-col gap-4">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
          Feed de Publicaciones
        </h1>
        <p className="text-zinc-500 dark:text-zinc-400 max-w-xl">
          Recursos técnicos y soluciones compartidas por el equipo.
        </p>

        <div className="relative mt-2">
          <input
            type="text"
            placeholder="Buscar publicaciones..."
            className="w-full h-11 px-4 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-500 transition-all"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {["Todos", "Desarrollo", "Backend", "Frontend", "Base de Datos", "Otros"].map((cat) => (
            <button
              key={cat}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors whitespace-nowrap border ${cat === "Todos"
                  ? "bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 border-zinc-900 dark:border-white"
                  : "bg-transparent text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:border-zinc-400"
                }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Posts List */}
      <section className="grid gap-6">
        {MOCK_POSTS.map((post) => (
          <PostCard key={post.id} {...post} />
        ))}
      </section>
    </div>
  );
}
