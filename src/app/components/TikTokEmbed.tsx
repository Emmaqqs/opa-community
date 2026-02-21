"use client";

import { useEffect, useState, useRef } from "react";

export default function TikTokEmbed({ url }: { url: string }) {
    const [html, setHtml] = useState<string | null>(null);
    const [error, setError] = useState(false);
    const containerRef = useRef<HTMLSpanElement>(null);

    useEffect(() => {
        const fetchEmbed = async () => {
            try {
                const res = await fetch(`/api/oembed/tiktok?url=${encodeURIComponent(url)}`);
                if (!res.ok) throw new Error("Failed to fetch oEmbed");
                const data = await res.json();

                if (data.html) {
                    setHtml(data.html);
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

    useEffect(() => {
        if (html && containerRef.current) {
            // Reload TikTok widget script if it already exists, or inject it
            if ((window as any).tiktokEmbed) {
                // @ts-ignore
                window.tiktokEmbed.load();
            } else if (!document.querySelector('script[src="https://www.tiktok.com/embed.js"]')) {
                const script = document.createElement("script");
                script.src = "https://www.tiktok.com/embed.js";
                script.async = true;
                document.body.appendChild(script);
            }
        }
    }, [html]);

    if (error) {
        return (
            <span className="block w-full flex justify-center my-6">
                <span className="text-zinc-500 text-sm font-medium bg-red-50 dark:bg-red-900/10 px-4 py-2 rounded-lg text-red-500 border border-red-200 dark:border-red-900/30">
                    No se pudo resolver o cargar el video de TikTok ({url})
                </span>
            </span>
        );
    }

    if (!html) {
        return (
            <span className="block w-full flex justify-center my-6">
                <span className="block w-full max-w-[325px] h-[580px] bg-zinc-100 dark:bg-zinc-900 animate-pulse rounded-xl shadow-sm border border-zinc-200 dark:border-zinc-800 flex items-center justify-center">
                    <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Cargando TikTok...</span>
                </span>
            </span>
        );
    }

    return (
        <span 
            ref={containerRef}
            className="block w-full flex justify-center my-6 tiktok-embed-container"
            dangerouslySetInnerHTML={{ __html: html }}
        />
    );
}
