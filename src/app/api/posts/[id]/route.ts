import { NextResponse } from "next/server";
import { supabase, createServerClient } from "@/lib/supabase/client";

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id: identifier } = await params;

    // Determine if identifier is UUID
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(identifier);

    let query = supabase
        .from('posts')
        .select(`
            *,
            profiles:user_id (*),
            categories:post_categories(categories(*)),
            comments(*, profiles:user_id(*)),
            votes(*)
        `);

    if (isUuid) {
        query = query.eq('id', identifier);
    } else {
        query = query.eq('slug', identifier);
    }

    const { data: post, error } = await query.eq('is_deleted', false).single();

    if (error || !post) {
        return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    // Process data to flatten categories and calculate score
    const flattenedCategories = post.categories?.map((c: any) => c.categories).filter(Boolean) || [];
    const score = post.vote_score !== null ? post.vote_score : (post.votes?.reduce((acc: number, v: any) => acc + v.value, 0) || 0);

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

export async function DELETE(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const authHeader = request.headers.get("Authorization");
    const token = authHeader?.split("Bearer ")[1];
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const supabaseServer = createServerClient(token);
    const { data: { user } } = await supabaseServer.auth.getUser();

    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;

    // Check if the user is the owner
    const { data: post, error: fetchError } = await supabaseServer
        .from('posts')
        .select('user_id')
        .eq('id', id)
        .single();

    if (fetchError || !post) {
        return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    if (post.user_id !== user.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Soft delete
    const { error: updateError } = await supabaseServer
        .from('posts')
        .update({ is_deleted: true })
        .eq('id', id);

    if (updateError) {
        return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
}
