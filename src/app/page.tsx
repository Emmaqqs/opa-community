"use client";

import { useEffect, useState } from "react";
import PostCard from "./components/PostCard";
import { Post, Category } from "@/lib/types";

export default function Home() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("Todos");

  useEffect(() => {
    async function fetchData() {
      try {
        const [postsRes, catsRes] = await Promise.all([
          fetch("/api/posts"),
          fetch("/api/categories")
        ]);
        const postsData = await postsRes.json();
        const catsData = await catsRes.json();
        setPosts(postsData);
        setCategories(catsData);
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const filteredPosts = posts.filter((post) => {
    const matchesSearch = post.title.toLowerCase().includes(search.toLowerCase()) ||
      post.content.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === "Todos" ||
      post.categories?.some(c => c.name === selectedCategory);
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="flex flex-col gap-10 animate-in fade-in duration-700">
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

        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          <button
            onClick={() => setSelectedCategory("Todos")}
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
              onClick={() => setSelectedCategory(cat.name)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors whitespace-nowrap border ${selectedCategory === cat.name
                  ? "bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 border-zinc-900 dark:border-white"
                  : "bg-transparent text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:border-zinc-400"
                }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </section>

      {/* Posts List */}
      <section className="grid gap-6">
        {loading ? (
          // Skeletons
          [1, 2, 3].map((i) => (
            <div key={i} className="h-40 w-full animate-pulse bg-zinc-100 dark:bg-zinc-900 rounded-xl" />
          ))
        ) : filteredPosts.length > 0 ? (
          filteredPosts.map((post) => (
            <PostCard
              key={post.id}
              id={post.id}
              title={post.title}
              author={post.profiles?.username || "Anónimo"}
              date={new Date(post.created_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}
              categories={post.categories?.map(c => c.name) || []}
              preview={post.content.substring(0, 160) + "..."}
            />
          ))
        ) : (
          <div className="text-center py-20 border border-dashed rounded-xl border-zinc-300 dark:border-zinc-700">
            <p className="text-zinc-500">No se encontraron publicaciones que coincidan con tu búsqueda.</p>
          </div>
        )}
      </section>
    </div>
  );
}
