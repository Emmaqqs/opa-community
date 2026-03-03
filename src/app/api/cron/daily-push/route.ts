import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase/client';
import { messaging } from '@/lib/firebase-admin';

// Vercel recomienda mantener las crons rápidas, para un millón de usuarios 
// se usaría batching, pero aquí tiraremos a todos los de la app:
export async function GET(request: Request) {
    try {
        // 1. Verificar Seguridad de Vercel Cron. 
        // Vercel envía un header secreto 'Authorization' configurado en tu panel.
        const authHeader = request.headers.get('authorization');
        // TEMP: Comentado para que el usuario pueda probar el endpoint manualmente desde el navegador
        // if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
        //     return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        // }

        if (!messaging) {
            throw new Error('Firebase Admin no está inicializado.');
        }

        // 2. Extraer todos los FCM Tokens activos de la base de datos Supabase
        const { data: devices, error } = await supabase
            .from('user_devices')
            .select('fcm_token');

        if (error) throw error;
        if (!devices || devices.length === 0) {
            return NextResponse.json({ message: 'No devices found to push' }, { status: 200 });
        }

        // Filtramos tokens vacios por las dudas
        const tokens = devices.map(d => d.fcm_token).filter(Boolean);

        // 3. Crear el mensaje de datos (Silencioso en Capacitor)
        // Cuando FCM recibe un mensaje solo con "data" y sin llave "notification", no muestra un popup visual,
        // pero despierta el proceso en 'pushNotificationReceived'.
        const payload = {
            tokens: tokens,
            data: {
                action: 'SYNC_BACKGROUND_DATA',
                trigger_time: new Date().toISOString()
            },
            android: {
                priority: "high" // Requerido para despertar en estado Doze
            },
            apns: {
                headers: {
                    "apns-priority": "5" // Background Apple APNS require prioridad baja
                },
                payload: {
                    aps: {
                        "content-available": 1 // Obligacion Apple Background Fetch
                    }
                }
            }
        };

        // 4. Disparar los Mensajes con SendEachForMulticast
        // Enviamos a todos (Máximo 500 por lote, si tienes más tendrías que dividirlos)
        const response = await messaging.sendEachForMulticast(payload as any);

        // Logueamos y limpiamos basura si Firebase dice que tokens están caducos:
        const failedTokens: string[] = [];
        response.responses.forEach((res, idx) => {
            if (!res.success && res.error) {
                if (res.error.code === 'messaging/invalid-registration-token' ||
                    res.error.code === 'messaging/registration-token-not-registered') {
                    failedTokens.push(tokens[idx]);
                }
            }
        });

        // 5. Borrado de limpieza proactivo
        if (failedTokens.length > 0) {
            await supabase.from('user_devices').delete().in('fcm_token', failedTokens);
        }

        return NextResponse.json({
            message: 'Daily background push sent',
            successCount: response.successCount,
            failureCount: response.failureCount,
            deletedStaleTokens: failedTokens.length
        }, { status: 200 });

    } catch (err: any) {
        console.error('Error in daily-push cron:', err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
