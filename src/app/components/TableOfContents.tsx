"use client";

import { useEffect, useState } from "react";

interface TOCItem {
    id: string;
    text: string;
    level: number;
}

export default function TableOfContents({ onItemClick }: { onItemClick?: () => void }) {
    const [headings, setHeadings] = useState<TOCItem[]>([]);
    const [activeId, setActiveId] = useState<string>("");

    useEffect(() => {
        // Small delay to ensure headings are rendered by MarkdownRenderer
        const timer = setTimeout(() => {
            const elements = Array.from(document.querySelectorAll("h1[id], h2[id], h3[id]"))
                .map((elem) => ({
                    id: elem.id,
                    text: (elem as HTMLElement).innerText,
                    level: Number(elem.tagName.substring(1)),
                }));
            setHeadings(elements);
        }, 500);

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        setActiveId(entry.target.id);
                    }
                });
            },
            { rootMargin: "0% 0% -80% 0%" }
        );

        document.querySelectorAll("h1[id], h2[id], h3[id]").forEach((elem) => {
            observer.observe(elem);
        });

        return () => {
            clearTimeout(timer);
            observer.disconnect();
        };
    }, []);

    if (headings.length === 0) return null;

    return (
        <nav className="flex flex-col gap-4">
            <h4 className="text-xs font-black uppercase tracking-widest text-zinc-400">Tabla de Contenidos</h4>
            <ul className="flex flex-col gap-2">
                {headings.map((heading) => (
                    <li
                        key={heading.id}
                        style={{ paddingLeft: `${(heading.level - 1) * 12}px` }}
                    >
                        <a
                            href={`#${heading.id}`}
                            onClick={(e) => {
                                e.preventDefault();
                                document.getElementById(heading.id)?.scrollIntoView({ behavior: "smooth" });
                                if (onItemClick) onItemClick();
                            }}
                            className={`text-sm transition-colors block py-0.5 ${activeId === heading.id
                                ? "text-zinc-900 dark:text-white font-bold"
                                : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300"
                                }`}
                        >
                            {heading.text}
                        </a>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
