import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/client";
import { sendEmail, getCommentEmailHtml } from "@/lib/mail";

export async function POST(request: Request) {
    try {
        const supabaseAdmin = createAdminClient();
        const payload = await request.json();
        const { type: eventType, record } = payload;

        console.log("🔔 Webhook recibido:", eventType, record.type);

        if (eventType === 'INSERT' && record.type === 'comment') {
            // 1. Obtener detalles de la notificación
            const { data: notification, error: fetchError } = await supabaseAdmin
                .from('notifications')
                .select(`
                    id,
                    post_id,
                    actor:actor_id (username),
                    user_id
                `)
                .eq('id', record.id)
                .single();

            if (fetchError || !notification) throw fetchError;

            // 2. Obtener el email del destinatario desde auth.users
            const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.getUserById(notification.user_id);
            const targetEmail = authUser?.user?.email;

            if (authError || !targetEmail) {
                console.error("❌ No se encontró el email del destinatario:", authError);
                return NextResponse.json({ error: "Recipient email not found" }, { status: 400 });
            }

            // 3. Obtener info del Post
            const { data: post } = await supabaseAdmin
                .from('posts')
                .select('title, slug')
                .eq('id', notification.post_id)
                .single();

            const actorName = (notification.actor as any)?.username || "Alguien";
            const postTitle = post?.title || "tu publicación";
            const postUrl = `${process.env.NEXT_PUBLIC_SITE_URL}/post/${post?.slug}`;

            console.log(`📧 Enviando correo real a: ${targetEmail}`);

            // 4. Enviar el Email
            await sendEmail({
                to: targetEmail,
                subject: `💬 ${actorName} recordó comentar en OPA`,
                html: getCommentEmailHtml(
                    postTitle,
                    actorName,
                    "Has recibido una nueva respuesta en OPA. Entra para ver qué han dicho.",
                    postUrl
                )
            });

            return NextResponse.json({ success: true, message: "Email sent" });
        }

        return NextResponse.json({ success: true, message: "Notification ignored" });
    } catch (error: any) {
        console.error("❌ Error en Webhook de Email:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
