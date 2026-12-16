import { NextResponse } from "next/server";

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const url = searchParams.get("url");

    if (!url) return NextResponse.json({ error: "Missing URL" }, { status: 400 });

    try {
        const res = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}&theme=dark`, {
            headers: {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
            }
        });
        if (!res.ok) throw new Error("Failed to fetch TikTok oembed");

        const data = await res.json();
        return NextResponse.json(data);
    } catch (err) {
        console.error("TikTok oembed edge case error:", err);
        return NextResponse.json({ error: "Failed to resolve TikTok url" }, { status: 500 });
    }
}
