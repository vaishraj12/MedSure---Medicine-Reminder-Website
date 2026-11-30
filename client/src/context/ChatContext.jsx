import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../utils/api';
import { useAuth } from './AuthContext';
import { useMedicines } from './MedicineContext';
import { toDateStr } from '../utils/dateUtils';

const ChatContext = createContext(null);

export const useChat = () => {
    const ctx = useContext(ChatContext);
    if (!ctx) throw new Error('useChat must be used within a ChatProvider');
    return ctx;
};

export function ChatProvider({ children }) {
    const { user } = useAuth();
    const { addMedicine, refresh } = useMedicines();
    const firstName = user?.name?.split(' ')[0] || 'there';

    const [messages, setMessages] = useState([]);
    const [sending, setSending] = useState(false);

    // Never carry one person's conversation over to another account
    useEffect(() => {
        setMessages([]);
    }, [user?.id]);

    const addMessage = (role, content, extra = {}) =>
        setMessages((prev) => [...prev, { id: crypto.randomUUID(), role, content, at: Date.now(), ...extra }]);

    const updateMessage = (id, changes) =>
        setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, ...changes } : m)));

    const send = async (text) => {
        const content = text.trim();
        if (!content || sending) return;

        const history = messages
            .filter((m) => !m.isError)
            .slice(-6)
            .map((m) => ({ role: m.role, content: m.content }));

        addMessage('user', content);
        setSending(true);
        const started = performance.now();

        try {
            const now = new Date();
            const data = await api('/api/chat', {
                method: 'POST',
                body: {
                    message: content,
                    history,
                    date: toDateStr(now), // only the browser knows the user's local date and time
                    time: now.toTimeString().slice(0, 5),
                },
            });
            addMessage('assistant', data.reply, {
                ms: Math.round(performance.now() - started), // total time the user waited
                source: data.source, // 'instant' | 'ai'
                ...(data.proposal ? { proposal: data.proposal, proposalState: 'pending' } : {}),
            });
            if (data.refresh) refresh(); // a dose was logged: reload the dashboard data
        } catch (err) {
            addMessage('assistant', err.message, { isError: true });
        } finally {
            setSending(false);
        }
    };

    // `values` are the (possibly edited) fields from the confirm card
    const confirmProposal = async (message, values) => {
        updateMessage(message.id, { proposalState: 'saving' });
        const ok = await addMedicine(values); // the same validated path as the + button
        updateMessage(message.id, { proposalState: ok ? 'added' : 'pending' });
        if (ok) {
            addMessage('assistant', `Done. ${values.name} has been added to your schedule.`);
        } else {
            addMessage('assistant', "I couldn't save that one. Please check the details and try again.", { isError: true });
        }
    };

    const cancelProposal = (message) => {
        updateMessage(message.id, { proposalState: 'cancelled' });
        addMessage('assistant', "No problem, I haven't added anything. Tell me if you'd like to change something.");
    };

    const clear = () => setMessages([]);

    return (
        <ChatContext.Provider
            value={{ messages, sending, firstName, send, confirmProposal, cancelProposal, clear }}
        >
            {children}
        </ChatContext.Provider>
    );
}