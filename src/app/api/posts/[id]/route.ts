import { NextResponse } from "next/server";
import { MOCK_POSTS, MOCK_COMMENTS } from "@/lib/mock-db";

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    // Simulate delay
    await new Promise((resolve) => setTimeout(resolve, 500));

    const { id } = await params;
    const post = MOCK_POSTS.find((p) => p.id === id);

    if (!post) {
        return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    const comments = MOCK_COMMENTS.filter((c) => c.post_id === id);

    return NextResponse.json({
        ...post,
        comments,
    });
}
