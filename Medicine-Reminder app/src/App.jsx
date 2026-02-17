import { useState } from 'react';
import { MedicineProvider } from './context/MedicineContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import Dashboard from './features/Dashboard';
import AddMedicineForm from './features/AddMedicineForm';
import CalendarView from './features/CalendarView';
import LoginPage from './features/LoginPage';
import { Plus, LayoutGrid, Calendar, ShieldCheck, LogOut, User as UserIcon } from 'lucide-react';

import { useMedicineNotifications } from './hooks/useMedicineNotifications';

function AppContent() {
    const [showAddForm, setShowAddForm] = useState(false);
    const [medicineToEdit, setMedicineToEdit] = useState(null);
    const [activeTab, setActiveTab] = useState('dashboard');
    const { user, logout } = useAuth();

    // Initialize notifications
    useMedicineNotifications();

    const handleEdit = (medicine) => {
        console.log("App: handleEdit called with", medicine);
        setMedicineToEdit(medicine);
        setShowAddForm(true);
    };

    const handleCloseForm = () => {
        setShowAddForm(false);
        setMedicineToEdit(null);
    };

    if (!user) {
        return <LoginPage />;
    }

    return (
        <div className="min-h-screen bg-slate-50 font-sans text-slate-900 pb-24 md:pb-0 md:pl-64 transition-all duration-300">

            {/* Background Pattern */}
            <div className="fixed inset-0 pointer-events-none opacity-[0.03]"
                style={{
                    backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000000' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
                }}
            />

            {/* Sidebar */}
            <nav className="fixed md:left-0 md:top-0 md:bottom-0 md:w-64 bottom-0 left-0 right-0 bg-gradient-to-b from-primary-700 to-primary-900 text-white z-40 flex md:flex-col justify-between items-center md:items-start p-4 md:p-6 shadow-2xl">

                <div className="w-full">
                    {/* Logo / Brand */}
                    <div className="hidden md:flex items-center gap-3 mb-12 w-full">
                        <div className="bg-white/10 p-2 rounded-xl backdrop-blur-sm shadow-inner">
                            <ShieldCheck size={28} className="text-white" />
                        </div>
                        <div>
                            <h1 className="font-bold text-xl tracking-tight">MedSure</h1>
                            <p className="text-primary-200 text-xs font-medium">Health Companion</p>
                        </div>
                    </div>

                    {/* Nav Items */}
                    <div className="flex md:flex-col gap-2 w-full md:space-y-2">
                        <button
                            onClick={() => setActiveTab('dashboard')}
                            className={`flex items-center gap-3 p-3 md:px-4 md:py-3.5 rounded-xl w-full transition-all duration-200 group
                ${activeTab === 'dashboard'
                                    ? 'bg-white text-primary-700 shadow-lg shadow-black/5 font-semibold translate-x-1'
                                    : 'text-primary-100 hover:bg-white/10 hover:text-white'
                                }`}
                        >
                            <LayoutGrid size={22} className={activeTab === 'dashboard' ? 'stroke-[2.5px]' : ''} />
                            <span className="hidden md:block">Dashboard</span>
                        </button>

                        <button
                            onClick={() => setActiveTab('calendar')}
                            className={`flex items-center gap-3 p-3 md:px-4 md:py-3.5 rounded-xl w-full transition-all duration-200 group
                ${activeTab === 'calendar'
                                    ? 'bg-white text-primary-700 shadow-lg shadow-black/5 font-semibold translate-x-1'
                                    : 'text-primary-100 hover:bg-white/10 hover:text-white'
                                }`}
                        >
                            <Calendar size={22} className={activeTab === 'calendar' ? 'stroke-[2.5px]' : ''} />
                            <span className="hidden md:block">Calendar</span>
                        </button>
                    </div>
                </div>

                {/* User Profile & Logout (Desktop) */}
                <div className="hidden md:block w-full border-t border-white/10 pt-6">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 border-2 border-primary-300 flex items-center justify-center text-white shadow-lg">
                            <UserIcon size={20} />
                        </div>
                        <div className="overflow-hidden">
                            <p className="font-semibold text-sm truncate">{user.name}</p>
                            <p className="text-xs text-primary-200 truncate opacity-80">{user.email}</p>
                        </div>
                    </div>
                    <button
                        onClick={logout}
                        className="flex items-center gap-2 text-primary-200 hover:text-white hover:bg-white/10 w-full p-2 rounded-lg transition-colors text-sm"
                    >
                        <LogOut size={16} />
                        <span>Log Out</span>
                    </button>
                </div>

                <button
                    onClick={() => setShowAddForm(true)}
                    className="md:hidden -mt-12 bg-white text-primary-600 p-4 rounded-full shadow-lg border-4 border-slate-50"
                >
                    <Plus size={28} />
                </button>
            </nav>

            <main className="max-w-2xl mx-auto p-6 md:p-12 relative z-10 animate-in fade-in duration-500">
                {activeTab === 'dashboard' && <Dashboard onEdit={handleEdit} />}
                {activeTab === 'calendar' && <CalendarView />}
            </main>

            {/* Desktop separate Add Button */}
            <button
                onClick={() => setShowAddForm(true)}
                className="hidden md:flex fixed bottom-10 right-10 bg-primary-600 hover:bg-primary-500 text-white p-4 rounded-2xl shadow-xl shadow-primary-600/30 transition-all hover:scale-105 active:scale-95 group z-50 items-center gap-3 pr-6"
            >
                <Plus size={24} />
                <span className="font-semibold">Add Medicine</span>
            </button>

            {showAddForm && (
                <AddMedicineForm
                    key={medicineToEdit ? medicineToEdit.id : 'new'}
                    onClose={handleCloseForm}
                    medicineToEdit={medicineToEdit}
                />
            )}
        </div>
    );
}

function App() {
    return (
        <AuthProvider>
            <MedicineProvider>
                <AppContent />
            </MedicineProvider>
        </AuthProvider>
    );
}


export default App;
