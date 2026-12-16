"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authService } from "@/lib/auth";
import { UserPlus, Mail, Lock, User as UserIcon, Loader2 } from "lucide-react";

export default function RegisterPage() {
    const router = useRouter();
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [isRegistered, setIsRegistered] = useState(false);

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError("");

        try {
            await authService.register(username, email, password);
            setIsRegistered(true);
            // We don't dispatch auth-change here because session isn't confirmed yet
        } catch (err: any) {
            setError(err.message || "Error al crear cuenta");
            setLoading(false);
        }
    };

    if (isRegistered) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[70vh] animate-in fade-in zoom-in duration-500">
                <div className="w-full max-w-md p-10 rounded-[32px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-3xl text-center space-y-6">
                    <div className="w-20 h-20 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto mb-2 animate-bounce">
                        <Mail size={40} />
                    </div>
                    <h2 className="text-3xl font-black tracking-tighter">¡Casi listo!</h2>
                    <p className="text-zinc-500 dark:text-zinc-400">
                        Hemos enviado un enlace de confirmación a <span className="text-zinc-900 dark:text-white font-bold">{email}</span>.
                    </p>
                    <div className="p-4 bg-zinc-50 dark:bg-zinc-900/50 rounded-2xl border border-zinc-200 dark:border-zinc-800 text-sm">
                        Revisa tu bandeja de entrada y pulsa el botón para activar tu cuenta.
                    </div>
                    <button
                        onClick={() => router.push("/login")}
                        className="w-full h-12 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-xl font-black text-xs uppercase tracking-widest hover:opacity-90 transition-all active:scale-[0.98]"
                    >
                        Ir al Inicio de Sesión
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col items-center justify-center min-h-[80vh] animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="w-full max-w-md p-8 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-2xl shadow-zinc-500/5">
                <div className="flex flex-col items-center gap-6 mb-8">
                    <img src="/opa-logo.png" alt="OPA Logo" className="h-16 w-auto object-contain drop-shadow-md" />
                    <div className="text-center">
                        <h1 className="text-3xl font-black tracking-tighter">Crea tu cuenta</h1>
                        <p className="text-zinc-500 dark:text-zinc-400 text-sm mt-1">Únete a la plataforma técnica del equipo</p>
                    </div>
                </div>

                {error && (
                    <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/30 text-red-600 dark:text-red-400 text-sm font-medium animate-in shake duration-500">
                        {error}
                    </div>
                )}

                <form onSubmit={handleRegister} className="flex flex-col gap-5">
                    <div className="flex flex-col gap-2">
                        <label className="text-xs font-black uppercase tracking-widest text-zinc-400 ml-1">Nombre de usuario</label>
                        <div className="relative">
                            <UserIcon className="absolute left-4 top-3.5 text-zinc-400" size={18} />
                            <input
                                type="text"
                                required
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="tu_usuario"
                                className="w-full h-12 pl-12 pr-4 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-500 transition-all text-sm"
                            />
                        </div>
                    </div>

                    <div className="flex flex-col gap-2">
                        <label className="text-xs font-black uppercase tracking-widest text-zinc-400 ml-1">Email</label>
                        <div className="relative">
                            <Mail className="absolute left-4 top-3.5 text-zinc-400" size={18} />
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="tu@ejemplo.com"
                                className="w-full h-12 pl-12 pr-4 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-500 transition-all text-sm"
                            />
                        </div>
                    </div>

                    <div className="flex flex-col gap-2">
                        <label className="text-xs font-black uppercase tracking-widest text-zinc-400 ml-1">Contraseña</label>
                        <div className="relative">
                            <Lock className="absolute left-4 top-3.5 text-zinc-400" size={18} />
                            <input
                                type="password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••"
                                className="w-full h-12 pl-12 pr-4 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-500 transition-all text-sm"
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full h-12 mt-4 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-xl font-black text-sm hover:opacity-90 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                    >
                        {loading ? <Loader2 className="animate-spin" size={20} /> : <><UserPlus size={18} /> REGISTRARME</>}
                    </button>
                </form>

                <div className="mt-8 pt-6 border-t border-zinc-100 dark:border-zinc-900 text-center">
                    <p className="text-sm text-zinc-500">
                        ¿Ya tienes una cuenta?{" "}
                        <Link href="/login" className="font-black text-zinc-900 dark:text-white hover:underline decoration-2">
                            Inicia sesión
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
