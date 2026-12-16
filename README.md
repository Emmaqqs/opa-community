# OPA

**Proyecto personal · Next.js, React y Supabase**

Una comunidad para publicar preguntas, comentar, votar y guardar entradas. El autor de una pregunta puede marcar una respuesta como aceptada.

[Rutas de publicaciones](src/app/api/posts) · [Esquema y políticas por usuario](supabase/migrations/schema_init.sql)

Esta edición reúne trabajo de varios colaboradores. El historial original se conserva por separado.

## Uso local

Copia `.env.example` como `.env.local` y completa las variables de las funciones que vas a usar. La versión web requiere un proyecto propio de Supabase. Revisa las migraciones y configura la URL y la clave pública. Las notificaciones, el correo y las imágenes dependen de proveedores externos. La aplicación Android queda fuera de esta edición.

```sh
npm ci
npm run dev
```
