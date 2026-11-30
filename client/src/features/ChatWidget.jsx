import { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { useChat } from '../context/ChatContext';
import { ChatBody, ChatComposer } from './ChatParts';
import MedBot from './MedBot';

export default function ChatWidget({ hidden = false }) {
    const { messages, sending, firstName, clear } = useChat();
    const [open, setOpen] = useState(false);
    const [teaser, setTeaser] = useState(false);

    // Pop the hello bubble in from the right, once per browser session
    useEffect(() => {
        let seen = false;
        try {
            seen = sessionStorage.getItem('medsure-bot-greeted') === '1';
        } catch {
            /* storage can be unavailable */
        }
        if (seen) return;

        const show = setTimeout(() => {
            setTeaser(true);
            try {
                sessionStorage.setItem('medsure-bot-greeted', '1');
            } catch {
                /* ignore */
            }
        }, 1500);
        const hide = setTimeout(() => setTeaser(false), 11000);
        return () => {
            clearTimeout(show);
            clearTimeout(hide);
        };
    }, []);

    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e) => e.key === 'Escape' && setOpen(false);
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [open]);

    // On the Assistant page, Medi lives in the page itself
    if (hidden) return null;

    const openChat = () => {
        setTeaser(false);
        setOpen(true);
    };

    return (
        <>
            <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-3 z-40 flex items-end gap-2 md:bottom-6 md:right-6">
                {teaser && !open && (
                    <div className="relative mb-2 animate-in fade-in slide-in-from-right-10 duration-500">
                        <button
                            type="button"
                            onClick={openChat}
                            className="max-w-[13.5rem] rounded-2xl rounded-br-sm bg-white px-4 py-3 text-left shadow-xl ring-1 ring-slate-100 transition-transform hover:scale-[1.02]"
                        >
                            <span className="block text-sm font-semibold text-slate-800">Hello {firstName}!</span>
                            <span className="block text-sm text-slate-500">How can I help you today?</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setTeaser(false)}
                            aria-label="Dismiss greeting"
                            className="absolute -left-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-white text-slate-400 shadow ring-1 ring-slate-100 hover:text-slate-600"
                        >
                            <X size={12} />
                        </button>
                    </div>
                )}

                <button
                    type="button"
                    onClick={() => (open ? setOpen(false) : openChat())}
                    aria-label={open ? 'Close assistant' : 'Open assistant'}
                    className="animate-float rounded-full bg-white p-1.5 shadow-xl shadow-primary-600/25 ring-1 ring-primary-100 transition-transform hover:scale-105 active:scale-95"
                >
                    <MedBot size={52} />
                </button>
            </div>

            {open && (
                <section
                    role="dialog"
                    aria-label="Chat with Medi"
                    className="fixed inset-0 z-[45] flex flex-col overflow-hidden bg-white animate-in fade-in slide-in-from-bottom-6 duration-300 sm:inset-auto sm:bottom-24 sm:right-6 sm:h-[34rem] sm:max-h-[calc(100dvh-7rem)] sm:w-[23rem] sm:rounded-3xl sm:shadow-2xl sm:ring-1 sm:ring-slate-200"
                >
                    <header className="flex shrink-0 items-center gap-3 bg-gradient-to-r from-primary-600 to-indigo-500 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] text-white sm:pt-3">
                        <div className="rounded-full bg-white p-1">
                            <MedBot size={36} />
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="font-semibold leading-tight">Medi</p>
                            <p className="flex items-center gap-1.5 text-xs text-white/80">
                                <span className="h-2 w-2 rounded-full bg-green-300" />
                                Your MedSure buddy
                            </p>
                        </div>
                        {messages.length > 0 && (
                            <button
                                type="button"
                                onClick={clear}
                                disabled={sending}
                                aria-label="Clear conversation"
                                title="Clear conversation"
                                className="rounded-full p-2 text-white/80 transition-colors hover:bg-white/15 disabled:opacity-50"
                            >
                                <Trash2 size={18} />
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => setOpen(false)}
                            aria-label="Close chat"
                            className="rounded-full p-2 text-white/90 transition-colors hover:bg-white/15"
                        >
                            <X size={20} />
                        </button>
                    </header>

                    <ChatBody className="bg-slate-50/60 p-4" />
                    <ChatComposer safeArea />
                </section>
            )}
        </>
    );
}