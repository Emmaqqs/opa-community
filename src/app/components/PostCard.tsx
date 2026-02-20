import Link from "next/link";
import { Post } from "@/lib/types";
import { calculateReadingTime } from "@/lib/utils/reading-time";

interface PostCardProps {
    post: Post;
}

export default function PostCard({ post }: PostCardProps) {
    const { id, title, content, created_at, profiles, categories } = post;
    const author = profiles?.username || "Anónimo";
    const date = new Date(created_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
    const readingTime = calculateReadingTime(content);
    const preview = content.length > 150 ? content.substring(0, 150) + "..." : content;

    return (
        <div className="group border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-all duration-200 cursor-pointer">
            <Link href={`/posts/${id}`}>
                <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-2 text-xs text-zinc-500 font-medium uppercase tracking-wider">
                        <span>{author}</span>
                        <span>•</span>
                        <span>{date}</span>
                        <span>•</span>
                        <span>{readingTime} min lectura</span>
                    </div>

                    <h2 className="text-xl font-bold group-hover:text-zinc-600 dark:group-hover:text-zinc-400 transition-colors line-clamp-2">
                        {title}
                    </h2>

                    <p className="text-zinc-600 dark:text-zinc-400 text-sm line-clamp-2 leading-relaxed">
                        {preview}
                    </p>

                    <div className="flex flex-wrap gap-2 mt-2">
                        {categories?.map((cat) => (
                            <span
                                key={cat.id}
                                className="px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 text-xs font-medium border border-zinc-200 dark:border-zinc-700"
                            >
                                {cat.name}
                            </span>
                        ))}
                    </div>
                </div>
            </Link>
        </div>
    );
}
