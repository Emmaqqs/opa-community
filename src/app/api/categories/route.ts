import { NextResponse } from "next/server";
import { MOCK_CATEGORIES } from "@/lib/mock-db";

export async function GET() {
    // Simulate delay
    await new Promise((resolve) => setTimeout(resolve, 300));

    return NextResponse.json(MOCK_CATEGORIES);
}
