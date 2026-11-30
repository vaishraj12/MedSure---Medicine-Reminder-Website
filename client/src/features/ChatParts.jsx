import { useEffect, useRef, useState } from 'react';
import { Cpu, Send, Zap } from 'lucide-react';
import { useChat } from '../context/ChatContext';
import MedBot from './MedBot';
import ProposalCard from './ProposalCard';

const SUGGESTIONS = ['What do I need to take today?', "What's due tomorrow?", "How's my week going?", 'Add a medicine'];

// Time + how long the answer took
function Meta({ message }) {
    const isUser = message.role === 'user';
    const time = new Date(message.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    const secs = message.ms == null ? null : message.ms < 100 ? '<0.1s' : `${(message.ms / 1000).toFixed(1)}s`;

    return (
        <p className={`mt-1 flex items-center gap-1.5 text-[11px] text-slate-400 ${isUser ? 'justify-end' : 'ml-10'}`}>
            <span>{time}</span>
            {secs && (
                <>
                    <span aria-hidden="true">&middot;</span>
                    {message.source === 'instant' ? (
                        <span className="flex items-center gap-0.5 text-amber-500">
                            <Zap size={11} /> Instant {secs}
                        </span>
                    ) : (
                        <span className="flex items-center gap-0.5">
                            <Cpu size={11} /> AI {secs}
                        </span>
                    )}
                </>
            )}
        </p>
    );
}

function Bubble({ message }) {
    const isUser = message.role === 'user';
    return (
        <div className={`flex items-end gap-2 ${isUser ? 'justify-end' : 'justify-start'}`}>
            {!isUser && <MedBot size={32} className="mb-0.5 shrink-0" />}
            <p
                className={`max-w-[82%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed ${
                    isUser
                        ? 'rounded-br-md bg-gradient-to-br from-primary-500 to-primary-600 text-white shadow-sm'
                        : message.isError
                          ? 'rounded-bl-md border border-red-100 bg-red-50 text-red-700'
                          : 'rounded-bl-md bg-slate-100 text-slate-800'
                }`}
            >
                {message.content}
            </p>
        </div>
    );
}

// The scrolling conversation (with the welcome screen when it's empty)
export function ChatBody({ className = '' }) {
    const { messages, sending, firstName, send, confirmProposal, cancelProposal } = useChat();
    const listRef = useRef(null);
    const [slow, setSlow] = useState(false);

    useEffect(() => {
        const el = listRef.current;
        if (el) el.scrollTop = el.scrollHeight;
    }, [messages, sending]);

    useEffect(() => {
        if (!sending) {
            setSlow(false);
            return;
        }
        const t = setTimeout(() => setSlow(true), 6000);
        return () => clearTimeout(t);
    }, [sending]);

    return (
        <div
            ref={listRef}
            role="log"
            aria-live="polite"
            aria-label="Conversation"
            className={`min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain ${className}`}
        >
            {messages.length === 0 && (
                <div className="flex flex-col items-center px-2 pt-4 text-center">
                    <MedBot size={84} className="animate-float" />
                    <h2 className="mt-3 text-lg font-semibold text-slate-800">Hi {firstName}, I'm Medi</h2>
                    <p className="mt-1 max-w-xs text-sm text-slate-500">
                        I can check your schedule, summarise your week, log doses and add new medicines for you.
                    </p>
                    <div className="mt-5 flex flex-wrap justify-center gap-2">
                        {SUGGESTIONS.map((s) => (
                            <button
                                key={s}
                                type="button"
                                onClick={() => send(s)}
                                className="rounded-full border border-primary-100 bg-white px-4 py-2 text-sm font-medium text-primary-700 shadow-sm transition-colors hover:bg-primary-50"
                            >
                                {s}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {messages.map((m) => (
                <div key={m.id}>
                    <Bubble message={m} />
                    {m.proposal && (
                        <div className="ml-10 mt-2">
                            <ProposalCard
                                proposal={m.proposal}
                                state={m.proposalState}
                                onConfirm={(values) => confirmProposal(m, values)}
                                onCancel={() => cancelProposal(m)}
                            />
                        </div>
                    )}
                    <Meta message={m} />
                </div>
            ))}

            {sending && (
                <div>
                    <div className="flex items-end gap-2" aria-label="Medi is typing">
                        <MedBot size={32} className="mb-0.5 shrink-0" />
                        <div className="flex gap-1 rounded-2xl rounded-bl-md bg-slate-100 px-4 py-3.5">
                            <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400" />
                            <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:150ms]" />
                            <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:300ms]" />
                        </div>
                    </div>
                    {slow && (
                        <p className="ml-10 mt-1 text-xs text-slate-400">
                            Still thinking... the AI runs on your computer, so this can take a moment.
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}

// The input box
export function ChatComposer({ safeArea = false }) {
    const { send, sending } = useChat();
    const [input, setInput] = useState('');

    const submit = () => {
        if (!input.trim() || sending) return;
        send(input);
        setInput('');
    };

    const onKeyDown = (e) => {
        // Enter sends, Shift+Enter makes a new line
        if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            submit();
        }
    };

    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                submit();
            }}
            className={`shrink-0 border-t border-slate-100 bg-white px-3 pt-3 ${
                safeArea ? 'pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:pb-3' : 'pb-3'
            }`}
        >
            <div className="flex items-end gap-2">
                <label htmlFor="medi-input" className="sr-only">Message</label>
                <textarea
                    id="medi-input"
                    rows={1}
                    maxLength={1000}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={onKeyDown}
                    placeholder="Ask Medi anything..."
                    className="max-h-28 min-h-[2.75rem] flex-1 resize-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-base focus:border-transparent focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
                <button
                    type="submit"
                    disabled={sending || !input.trim()}
                    aria-label="Send message"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary-600 text-white shadow-md shadow-primary-600/30 transition-all hover:bg-primary-700 active:scale-95 disabled:opacity-50 disabled:shadow-none"
                >
                    <Send size={18} />
                </button>
            </div>
            <p className="mt-2 text-center text-[11px] leading-tight text-slate-400">
                AI can make mistakes and does not give medical advice. Ask your doctor or pharmacist about your treatment.
            </p>
        </form>
    );
}