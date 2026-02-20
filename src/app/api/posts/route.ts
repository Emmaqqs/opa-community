import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase/client";

export async function GET() {
    const { data, error } = await supabase
        .from('posts')
        .select(`
            *,
            profiles:user_id (*),
            categories:post_categories(categories(*)),
            votes(*)
        `)
        .eq('is_deleted', false)
        .order('created_at', { ascending: false });

    if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Process data to flatten categories and calculate score
    const posts = data.map((post: any) => {
        const flattenedCategories = post.categories?.map((c: any) => c.categories).filter(Boolean) || [];
        const score = post.votes?.reduce((acc: number, v: any) => acc + v.value, 0) || 0;

        return {
            ...post,
            categories: flattenedCategories,
            score
        };
    });

    return NextResponse.json(posts);
}

export async function POST(request: Request) {
    const body = await request.json();
    const { title, content, user_id, category_ids } = body;

    if (!title || !content || !user_id || !category_ids) {
        return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    try {
        // 1. Insert the post
        const { data: post, error: postError } = await supabase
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

        const { error: catError } = await supabase
            .from('post_categories')
            .insert(postCategories);

        if (catError) throw catError;

        return NextResponse.json(post, { status: 201 });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
