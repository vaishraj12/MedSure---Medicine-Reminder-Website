import { CalendarDays, Check, ListPlus, Sparkles, Trash2, TrendingUp } from 'lucide-react';
import { useChat } from '../context/ChatContext';
import { ChatBody, ChatComposer } from './ChatParts';
import MedBot from './MedBot';

const CAPABILITIES = [
    { icon: CalendarDays, title: 'Check your schedule', text: "See what's due today, tomorrow or on any day." },
    { icon: Check, title: 'Log a dose', text: 'Say "I took my Vitamin D" and I will tick it off.' },
    { icon: ListPlus, title: 'Add medicines', text: 'Describe one and confirm it before it is saved.' },
    { icon: TrendingUp, title: 'Summarise your week', text: 'A friendly look at how you are doing.' },
];

const PROMPTS = [
    'What do I need to take today?',
    "What's due tomorrow?",
    "How's my adherence this week?",
    'Add Vitamin C 1 tablet daily at 9 am',
];

export default function AssistantPage() {
    const { messages, sending, send, clear } = useChat();

    return (
        <div className="flex h-[calc(100dvh-13rem)] min-h-[26rem] flex-col md:h-[calc(100dvh-5rem)]">
            <header className="mb-4 flex shrink-0 items-start justify-between gap-3">
                <div>
                    <div className="flex items-center gap-3">
                        <h1 className="bg-gradient-to-r from-primary-600 to-indigo-500 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent sm:text-4xl">
                            Assistant
                        </h1>
                        {/* outer span floats, inner bot is tilted: both use "transform", so they are separate elements */}
                        <span className="inline-block animate-float">
                            <MedBot size={52} className="rotate-[10deg] drop-shadow-md" />
                        </span>
                    </div>
                    <p className="mt-1 text-slate-500">Chat with Medi about your doses.</p>
                </div>
                {messages.length > 0 && (
                    <button
                        type="button"
                        onClick={clear}
                        disabled={sending}
                        className="flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-60"
                    >
                        <Trash2 size={16} />
                        Clear
                    </button>
                )}
            </header>

            <div className="flex min-h-0 flex-1 gap-6">
                <section className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-3xl border border-slate-100 bg-white/90 shadow-sm backdrop-blur">
                    <ChatBody className="bg-slate-50/50 p-4 sm:p-6" />
                    <ChatComposer />
                </section>

                <aside className="hidden w-72 shrink-0 flex-col gap-4 overflow-y-auto xl:flex">
                    <section className="rounded-3xl border border-slate-100 bg-white/90 p-5 shadow-sm backdrop-blur">
                        <h2 className="mb-3 flex items-center gap-2 font-semibold text-slate-800">
                            <Sparkles size={18} className="text-primary-500" />
                            What I can do
                        </h2>
                        <ul className="space-y-3">
                            {CAPABILITIES.map(({ icon: Icon, title, text }) => (
                                <li key={title} className="flex gap-3">
                                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                                        <Icon size={18} />
                                    </span>
                                    <span>
                                        <span className="block text-sm font-semibold text-slate-800">{title}</span>
                                        <span className="block text-xs text-slate-500">{text}</span>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section className="rounded-3xl border border-slate-100 bg-white/90 p-5 shadow-sm backdrop-blur">
                        <h2 className="mb-3 font-semibold text-slate-800">Try asking</h2>
                        <div className="flex flex-col gap-2">
                            {PROMPTS.map((p) => (
                                <button
                                    key={p}
                                    type="button"
                                    onClick={() => send(p)}
                                    disabled={sending}
                                    className="rounded-xl border border-primary-100 bg-primary-50/60 px-3 py-2 text-left text-sm font-medium text-primary-700 transition-colors hover:bg-primary-100 disabled:opacity-60"
                                >
                                    {p}
                                </button>
                            ))}
                        </div>
                    </section>
                </aside>
            </div>
        </div>
    );
}