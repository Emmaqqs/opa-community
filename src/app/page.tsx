"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import PostCard from "./components/PostCard";
import { Post, Category } from "@/lib/types";
import { LayoutList, Grid2X2 } from "lucide-react";

function HomeContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const categoryParam = searchParams.get("category");

  const [posts, setPosts] = useState<Post[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("Todos");
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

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

        // Set initial category from URL if present
        if (categoryParam) {
          const cat = catsData.find((c: Category) => c.name.toLowerCase() === categoryParam.toLowerCase());
          if (cat) setSelectedCategory(cat.name);
        }
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [categoryParam]);

  const handleCategoryChange = (catName: string) => {
    setSelectedCategory(catName);
    if (catName === "Todos") {
      router.push("/");
    } else {
      router.push(`/?category=${catName.toLowerCase()}`);
    }
  };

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
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl text-balance">
            Feed de Publicaciones
          </h1>
          <div className="flex items-center bg-zinc-100 dark:bg-zinc-900 p-1 rounded-xl border border-zinc-200 dark:border-zinc-800">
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
            onClick={() => handleCategoryChange("Todos")}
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
              onClick={() => handleCategoryChange(cat.name)}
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
      <section className={`grid gap-8 ${viewMode === 'grid'
        ? "grid-cols-1 md:grid-cols-2 xl:grid-cols-3"
        : "grid-cols-1"
        }`}>
        {loading ? (
          // Skeletons
          [1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-64 w-full animate-pulse bg-zinc-100 dark:bg-zinc-900 rounded-xl" />
          ))
        ) : filteredPosts.length > 0 ? (
          filteredPosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
            />
          ))
        ) : (
          <div className="col-span-full text-center py-20 border border-dashed rounded-xl border-zinc-300 dark:border-zinc-700">
            <p className="text-zinc-500">No se encontraron publicaciones que coincidan con tu búsqueda.</p>
          </div>
        )}
      </section>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<div>Cargando...</div>}>
      <HomeContent />
    </Suspense>
  );
}
