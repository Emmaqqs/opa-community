"use client";

import dynamic from "next/dynamic";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import CopyButton from "./CopyButton";
import DOMPurify from "isomorphic-dompurify";
import { authService } from "@/lib/auth";
import TikTokEmbed from "./TikTokEmbed";
import { visit } from "unist-util-visit";
import { memo } from "react";

const SyntaxHighlighter = dynamic(() => import("react-syntax-highlighter").then(mod => mod.Prism), { ssr: false });
interface MarkdownRendererProps {
    content: string;
}

function remarkMentions() {
    return (tree: any) => {
        visit(tree, 'text', (node, index, parent) => {
            const regex = /(^|\s)@(\w+)/g;
            if (!regex.test(node.value) || !parent) return;

            regex.lastIndex = 0;
            const newChildren: any[] = [];
            let lastIndex = 0;
            let match;

            while ((match = regex.exec(node.value)) !== null) {
                const space = match[1];
                const username = match[2];
                const start = match.index;
                const end = regex.lastIndex;

                if (start > lastIndex) {
                    newChildren.push({ type: 'text', value: node.value.slice(lastIndex, start) });
                }

                if (space) {
                    newChildren.push({ type: 'text', value: space });
                }

                newChildren.push({
                    type: 'link',
                    url: `/profile/${username}`,
                    children: [{ type: 'text', value: `@${username}` }]
                });

                lastIndex = end;
            }

            if (lastIndex < node.value.length) {
                newChildren.push({ type: 'text', value: node.value.slice(lastIndex) });
            }

            if (typeof index === 'number') {
                parent.children.splice(index, 1, ...newChildren);
                return index + newChildren.length;
            }
        });
    };
}

