import {
  AuditLogEntry,
  FeedbackPost,
  KasSettings,
  MonthId,
  QrisSubmission,
  Student,
  Transaction,
  UserAccount,
  WeeklyChecklist,
} from '../types/kas';
import { DEFAULT_QRIS_DATA_URL } from '../utils/imageCompress';

export const QRIS_STORAGE_KEY = 'kas_pplg1_qris';
export const QRIS_UPDATED_EVENT = 'kas_pplg1_qris_updated';

const KEYS = {
  accounts: 'kas_pplg1_v3_accounts',
  students: 'kas_pplg1_v3_students',
  transactions: 'kas_pplg1_v3_transactions',
  qrisSubmissions: 'kas_pplg1_v3_qris',
  holidayWeeks: 'kas_pplg1_v3_holidays',
  auditLogs: 'kas_pplg1_v3_audit',
  feedbacks: 'kas_pplg1_v3_feedbacks',
  settings: 'kas_pplg1_v3_settings',
  sessionUserId: 'kas_pplg1_v3_session_uid',
  qrisImage: QRIS_STORAGE_KEY,
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export const storageService = {
  loadAccounts: (fallback: UserAccount[]) => safeRead(KEYS.accounts, fallback),
  saveAccounts: (data: UserAccount[]) => safeWrite(KEYS.accounts, data),

  loadStudents: (fallback: Student[]) => safeRead(KEYS.students, fallback),
  saveStudents: (data: Student[]) => safeWrite(KEYS.students, data),

  loadTransactions: (fallback: Transaction[]) => safeRead(KEYS.transactions, fallback),
  saveTransactions: (data: Transaction[]) => safeWrite(KEYS.transactions, data),

  loadQris: (fallback: QrisSubmission[]) => safeRead(KEYS.qrisSubmissions, fallback),
  saveQris: (data: QrisSubmission[]) => safeWrite(KEYS.qrisSubmissions, data),

  loadHolidays: (fallback: Record<MonthId, WeeklyChecklist>) =>
    safeRead(KEYS.holidayWeeks, fallback),
  saveHolidays: (data: Record<MonthId, WeeklyChecklist>) =>
    safeWrite(KEYS.holidayWeeks, data),

  loadAuditLogs: (fallback: AuditLogEntry[]) => safeRead(KEYS.auditLogs, fallback),
  saveAuditLogs: (data: AuditLogEntry[]) => safeWrite(KEYS.auditLogs, data),

  loadFeedbacks: (fallback: FeedbackPost[]) => safeRead(KEYS.feedbacks, fallback),
  saveFeedbacks: (data: FeedbackPost[]) => safeWrite(KEYS.feedbacks, data),

  loadSettings: (fallback: KasSettings) => safeRead(KEYS.settings, fallback),
  saveSettings: (data: KasSettings) => safeWrite(KEYS.settings, data),

  loadSessionUserId: () => safeRead<string | null>(KEYS.sessionUserId, null),
  saveSessionUserId: (uid: string | null) => safeWrite(KEYS.sessionUserId, uid),

  loadQrisImage: (): string | null => {
    try {
      const raw = localStorage.getItem(KEYS.qrisImage);
      return raw && raw.startsWith('data:image/') ? raw : null;
    } catch {
      return null;
    }
  },

  getEffectiveQrisImage: (): string => {
    try {
      const raw = localStorage.getItem(KEYS.qrisImage);
      if (raw && raw.startsWith('data:image/')) {
        return raw;
      }
    } catch {
      // ignore storage read error
    }
    return DEFAULT_QRIS_DATA_URL;
  },

  saveQrisImage: (base64: string | null): boolean => {
    try {
      if (!base64) {
        localStorage.removeItem(KEYS.qrisImage);
      } else {
        localStorage.setItem(KEYS.qrisImage, base64);
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event(QRIS_UPDATED_EVENT));
      }
      return true;
    } catch {
      return false;
    }
  },

  clearAll: () => {
    Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(QRIS_UPDATED_EVENT));
    }
  },
};
