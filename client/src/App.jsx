import { useEffect, useRef, useState } from 'react';
import { MedicineProvider, useMedicines } from './context/MedicineContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ChatProvider } from './context/ChatContext';
import Dashboard from './features/Dashboard';
import ProgressView from './features/ProgressView';
import CalendarView from './features/CalendarView';
import AssistantPage from './features/AssistantPage';
import AddChooser from './features/AddChooser';
import AddMedicineForm from './features/AddMedicineForm';
import BulkMedicineForm from './features/BulkMedicineForm';
import LoginPage from './features/LoginPage';
import ErrorNotice from './features/ErrorNotice';
import ChatWidget from './features/ChatWidget';
import { Plus, LayoutGrid, TrendingUp, CalendarDays, Sparkles, ShieldCheck, LogOut } from 'lucide-react';
import { useMedicineNotifications } from './hooks/useMedicineNotifications';
import ErrorBoundary from './features/ErrorBoundary';

const NAV_ITEMS = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
    { id: 'progress', label: 'Progress', icon: TrendingUp },
    { id: 'calendar', label: 'Calendar', icon: CalendarDays },
    { id: 'assistant', label: 'Assistant', icon: Sparkles },
];

const initialOf = (name) => (name || '?').trim().charAt(0).toUpperCase();

