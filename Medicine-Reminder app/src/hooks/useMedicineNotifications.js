import { useEffect, useRef } from 'react';
import { useMedicines } from '../context/MedicineContext';
import { sendNotification, requestNotificationPermission } from '../utils/NotificationManager';

import { getTodayDateString } from '../utils/dateUtils';

export const useMedicineNotifications = () => {
    const { medicines, logs } = useMedicines();
    const lastCheckedMinute = useRef(null);

    useEffect(() => {
        // Request permission on mount (or could be triggered by user action)
        requestNotificationPermission();

        const checkReminders = () => {
            const now = new Date();
            const currentMinute = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
            const todayDate = getTodayDateString();

            // Avoid double checks in same minute
            if (lastCheckedMinute.current === currentMinute) return;
            lastCheckedMinute.current = currentMinute;

            medicines.forEach(medicine => {
                // Check if medicine is active (start date <= today)
                if (medicine.startDate > todayDate) return;

                // Check Time
                if (medicine.time === currentMinute) {
                    // Check if already taken today? 
                    // (Optional: Remind even if taken? No, usually remind to take. 
                    // If already taken strictly before time, maybe silence? 
                    // But user might have marked it early. Let's notify if not taken.)

                    // Simple logic: Notify.
                    sendNotification(`Time to take ${medicine.name}`, {
                        body: `${medicine.dosage} - ${medicine.frequency}`,
                        icon: '/vite.svg', // Placeholder icon
                        requireInteraction: true,
                    });
                }
            });
        };

        const intervalId = setInterval(checkReminders, 1000 * 10); // Check every 10 seconds to catch the minute change accurately without missing

        return () => clearInterval(intervalId);
    }, [medicines]);
};
