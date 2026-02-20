import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/client";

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
    const { data: comment, error: fetchError } = await supabaseServer
        .from('comments')
        .select('user_id')
        .eq('id', id)
        .single();

    if (fetchError || !comment) {
        return NextResponse.json({ error: "Comment not found" }, { status: 404 });
    }

    if (comment.user_id !== user.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Soft delete comment
    const { error: updateError } = await supabaseServer
        .from('comments')
        .update({ is_deleted: true })
        .eq('id', id);

    if (updateError) {
        return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
}
