import { ReactNode } from "react";
import { X } from "lucide-react";

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children: ReactNode;
    actions?: ReactNode;
}

export default function Modal({ isOpen, onClose, title, children, actions }: ModalProps) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200" onClick={onClose}>
            <div
                className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-2xl w-full max-w-sm sm:max-w-md overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-start justify-between p-6">
                    <h3 className="text-xl font-black tracking-tight text-zinc-900 dark:text-zinc-100">{title}</h3>
                    <button onClick={onClose} className="p-1 -mt-1 -mr-2 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-900">
                        <X size={24} />
                    </button>
                </div>
                <div className="px-6 pb-6 text-sm text-zinc-600 dark:text-zinc-400 font-medium leading-relaxed">
                    {children}
                </div>
                {actions && (
                    <div className="px-6 pb-6 flex items-center justify-end gap-3 mt-auto">
                        {actions}
                    </div>
                )}
            </div>
        </div>
    );
}
