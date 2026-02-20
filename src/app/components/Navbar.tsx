"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { authService, User } from "@/lib/auth";
import { LogOut, User as UserIcon, Plus } from "lucide-react";

export default function Navbar() {
    const [user, setUser] = useState<User | null>(null);

    useEffect(() => {
        const checkUser = async () => {
            const userData = await authService.getUser();
            setUser(userData);
        };

        checkUser();
        window.addEventListener("auth-change", checkUser);
        return () => window.removeEventListener("auth-change", checkUser);
    }, []);

    const handleLogout = async () => {
        await authService.logout();
        window.dispatchEvent(new Event("auth-change"));
    };

    return (
        <nav className="sticky top-0 z-50 w-full border-b bg-white/80 backdrop-blur-md dark:bg-zinc-950/80 dark:border-zinc-800">
            <div className="container-custom flex h-16 items-center justify-between">
                <div className="flex items-center gap-8">
                    <Link href="/" className="flex items-center gap-2 group">
                        <div className="h-8 w-8 bg-black dark:bg-white rounded-lg flex items-center justify-center text-white dark:text-black font-black transition-transform group-hover:scale-110">O</div>
                        <span className="text-xl font-black tracking-tighter">OPA</span>
                    </Link>
                    <div className="hidden sm:flex items-center gap-6">
                        <Link href="/" className="text-sm font-bold text-zinc-500 hover:text-black dark:hover:text-white transition-colors">Feed</Link>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    {user ? (
                        <>
                            <Link
                                href="/create"
                                className="hidden sm:flex items-center gap-2 px-4 py-2 bg-black dark:bg-white text-white dark:text-black rounded-xl text-xs font-black hover:opacity-90 transition-all shadow-lg shadow-zinc-500/10 active:scale-95"
                            >
                                <Plus size={14} /> NUEVA PUBLICACIÓN
                            </Link>
                            <div className="group relative">
                                <Link
                                    href="/profile"
                                    className="h-10 w-10 rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center overflow-hidden hover:ring-2 hover:ring-zinc-300 transition-all text-xs font-bold"
                                >
                                    {user.username?.[0]?.toUpperCase() || "U"}
                                </Link>
                                <div className="absolute right-0 mt-2 w-48 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 -z-10 group-hover:z-50">
                                    <Link href="/profile" className="flex items-center gap-2 px-4 py-2 text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors">
                                        <UserIcon size={16} /> Perfil
                                    </Link>
                                    <button
                                        onClick={handleLogout}
                                        className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-500 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                                    >
                                        <LogOut size={16} /> Cerrar Sesión
                                    </button>
                                </div>
                            </div>
                        </>
                    ) : (
                        <Link
                            href="/login"
                            className="flex items-center gap-2 px-6 py-2 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-xl text-xs font-black hover:opacity-90 transition-all active:scale-95"
                        >
                            INICIAR SESIÓN
                        </Link>
                    )}
                </div>
            </div>
        </nav>
    );
}
