import { NextResponse } from "next/server";
import { supabase, createServerClient } from "@/lib/supabase/client";

export const dynamic = 'force-dynamic';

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
            comments!post_id(*, profiles:user_id(*)),
            votes(*)
        `);

    if (isUuid) {
        query = query.eq('id', identifier);
    } else {
        query = query.eq('slug', identifier);
    }

    const { data: post, error } = await query.eq('is_deleted', false).single();

    if (error || !post) {
        console.error("Supabase Error fetched on api/posts/[id]:", error);
        return NextResponse.json({ error: "Post not found", details: error }, { status: 404 });
    }

    // Process data to flatten categories and calculate score
    const flattenedCategories = post.categories?.map((c: any) => c.categories).filter(Boolean) || [];
    const score = post.vote_score !== null ? post.vote_score : (post.votes?.reduce((acc: number, v: any) => acc + v.value, 0) || 0);

    // Sort comments by creation date
    const sortedComments = Array.isArray(post.comments)
        ? post.comments.sort((a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
        : [];

    return NextResponse.json({
        ...post,
        categories: flattenedCategories,
        comments: sortedComments,
        score,
        comments_count: sortedComments.length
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

export async function PUT(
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
    const body = await request.json();
    const { title, content, category_ids } = body;

    if (!title || !content || !category_ids) {
        return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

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

    // Update post content
    const { error: updateError } = await supabaseServer
        .from('posts')
        .update({ title, content }) // trigger handles updated_at
        .eq('id', id);

    if (updateError) {
        return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    // Update categories (delete existing and re-insert)
    if (category_ids && category_ids.length > 0) {
        await supabaseServer.from('post_categories').delete().eq('post_id', id);
        const postCategories = category_ids.map((c_id: number) => ({
            post_id: id,
            category_id: c_id
        }));
        await supabaseServer.from('post_categories').insert(postCategories);
    }

    return NextResponse.json({ success: true });
}
