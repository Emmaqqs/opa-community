import { NextResponse } from "next/server";
import { supabase, createServerClient } from "@/lib/supabase/client";

export async function POST(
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
    const { comment_id } = body;

    if (!comment_id) {
        return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Check if the user is the owner of the post and if it's actually a question
    const { data: post, error: fetchError } = await supabaseServer
        .from('posts')
        .select('user_id, post_type')
        .eq('id', id)
        .single();

    if (fetchError || !post) {
        return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    if (post.user_id !== user.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (post.post_type !== 'question') {
        return NextResponse.json({ error: "This post is not marked as a question." }, { status: 400 });
    }

    // Update the accepted answer
    const { error: updateError } = await supabaseServer
        .from('posts')
        .update({ accepted_answer_id: comment_id })
        .eq('id', id);

    if (updateError) {
        return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, accepted_answer_id: comment_id });
}
