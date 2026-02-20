import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/client";

export async function POST(request: Request) {
    const authHeader = request.headers.get("Authorization");
    const token = authHeader?.split("Bearer ")[1];
    const supabaseServer = createServerClient(token);

    try {
        const body = await request.json();
        const { post_id, content, parent_id, user_id } = body;

        if (!post_id || !content || !user_id) {
            return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
        }

        const { data, error } = await supabaseServer
            .from('comments')
            .insert([{
                post_id,
                content,
                parent_id: parent_id || null,
                user_id
            }])
            .select('*, profiles:user_id(*)')
            .single();

        if (error) throw error;

        return NextResponse.json(data, { status: 201 });
    } catch (error: any) {
        console.error("Error creating comment:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
