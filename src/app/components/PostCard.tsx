import Link from "next/link";

interface PostCardProps {
    id: string;
    title: string;
    author: string;
    date: string;
    categories: string[];
    preview: string;
}

export default function PostCard({ id, title, author, date, categories, preview }: PostCardProps) {
    return (
        <div className="group border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-all duration-200 cursor-pointer">
            <Link href={`/posts/${id}`}>
                <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-2 text-xs text-zinc-500 font-medium uppercase tracking-wider">
                        <span>{author}</span>
                        <span>•</span>
                        <span>{date}</span>
                    </div>

                    <h2 className="text-xl font-bold group-hover:text-zinc-600 dark:group-hover:text-zinc-400 transition-colors">
                        {title}
                    </h2>

                    <p className="text-zinc-600 dark:text-zinc-400 text-sm line-clamp-2 leading-relaxed">
                        {preview}
                    </p>

                    <div className="flex flex-wrap gap-2 mt-2">
                        {categories.map((cat) => (
                            <span
                                key={cat}
                                className="px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 text-xs font-medium border border-zinc-200 dark:border-zinc-700"
                            >
                                {cat}
                            </span>
                        ))}
                    </div>
                </div>
            </Link>
        </div>
    );
}
