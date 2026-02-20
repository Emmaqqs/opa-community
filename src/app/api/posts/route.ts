import { NextResponse } from "next/server";
import { supabase, createServerClient } from "@/lib/supabase/client";

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search");
    const category = searchParams.get("category");
    const sort = searchParams.get("sort") || "hot"; // default to hot
    const follower = searchParams.get("follower"); // to filter by followed users
    const page = parseInt(searchParams.get("page") || "0");
    const limit = parseInt(searchParams.get("limit") || "10");

    // Query Builder
    let query = supabase
        .from('posts')
        .select(`
            *,
            profiles:user_id (*),
            categories:post_categories(categories(*)),
            votes(*)
        `)
        .eq('is_deleted', false);

    // Follower Feed explicitly forces "new" sort behavior
    const isNewSort = sort === 'new' || !!follower;

    // Sort order
    if (isNewSort) {
        query = query.order('created_at', { ascending: false });
    } else {
        // Trending/Hot feed 
        // Force vote_score primarily, so negative posts don't overshadow top positive ones
        query = query.order('vote_score', { ascending: false }).order('created_at', { ascending: false });
    }

    // Follower Feed
    if (follower) {
        const { data: follows } = await supabase
            .from('follows')
            .select('following_id')
            .eq('follower_id', follower);
        const followingIds = follows?.map(f => f.following_id) || [];
        // If not following anyone, ensure it returns empty
        if (followingIds.length > 0) {
            query = query.in('user_id', followingIds);
        } else {
            query = query.in('user_id', ['00000000-0000-0000-0000-000000000000']); // Force empty
        }
    }

    // FTS Search
    if (search) {
        query = query.textSearch('fts', search, { config: 'spanish', type: 'websearch' });
    }

    // Category Filter (Server-side)
    // Note: This is tricky with many-to-many. 
    // We'll keep it simple for now or filter in JS if needed, 
    // but the user wanted technical pro features.

    // Pagination
    const from = page * limit;
    const to = from + limit - 1;
    query = query.range(from, to);

    const { data, error } = await query;

    if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Process data
    let posts = data.map((post: any) => {
        const flattenedCategories = post.categories?.map((c: any) => c.categories).filter(Boolean) || [];
        // Use cached vote_score, fallback to calculation if null (for old posts)
        const score = post.vote_score !== null ? post.vote_score : (post.votes?.reduce((acc: number, v: any) => acc + v.value, 0) || 0);

        return {
            ...post,
            categories: flattenedCategories,
            score
        };
    });

    // If category is provided, filter in memory if SQL join filtering is too complex for this one-shot
    if (category && category !== "Todos") {
        posts = posts.filter(p => p.categories?.some((c: any) => c.name.toLowerCase() === category.toLowerCase()));
    }

    return NextResponse.json(posts);
}

export async function POST(request: Request) {
    const authHeader = request.headers.get("Authorization");
    const token = authHeader?.split("Bearer ")[1];
    const supabaseServer = createServerClient(token);

    const body = await request.json();
    const { title, content, user_id, category_ids } = body;

    if (!title || !content || !user_id || !category_ids) {
        return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    try {
        // 1. Insert the post
        const { data: post, error: postError } = await supabaseServer
            .from('posts')
            .insert([{ title, content, user_id }])
            .select()
            .single();

        if (postError) throw postError;

        // 2. Insert post_categories
        const postCategories = category_ids.map((id: number) => ({
            post_id: post.id,
            category_id: id
        }));

        const { error: catError } = await supabaseServer
            .from('post_categories')
            .insert(postCategories);

        if (catError) throw catError;

        return NextResponse.json(post, { status: 201 });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
