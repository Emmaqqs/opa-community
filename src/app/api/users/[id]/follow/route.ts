import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/client";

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

    const { id: followingId } = await params;

    // Follow
    const { error } = await supabaseServer
        .from('follows')
        .insert({ follower_id: user.id, following_id: followingId });

    if (error) {
        if (error.code === '23505') {
            return NextResponse.json({ success: true }); // already following
        }
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Insert follow notification
    if (user.id !== followingId) {
        await supabaseServer.from('notifications').insert({
            user_id: followingId,
            actor_id: user.id,
            type: 'follow'
        });
    }

    return NextResponse.json({ success: true });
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

    const { id: followingId } = await params;

    const { error } = await supabaseServer
        .from('follows')
        .delete()
        .eq('follower_id', user.id)
        .eq('following_id', followingId);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ success: true });
}
