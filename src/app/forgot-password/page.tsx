"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/app/lib/supabase";
import { Mail, Loader2, Send } from "lucide-react";

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const handleReset = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError("");
        setMessage("");

        try {
            const { error } = await supabase.auth.resetPasswordForEmail(email, {
                redirectTo: `${window.location.origin}/update-password`,
            });

            if (error) {
                setError(error.message);
            } else {
                setMessage("Revisa tu correo electrónico para el enlace de restablecimiento.");
                setEmail("");
            }
        } catch (err: any) {
            setError(err.message || "Error al enviar el correo");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-[80vh] animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="w-full max-w-md p-8 rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-2xl shadow-zinc-500/5">
                <div className="flex flex-col items-center gap-6 mb-8">
                    <img src="/opa-logo.png" alt="OPA Logo" className="h-16 w-auto object-contain drop-shadow-md" />
                    <div className="text-center">
                        <h1 className="text-3xl font-black tracking-tighter">Recuperar contraseña</h1>
                        <p className="text-zinc-500 dark:text-zinc-400 text-sm mt-1">Ingresa tu email para recibir instrucciones</p>
                    </div>
                </div>

                {error && (
                    <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/30 text-red-600 dark:text-red-400 text-sm font-medium animate-in shake duration-500">
                        {error}
                    </div>
                )}
                
                {message && (
                    <div className="mb-6 p-4 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-100 dark:border-green-900/30 text-green-600 dark:text-green-400 text-sm font-medium animate-in fade-in duration-500">
                        {message}
                    </div>
                )}

                <form onSubmit={handleReset} className="flex flex-col gap-5">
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

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full h-12 mt-4 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 rounded-xl font-black text-sm hover:opacity-90 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                    >
                        {loading ? <Loader2 className="animate-spin" size={20} /> : <><Send size={18} /> ENVIAR ENLACE</>}
                    </button>
                </form>

                <div className="mt-8 pt-6 border-t border-zinc-100 dark:border-zinc-900 text-center">
                    <p className="text-sm text-zinc-500">
                        ¿Recordaste tu contraseña?{" "}
                        <Link href="/login" className="font-black text-zinc-900 dark:text-white hover:underline decoration-2">
                            Volver a iniciar sesión
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
