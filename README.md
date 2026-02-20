# OPA - Plataforma de Comunidad Estilo Reddit

Opa es una plataforma moderna para compartir y descubrir contenido, construida con **Next.js 15** y **Supabase**. Está diseñada para ser rápida, segura y SEO-friendly.

## 🚀 Arquitectura Tecnológica

La aplicación utiliza un esquema de **Hybrid Web App**:
- **Frontend**: Next.js (App Router) con React 19.
- **Estilos**: Vanilla CSS con variables modernas para modo oscuro/claro.
- **Backend**: Next.js API Routes (servidor intermedio) que se comunican con Supabase.
- **Base de Datos**: PostgreSQL alojado en Supabase con Row Level Security (RLS).

---

## 🛡️ Supabase: Políticas y Seguridad (RLS)

La seguridad no se maneja solo en el código, sino directamente en la base de datos mediante **Row Level Security**.

### ¿Cómo funciona RLS en este proyecto?
Cada petición que llega al servidor lleva un **Token JWT** del usuario. Supabase valida este token y decide si el usuario puede realizar la acción.

#### Principales Políticas:
- **Posts & Comentarios**: Lectura pública, pero la creación/edición requiere estar autenticado (`auth.uid() = user_id`).
- **Votos**: Los usuarios pueden ver todos los votos, pero solo pueden insertar o borrar los suyos propios.
- **Notificaciones**: Solo el dueño de la notificación puede verla o marcarla como leída.

### Triggers y Automatización (El "Cerebro" de la DB)
Para ahorrar recursos y mejorar el rendimiento, hemos movido la lógica pesada a **PostgreSQL Triggers**:
- **Cache de Votos**: Una columna `vote_score` en la tabla `posts` se actualiza automáticamente cada vez que alguien vota. Esto hace que el feed cargue instantáneamente sin cálculos extra.
- **Generación de Slugs**: Se genera una URL amigable (ej: `/post/mi-titulo-123`) automáticamente al crear un post.
- **Sistema de Notificaciones**: Cuando alguien comenta o vota tu post, el Trigger inserta una notificación con permisos de superusuario (`SECURITY DEFINER`).

---

## 🏗️ Implementación con Next.js

### 1. Autenticación
Utilizamos `supabase-js` para manejar sesiones. El cliente de autenticación está centralizado en `src/lib/auth.ts`, permitiendo:
- Actualizar perfiles (username, avatar).
- Obtener tokens seguros para las llamadas al API.

### 2. API Routes (Consumo de Supabase)
En lugar de llamar a Supabase directamente desde el navegador (que expondría demasiada lógica), usamos rutas en `/api/*`:
- **GET /api/posts**: Maneja búsqueda Full-Text Search (FTS) en español, filtros por categoría y paginación por rangos.
- **POST /api/posts/[id]/vote**: Procesa el voto y devuelve el puntaje sincronizado del servidor.
- **GET /api/notifications**: Obtiene las notificaciones del usuario actual.

### 3. Routing e Interacción
- **URLs Amigables**: Usamos `@params.slug` en las rutas de Next.js para una mejor experiencia de usuario y SEO.
- **Hidratación y Estado**: Los componentes como `PostCard` usan estados optimistas para que los votos se sientan instantáneos, sincronizándose con el servidor en segundo plano.

---

## 🛠️ Configuración Local

1. Clona el repositorio.
2. Crea un archivo `.env` con tus credenciales:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=tu_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=tu_key
   SUPABASE_SERVICE_ROLE_KEY=tu_key_secreta (solo para triggers/admin)
   ```
3. Ejecuta las migraciones en `supabase/migrations/schema_init.sql`.
4. Instala y corre:
   ```bash
   npm install
   npm run dev
   ```

---
