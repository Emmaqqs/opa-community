"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Zap, MessageSquare, HelpCircle, FileText, Link as LinkIcon, Home } from "lucide-react";
import { useEffect, useState } from "react";

const navItems = [
    { id: 'todos', label: 'Todo', icon: <Home size={20} />, activeIcon: <Home size={20} fill="currentColor" />, color: 'text-zinc-400', activeBg: 'bg-zinc-100 dark:bg-zinc-800' },
    { id: 'discussion', label: 'Discusión', icon: <MessageSquare size={20} />, activeIcon: <MessageSquare size={20} fill="currentColor" />, color: 'text-rose-500', activeBg: 'bg-rose-50 dark:bg-rose-950/30' },
    { id: 'question', label: 'Preguntas', icon: <HelpCircle size={20} />, activeIcon: <HelpCircle size={20} fill="currentColor" />, color: 'text-yellow-500', activeBg: 'bg-yellow-50 dark:bg-yellow-950/30' },
    { id: 'note', label: 'Notas', icon: <FileText size={20} />, activeIcon: <FileText size={20} fill="currentColor" />, color: 'text-violet-500', activeBg: 'bg-violet-50 dark:bg-violet-950/30' },
    { id: 'resource', label: 'Recursos', icon: <LinkIcon size={20} />, activeIcon: <LinkIcon size={20} className="text-emerald-500" />, color: 'text-emerald-500', activeBg: 'bg-emerald-50 dark:bg-emerald-950/30' },
];

export default function BottomNav() {
    const pathname = usePathname();
    const router = useRouter();
    const searchParams = useSearchParams();
    const currentType = searchParams.get('type') || (pathname === '/' ? 'todos' : null);

    const [isZenMode, setIsZenMode] = useState(false);

    useEffect(() => {
        const handleZenChange = (e: any) => {
            setIsZenMode(e.detail.isZenMode);
        };
        window.addEventListener("zen-mode-change", handleZenChange);
        return () => window.removeEventListener("zen-mode-change", handleZenChange);
    }, []);

    const isPostPage = pathname.startsWith('/post/');
    const shouldHideOnMobile = isPostPage || isZenMode;

    const navigate = (id: string) => {
        if (id === 'todos') {
            router.push('/');
        } else {
            router.push(`/?type=${id}`);
        }
    };

    return (
        <div className={`fixed bottom-0 left-0 right-0 z-40 transition-all duration-500 ease-in-out sm:bottom-8 sm:left-1/2 sm:-translate-x-1/2 sm:w-fit ${isZenMode ? "translate-y-32 opacity-0" : "translate-y-0 opacity-100"} ${shouldHideOnMobile ? "translate-y-32 sm:translate-y-0" : ""}`}>
            <nav className="bg-white/80 dark:bg-zinc-950/90 backdrop-blur-2xl border-t sm:border border-zinc-200 dark:border-white/10 sm:rounded-[24px] px-2 sm:px-4 h-[calc(4rem+env(safe-area-inset-bottom))] sm:h-14 pb-[env(safe-area-inset-bottom)] sm:pb-0 flex items-center justify-around sm:justify-start sm:gap-1.5 shadow-[0_-10px_30px_rgba(0,0,0,0.05)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
                {navItems.map((item) => {
                    const isActive = currentType === item.id;
                    return (
                        <button
                            key={item.id}
                            onClick={() => navigate(item.id)}
                            className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2.5 px-3 sm:px-5 py-2 rounded-xl transition-all relative group h-full ${isActive
                                ? `text-zinc-900 dark:text-white ${item.activeBg} sm:shadow-sm`
                                : "text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"}`}
                        >
                            <div className={`transition-all duration-300 group-active:scale-75 ${isActive ? `scale-110 ${item.color}` : "group-hover:scale-110"}`}>
                                {isActive ? item.activeIcon : item.icon}
                            </div>
                            <span className={`text-[10px] sm:text-xs font-black transition-all ${isActive ? "opacity-100" : "hidden sm:inline-block opacity-60"}`}>
                                {item.label}
                            </span>

                            {/* Active Indicator (Mobile) */}
                            {isActive && (
                                <div className={`absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full sm:hidden ${item.color.replace('text-', 'bg-')}`} />
                            )}
                        </button>
                    )
                })}
            </nav>
        </div>
    );
}
