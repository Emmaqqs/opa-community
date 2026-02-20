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
        .single();

    if (!post) {
        return {
            title: 'Publicación no encontrada | OPA'
        }
    }

    // Clean up markdown characters for a clean description text
    const excerpt = post.content ? post.content.slice(0, 160).replace(/[#*`_\]\[]/g, '').trim() + '...' : 'Publicación técnica en OPA.';

    return {
        title: `${post.title} | OPA`,
        description: excerpt,
        openGraph: {
            title: post.title,
            description: excerpt,
            type: 'article',
            authors: [(post.profiles as any)?.username || 'Autor'],
        },
        twitter: {
            card: 'summary_large_image',
            title: post.title,
            description: excerpt,
        }
    }
}

export default function PostLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
