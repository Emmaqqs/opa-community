import { NextResponse } from "next/server";
import { MOCK_POSTS } from "@/lib/mock-db";

export async function GET() {
    // Simulate delay
    await new Promise((resolve) => setTimeout(resolve, 500));

    return NextResponse.json(MOCK_POSTS);
}