function ProfileMenu({ user, onLogout }) {
    const [open, setOpen] = useState(false);
    const ref = useRef(null);

    useEffect(() => {
        if (!open) return;
        const onPointerDown = (e) => {
            if (ref.current && !ref.current.contains(e.target)) setOpen(false);
        };
        const onKeyDown = (e) => e.key === 'Escape' && setOpen(false);
        document.addEventListener('pointerdown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('pointerdown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [open]);

    return (
        <div className="relative" ref={ref}>
            <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-label="Account menu"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-600 font-semibold text-white shadow-sm transition-colors hover:bg-primary-700"
            >
                {initialOf(user.name)}
            </button>

            {open && (
                <div
                    role="menu"
                    className="absolute right-0 z-50 mt-2 w-64 rounded-2xl border border-slate-100 bg-white p-2 shadow-xl animate-in fade-in zoom-in-95 duration-150"
                >
                    <div className="px-3 py-2">
                        <p className="truncate font-semibold text-slate-800">{user.name}</p>
                        <p className="truncate text-xs text-slate-500">{user.email}</p>
                    </div>
                    <button
                        type="button"
                        role="menuitem"
                        onClick={onLogout}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                    >
                        <LogOut size={16} />
                        Log out
                    </button>
                </div>
            )}
        </div>
    );
}

function AppContent() {
    const { user, logout } = useAuth();
    const { clearError } = useMedicines();
    const [activeTab, setActiveTab] = useState('dashboard');
    const [dialog, setDialog] = useState(null); // null | 'choose' | 'single' | 'bulk'
    const [medicineToEdit, setMedicineToEdit] = useState(null);

    useMedicineNotifications();

    // Every "+" / "Add medicine" button opens the same chooser
    const openAdd = () => {
        clearError();
        setMedicineToEdit(null);
        setDialog('choose');
    };
    // Editing skips the chooser and goes straight to the form
    const openEdit = (medicine) => {
        clearError();
        setMedicineToEdit(medicine);
        setDialog('single');
    };
    const closeDialog = () => {
        setDialog(null);
        setMedicineToEdit(null);
    };

    if (!user) {
        return <LoginPage />;
    }

    return (
        <div className="app-bg min-h-dvh font-sans text-slate-900 md:pl-64">
            {/* ---------- Desktop sidebar ---------- */}
            <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col justify-between bg-gradient-to-b from-primary-700 to-primary-900 p-6 text-white shadow-2xl md:flex">
                <div>
                    <div className="mb-10 flex items-center gap-3">
                        <div className="rounded-xl bg-white/10 p-2 shadow-inner backdrop-blur-sm">
                            <ShieldCheck size={28} />
                        </div>
                        <div>
                            <p className="text-xl font-bold tracking-tight">MedSure</p>
                            <p className="text-xs font-medium text-primary-200">Health Companion</p>
                        </div>
                    </div>

                    <nav aria-label="Main" className="space-y-2">
                        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
                            const active = activeTab === id;
                            return (
                                <button
                                    key={id}
                                    type="button"
                                    onClick={() => setActiveTab(id)}
                                    aria-current={active ? 'page' : undefined}
                                    className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 ${
                                        active
                                            ? 'bg-white font-semibold text-primary-700 shadow-lg shadow-black/10'
                                            : 'text-primary-100 hover:bg-white/10 hover:text-white'
                                    }`}
                                >
                                    <Icon size={20} />
                                    {label}
                                </button>
                            );
                        })}
                    </nav>

                    <button
                        type="button"
                        onClick={openAdd}
                        className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-primary-500 px-4 py-3 font-semibold text-white shadow-lg shadow-black/10 ring-1 ring-white/20 transition-colors hover:bg-primary-400"
                    >
                        <Plus size={20} />
                        Add medicine
                    </button>
                </div>

                <div className="border-t border-white/10 pt-5">
                    <div className="mb-3 flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-500 font-semibold ring-2 ring-primary-300/60">
                            {initialOf(user.name)}
                        </div>
                        <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">{user.name}</p>
                            <p className="truncate text-xs text-primary-200">{user.email}</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={logout}
                        className="flex w-full items-center gap-2 rounded-lg p-2 text-sm text-primary-200 transition-colors hover:bg-white/10 hover:text-white"
                    >
                        <LogOut size={16} />
                        Log out
                    </button>
                </div>
            </aside>

            {/* ---------- Mobile top bar ---------- */}
            <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-100 bg-white/90 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] backdrop-blur md:hidden">
                <div className="flex items-center gap-2.5">
                    <div className="rounded-lg bg-primary-600 p-1.5 text-white">
                        <ShieldCheck size={20} />
                    </div>
                    <span className="text-lg font-bold tracking-tight text-slate-800">MedSure</span>
                </div>
                <ProfileMenu user={user} onLogout={logout} />
            </header>

            {/* ---------- Main content ---------- */}
            <main className="mx-auto w-full max-w-6xl px-4 py-6 pb-28 sm:px-6 md:px-10 md:py-10 md:pb-10">
                <ErrorNotice className="mb-4" />
                {activeTab === 'dashboard' && <Dashboard onEdit={openEdit} onAdd={openAdd} />}
                {activeTab === 'progress' && <ProgressView onAdd={openAdd} />}
                {activeTab === 'calendar' && <CalendarView onAdd={openAdd} />}
                {activeTab === 'assistant' && <AssistantPage />}
            </main>

            {/* ---------- Mobile bottom navigation ---------- */}
            <nav
                aria-label="Main"
                className="fixed inset-x-0 bottom-0 z-40 flex border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
            >
                {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
                    const active = activeTab === id;
                    return (
                        <button
                            key={id}
                            type="button"
                            onClick={() => setActiveTab(id)}
                            aria-current={active ? 'page' : undefined}
                            className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
                                active ? 'text-primary-600' : 'text-slate-500 hover:text-slate-700'
                            }`}
                        >
                            <Icon size={22} strokeWidth={active ? 2.5 : 2} />
                            {label}
                        </button>
                    );
                })}
            </nav>

            {/* Medi, the floating assistant (hidden on the Assistant page, where Medi peeks from the chat) */}
            <ChatWidget hidden={activeTab === 'assistant'} />

            {dialog === 'choose' && <AddChooser onClose={closeDialog} onPick={(mode) => setDialog(mode)} />}
            {dialog === 'single' && (
                <AddMedicineForm
                    key={medicineToEdit ? medicineToEdit.id : 'new'}
                    onClose={closeDialog}
                    medicineToEdit={medicineToEdit}
                />
            )}
            {dialog === 'bulk' && <BulkMedicineForm onClose={closeDialog} />}
        </div>
    );
}

function App() {
    return (
        <ErrorBoundary>
            <AuthProvider>
                <MedicineProvider>
                    <ChatProvider>
                        <AppContent />
                    </ChatProvider>
                </MedicineProvider>
            </AuthProvider>
        </ErrorBoundary>
    );
}

export default App;