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
        // En lugar de upsert (que tiene bugs con RLS y el objeto "old" del Trigger), usamos INSERT o UPDATE explícito
        const { data: existingVote } = await supabaseServer
            .from('votes')
            .select('value')
            .eq('post_id', postId)
            .eq('user_id', userId)
            .single();

        if (existingVote) {
            // Ya existía un voto, actualizamos al nuevo valor
            const { error: updateError } = await supabaseServer
                .from('votes')
                .update({ value: value })
                .eq('post_id', postId)
                .eq('user_id', userId);

            if (updateError) {
                console.error("Error updating vote:", updateError);
                return NextResponse.json({ error: updateError.message }, { status: 500 });
            }
        } else {
            // Es un voto completamente nuevo
            const { error: insertError } = await supabaseServer
                .from('votes')
                .insert({
                    post_id: postId,
                    user_id: userId,
                    value: value
                });

            if (insertError) {
                console.error("Error inserting vote:", insertError);
                return NextResponse.json({ error: insertError.message }, { status: 500 });
            }
        }
    }

    // Always fetch and return the CURRENT real score from the posts table (cached by triggers)
    // Use supabaseServer here so it relies on Auth headers and completely disables Next.js fetch cache
    const { data: post, error: fetchError } = await supabaseServer
        .from('posts')
        .select('vote_score')
        .eq('id', postId)
        .single();

    return NextResponse.json({
        success: true,
        vote_score: post?.vote_score || 0
    });
}
