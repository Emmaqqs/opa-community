import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/client";
import {
    sendEmail,
    getCommentEmailHtml,
    getMentionEmailHtml,
    getFollowEmailHtml,
    getAcceptedAnswerEmailHtml,
    getNewPostEmailHtml
} from "@/lib/mail";
import { messaging } from "@/lib/firebase-admin";

export async function POST(request: Request) {
    try {
        const supabaseAdmin = createAdminClient();
        const payload = await request.json();
        const { type: eventType, record } = payload;

        // Solo procesamos nuevos registros en la tabla de notificaciones
        if (eventType !== 'INSERT') {
            return NextResponse.json({ ok: true });
        }

        console.log(`🔔 Procesando notificación tipo: ${record.type}`);

        // 1. Obtener detalles de la notificación y actores involucrados
        const { data: notification, error: fetchError } = await supabaseAdmin
            .from('notifications')
            .select(`
                id,
                type,
                user_id,
                actor_id,
                post_id,
                actor:actor_id (username)
            `)
            .eq('id', record.id)
            .single();

        if (fetchError || !notification) throw fetchError;

        // 2. Obtener el email del destinatario (target)
        const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.getUserById(notification.user_id);
        const targetEmail = authUser?.user?.email;

        if (authError || !targetEmail) {
            console.error("❌ Email no encontrado para user:", notification.user_id);
            return NextResponse.json({ error: "Recipient not found" }, { status: 400 });
        }

        const actorName = (notification.actor as any)?.username || "Alguien";
        const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://opa.codes';

        // 3. Lógica dinámica según el tipo de notificación
        let subject = "Nueva notificación en OPA";
        let html = "";

        switch (notification.type) {
            case 'comment': {
                const { data: post } = await supabaseAdmin.from('posts').select('title, slug').eq('id', notification.post_id).single();
                subject = `💬 ${actorName} comentó tu post`;
                html = getCommentEmailHtml(post?.title || "tu post", actorName, "Han dejado una respuesta en tu publicación.", `${siteUrl}/post/${post?.slug}`);
                break;
            }
            case 'mention': {
                const { data: post } = await supabaseAdmin.from('posts').select('title, slug').eq('id', notification.post_id).single();
                subject = `🏷️ Te han mencionado en OPA`;
                html = getMentionEmailHtml(actorName, post?.title || "una publicación", `${siteUrl}/post/${post?.slug}`);
                break;
            }
            case 'follow': {
                subject = `👋 Tienes un nuevo seguidor`;
                html = getFollowEmailHtml(actorName, `${siteUrl}/profile/${actorName}`);
                break;
            }
            case 'accepted_answer': {
                const { data: post } = await supabaseAdmin.from('posts').select('title, slug').eq('id', notification.post_id).single();
                subject = `✅ Pregunta resuelta`;
                html = getAcceptedAnswerEmailHtml(post?.title || "tu pregunta", `${siteUrl}/post/${post?.slug}`);
                break;
            }
            case 'new_post': {
                const { data: post } = await supabaseAdmin.from('posts').select('title, slug').eq('id', notification.post_id).single();
                subject = `🚀 Nuevo post de ${actorName}`;
                html = getNewPostEmailHtml(actorName, post?.title || "nueva publicación", `${siteUrl}/post/${post?.slug}`);
                break;
            }
            default:
                console.log("⚠️ Tipo de notificación no soportado para email/push:", notification.type);
                return NextResponse.json({ ok: true });
        }

        // 4. Lógica de Push notifications (Firebase Cloud Messaging)
        if (messaging) {
            try {
                // Buscamos los tokens del destinatario
                const { data: devices, error: deviceError } = await supabaseAdmin
                    .from('user_devices')
                    .select('fcm_token')
                    .eq('user_id', notification.user_id);

                if (deviceError) throw deviceError;

                const tokens = devices?.map(d => d.fcm_token).filter(Boolean);

                if (tokens && tokens.length > 0) {
                    console.log(`📱 Enviando Push [${notification.type}] a: ${notification.user_id} (${tokens.length} dispositivos)`);

                    const pushPayload = {
                        tokens: tokens,
                        notification: {
                            title: subject,
                            body: "Toca para ver los detalles en OPA."
                        },
                        data: {
                            type: notification.type,
                            url: html ? html.match(/href="([^"]+)"/)?.[1] || `${siteUrl}` : `${siteUrl}`
                        },
                        android: { priority: "high" },
                        apns: {
                            payload: { aps: { "content-available": 1 } }
                        }
                    };

                    await messaging.sendEachForMulticast(pushPayload as any);
                }
            } catch (pushErr) {
                console.error("❌ Falló el envío de Push:", pushErr);
                // No detenemos el flujo si el Push falla (el email sigue adelante)
            }
        }

        // 5. Enviar el correo
        if (html) {
            console.log(`📧 Enviando email [${notification.type}] a: ${targetEmail}`);
            await sendEmail({ to: targetEmail, subject, html });
        }

        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error("❌ Error en Notificaciones:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
