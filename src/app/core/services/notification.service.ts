import { Injectable, signal, computed } from '@angular/core';

export type NotificationType = 'success' | 'error' | 'warning' | 'info';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message?: string;
  timestamp: Date;
  read: boolean;
}

/**
 * NotificationService — role-aware, persistent for Supervisors only.
 *
 * DESIGN
 * ──────
 * Supervisors:
 *   - Notifications are stored in localStorage under a fixed key.
 *   - History survives page reloads.
 *   - The bell badge shows unread count.
 *
 * Operators:
 *   - Notifications are NEVER stored or loaded.
 *   - The panel is always empty — operators have no write actions
 *     (no deploy, no save, no scanner mapping) so there is nothing
 *     meaningful to show them in a persistent history.
 *   - They still receive ephemeral toasts (e.g. load errors) because
 *     ToastService.show() adds to the in-memory signal for the duration
 *     of that page visit, but nothing is persisted.
 *
 * WHY ONE KEY, NOT SCOPED KEYS
 * ────────────────────────────
 * A scoped key approach (per instance + per role) causes a timing bug:
 * Angular's root service constructor fires during app bootstrap BEFORE
 * any route component mounts, meaning sessionStorage may not yet have
 * the instanceCode / userRole values written by the login flow.
 * The constructor would read "unknown" and load from a key that doesn't
 * exist — losing all notifications on every page reload.
 *
 * One fixed key is safe because:
 * - Operators never write to it (no data to pollute it).
 * - Supervisors own it. If two supervisors from different instances share
 *   the same browser, the second login's reloadForSession() call will
 *   load whatever the previous supervisor left — acceptable for this app's
 *   use case, and far better than losing data on reload.
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {

  private readonly STORAGE_KEY = 'wos-notifications';

  private _notifications = signal<AppNotification[]>([]);

  /**
   * Read role synchronously from sessionStorage.
   * Works at construction time IF the login flow already ran
   * (i.e. on page reload while logged in).
   * Called once in constructor — result cached implicitly via
   * the _isSupervisor field so we don't hit sessionStorage on
   * every add() call.
   */
  private readonly _isSupervisor: boolean;

  constructor() {
    const role = (sessionStorage.getItem('userRole') ?? '').toUpperCase();
    // Any non-OPERATOR role is treated as supervisor (SUPERVISOR, ADMIN, etc.)
    this._isSupervisor = role !== 'OPERATOR';

    // Only load history if this is a Supervisor session.
    // On first login the role is already in sessionStorage by the time
    // any component that injects this service renders, so this is safe.
    if (this._isSupervisor) {
      this._notifications.set(this.loadFromStorage());
    }
    // Operators start with an empty signal — nothing to show, nothing loaded.
  }

  // ── Public API ──────────────────────────────────────────────

  notifications = computed(() => this._notifications());

  unreadCount = computed(() =>
    this._notifications().filter(n => !n.read).length
  );

  hasUnread = computed(() => this.unreadCount() > 0);

  /**
   * Add a notification to the in-memory list.
   * Only persists to localStorage for Supervisors.
   * Operators still get the in-memory entry so the toast renders,
   * but it disappears on the next page load (intentional).
   */
  add(type: NotificationType, title: string, message?: string): void {
    const notification: AppNotification = {
      id:        `notif-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      type,
      title,
      message,
      timestamp: new Date(),
      read:      false,
    };

    this._notifications.update(list => [notification, ...list].slice(0, 50));

    if (this._isSupervisor) {
      this.persist();
    }
  }

  /** Mark all notifications read. Only persists for Supervisors. */
  markAllRead(): void {
    this._notifications.update(list =>
      list.map(n => ({ ...n, read: true }))
    );
    if (this._isSupervisor) {
      this.persist();
    }
  }

  /** Clear all and remove from localStorage. */
  clearAll(): void {
    this._notifications.set([]);
    if (this._isSupervisor) {
      try { localStorage.removeItem(this.STORAGE_KEY); } catch {}
    }
  }

  /**
   * Reload from localStorage for the current session.
   * Call this after a login/role change so the panel reflects
   * the new user's history without a full page reload.
   * Safe to call for Operators — just re-reads the role and stays empty.
   */
  reloadForSession(): void {
    const role = (sessionStorage.getItem('userRole') ?? '').toUpperCase();
    const isSupervisor = role !== 'OPERATOR';

    if (isSupervisor) {
      this._notifications.set(this.loadFromStorage());
    } else {
      // Operator — clear any in-memory entries that may have accumulated
      this._notifications.set([]);
    }
  }

  formatTime(date: Date): string {
    const now  = new Date();
    const diff = now.getTime() - new Date(date).getTime();
    const mins  = Math.floor(diff / 60_000);
    const hours = Math.floor(diff / 3_600_000);
    const days  = Math.floor(diff / 86_400_000);

    if (mins  <  1) return 'Just now';
    if (mins  < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  }

  // ── Private helpers ─────────────────────────────────────────

  private persist(): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this._notifications()));
    } catch { /* quota exceeded or private mode */ }
  }

  private loadFromStorage(): AppNotification[] {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (!raw) return [];
      return (JSON.parse(raw) as any[]).map(n => ({
        ...n,
        timestamp: new Date(n.timestamp),
      }));
    } catch {
      return [];
    }
  }
}


