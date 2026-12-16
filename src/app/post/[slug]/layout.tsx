import { Metadata } from "next";
import { createClient } from "@supabase/supabase-js";

type Props = {
    params: Promise<{ slug: string }>
}

export async function generateMetadata(
    { params }: Props
): Promise<Metadata> {
    const { slug } = await params;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

    const supabase = createClient(supabaseUrl, supabaseAnonKey);

    const { data: post } = await supabase
        .from('posts')
        .select(`
            title,
            content,
            profiles(username)
        `)
        .eq('slug', slug)
        .eq('is_deleted', false)
        .maybeSingle();

    if (!post) {
        return {
            title: 'Publicación no encontrada | OPA'
        }
    }

    // Clean up markdown characters for a clean description text
    const excerpt = post.content ? post.content.slice(0, 160).replace(/[#*`_\]\[]/g, '').trim() + '...' : 'Publicación técnica en OPA.';
    const authorName = (post.profiles as any)?.username || 'Autor';

    // Generar la URL para la imagen OG
    const ogImageUrl = `/api/og?title=${encodeURIComponent(post.title)}&author=${encodeURIComponent(authorName)}`;

    return {
        title: `${post.title} | OPA`,
        description: excerpt,
        openGraph: {
            title: post.title,
            description: excerpt,
            type: 'article',
            authors: [authorName],
            images: [
                {
                    url: ogImageUrl,
                    width: 1200,
                    height: 630,
                    alt: post.title,
                }
            ]
        },
        twitter: {
            card: 'summary_large_image',
            title: post.title,
            description: excerpt,
            images: [ogImageUrl],
        }
    }
}

export default function PostLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
