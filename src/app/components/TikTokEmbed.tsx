"use client";

import { useEffect, useState, useRef } from "react";

export default function TikTokEmbed({ url }: { url: string }) {
    const [videoId, setVideoId] = useState<string | null>(null);
    const [error, setError] = useState(false);

    useEffect(() => {
        const fetchEmbed = async () => {
            try {
                const res = await fetch(`/api/oembed/tiktok?url=${encodeURIComponent(url)}`);
                if (!res.ok) throw new Error("Failed to fetch oEmbed");
                const data = await res.json();

                // Get the real video ID from TikTok's oEmbed response
                if (data.embed_product_id) {
                    setVideoId(data.embed_product_id);
                } else if (data.html) {
                    // Fallback to searching the html for the video ID if embed_product_id is missing
                    const match = data.html.match(/video\/(\d+)/) || data.html.match(/data-video-id="(\d+)"/);
                    if (match) {
                        setVideoId(match[1]);
                    } else {
                        setError(true);
                    }
                } else {
                    setError(true);
                }
            } catch (err) {
                console.error("TikTok embed error:", err);
                setError(true);
            }
        };

        fetchEmbed();
    }, [url]);

    if (error) {
        return (
            <span className="block w-full flex justify-center my-6">
                <span className="text-zinc-500 text-sm font-medium bg-red-50 dark:bg-red-900/10 px-4 py-2 rounded-lg text-red-500 border border-red-200 dark:border-red-900/30">
                    No se pudo resolver o cargar el video de TikTok ({url})
                </span>
            </span>
        );
    }

    if (!videoId) {
        return (
            <span className="block w-full flex justify-center my-6">
                <span className="block w-full max-w-[325px] h-[580px] bg-zinc-100 dark:bg-zinc-900 animate-pulse rounded-xl shadow-sm border border-zinc-200 dark:border-zinc-800 flex items-center justify-center">
                    <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Cargando TikTok...</span>
                </span>
            </span>
        );
    }

    return (
        <span className="block w-full flex justify-center my-6 relative">
            <iframe
                src={`https://www.tiktok.com/embed/v2/${videoId}?lang=es-ES&theme=dark`}
                className="w-full max-w-[325px] h-[580px] sm:h-[650px] md:h-[720px] rounded-xl overflow-hidden bg-black shadow-sm"
                frameBorder="0"
                allow="autoplay; fullscreen; picture-in-picture"
            />
        </span>
    );
}
