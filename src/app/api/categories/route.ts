import { NextResponse } from "next/server";
import { supabase, createServerClient } from "@/lib/supabase/client";

export async function GET() {
    const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('name');

    if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data);
}

export async function POST(request: Request) {
    const authHeader = request.headers.get("Authorization");
    const token = authHeader?.split("Bearer ")[1];
    const supabaseServer = createServerClient(token);

    const body = await request.json();
    const { name, parent_id } = body;

    if (!name) {
        return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }

    const { data, error } = await supabaseServer
        .from('categories')
        .insert([{ name, parent_id }])
        .select()
        .single();

    if (error) {
        console.error("Error creating category:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data, { status: 201 });
}