const MarkdownRenderer = memo(function MarkdownRenderer({ content }: MarkdownRendererProps) {
    // Helper to slugify text for IDs
    const slugify = (text: string) => {
        return text
            .toLowerCase()
            .replace(/[^\w\s-]/g, '')
            .replace(/[\s_-]+/g, '-')
            .replace(/^-+|-+$/g, '');
    };

    // Sanitize content before passing to ReactMarkdown
    const sanitizedContent = DOMPurify.sanitize(content, {
        USE_PROFILES: { html: true },
        ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a', 'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'blockquote', 'code', 'pre', 'span', 'br', 'hr', 'img', 'table', 'thead', 'tbody', 'tr', 'th', 'td'],
        ALLOWED_ATTR: ['href', 'target', 'rel', 'src', 'alt', 'title', 'class', 'id']
    });

    return (
        <div className="prose prose-zinc dark:prose-invert max-w-none prose-pre:bg-transparent prose-pre:p-0 overflow-x-hidden break-words">
            <ReactMarkdown
                remarkPlugins={[remarkGfm, remarkMentions]}
                components={{
                    code({ node, inline, className, children, ...props }: any) {
                        const match = /language-(\w+)/.exec(className || "");
                        const codeContent = String(children).replace(/\n$/, "");

                        return !inline && match ? (
                            <div className="rounded-xl overflow-hidden my-6 border border-zinc-200 dark:border-zinc-800 shadow-sm">
                                <div className="bg-zinc-100 dark:bg-zinc-800 px-4 py-2 border-b border-zinc-200 dark:border-zinc-700 flex justify-between items-center">
                                    <span className="text-xs font-mono text-zinc-500">{match[1]}</span>
                                    <CopyButton content={codeContent} />
                                </div>
                                <div className="max-w-full overflow-x-auto scrollbar-thin">
                                    <SyntaxHighlighter
                                        {...props}
                                        style={vscDarkPlus}
                                        language={match[1]}
                                        PreTag="div"
                                        className="!m-0 !bg-zinc-950 !p-4 text-sm"
                                    >
                                        {codeContent}
                                    </SyntaxHighlighter>
                                </div>
                            </div>
                        ) : (
                            <code className={`${className} bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded text-zinc-900 dark:text-zinc-100 font-mono text-[0.9em]`} {...props}>
                                {children}
                            </code>
                        );
                    },
                    // Custom header styles with IDs for TOC
                    h1: ({ children }) => {
                        const id = slugify(String(children));
                        return <h1 id={id} className="text-3xl font-extrabold tracking-tight mb-6 scroll-mt-20">{children}</h1>;
                    },
                    h2: ({ children }) => {
                        const id = slugify(String(children));
                        return <h2 id={id} className="text-2xl font-bold tracking-tight mt-10 mb-4 scroll-mt-20">{children}</h2>;
                    },
                    h3: ({ children }) => {
                        const id = slugify(String(children));
                        return <h3 id={id} className="text-xl font-bold tracking-tight mt-8 mb-3 scroll-mt-20">{children}</h3>;
                    },
                    // Custom blockquote (Alert style)
                    blockquote: ({ children }) => (
                        <div className="border-l-4 border-zinc-300 dark:border-zinc-700 pl-6 my-6 italic text-zinc-600 dark:text-zinc-400">
                            {children}
                        </div>
                    ),
                    // Custom link and Auto-embeds
                    a: ({ href, children, ...props }) => {
                        // Check if it's a bare link (text equals href)
                        const isBareLink = String(children) === href;

                        if (href && isBareLink) {
                            // YouTube
                            const ytMatch = href.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
                            if (ytMatch) {
                                return (
                                    <span className="block aspect-video w-full my-6 rounded-xl overflow-hidden shadow-sm border border-zinc-200 dark:border-zinc-800 bg-black">
                                        <iframe
                                            width="100%"
                                            height="100%"
                                            src={`https://www.youtube.com/embed/${ytMatch[1]}`}
                                            title="YouTube video player"
                                            frameBorder="0"
                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                            allowFullScreen
                                        ></iframe>
                                    </span>
                                );
                            }

                            // Vimeo
                            const vimeoMatch = href.match(/(?:vimeo\.com\/)(\d+)/);
                            if (vimeoMatch) {
                                return (
                                    <span className="block aspect-video w-full my-6 rounded-xl overflow-hidden shadow-sm border border-zinc-200 dark:border-zinc-800 bg-black">
                                        <iframe
                                            src={`https://player.vimeo.com/video/${vimeoMatch[1]}`}
                                            width="100%"
                                            height="100%"
                                            frameBorder="0"
                                            allow="autoplay; fullscreen; picture-in-picture"
                                            allowFullScreen
                                        ></iframe>
                                    </span>
                                );
                            }

                            // TikTok (Admite links largos, urls acortadas tipo vt/vm.tiktok.com)
                            const tiktokMatch = href.match(/tiktok\.com\/(?:.*\/video\/|@[\w.-]+\/video\/)?(\d+)/) || href.match(/(?:vt|vm)\.tiktok\.com\/(\w+)/);
                            if (tiktokMatch) {
                                return <TikTokEmbed url={href} />
                            }

                            // Native Video (.mp4, .webm, .ogg)
                            if (href.match(/\.(mp4|webm|ogg)(?:[?#].*)?$/i)) {
                                return (
                                    <span className="block w-full my-6 rounded-xl overflow-hidden shadow-sm border border-zinc-200 dark:border-zinc-800 bg-black flex justify-center">
                                        <video controls className="w-full max-h-[400px] sm:max-h-[600px] object-contain">
                                            <source src={href} />
                                            Tu navegador no soporta el tag de video.
                                        </video>
                                    </span>
                                );
                            }

                            // Auto-embed bare Image URLs (.png, .jpg, .jpeg, .gif, .webp, .avif)
                            if (href.match(/\.(png|jpe?g|gif|webp|avif)(?:[?#].*)?$/i)) {
                                return (
                                    <span className="block w-full my-6 flex justify-center">
                                        <img
                                            src={href}
                                            alt="Imagen incrustada"
                                            className="max-w-full max-h-[600px] object-contain rounded-xl shadow-sm border border-zinc-200 dark:border-zinc-800"
                                            loading="lazy"
                                        />
                                    </span>
                                );
                            }
                        }

                        // Mentions
                        if (href?.startsWith('/profile/')) {
                            return (
                                <a href={href} className="text-blue-600 dark:text-blue-400 font-bold bg-blue-50 dark:bg-blue-900/30 px-1.5 py-0.5 rounded hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors no-underline">
                                    {children}
                                </a>
                            );
                        }
                        return (
                            <a href={href} target="_blank" rel="noopener noreferrer" className="text-zinc-900 dark:text-zinc-100 font-medium underline underline-offset-4 decoration-zinc-300 hover:decoration-zinc-900 transition-colors break-all" {...props}>
                                {children}
                            </a>
                        );
                    },
                    // Custom tables
                    table: ({ children }) => (
                        <div className="overflow-x-auto my-8 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-sm">
                            <table className="w-full text-left text-sm text-zinc-600 dark:text-zinc-400 m-0 border-collapse">
                                {children}
                            </table>
                        </div>
                    ),
                    thead: ({ children }) => (
                        <thead className="bg-zinc-100 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 uppercase text-xs font-black tracking-wider">
                            {children}
                        </thead>
                    ),
                    tbody: ({ children }) => (
                        <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                            {children}
                        </tbody>
                    ),
                    tr: ({ children }) => <tr className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-colors m-0 p-0 border-0">{children}</tr>,
                    th: ({ children }) => <th className="px-6 py-4 m-0 font-black border-0">{children}</th>,
                    td: ({ children }) => <td className="px-6 py-4 m-0 font-medium border-0">{children}</td>,
                    // Style standard markdown images ![alt](url)
                    img: (props) => (
                        <span className="block w-full my-6 flex justify-center">
                            <img
                                {...props}
                                className="max-w-full max-h-[600px] object-contain rounded-xl shadow-sm border border-zinc-200 dark:border-zinc-800"
                                loading="lazy"
                            />
                        </span>
                    ),
                }}
            >
                {sanitizedContent}
            </ReactMarkdown>
        </div>
    );
});

export default MarkdownRenderer;
