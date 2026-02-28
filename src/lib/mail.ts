import { Resend } from 'resend';

// Inicializamos Resend con la API Key de las variables de entorno
// Fallback manual para no romper el Build process de Next.js
const resend = new Resend(process.env.RESEND_API_KEY || 're_dummy_123');

interface SendEmailParams {
    to: string;
    subject: string;
    html: string;
}

/**
 * Utilidad para enviar correos electrónicos usando Resend
 */
export async function sendEmail({ to, subject, html }: SendEmailParams) {
    try {
        const { data, error } = await resend.emails.send({
            from: 'OPA <demo@example.com>',
            to,
            subject,
            html,
        });

        if (error) {
            console.error("Error de Resend:", error);
            return { success: false, error };
        }

        return { success: true, data };
    } catch (err) {
        console.error("Error enviando email:", err);
        return { success: false, error: err };
    }
}

export function getCommentEmailHtml(postTitle: string, userWhoCommented: string, commentContent: string, postUrl: string) {
    return `
    <div style="font-family: sans-serif; background-color: #09090b; color: #ffffff; padding: 40px; border-radius: 20px;">
        <h2 style="color: #ffffff; font-size: 24px;">¡Nuevo comentario en tu post!</h2>
        <p style="color: #a1a1aa; font-size: 16px;">
            <strong>${userWhoCommented}</strong> ha comentado en tu publicación: 
            <em style="color: #ffffff;">"${postTitle}"</em>
        </p>
        <div style="background-color: #121214; border: 1px solid #27272a; padding: 20px; border-radius: 12px; margin: 20px 0;">
            <p style="color: #f4f4f5; margin: 0;">${commentContent}</p>
        </div>
        <a href="${postUrl}" style="display: inline-block; background-color: #ffffff; color: #000000; padding: 12px 24px; border-radius: 10px; text-decoration: none; font-weight: bold; margin-top: 10px;">
            Ver comentario completo
        </a>
        <p style="color: #52525b; font-size: 12px; margin-top: 30px;">
            Atentamente,<br>El equipo de OPA
        </p>
    </div>
    `;
}

export function getMentionEmailHtml(actorName: string, postTitle: string, postUrl: string) {
    return `
    <div style="font-family: sans-serif; background-color: #09090b; color: #ffffff; padding: 40px; border-radius: 20px;">
        <h2 style="color: #ffffff; font-size: 24px;">Te han mencionado 🏷️</h2>
        <p style="color: #a1a1aa; font-size: 16px;">
            <strong>${actorName}</strong> te ha mencionado en la publicación: 
            <em style="color: #ffffff;">"${postTitle}"</em>
        </p>
        <a href="${postUrl}" style="display: inline-block; background-color: #ffffff; color: #000000; padding: 12px 24px; border-radius: 10px; text-decoration: none; font-weight: bold; margin-top: 10px;">
            Ver mención
        </a>
    </div>
    `;
}

export function getFollowEmailHtml(actorName: string, profileUrl: string) {
    return `
    <div style="font-family: sans-serif; background-color: #09090b; color: #ffffff; padding: 40px; border-radius: 20px;">
        <h2 style="color: #ffffff; font-size: 24px;">Tienes un nuevo seguidor 👋</h2>
        <p style="color: #a1a1aa; font-size: 16px;">
            ¡Genial! <strong>${actorName}</strong> ahora te sigue en OPA. Tu red técnica está creciendo.
        </p>
        <a href="${profileUrl}" style="display: inline-block; background-color: #ffffff; color: #000000; padding: 12px 24px; border-radius: 10px; text-decoration: none; font-weight: bold; margin-top: 10px;">
            Ver perfil de ${actorName}
        </a>
    </div>
    `;
}

export function getAcceptedAnswerEmailHtml(postTitle: string, postUrl: string) {
    return `
    <div style="font-family: sans-serif; background-color: #09090b; color: #ffffff; padding: 40px; border-radius: 20px;">
        <h2 style="color: #ffffff; font-size: 24px;">¡Pregunta Resuelta! ✅</h2>
        <p style="color: #a1a1aa; font-size: 16px;">
            La pregunta <em style="color: #ffffff;">"${postTitle}"</em> en la que participaste ha sido marcada como resuelta con una mejor respuesta.
        </p>
        <a href="${postUrl}" style="display: inline-block; background-color: #ffffff; color: #000000; padding: 12px 24px; border-radius: 10px; text-decoration: none; font-weight: bold; margin-top: 10px;">
            Ver solución
        </a>
    </div>
    `;
}

export function getNewPostEmailHtml(actorName: string, postTitle: string, postUrl: string) {
    return `
    <div style="font-family: sans-serif; background-color: #09090b; color: #ffffff; padding: 40px; border-radius: 20px;">
        <h2 style="color: #ffffff; font-size: 24px;">Nuevo post de alguien que sigues 🚀</h2>
        <p style="color: #a1a1aa; font-size: 16px;">
            <strong>${actorName}</strong> acaba de publicar algo nuevo: <em style="color: #ffffff;">"${postTitle}"</em>.
        </p>
        <a href="${postUrl}" style="display: inline-block; background-color: #ffffff; color: #000000; padding: 12px 24px; border-radius: 10px; text-decoration: none; font-weight: bold; margin-top: 10px;">
            Leer publicación
        </a>
    </div>
    `;
}

