import { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: 'OPA - Publicaciones Privadas',
        short_name: 'OPA',
        description: 'Plataforma técnica para grupos privados',
        start_url: '/',
        display: 'standalone',
        background_color: '#09090b', // Zinc-950
        theme_color: '#09090b',
        orientation: 'portrait',
        icons: [
            {
                src: '/opa-logo.png',
                sizes: '192x192',
                type: 'image/png',
            },
            {
                src: '/opa-logo.png',
                sizes: '512x512',
                type: 'image/png',
            }
        ],
    }
}
