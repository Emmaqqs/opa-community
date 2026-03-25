import { NextResponse } from "next/server";
import { supabase, createServerClient } from "@/lib/supabase/client";
import { v2 as cloudinary } from 'cloudinary';

const cloudinaryConfig = {
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
};

// Only initialize Cloudinary if keys are present
if (cloudinaryConfig.cloud_name && cloudinaryConfig.api_key && cloudinaryConfig.api_secret) {
    cloudinary.config(cloudinaryConfig);
}

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search");
    const category = searchParams.get("category");
    const sort = searchParams.get("sort") || "hot"; // default to hot
    const follower = searchParams.get("follower"); // to filter by followed users
    const page = parseInt(searchParams.get("page") || "0");
    const limit = parseInt(searchParams.get("limit") || "10");
    const type = searchParams.get("type");

    // Query Builder
    let selectQuery = `
        *,
        profiles:user_id (*),
        votes(*),
        comments!post_id(count)
    `;

    // Only add inner join for categories if we need to filter, 
    // otherwise just fetch them normally to show on the card.
    if (category && category !== "Todos") {
        selectQuery += `, categories:post_categories!inner(categories!inner(*))`;
    } else {
        selectQuery += `, categories:post_categories(categories(*))`;
    }

    let query = supabase
        .from('posts')
        .select(selectQuery)
        .eq('is_deleted', false);

    if (category && category !== "Todos") {
        query = query.eq('categories.categories.name', category);
    }

    if (type && type !== "Todos" && type !== "all") {
        query = query.eq('post_type', type);
    }

    // Follower Feed explicitly forces "new" sort behavior
    const isNewSort = sort === 'new' || !!follower;

    // Sort order
    if (isNewSort) {
        query = query.order('created_at', { ascending: false });
    } else {
        // Trending/Hot feed 
        // Force vote_score primarily, so negative posts don't overshadow top positive ones
        query = query.order('vote_score', { ascending: false }).order('created_at', { ascending: false });
    }

    // Follower Feed
    if (follower) {
        const { data: follows } = await supabase
            .from('follows')
            .select('following_id')
            .eq('follower_id', follower);
        const followingIds = follows?.map(f => f.following_id) || [];
        // If not following anyone, ensure it returns empty
        if (followingIds.length > 0) {
            query = query.in('user_id', followingIds);
        } else {
            query = query.in('user_id', ['00000000-0000-0000-0000-000000000000']); // Force empty
        }
    }

    // FTS Search
    if (search) {
        query = query.textSearch('fts', search, { config: 'spanish', type: 'websearch' });
    }

    // Category Filter (Server-side)
    // Now done natively via inner join in Supabase
    // so pagination will accurately grab 10 matching posts.

    const cursorDate = searchParams.get("cursor_date");
    const cursorScore = searchParams.get("cursor_score");

    // Pagination
    if (cursorDate) {
        if (isNewSort) {
            query = query.lt('created_at', cursorDate);
        } else if (cursorScore) {
            // For hot/trending feed, cursor is both score and date
            query = query.or(`vote_score.lt.${cursorScore},and(vote_score.eq.${cursorScore},created_at.lt.${cursorDate})`);
        }
    } else {
        // Fallback to offset pagination if no cursor provided (e.g. initial load)
        const from = page * limit;
        const to = from + limit - 1;
        query = query.range(from, to);
    }

    // Always limit to the requested amount
    query = query.limit(limit);

    const { data, error } = await query;

    if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Process data
    let posts = data.map((post: any) => {
        const flattenedCategories = post.categories?.map((c: any) => c.categories).filter(Boolean) || [];
        // Use cached vote_score, fallback to calculation if null (for old posts)
        const score = post.vote_score !== null ? post.vote_score : (post.votes?.reduce((acc: number, v: any) => acc + v.value, 0) || 0);

        const commentsCount = post.comments?.[0]?.count || 0;

        return {
            ...post,
            categories: flattenedCategories,
            score,
            comments_count: commentsCount
        };
    });

    return NextResponse.json(posts);
}

export async function POST(request: Request) {
    const authHeader = request.headers.get("Authorization");
    const token = authHeader?.split("Bearer ")[1];
    const supabaseServer = createServerClient(token);

    const body = await request.json();
    const { title, content, user_id, category_ids, post_type } = body;

    if (!title || !content || !user_id || !category_ids) {
        return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    try {
        // 1. Insert the post
        const { data: post, error: postError } = await supabaseServer
            .from('posts')
            .insert([{ title, content, user_id, post_type: post_type || 'discussion' }])
            .select()
            .single();

        if (postError) throw postError;

        // 2. Insert post_categories
        const postCategories = category_ids.map((id: number) => ({
            post_id: post.id,
            category_id: id
        }));

        const { error: catError } = await supabaseServer
            .from('post_categories')
            .insert(postCategories);

        if (catError) throw catError;

        // 3. Mark Cloudinary images as published to avoid orphan cleanup deletion
        try {
            // Find all Cloudinary URLs in the markdown content
            const cloudinaryUrls = content.match(/https:\/\/res\.cloudinary\.com\/[^) \n]+/g) || [];

            if (cloudinaryUrls.length > 0 && cloudinary.config().cloud_name) {
                // Extract public IDs from URLs
                const publicIds = cloudinaryUrls.map((url: string) => {
                    // Typical URL: https://res.cloudinary.com/<cloud_name>/image/upload/v12345/opa_uploads/abcde.webp
                    // The public ID is "opa_uploads/abcde" (everything after /upload/ and any version prefix, before the extension)
                    const parts = url.split('/upload/');
                    if (parts.length > 1) {
                        const pathString = parts[1]; // e.g., v12345/opa_uploads/abcde.webp OR opa_uploads/abcde.webp
                        let pathWithoutVersion = pathString.replace(/^v\d+\//, '');
                        return pathWithoutVersion.substring(0, pathWithoutVersion.lastIndexOf('.'));
                    }
                    return null;
                }).filter(Boolean);

                if (publicIds.length > 0) {
                    // Re-tag these specific images from 'opa_draft' to 'opa_published'
                    await cloudinary.uploader.replace_tag('opa_published', publicIds);
                }
            }
        } catch (imgError) {
            console.error("Error tagging published images:", imgError);
            // We don't block the post creation if tagging fails
        }

        return NextResponse.json(post, { status: 201 });
    } catch (error: any) {
        console.error("DEBUG: Error in POST /api/posts:", {
            message: error.message,
            code: error.code,
            details: error.details,
            hint: error.hint,
            stack: error.stack
        });
        return NextResponse.json({ 
            error: error.message,
            details: error.details,
            hint: error.hint 
        }, { status: 500 });
    }
}
