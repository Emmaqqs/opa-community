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
            from: 'Opa App <hola@opa.codes>',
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

function wrapHtml(title: string, content: string) {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="color-scheme" content="light dark">
    <meta name="supported-color-schemes" content="light dark">
    <title>${title}</title>
    <style>
        :root {
            color-scheme: light dark;
            supported-color-schemes: light dark;
        }
        body { 
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; 
            background-color: #f4f4f5; 
            margin: 0; 
            padding: 0; 
            -webkit-font-smoothing: antialiased;
            color: #09090b; 
        }
        .wrapper {
            width: 100%;
            table-layout: fixed;
            background-color: #f4f4f5;
            padding-bottom: 40px;
        }
        .container { 
            max-width: 600px; 
            margin: 40px auto; 
            background-color: #ffffff; 
            border: 1px solid #e4e4e7; 
            border-radius: 28px; 
            overflow: hidden; 
            box-shadow: 0 20px 50px rgba(0,0,0,0.05); 
        }
        .header { 
            padding: 40px 0; 
            text-align: center; 
            background: linear-gradient(to bottom, #fafafa, #ffffff); 
        }
        .logo { 
            display: inline-block;
            width: 52px; 
            height: 52px; 
            border-radius: 14px; 
            border: 1px solid #e4e4e7;
            background-color: transparent;
        }
        .content { 
            padding: 48px 40px; 
            text-align: center; 
        }
        h2 { 
            color: #09090b; 
            font-size: 26px; 
            font-weight: 800; 
            letter-spacing: -0.03em; 
            margin: 0 0 16px 0; 
        }
        p { 
            color: #52525b; 
            font-size: 16px; 
            line-height: 1.6; 
            margin: 0 0 32px 0; 
        }
        .button { 
            display: inline-block; 
            padding: 18px 36px; 
            background-color: #09090b; 
            color: #ffffff !important; 
            text-decoration: none; 
            border-radius: 16px; 
            font-weight: 900; 
            font-size: 14px; 
            text-transform: uppercase; 
            letter-spacing: 0.08em; 
            margin: 20px 0;
        }
        .styled-box {
            background-color: #f4f4f5; 
            border: 1px solid #e4e4e7; 
            padding: 20px; 
            border-radius: 12px; 
            margin: 20px 0;
            text-align: left;
        }
        .footer { 
            padding: 32px; 
            text-align: center; 
            border-top: 1px solid #e4e4e7; 
            background-color: #fafafa;
        }
        .footer-text { 
            color: #71717a; 
            font-size: 12px; 
            margin: 0;
            line-height: 1.5;
        }
        .token-info {
            margin-top: 15px;
            color: #a1a1aa;
            font-size: 10px;
            text-transform: uppercase;
            letter-spacing: 0.1em;
        }

        @media (prefers-color-scheme: dark) {
            body, .wrapper { background-color: #09090b !important; }
            .container {
                background-color: #121214 !important;
                border-color: #27272a !important;
                box-shadow: 0 20px 50px rgba(0,0,0,0.5) !important;
            }
            .header { background: linear-gradient(to bottom, #18181b, #121214) !important; }
            .logo {
                border-color: #27272a !important;
                background-color: #ffffff !important; 
            }
            h2 { color: #ffffff !important; }
            p { color: #a1a1aa !important; }
            .button {
                background-color: #ffffff !important;
                color: #09090b !important;
            }
            .styled-box {
                background-color: #121214 !important;
                border: 1px solid #27272a !important;
            }
            .footer {
                background-color: #0f0f11 !important;
                border-top-color: #27272a !important;
            }
            .footer-text { color: #52525b !important; }
            .token-info { color: #3f3f46 !important; }
            em { color: #ffffff !important; }
        }
    </style>
</head>
<body>
    <div class="wrapper">
        <div class="container">
            <div class="header">
                <img src="https://opa.codes/opa-logo.png" alt="Opa App Logo" class="logo" width="52" height="52">
            </div>
            <div class="content">
                ${content}
            </div>
            <div class="footer">
                <p class="footer-text">
                    Estás recibiendo este correo desde de <strong>Opa App</strong>.
                </p>
                <div class="token-info">OPA Engine v1.0</div>
            </div>
        </div>
    </div>
</body>
</html>
    `;
}


export function getCommentEmailHtml(postTitle: string, userWhoCommented: string, commentContent: string, postUrl: string) {
    const content = `
        <h2>¡Nuevo comentario en tu post!</h2>
        <p>
            <strong>${userWhoCommented}</strong> ha comentado en tu publicación: 
            <em>"${postTitle}"</em>
        </p>
        <div class="styled-box">
            <p style="margin: 0; color: inherit;">${commentContent}</p>
        </div>
        <a href="${postUrl}" class="button">Ver comentario completo</a>
    `;
    return wrapHtml('Nuevo comentario', content);
}

export function getMentionEmailHtml(actorName: string, postTitle: string, postUrl: string) {
    const content = `
        <h2>Te han mencionado 🏷️</h2>
        <p>
            <strong>${actorName}</strong> te ha mencionado en la publicación: 
            <em>"${postTitle}"</em>
        </p>
        <a href="${postUrl}" class="button">Ver mención</a>
    `;
    return wrapHtml('Mención recibida', content);
}

export function getFollowEmailHtml(actorName: string, profileUrl: string) {
    const content = `
        <h2>Tienes un nuevo seguidor 👋</h2>
        <p>
            ¡Genial! <strong>${actorName}</strong> ahora te sigue en Opa App. Tu red técnica está creciendo.
        </p>
        <a href="${profileUrl}" class="button">Ver perfil de ${actorName}</a>
    `;
    return wrapHtml('Nuevo seguidor', content);
}

export function getAcceptedAnswerEmailHtml(postTitle: string, postUrl: string) {
    const content = `
        <h2>¡Pregunta Resuelta! ✅</h2>
        <p>
            La pregunta <em>"${postTitle}"</em> en la que participaste ha sido marcada como resuelta con una mejor respuesta.
        </p>
        <a href="${postUrl}" class="button">Ver solución</a>
    `;
    return wrapHtml('Pregunta Resuelta', content);
}

export function getNewPostEmailHtml(actorName: string, postTitle: string, postUrl: string) {
    const content = `
        <h2>Nuevo post de alguien que sigues 🚀</h2>
        <p>
            <strong>${actorName}</strong> acaba de publicar algo nuevo: <em>"${postTitle}"</em>.
        </p>
        <a href="${postUrl}" class="button">Leer publicación</a>
    `;
    return wrapHtml('Nueva publicación', content);
}

export function getAnnouncementEmailHtml(actorName: string, title: string, contentBody: string, url: string, type: string) {
    let icon = '📢';
    if (type === 'jam') icon = '🎵';
    if (type === 'event') icon = '📅';
    if (type === 'warning') icon = '⚠️';

    const content = `
        <h2>${icon} ${title}</h2>
        <p>
            <strong>${actorName}</strong> ha fijado un nuevo anuncio en el tablón de Opa App.
        </p>
        ${contentBody ? `
        <div class="styled-box">
            <p style="margin: 0; color: inherit;">${contentBody}</p>
        </div>` : ''}
        ${url ? `
        <a href="${url}" class="button">Ver Enlace del Anuncio</a>
        ` : ''}
        <p style="margin-top: 30px; font-size: 14px; text-align: center;">
            <a href="{{ .SiteURL }}" style="color: #71717a; text-decoration: underline;">Ir al Tablón de Opa</a>
        </p>
    `;
    return wrapHtml(`Nuevo Tablón: ${title}`, content);
}
