"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import CopyButton from "./CopyButton";
import DOMPurify from "isomorphic-dompurify";
import { visit } from "unist-util-visit";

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

export default function MarkdownRenderer({ content }: MarkdownRendererProps) {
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
        <div className="prose prose-zinc dark:prose-invert max-w-none prose-pre:bg-transparent prose-pre:p-0">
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
                    // Custom link
                    a: ({ href, children, ...props }) => {
                        if (href?.startsWith('/profile/')) {
                            return (
                                <a href={href} className="text-blue-600 dark:text-blue-400 font-bold bg-blue-50 dark:bg-blue-900/30 px-1.5 py-0.5 rounded hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors no-underline">
                                    {children}
                                </a>
                            );
                        }
                        return (
                            <a href={href} target="_blank" rel="noopener noreferrer" className="text-zinc-900 dark:text-zinc-100 font-medium underline underline-offset-4 decoration-zinc-300 hover:decoration-zinc-900 transition-colors" {...props}>
                                {children}
                            </a>
                        );
                    },
                }}
            >
                {sanitizedContent}
            </ReactMarkdown>
        </div>
    );
}
