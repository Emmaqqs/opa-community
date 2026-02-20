import Link from "next/link";

export default function Navbar() {
    return (
        <nav className="sticky top-0 z-50 w-full border-b bg-white/80 backdrop-blur-md dark:bg-zinc-950/80 dark:border-zinc-800">
            <div className="container-narrow flex h-16 items-center justify-between px-4 sm:px-6">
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
                    <Link
                        href="/create"
                        className="hidden sm:flex items-center gap-2 px-4 py-2 bg-black dark:bg-white text-white dark:text-black rounded-xl text-xs font-black hover:opacity-90 transition-all shadow-lg shadow-zinc-500/10 active:scale-95"
                    >
                        NUEVA PUBLICACIÓN
                    </Link>
                    <Link
                        href="/profile"
                        className="h-10 w-10 rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center overflow-hidden hover:ring-2 hover:ring-zinc-300 transition-all text-xs font-bold"
                    >
                        J
                    </Link>
                </div>
            </div>
        </nav>
    );
}
