/**
 * MyLife 360 — Notification & Sedentary/Exercise Reminder Service
 * Bridges Capacitor Native LocalNotifications (on Android APK) and Web Notifications API (on PWA),
 * with safe in-app toast fallback when system notification permission is restricted.
 */

export class NotificationService {
  constructor({ onInAppAlert } = {}) {
    this.onInAppAlert = onInAppAlert || (() => {});
    this.sedentaryTimerId = null;
    this.dailyCheckTimerId = null;
    this.lastExerciseNotifiedDate = null;
    this.exerciseTimeHm = '19:30';
  }

  getCapacitorLocalNotifications() {
    if (typeof window !== 'undefined' && window.Capacitor?.Plugins?.LocalNotifications) {
      return window.Capacitor.Plugins.LocalNotifications;
    }
    return null;
  }

  getPermissionState() {
    if (typeof window === 'undefined') return 'unsupported';
    if ('Notification' in window) {
      return Notification.permission; // 'granted' | 'denied' | 'default'
    }
    return this.getCapacitorLocalNotifications() ? 'capacitor_native' : 'unsupported';
  }

  async requestPermission() {
    const capNotif = this.getCapacitorLocalNotifications();
    if (capNotif) {
      try {
        const res = await capNotif.requestPermissions();
        return res?.display || 'granted';
      } catch {
        // Fall through to Web Notification API
      }
    }
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        return await Notification.requestPermission();
      } catch {
        return Notification.permission;
      }
    }
    return 'unsupported';
  }

  async sendImmediateNotification(title, body) {
    this.onInAppAlert(`${title}: ${body}`);

    const capNotif = this.getCapacitorLocalNotifications();
    if (capNotif) {
      try {
        await capNotif.schedule({
          notifications: [
            {
              id: Math.floor(Date.now() % 2000000000),
              title,
              body,
              schedule: { at: new Date(Date.now() + 500) }
            }
          ]
        });
        return true;
      } catch {
        // Fall through
      }
    }

    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(title, {
          body,
          icon: './assets/icon-192.png'
        });
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }

  isSedentaryTimerRunning() {
    return Boolean(this.sedentaryTimerId);
  }

  async startSedentaryReminder(intervalMinutes = 55, exerciseTimeHm = '19:30') {
    this.stopSedentaryReminder();
    this.exerciseTimeHm = exerciseTimeHm || '19:30';
    const ms = Math.max(15, Number(intervalMinutes) || 55) * 60 * 1000;

    this.sedentaryTimerId = setInterval(() => {
      const now = new Date();
      const hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      // Remind primarily during waking/working hours (09:00 - 21:00)
      if (hm >= '09:00' && hm <= '21:00') {
        this.sendImmediateNotification(
          'MyLife 360 · พักลุกเดินเปลี่ยนอิริยาบถ',
          'นั่งทำงานครบช่วงเวลาแล้ว ลุกเดินยืดเส้น 3–5 นาที เพื่อกระตุ้นการไหลเวียนโลหิต'
        );
      }
    }, ms);

    this.dailyCheckTimerId = setInterval(() => {
      const now = new Date();
      const today = now.toISOString().slice(0, 10);
      const hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      if (hm === this.exerciseTimeHm && this.lastExerciseNotifiedDate !== today) {
        this.lastExerciseNotifiedDate = today;
        this.sendImmediateNotification(
          'MyLife 360 · ได้เวลาออกกำลังกายช่วงเย็น',
          'เตรียมตัวไปฟิตเนสคอนโด เพื่อเป้าหมายสุขภาพและไขมันในเลือดที่ดี'
        );
      }
    }, 45 * 1000);
  }

  stopSedentaryReminder() {
    if (this.sedentaryTimerId) {
      clearInterval(this.sedentaryTimerId);
      this.sedentaryTimerId = null;
    }
    if (this.dailyCheckTimerId) {
      clearInterval(this.dailyCheckTimerId);
      this.dailyCheckTimerId = null;
    }
  }
}
