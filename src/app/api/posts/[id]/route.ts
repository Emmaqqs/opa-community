import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase/client";

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id } = await params;

    const { data: post, error } = await supabase
        .from('posts')
        .select(`
            *,
            profiles:user_id (*),
            categories:post_categories(categories(*)),
            comments(*, profiles:user_id(*)),
            votes(*)
        `)
        .eq('id', id)
        .eq('is_deleted', false)
        .single();

    if (error || !post) {
        return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    // Process data to flatten categories and calculate score
    const flattenedCategories = post.categories?.map((c: any) => c.categories).filter(Boolean) || [];
    const score = post.votes?.reduce((acc: number, v: any) => acc + v.value, 0) || 0;

    // Sort comments by creation date
    const sortedComments = post.comments?.sort((a: any, b: any) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    ) || [];

    return NextResponse.json({
        ...post,
        categories: flattenedCategories,
        comments: sortedComments,
        score
    });
}
