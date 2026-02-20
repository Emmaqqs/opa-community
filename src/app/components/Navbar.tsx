import Link from "next/link";

export default function Navbar() {
    return (
        <nav className="sticky top-0 z-50 w-full border-b bg-white/80 backdrop-blur-md dark:bg-zinc-950/80 dark:border-zinc-800">
            <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between">
                <Link href="/" className="text-xl font-bold tracking-tighter">
                    OPA<span className="text-zinc-500">.tech</span>
                </Link>

                <div className="flex items-center gap-6">
                    <Link href="/" className="text-sm font-medium hover:text-zinc-500 transition-colors">
                        Feed
                    </Link>
                    <Link href="/create" className="text-sm font-medium hover:text-zinc-500 transition-colors">
                        Publicar
                    </Link>
                    <div className="h-8 w-8 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-xs font-bold border border-zinc-200 dark:border-zinc-700 cursor-pointer transition-colors">
                        JD
                    </div>
                </div>
            </div>
        </nav>
    );
}
