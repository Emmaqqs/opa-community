"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

interface CopyButtonProps {
    content: string;
}

export default function CopyButton({ content }: CopyButtonProps) {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(content);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error("Failed to copy!", err);
        }
    };

    return (
        <button
            onClick={handleCopy}
            className="p-1.5 rounded-md hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 flex items-center gap-1.5"
            title="Copiar código"
        >
            {copied ? (
                <>
                    <Check size={14} className="text-green-600 dark:text-green-400" />
                    <span className="text-[10px] font-bold">Copiado</span>
                </>
            ) : (
                <>
                    <Copy size={14} />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Copiar</span>
                </>
            )}
        </button>
    );
}
