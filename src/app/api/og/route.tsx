import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';

export const runtime = 'edge';

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);

        // Extrayendo los parámetros del enlace
        const title = searchParams.get('title') || 'Publicación en OPA';
        const author = searchParams.get('author') || '';

        return new ImageResponse(
            (
                <div
                    style={{
                        height: '100%',
                        width: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        backgroundColor: '#09090b', // zinc-950
                        padding: '80px',
                        fontFamily: 'sans-serif',
                    }}
                >
                    {/* Logo / Brand Header */}
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '20px',
                        }}
                    >
                        <div
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: '60px',
                                height: '60px',
                                backgroundColor: '#ffffff',
                                color: '#000000',
                                fontSize: '40px',
                                fontWeight: '900',
                                borderRadius: '16px',
                            }}
                        >
                            O
                        </div>
                        <span style={{ color: '#ffffff', fontSize: '32px', fontWeight: '900', letterSpacing: '-0.05em' }}>
                            OPA
                        </span>
                    </div>

                    {/* Main Title Area */}
                    <div
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '20px',
                        }}
                    >
                        <h1
                            style={{
                                fontSize: '70px',
                                fontWeight: '900',
                                color: '#ffffff',
                                lineHeight: 1.1,
                                letterSpacing: '-0.02em',
                                margin: 0,
                                maxWidth: '900px'
                            }}
                        >
                            {title}
                        </h1>

                        {author && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginTop: '20px' }}>
                                <div
                                    style={{
                                        display: 'flex',
                                        fontSize: '32px',
                                        fontWeight: '600',
                                        color: '#a1a1aa', // zinc-400
                                    }}
                                >
                                    escrito por
                                </div>
                                <div
                                    style={{
                                        display: 'flex',
                                        fontSize: '32px',
                                        fontWeight: 'bold',
                                        color: '#ffffff', // zinc-400
                                        backgroundColor: '#27272a', // zinc-800
                                        padding: '10px 24px',
                                        borderRadius: '100px'
                                    }}
                                >
                                    @{author}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            ),
            {
                width: 1200,
                height: 630,
            }
        );
    } catch (e: any) {
        console.error(e);
        return new Response('Failed to generate image', { status: 500 });
    }
}
