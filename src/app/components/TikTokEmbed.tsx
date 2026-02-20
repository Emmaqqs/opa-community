"use client";

import { useEffect, useState } from "react";

export default function TikTokEmbed({ url }: { url: string }) {
    const [videoId, setVideoId] = useState<string | null>(null);
    const [error, setError] = useState(false);

    useEffect(() => {
        // Try to match a standard TikTok video ID first (usually 18+ digits)
        const fullMatch = url.match(/tiktok\.com\/(?:.*\/video\/|@[\w.-]+\/video\/)?(\d{15,})/);
        if (fullMatch && fullMatch[1]) {
            setVideoId(fullMatch[1]);
            return;
        }

        // If it's a shortlink (vt.tiktok.com) we need to resolve it via API
        const fetchVideoId = async () => {
            try {
                const res = await fetch(`/api/oembed/tiktok?url=${encodeURIComponent(url)}`);
                if (!res.ok) throw new Error("Failed to fetch oEmbed");
                const data = await res.json();

                // embed_product_id is the real video ID
                if (data.embed_product_id) {
                    setVideoId(data.embed_product_id);
                } else {
                    setError(true);
                }
            } catch (err) {
                console.error("TikTok embed error:", err);
                setError(true);
            }
        };

        fetchVideoId();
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
        <span className="block w-full flex justify-center my-6">
            <iframe
                src={`https://www.tiktok.com/embed/v2/${videoId}`}
                style={{ width: '100%', maxWidth: '325px', height: '580px' }}
                frameBorder="0"
                allow="fullscreen"
                className="rounded-xl shadow-sm border border-zinc-200 dark:border-zinc-800 bg-black"
            ></iframe>
        </span>
    );
}
