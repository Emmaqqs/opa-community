import * as admin from 'firebase-admin';

if (!admin.apps.length) {
    try {
        let serviceAccount: any = null;

        // Intentamos cargar el string del service account
        const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT;

        if (serviceAccountString) {
            try {
                // Next.js sometimes over-escapes env strings, we handle both raw and parsed
                serviceAccount = typeof serviceAccountString === 'string'
                    ? JSON.parse(serviceAccountString)
                    : serviceAccountString;
            } catch (e: any) {
                console.error("No se pudo parsear FIREBASE_SERVICE_ACCOUNT como JSON puro.", e.message);
                // Si falla el parseo, tal vez las llaves individuales estén disponibles (Opción B común)
            }
        } else if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_PRIVATE_KEY && process.env.FIREBASE_CLIENT_EMAIL) {
            // Opción de Respaldo por si pegaron las variables sueltas
            serviceAccount = {
                projectId: process.env.FIREBASE_PROJECT_ID,
                privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'), // Fix para los saltos de linea RSA
                clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
            };
        }

        if (serviceAccount) {
            admin.initializeApp({
                credential: admin.credential.cert(serviceAccount)
            });
            console.log('Firebase Admin SDK inicializado exitosamente.');
        } else {
            console.warn('Faltan credenciales de FIREBASE en .env.local para inicializar Push Notifications.');
        }
    } catch (error) {
        console.error('Error fatal inicializando Firebase Admin SDK:', error);
    }
}

export const adminAuth = admin.apps.length ? admin.auth() : null;
export const messaging = admin.apps.length ? admin.messaging() : null;
