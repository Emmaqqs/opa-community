import FeedManager from "./components/FeedManager";
import { supabase } from "@/lib/supabase/client";
import { unstable_cache } from "next/cache";

export const dynamic = "force-dynamic";

const getCachedCategories = unstable_cache(
  async () => {
    const { data } = await supabase.from('categories').select('*').order('name');
    return data || [];
  },
  ['categories-list'],
  { revalidate: 3600 } // Cachear duramente las categorías durante 1 hora
);

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const resolvedSearchParams = await searchParams;
  const category = (typeof resolvedSearchParams?.category === 'string') ? resolvedSearchParams.category : undefined;
  const type = (typeof resolvedSearchParams?.type === 'string') ? resolvedSearchParams.type : undefined;

  // 1. Fetch Categories (Cached)
  const categories = await getCachedCategories();

  // 2. Fetch Initial Posts (SSR) - Hot feed
  let selectQuery = `
      *,
      profiles:user_id (*),
      votes(*),
      comments!post_id(count)
  `;

  if (category && category !== "todos") {
    selectQuery += `, categories:post_categories!inner(categories!inner(*))`;
  } else {
    selectQuery += `, categories:post_categories(categories(*))`;
  }

  let query = supabase
    .from('posts')
    .select(selectQuery)
    .eq('is_deleted', false)
    .order('vote_score', { ascending: false })
    .order('created_at', { ascending: false })
    .range(0, 9);

  if (category && category !== "todos") {
    // Need a proper case-insensitive check or capitalized. 
    // But standard category names are capital like "React". We will ilike it.
    query = query.ilike('categories.categories.name', category);
  }

  if (type && type !== "todos" && type !== "all") {
    query = query.eq('post_type', type);
  }

  const { data: postsRaw } = await query;

  const initialPosts = (postsRaw || []).map((post: any) => {
    const flattenedCategories = post.categories?.map((c: any) => c.categories).filter(Boolean) || [];
    const score = post.vote_score !== null ? post.vote_score : (post.votes?.reduce((acc: number, v: any) => acc + v.value, 0) || 0);
    const commentsCount = post.comments?.[0]?.count || 0;

    return {
      ...post,
      categories: flattenedCategories,
      score,
      comments_count: commentsCount
    };
  });

  return (
    <FeedManager
      initialPosts={initialPosts}
      categories={categories || []}
      categoryParam={category}
      typeParam={type}
    />
  );
}
