import api from './api';

export const urlBase64ToUint8Array = (base64String: string) => {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
        .replace(/-/g, '+')
        .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
};

export const subscribeToPushNotifications = async (vapidPublicKey: string) => {
    if ('serviceWorker' in navigator && 'PushManager' in window) {
        try {
            const permission = await Notification.requestPermission();
            if (permission !== 'granted') {
                return false;
            }

            const registration = await navigator.serviceWorker.register('/sw.js');
            
            await navigator.serviceWorker.ready;

            let subscription = await registration.pushManager.getSubscription();
            
            if (!subscription) {
                if (!vapidPublicKey) return false;

                const convertedVapidKey = urlBase64ToUint8Array(vapidPublicKey);
                
                subscription = await registration.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: convertedVapidKey
                });
            }

            await api.post('/notifications/subscribe', { subscription });
            return true;
        } catch (error) {
            console.error('Error setting up push notifications', error);
            return false;
        }
    }
    return false;
};

export const testPushNotification = async () => {
    await api.post('/notifications/test');
};

