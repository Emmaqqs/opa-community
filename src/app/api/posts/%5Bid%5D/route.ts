import { NextResponse } from "next/server";
import { MOCK_POSTS, MOCK_COMMENTS } from "@/lib/mock-db";

export async function GET(
    request: Request,
    { params }: { params: { id: string } }
) {
    // Simulate delay
    await new Promise((resolve) => setTimeout(resolve, 500));

    const post = MOCK_POSTS.find((p) => p.id === params.id);

    if (!post) {
        return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    const comments = MOCK_COMMENTS.filter((c) => c.post_id === params.id);

    return NextResponse.json({
        ...post,
        comments,
    });
}
