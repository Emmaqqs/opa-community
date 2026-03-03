import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/client';

export async function PATCH(request: NextRequest) {
    try {
        const body = await request.json();
        const { id, title, content, url, type, expires_at } = body;

        if (!id) {
            return NextResponse.json({ error: 'Faltan campos requeridos (id)' }, { status: 400 });
        }

        const token = request.headers.get('Authorization')?.replace('Bearer ', '');
        const serverSupabase = createServerClient(token);

        const { data, error } = await serverSupabase
            .from('announcements')
            .update({
                title,
                content,
                url,
                type,
                expires_at: expires_at || null
            })
            .eq('id', id)
            .select(`
                *,
                profiles:user_id ( username, avatar_url )
            `)
            .single();

        if (error) throw error;

        return NextResponse.json(data);
    } catch (error: any) {
        console.error("Error updating announcement:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function DELETE(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const id = searchParams.get('id');

        if (!id) {
            return NextResponse.json({ error: 'Faltan campos requeridos (id)' }, { status: 400 });
        }

        const token = request.headers.get('Authorization')?.replace('Bearer ', '');
        const serverSupabase = createServerClient(token);

        const { error } = await serverSupabase
            .from('announcements')
            .delete()
            .eq('id', id);

        if (error) throw error;

        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error("Error deleting announcement:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
