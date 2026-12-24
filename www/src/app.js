/**
 * MyLife 360 — Main Application Controller
 */

import { MyLifeDatabase } from './db.js';
import { NotificationService } from './services/notifications.js';
import { renderHomeModule } from './modules/home.js';
import { renderMyLifeModule, openCalendarEventModal } from './modules/mylife.js';
import { renderHealthModule } from './modules/health.js';
import { renderBusinessModule } from './modules/business.js';
import { renderDiscoverModule } from './modules/discover.js';
import { renderSettingsModule } from './modules/settings.js';

class MyLifeApp {
  constructor() {
    this.db = null;
    this.currentTab = 'home';
    this.toastTimer = null;
    this.notifications = new NotificationService({
      onInAppAlert: (msg) => this.toast(msg, 4200)
    });
  }

  async init() {
    this.db = await MyLifeDatabase.create();

    const profile = await this.db.get('meta', 'owner_profile');
    if (profile?.sedentaryReminderEnabled) {
      this.notifications.startSedentaryReminder(
        profile.sedentaryBreakMinutes || 55,
        profile.exerciseReminderTime || '19:30'
      );
    }

    this.bindNavigation();
    this.bindNetworkIndicator();
    this.registerServiceWorker();
    await this.navigateTo('home');
  }

  getContext(container) {
    return {
      db: this.db,
      container,
      notifications: this.notifications,
      toast: (msg, ms) => this.toast(msg, ms),
      navigateTo: (tab) => this.navigateTo(tab),
      refreshCurrentTab: () => this.navigateTo(this.currentTab),
      openModal: (html, onMount) => this.openModal(html, onMount),
      closeModal: () => this.closeModal(),
      openEventModal: (initial) => openCalendarEventModal(this.getContext(container), initial)
    };
  }

  bindNavigation() {
    document.querySelectorAll('[data-nav-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.navigateTo(btn.dataset.navTab);
      });
    });

    document.getElementById('openSettingsBtn')?.addEventListener('click', () => {
      this.navigateTo('settings');
    });

    const backdrop = document.getElementById('modalBackdrop');
    backdrop?.addEventListener('click', (e) => {
      if (e.target === backdrop) this.closeModal();
    });
  }

  bindNetworkIndicator() {
    const updateStatus = () => {
      const dot = document.getElementById('netStatusDot');
      const label = document.getElementById('netStatusText');
      const online = navigator.onLine !== false;
      if (dot) dot.classList.toggle('offline', !online);
      if (label) label.textContent = online ? 'พร้อมใช้งาน' : 'ออฟไลน์ (Local)';
    };
    window.addEventListener('online', updateStatus);
    window.addEventListener('offline', updateStatus);
    updateStatus();
  }

  registerServiceWorker() {
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      });
    }
  }

  async navigateTo(tab) {
    this.currentTab = tab;

    document.querySelectorAll('[data-nav-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.navTab === tab);
    });

    document.querySelectorAll('.view-section').forEach((sec) => {
      sec.classList.toggle('active', sec.id === `view-${tab}`);
    });

    const container = document.getElementById(`view-${tab}`);
    if (!container) return;

    const ctx = this.getContext(container);
    if (tab === 'home') await renderHomeModule(ctx);
    else if (tab === 'life') await renderMyLifeModule(ctx);
    else if (tab === 'health') await renderHealthModule(ctx);
    else if (tab === 'business') await renderBusinessModule(ctx);
    else if (tab === 'discover') await renderDiscoverModule(ctx);
    else if (tab === 'settings') await renderSettingsModule(ctx);
  }

  openModal(innerHtml, onMount) {
    const backdrop = document.getElementById('modalBackdrop');
    const panel = document.getElementById('modalPanel');
    if (!backdrop || !panel) return;
    panel.innerHTML = innerHtml;
    backdrop.classList.add('open');
    if (typeof onMount === 'function') onMount(panel);
  }

  closeModal() {
    const backdrop = document.getElementById('modalBackdrop');
    const panel = document.getElementById('modalPanel');
    if (backdrop) backdrop.classList.remove('open');
    if (panel) panel.innerHTML = '';
  }

  toast(message, durationMs = 2800) {
    const el = document.getElementById('appToast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      el.classList.remove('show');
    }, durationMs);
  }
}

const app = new MyLifeApp();
window.__MYLIFE360_APP__ = app;
app.init().catch((err) => {
  console.error('MyLife 360 initialization failed:', err);
});
