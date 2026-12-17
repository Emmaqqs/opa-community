# OPA

**Tu equipo ya resolvió este error. ¿Dónde quedó la solución?**

OPA empezó como un lugar para hacer preguntas técnicas en grupo. Fue creciendo hasta reunir un editor para escribir guías, un buscador en español, perfiles que puedes seguir y avisos que te llevan de vuelta a la conversación desde el teléfono.

Por ejemplo, alguien pregunta por qué su app se conecta a la base de datos en local y falla dentro de Docker. Un compañero pega su configuración y otro detecta la línea que faltaba. Dos semanas después, alguien busca el mensaje de error, encuentra el hilo con la solución arriba y guarda la publicación.

[Editor](src/app/create/page.tsx) · [Motor de búsqueda y feed](src/app/api/posts/route.ts) · [Modelo de datos](supabase/migrations/schema_init.sql) · [Historial](https://github.com/Emmaqqs/opa-community/commits/main/)

## Cuatro maneras de compartir algo

En OPA, una **discusión** sirve para contrastar ideas. Una **pregunta** permite marcar una respuesta como solución. Una **nota o wiki** da espacio para explicar un procedimiento largo. Un **recurso** puede ser ese video que resulta más claro que tres párrafos de texto.

Tras tres segundos sin teclear, el [editor](src/app/create/page.tsx) guarda el borrador en el navegador. Si estás preparando una guía, puedes previsualizar el Markdown, separar pasos con encabezados y pegar bloques de código. Al leerla, el [visor](src/app/components/MarkdownRenderer.tsx) resalta la sintaxis y genera los identificadores que usa el [índice navegable](src/app/components/TableOfContents.tsx). También reconoce menciones y enlaces de YouTube, Vimeo y TikTok.

## Qué pasa al aceptar una respuesta

1. El autor elige una respuesta. La [ruta de Next.js](src/app/api/posts/%5Bid%5D/accept-answer/route.ts) valida la sesión, comprueba la autoría y verifica que la publicación sea una pregunta.
2. La publicación guarda el identificador de la respuesta en `accepted_answer_id`. La [vista del hilo](src/app/post/%5Bslug%5D/page.tsx) coloca esa respuesta al principio, para que se pueda leer antes de recorrer los comentarios.
3. Al cambiar el identificador, un [trigger de PostgreSQL](supabase/migrations/schema_init.sql) crea una notificación para quien respondió. Si la persona aceptó su propia respuesta, omite el aviso.
4. Con el webhook de la base de datos configurado, [el servidor](src/app/api/webhooks/notifications/route.ts) recibe el evento, consulta los datos del hilo e intenta avisar por Firebase y por correo con Resend. Un fallo en el envío móvil no interrumpe el intento de correo.

Los votos y la respuesta aceptada resuelven preguntas distintas. Los votos influyen en qué publicaciones aparecen primero. La marca de solución la decide quien planteó la duda.

## Cómo se vuelve a encontrar una publicación

PostgreSQL reúne título y contenido en un campo de búsqueda de texto completo en español, con un índice GIN. La [API](src/app/api/posts/route.ts) combina esa búsqueda con categorías y tipo de publicación antes de paginar. Si filtras por Docker, las diez entradas de una página salen de esa categoría. Filtrar después de paginar podría dejarte una página casi vacía aunque hubiera muchas coincidencias más adelante.

El [feed](src/app/components/FeedManager.tsx) también cambia la forma de avanzar según el orden elegido. Para leer lo reciente basta la fecha de la última entrada. Para recorrer lo más votado se usan puntuación y fecha, porque varias publicaciones pueden tener los mismos votos. La vista de personas seguidas vuelve al orden cronológico.

## De la web al teléfono

Una de las partes más curiosas apareció al trabajar con el menú **Compartir** de Android. Si llega un video, OPA puede llevar el enlace al editor y conservar lo que ya estabas escribiendo. Si llega una invitación a una **Jam de Spotify**, [el receptor](src/app/components/PushManager.tsx) la dirige a los [anuncios del grupo](src/app/components/Announcements.tsx). Al activar una nueva sesión, [la base de datos](supabase/migrations/daily_jam.sql) desactiva la anterior.

Se puede seguir esa evolución en tres cambios del proyecto, desde el [visor de Markdown](https://github.com/Emmaqqs/opa-community/commit/79107eb399c8633956e73fa1217981eee0945d15) hasta el [sistema de anuncios](https://github.com/Emmaqqs/opa-community/commit/112f88139df5d6adc1c3458de7f6ee1dd56ef1ec) y la [integración de notificaciones y contenido compartido](https://github.com/Emmaqqs/opa-community/commit/ecaab7039315cfddec254e2a8f5bcd94045754ed).

## Desarrollo local

La versión publicada aquí incluye la aplicación web en **Next.js, React y TypeScript** y el código que se comunica con Capacitor. El proyecto nativo de Android y sus archivos de firma quedan fuera de esta distribución.

1. Crea un proyecto de prueba en Supabase. Revisa el [esquema inicial](supabase/migrations/schema_init.sql) y las [migraciones](supabase/migrations/). En una base vacía, crea la columna `post_type` antes de crear el índice `idx_posts_type` que la utiliza.
2. Copia [.env.example](.env.example) a `.env.local`. Configura `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y `NEXT_PUBLIC_SITE_URL`. Reserva `SUPABASE_SERVICE_ROLE_KEY` para el servidor.
3. Instala las dependencias con Node.js y npm desde la raíz del repositorio.

```sh
npm ci
npm run dev
```

Para probar el flujo principal, usa dos cuentas de prueba. Publica una pregunta con una palabra distintiva en el cuerpo, responde desde la otra cuenta y acepta la solución desde la primera. Busca esa palabra y vuelve a abrir el hilo.

Para las imágenes se usa Cloudinary. El envío de avisos externos requiere credenciales propias y un webhook de inserción sobre `notifications` dirigido a `/api/webhooks/notifications`. Antes de usar el proyecto con un grupo privado, revisa las políticas de lectura del esquema de ejemplo, que permiten consultar publicaciones activas.

<details>
<summary>English overview</summary>

OPA is a technical publishing space for developer groups. A question can keep its accepted answer at the top of a long thread. Notes support syntax highlighting and a table of contents, while Spanish full-text search makes solutions discoverable by words in the body. The same notification pipeline handles mentions, replies and accepted answers. The repository includes the web app and Capacitor integration code. Native Android packaging is separate.

</details>
