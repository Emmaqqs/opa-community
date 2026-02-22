"use client";

import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase/client";
import { authService, User } from "@/lib/auth";
import { ImagePlus, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

interface MentionTextareaProps {
    value: string;
    onChange: (val: string) => void;
    placeholder?: string;
    disabled?: boolean;
    className?: string;
}

export default function MentionTextarea({ value, onChange, placeholder, disabled, className }: MentionTextareaProps) {
    const [suggestions, setSuggestions] = useState<any[]>([]);
    const [mentionQuery, setMentionQuery] = useState<string | null>(null);
    const [cursorPosition, setCursorPosition] = useState(0);

    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Watch for @ typing
    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const val = e.target.value;
        const cursor = e.target.selectionStart;
        onChange(val);
        setCursorPosition(cursor);

        // Simple match: Look back from cursor to find an @ symbol that isn't preceded by non-space
        const textBeforeCursor = val.slice(0, cursor);
        const match = textBeforeCursor.match(/(?:^|\s)@(\w*)$/);

        if (match) {
            setMentionQuery(match[1]); // e.g. "emm"
        } else {
            setMentionQuery(null);
            setSuggestions([]);
        }
    };

    // Load current user
    useEffect(() => {
        authService.getUser().then(user => setCurrentUser(user));
    }, []);

    // Fetch users when mentionQuery changes
    useEffect(() => {
        if (mentionQuery === null) return;

        const fetchUsers = async () => {
            let query = supabase
                .from('profiles')
                .select('username, avatar_url')
                .ilike('username', `${mentionQuery}%`)
                .limit(5);

            if (currentUser?.username) {
                query = query.neq('username', currentUser.username);
            }

            const { data } = await query;

            if (data) {
                setSuggestions(data);
            }
        };

        const debounce = setTimeout(fetchUsers, 200);
        return () => clearTimeout(debounce);
    }, [mentionQuery]);

    const insertMention = (username: string) => {
        const textBeforeCursor = value.slice(0, cursorPosition);
        const textAfterCursor = value.slice(cursorPosition);

        // Find where the @ starts
        const match = textBeforeCursor.match(/(?:^|\s)@(\w*)$/);

        if (match) {
            const matchedStr = match[0];
            const triggerIndex = textBeforeCursor.length - matchedStr.length + matchedStr.indexOf('@');
            const prefix = textBeforeCursor.slice(0, triggerIndex);

            const newText = prefix + `@${username} ` + textAfterCursor;
            onChange(newText);

            // Cleanup
            setMentionQuery(null);
            setSuggestions([]);

            // Give focus back
            setTimeout(() => {
                if (textareaRef.current) {
                    textareaRef.current.focus();
                    const newPos = prefix.length + username.length + 2;
                    textareaRef.current.setSelectionRange(newPos, newPos);
                }
            }, 10);
        }
    };

    const handleFileUpload = async (file: File) => {
        if (!file.type.startsWith("image/")) {
            toast.error("Solo se admiten imágenes.");
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            toast.error("La imagen no puede pesar más de 5MB.");
            return;
        }

        setIsUploading(true);

        // Preinsert a loading placeholder at cursor
        const cursor = textareaRef.current?.selectionStart || value.length;
        const textBeforeCursor = value.slice(0, cursor);
        const textAfterCursor = value.slice(cursor);

        const placeholder = `\n![Subiendo imagen...](${file.name})\n`;
        onChange(textBeforeCursor + placeholder + textAfterCursor);

        try {
            const formData = new FormData();
            formData.append("file", file);

            const token = await authService.getToken();
            const res = await fetch("/api/upload", {
                method: "POST",
                headers: { "Authorization": `Bearer ${token}` },
                body: formData
            });

            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || "No se pudo subir la imagen.");
            }

            const { url } = await res.json();

            // Replace placeholder with real URL
            // Re-fetch current value because user might have typed while uploading
            const latestValue = textareaRef.current?.value || value;
            onChange(latestValue.replace(placeholder, `\n![Imagen](${url})\n`));

        } catch (error: any) {
            console.error(error);
            toast.error(error.message);
            // Remove the placeholder on failure
            const latestValue = textareaRef.current?.value || value;
            onChange(latestValue.replace(placeholder, ""));
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    };

    const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
        const items = e.clipboardData.items;
        for (let i = 0; i < items.length; i++) {
            if (items[i].type.indexOf("image") !== -1) {
                const file = items[i].getAsFile();
                if (file) {
                    e.preventDefault();
                    handleFileUpload(file);
                }
            }
        }
    };

    const handleDrop = (e: React.DragEvent<HTMLTextAreaElement>) => {
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            const file = e.dataTransfer.files[0];
            if (file.type.indexOf("image") !== -1) {
                e.preventDefault();
                handleFileUpload(file);
            }
        }
    };

    return (
        <div className="relative w-full flex flex-col group">
            <textarea
                ref={textareaRef}
                value={value}
                onChange={handleChange}
                onSelect={(e) => setCursorPosition((e.target as any).selectionStart)}
                onPaste={handlePaste}
                onDrop={handleDrop}
                placeholder={placeholder}
                disabled={disabled || isUploading}
                className={className}
            />
            {/* Upload Toolbar */}
            <div className="absolute bottom-4 right-4 flex items-center gap-2">
                {isUploading ? (
                    <span className="flex items-center gap-2 px-3 py-1.5 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 rounded-lg text-xs font-bold shadow-lg animate-pulse">
                        <Loader2 size={14} className="animate-spin" /> Subiendo...
                    </span>
                ) : (
                    <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="p-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:border-zinc-400 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300 rounded-full shadow-sm hover:shadow-md transition-all duration-300 group/btn"
                        title="Adjuntar Imagen"
                    >
                        <ImagePlus size={18} className="group-hover/btn:scale-110 transition-transform" />
                    </button>
                )}
                <input
                    type="file"
                    accept="image/png, image/jpeg, image/gif, image/webp"
                    ref={fileInputRef}
                    className="hidden"
                    onChange={(e) => e.target.files && e.target.files[0] && handleFileUpload(e.target.files[0])}
                />
            </div>

            {suggestions.length > 0 && mentionQuery !== null && (
                <div className="absolute z-50 left-0 bottom-full mb-1 w-64 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
                    <div className="p-2 px-3 border-b border-zinc-100 dark:border-zinc-800 text-[10px] font-black uppercase text-zinc-500 tracking-widest bg-zinc-50 dark:bg-zinc-900/50">
                        Sugerencias de usuarios
                    </div>
                    {suggestions.map(s => (
                        <button
                            key={s.username}
                            onClick={() => insertMention(s.username)}
                            className="flex items-center gap-3 w-full p-2.5 text-left hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors border-b border-zinc-50 dark:border-zinc-800/50 last:border-0"
                        >
                            <div className="h-6 w-6 rounded-full overflow-hidden bg-zinc-200 dark:bg-zinc-800 flex-shrink-0 flex items-center justify-center text-[10px] font-bold border border-zinc-300 dark:border-zinc-700">
                                {s.avatar_url ? <img src={s.avatar_url} className="h-full w-full object-cover" /> : s.username[0].toUpperCase()}
                            </div>
                            <span className="font-bold text-sm text-zinc-900 dark:text-zinc-100">{s.username}</span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
