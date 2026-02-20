"use client";

import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";
import { usePathname } from "next/navigation";

interface BreadcrumbItem {
    label: string;
    href: string;
}

interface BreadcrumbsProps {
    items?: BreadcrumbItem[];
}

export default function Breadcrumbs({ items }: BreadcrumbsProps) {
    const pathname = usePathname();

    // If no items provided, attempt to generate from pathname
    const pathItems = items || pathname.split("/")
        .filter(segment => segment !== "")
        .map((segment, index, array) => {
            const href = "/" + array.slice(0, index + 1).join("/");
            // Title case label
            const label = segment.charAt(0).toUpperCase() + segment.slice(1).replace(/-/g, " ");
            return { label, href };
        });

    return (
        <nav className="flex items-center space-x-2 text-sm text-zinc-500 mb-6">
            <Link
                href="/"
                className="hover:text-zinc-900 dark:hover:text-white transition-colors flex items-center gap-1.5"
            >
                <Home size={14} />
                <span className="sr-only">Home</span>
            </Link>

            {pathItems.map((item, index) => (
                <React.Fragment key={item.href}>
                    <ChevronRight size={14} className="text-zinc-300 dark:text-zinc-700" />
                    {index === pathItems.length - 1 ? (
                        <span className="font-semibold text-zinc-900 dark:text-white truncate max-w-[200px] sm:max-w-md">
                            {item.label}
                        </span>
                    ) : (
                        <Link
                            href={item.href}
                            className="hover:text-zinc-900 dark:hover:text-white transition-colors"
                        >
                            {item.label}
                        </Link>
                    )}
                </React.Fragment>
            ))}
        </nav>
    );
}

import React from "react"; // To support React.Fragment
