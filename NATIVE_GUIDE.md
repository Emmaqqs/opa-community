# 📱 OPA - Documentación de Configuración Móvil (PWA & Push)

Este documento detalla la arquitectura y pasos necesarios para mantener y desplegar el sistema de notificaciones y la integración nativa de OPA mediante **Capacitor**.

---

## 🏗️ Arquitectura del Sistema

La aplicación utiliza un enfoque híbrido:
1.  **Frontend**: Next.js (App Router) desplegado en **Vercel**.
2.  **Bridge Nativo**: **Capacitor** para envolver el sitio web en una App Android/iOS.
3.  **Notificaciones**: **Firebase Cloud Messaging (FCM)** gestionado mediante el SDK de Firebase Admin en el servidor y `@capacitor/push-notifications` en el cliente.
4.  **Base de Datos**: Tabla `user_devices` en **Supabase** para vincular UserIDs con tokens de FCM.

---

## 🔔 Sistema de Notificaciones Push

### 1. Flujo de Registro (Cliente)
El componente `PushManager.tsx` gestiona todo el ciclo de vida en el dispositivo:
-   **Solicitud de Permisos**: Se activa automáticamente al abrir la app con un delay de estabilidad. Para Android 13+, requiere el permiso `POST_NOTIFICATIONS` en el `AndroidManifest.xml`.
-   **Obtención de Token**: El plugin registra el dispositivo en FCM y recibe un token único.

### 2. Disparo de Notificaciones (Servidor)
Hemos implementado un sistema **Real-Time** mediante **Webhooks de Supabase**:
-   **Ubicación**: `src/app/api/webhooks/notifications/route.ts`
-   **Proceso**: Cada vez que se crea una notificación en Supabase, este webhook envía el mensaje vía Firebase Admin a todos los dispositivos registrados del usuario.

---

## 📲 Compartir Contenido (Share Target)

Para que OPA aparezca en el menú de "Compartir" de Android e Instagram/TikTok:
-   **Configuración Nativa**: El `AndroidManifest.xml` incluye un `intent-filter` para `action.SEND`.
-   **Captura de Datos**: El plugin `@capgo/capacitor-share-target` captura los datos (incluyendo arreglos tipo `texts` de TikTok).
-   **Redirección**: La app redirige forzosamente a `/create?intentInfo=[ENLACE]`.

---

## 🛠️ Comandos Esenciales de Mantenimiento

### Sincronización de Cambios
```powershell
npx cap copy android   # Copia solo los archivos web y config
npx cap sync android   # Sincroniza plugins y recursos nativos
```

### Generación de Iconos
```powershell
npx @capacitor/assets generate --android
```

---
*Documentación generada para el equipo de OPA el 03/03/2026.*
