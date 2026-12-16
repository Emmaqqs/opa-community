import { NextResponse } from 'next/server';
import { v2 as cloudinary } from 'cloudinary';
import { createServerClient } from '@/lib/supabase/client';

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function POST(request: Request) {
    try {
        // 1. Authenticate user
        const authHeader = request.headers.get("Authorization");
        const token = authHeader?.split("Bearer ")[1];

        if (!token) {
            return NextResponse.json({ error: "No autorizado" }, { status: 401 });
        }

        const supabase = createServerClient(token);
        const { data: { user }, error: authError } = await supabase.auth.getUser();

        if (authError || !user) {
            return NextResponse.json({ error: "No autorizado" }, { status: 401 });
        }

        // 2. Parse form data
        const formData = await request.formData();
        const file = formData.get('file') as File;

        if (!file) {
            return NextResponse.json({ error: "No se proporcionó ningún archivo" }, { status: 400 });
        }

        // 3. Prevent huge files (> 5MB)
        if (file.size > 5 * 1024 * 1024) {
            return NextResponse.json({ error: "El archivo excede el límite de 5MB" }, { status: 400 });
        }

        // Must convert File to a buffer for Cloudinary's upload_stream
        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);

        // 4. Upload to Cloudinary using Promises
        const result = await new Promise((resolve, reject) => {
            const uploadStream = cloudinary.uploader.upload_stream(
                {
                    folder: 'opa_uploads',
                    tags: ['opa_draft'], // Optimizado: Se sube como borrador inicialmente
                    format: 'webp',
                    transformation: [
                        { width: 1200, crop: "limit" }, // Fix: Never bigger than 1200px
                        { quality: "auto" },            // Fix: Automatic compression
                        { fetch_format: "auto" }        // Fix: Best format
                    ],
                },
                (error, result) => {
                    if (error) reject(error);
                    else resolve(result);
                }
            );

            // Stream buffer to Cloudinary
            const { Readable } = require('stream');
            const readableStream = new Readable();
            readableStream.push(buffer);
            readableStream.push(null);
            readableStream.pipe(uploadStream);
        });

        // We return the secure URL safely to the client Markdown
        return NextResponse.json({ url: (result as any).secure_url }, { status: 200 });

    } catch (error: any) {
        console.error("Upload error:", error);
        return NextResponse.json({ error: "Error al subir la imagen" }, { status: 500 });
    }
}
