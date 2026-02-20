import { NextResponse } from "next/server";
import { supabase, createServerClient } from "@/lib/supabase/client";

export async function POST(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    const authHeader = request.headers.get("Authorization");
    const token = authHeader?.split("Bearer ")[1];
    const supabaseServer = createServerClient(token);

    const { id: postId } = await params;
    const body = await request.json();
    const { value, userId } = body;

    if (!userId || ![1, -1, 0].includes(value)) {
        return NextResponse.json({ error: "Invalid vote data" }, { status: 400 });
    }

    if (value === 0) {
        // Remove vote
        const { error } = await supabaseServer
            .from('votes')
            .delete()
            .eq('post_id', postId)
            .eq('user_id', userId);

        if (error) {
            console.error("Error deleting vote:", error);
            return NextResponse.json({ error: error.message }, { status: 500 });
        }
    } else {
        // Upsert vote
        const { error } = await supabaseServer
            .from('votes')
            .upsert({
                post_id: postId,
                user_id: userId,
                value: value
            });

        if (error) {
            console.error("Error upserting vote:", error);
            return NextResponse.json({ error: error.message }, { status: 500 });
        }
    }

    // Always fetch and return the CURRENT real score from the posts table (cached by triggers)
    const { data: post, error: fetchError } = await supabase
        .from('posts')
        .select('vote_score')
        .eq('id', postId)
        .single();

    return NextResponse.json({
        success: true,
        vote_score: post?.vote_score || 0
    });
}
