import { useEffect, useRef } from 'react';
import { useMedicines } from '../context/MedicineContext';
import { sendNotification, requestNotificationPermission } from '../utils/NotificationManager';
import { getTodayDateString, frequencyLabel } from '../utils/dateUtils';

export const useMedicineNotifications = () => {
    const { getMedicinesForDate, getTodayLogs } = useMedicines();

    // Always holds the newest functions, so the timer below never reads stale data
    const latest = useRef(null);
    useEffect(() => {
        latest.current = { getMedicinesForDate, getTodayLogs };
    });

    // Reminders already sent today, so each one fires only once
    const sent = useRef(new Set());

    useEffect(() => {
        requestNotificationPermission();

        const check = () => {
            if (!latest.current) return;
            const now = new Date();
            const nowTime = now.toTimeString().slice(0, 5); // "HH:MM"
            const today = getTodayDateString();
            const { getMedicinesForDate, getTodayLogs } = latest.current;

            const alreadyLogged = new Set(getTodayLogs().map((l) => l.medicineId));

            // getMedicinesForDate respects frequency, so weekly medicines only remind on their day
            getMedicinesForDate(now).forEach((medicine) => {
                if (medicine.time !== nowTime || alreadyLogged.has(medicine.id)) return;

                const key = `${today}-${medicine.id}-${medicine.time}`;
                if (sent.current.has(key)) return;
                sent.current.add(key);

                sendNotification(`Time to take ${medicine.name}`, {
                    body: `${medicine.dosage} - ${frequencyLabel(medicine.frequency)}`,
                    icon: '/medIcon-Photoroom.png',
                    requireInteraction: true,
                });
            });
        };

        const id = setInterval(check, 10 * 1000);
        return () => clearInterval(id);
    }, []);
};