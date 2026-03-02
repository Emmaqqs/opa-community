import { NextRequest, NextResponse } from 'next/server';
import { supabase, createServerClient } from '@/lib/supabase/client';
import { sendEmail, getAnnouncementEmailHtml } from '@/lib/mail';

export async function GET(request: NextRequest) {
    try {
        const now = new Date().toISOString();

        const { data, error } = await supabase
            .from('announcements')
            .select(`
                id,
                type,
                title,
                content,
                url,
                is_active,
                starts_at,
                expires_at,
                created_at,
                user_id,
                profiles:user_id ( username, avatar_url )
            `)
            .eq('is_active', true)
            .lte('starts_at', now)
            // Esto comprueba que expires_at sea nulo o que sea mayor al momento actual
            .or(`expires_at.is.null,expires_at.gt.${now}`)
            .order('created_at', { ascending: false });

        if (error) {
            throw error;
        }

        return NextResponse.json(data || []);
    } catch (error: any) {
        console.error("Error fetching announcements:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { title, content, url, type, user_id, starts_at, expires_at, notify_all } = body;

        if (!user_id || !title) {
            return NextResponse.json({ error: 'Faltan campos requeridos (user_id o title)' }, { status: 400 });
        }

        // Extract auth token from request to bypass RLS properly
        const token = request.headers.get('Authorization')?.replace('Bearer ', '');
        const serverSupabase = createServerClient(token);

        const { data, error } = await serverSupabase
            .from('announcements')
            .insert({
                user_id,
                type: type || 'info',
                title,
                content: content || null,
                url: url || null,
                starts_at: starts_at || new Date().toISOString(),
                expires_at: expires_at || null,
                is_active: true
            })
            .select(`
                *,
                profiles:user_id ( username, avatar_url )
            `)
            .single();

        if (error) throw error;

        // --- Manejo de la notificación por correo masivo ---
        if (notify_all) {
            try {
                // Fetch de correos 
                const { data: emails, error: rpcError } = await serverSupabase.rpc('get_all_user_emails');

                if (!rpcError && emails && emails.length > 0) {
                    const actorName = data.profiles?.username || "Alguien";
                    const emailHtml = getAnnouncementEmailHtml(actorName, title, content, url, type);

                    // Enviar emails iterando para asegurar la entrega
                    for (const email of emails) {
                        if (email) {
                            // Run non-blocking para no saturar la latencia de la API
                            sendEmail({
                                to: email,
                                subject: `¡Nuevo Anuncio en Opa! 📢`,
                                html: emailHtml
                            }).catch(e => console.error("Error enviando correo a", email, e));
                        }
                    }
                } else if (rpcError) {
                    console.error("Error fetching emails for announcement:", rpcError);
                }
            } catch (mailErr) {
                console.error("Error running mail logic:", mailErr);
            }
        }

        return NextResponse.json(data);
    } catch (error: any) {
        console.error("Error creating announcement:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
