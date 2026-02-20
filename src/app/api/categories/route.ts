import { NextResponse } from "next/server";
import { MOCK_CATEGORIES } from "@/lib/mock-db";

export async function GET() {
    // Simulate delay
    await new Promise((resolve) => setTimeout(resolve, 300));

    return NextResponse.json(MOCK_CATEGORIES);
}

export async function POST(request: Request) {
    const body = await request.json();
    const { name } = body;

    if (!name) {
        return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }

    const newCategory = {
        id: Math.floor(Math.random() * 1000) + 10,
        name,
        parent_id: null,
        created_at: new Date().toISOString()
    };

    // In a real app, we would push to the DB. Here we just return it.
    return NextResponse.json(newCategory, { status: 201 });
}
