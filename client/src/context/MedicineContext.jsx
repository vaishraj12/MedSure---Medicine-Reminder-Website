import { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../utils/api';
import { useAuth } from './AuthContext';
import { toDateStr, parseDate, frequencyEveryDays } from '../utils/dateUtils';

const MedicineContext = createContext();

export const useMedicines = () => {
    const context = useContext(MedicineContext);
    if (!context) {
        throw new Error('useMedicines must be used within a MedicineProvider');
    }
    return context;
};

/* ---------- adapters: translate between the API's shape and the app's shape ---------- */

const fromApiMedicine = (m) => ({
    id: m.id,
    name: m.name,
    dosage: m.dosage, // display text such as "2 tablets" or "500 mg"
    doseAmount: m.doseAmount,
    doseUnit: m.doseUnit,
    frequency: m.frequency,
    startDate: m.startDate,
    time: m.alertTime,
    createdAt: m.createdAt,
});

const toApiMedicine = (m) => ({
    name: m.name,
    doseAmount: Number(m.doseAmount),
    doseUnit: m.doseUnit,
    frequency: m.frequency,
    startDate: m.startDate,
    alertTime: m.time,
});

const fromApiLog = (l) => ({
    id: l.id,
    medicineId: l.medicineId,
    status: l.status.toUpperCase(), // components use 'TAKEN' | 'SKIPPED'
    scheduledDate: l.scheduledDate,
    timestamp: l.loggedAt,
});

/* ---------- provider ---------- */

export const MedicineProvider = ({ children }) => {
    const { user } = useAuth();
    const userId = user?.id;

    const [medicines, setMedicines] = useState([]);
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [refreshKey, setRefreshKey] = useState(0); // changing this number reloads the data

    // Load this user's data on login, on user change, and whenever refresh() is called
    useEffect(() => {
        if (!userId) {
            setMedicines([]);
            setLogs([]);
            return;
        }
        let cancelled = false;
        setLoading(true);
        Promise.all([api('/api/medicines'), api('/api/logs')])
            .then(([m, l]) => {
                if (cancelled) return;
                setMedicines(m.medicines.map(fromApiMedicine));
                setLogs(l.logs.map(fromApiLog));
            })
            .catch((err) => {
                if (!cancelled) setError(err.message);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [userId, refreshKey]);

    const clearError = () => setError('');
    const refresh = () => setRefreshKey((k) => k + 1); // used by the AI chat after it logs a dose

    const addMedicine = async (medicine) => {
        try {
            const data = await api('/api/medicines', {
                method: 'POST',
                body: toApiMedicine(medicine),
            });
            setMedicines((prev) => [...prev, fromApiMedicine(data.medicine)]);
            return true;
        } catch (err) {
            setError(err.message);
            return false;
        }
    };

    const addMedicines = async (list) => {
        try {
            const data = await api('/api/medicines/bulk', {
                method: 'POST',
                body: { medicines: list.map(toApiMedicine) },
            });
            setMedicines((prev) => [...prev, ...data.medicines.map(fromApiMedicine)]);
            return true;
        } catch (err) {
            setError(err.message);
            return false;
        }
    };

    const editMedicine = async (updatedMedicine) => {
        try {
            const data = await api(`/api/medicines/${updatedMedicine.id}`, {
                method: 'PUT',
                body: toApiMedicine(updatedMedicine),
            });
            const saved = fromApiMedicine(data.medicine);
            setMedicines((prev) => prev.map((m) => (m.id === saved.id ? saved : m)));
            return true;
        } catch (err) {
            setError(err.message);
            return false;
        }
    };

    const deleteMedicine = async (id) => {
        try {
            await api(`/api/medicines/${id}`, { method: 'DELETE' });
            setMedicines((prev) => prev.filter((m) => m.id !== id));
            setLogs((prev) => prev.filter((l) => l.medicineId !== id));
            return true;
        } catch (err) {
            setError(err.message);
            return false;
        }
    };

    const logAction = async (medicineId, status) => {
        try {
            const data = await api('/api/logs', {
                method: 'POST',
                body: {
                    medicineId,
                    status: status.toLowerCase(),
                    date: toDateStr(new Date()),
                },
            });
            const saved = fromApiLog(data.log);
            // One log per medicine per day: replace an older one if it exists
            setLogs((prev) => [
                ...prev.filter(
                    (l) => !(l.medicineId === saved.medicineId && l.scheduledDate === saved.scheduledDate)
                ),
                saved,
            ]);
            return true;
        } catch (err) {
            setError(err.message);
            return false;
        }
    };

    const getMedicinesForDate = (date) => {
        const target = parseDate(date);
        target.setHours(0, 0, 0, 0);
        const dateStr = toDateStr(target);

        return medicines.filter((m) => {
            if (m.startDate > dateStr) return false;

            const start = parseDate(m.startDate);
            const diffDays = Math.round((target - start) / (1000 * 60 * 60 * 24));

            return diffDays % frequencyEveryDays(m.frequency) === 0;
        });
    };

    const getTodayLogs = () => {
        const today = toDateStr(new Date());
        return logs.filter((log) => log.scheduledDate === today);
    };

    return (
        <MedicineContext.Provider
            value={{
                medicines,
                logs,
                loading,
                error,
                clearError,
                refresh,
                addMedicine,
                addMedicines,
                editMedicine,
                deleteMedicine,
                logAction,
                getTodayLogs,
                getMedicinesForDate,
            }}
        >
            {children}
        </MedicineContext.Provider>
    );
};