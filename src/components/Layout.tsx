import React, { useState } from 'react';
import {
  CheckSquare,
  FileSpreadsheet,
  History,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Plus,
  QrCode,
  Receipt,
  Settings,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import { KasSettings, NavTab, UserAccount } from '../types/kas';
import { getRoleLabel } from '../utils/format';

interface LayoutProps {
  currentUser: UserAccount;
  activeTab: NavTab;
  settings: KasSettings;
  pendingQrisCount: number;
  pendingForumBadgeCount: number;
  onChangeTab: (tab: NavTab) => void;
  onLogout: () => void;
  onOpenChangePassword: () => void;
  onQuickNewTransaction?: () => void;
  children: React.ReactNode;
}

const TAB_LABELS: Record<NavTab, string> = {
  dashboard: 'Ringkasan',
  pembayaran: 'Pembayaran Kas',
  bayar_qris: 'Bayar Kas QRIS',
  verifikasi_qris: 'Verifikasi QRIS',
  transaksi: 'Transaksi & Nota',
  forum: 'Laporan & Masukan',
  audit_log: 'Log Aktivitas',
  cetak: 'Cetak Laporan',
  pengaturan: 'Pengaturan',
};

export function Layout({
  currentUser,
  activeTab,
  settings,
  pendingQrisCount,
  pendingForumBadgeCount,
  onChangeTab,
  onLogout,
  onOpenChangePassword,
  onQuickNewTransaction,
  children,
}: LayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const canEditFinance =
    currentUser.role === 'ketua_kelas' || currentUser.role === 'bendahara';
  const isKetua = currentUser.role === 'ketua_kelas';
  const showBayarQris =
    currentUser.role !== 'wali_kelas' && Boolean(currentUser.studentId);

  const navItems: {
    id: NavTab;
    label: string;
    mobileLabel: string;
    icon: React.ReactNode;
    badge?: number;
    badgeTone?: 'amber' | 'emerald';
    hidden?: boolean;
  }[] = [
    {
      id: 'dashboard',
      label: 'Ringkasan',
      mobileLabel: 'Ringkasan',
      icon: <LayoutDashboard className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'pembayaran',
      label: 'Pembayaran Kas',
      mobileLabel: 'Kas',
      icon: <CheckSquare className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'bayar_qris',
      label: 'Bayar Kas QRIS',
      mobileLabel: 'QRIS',
      icon: <QrCode className="h-4 w-4 shrink-0" />,
      hidden: !showBayarQris,
    },
    {
      id: 'verifikasi_qris',
      label: 'Verifikasi QRIS',
      mobileLabel: 'Verifikasi',
      icon: <ShieldCheck className="h-4 w-4 shrink-0" />,
      badge: canEditFinance && pendingQrisCount > 0 ? pendingQrisCount : undefined,
      badgeTone: 'amber',
      hidden: !canEditFinance,
    },
    {
      id: 'transaksi',
      label: 'Transaksi & Nota',
      mobileLabel: 'Transaksi',
      icon: <Receipt className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'forum',
      label: 'Laporan & Masukan',
      mobileLabel: 'Forum',
      icon: <MessageSquare className="h-4 w-4 shrink-0" />,
      badge: isKetua && pendingForumBadgeCount > 0 ? pendingForumBadgeCount : undefined,
      badgeTone: 'amber',
    },
    {
      id: 'audit_log',
      label: 'Log Aktivitas',
      mobileLabel: 'Audit',
      icon: <History className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'cetak',
      label: 'Cetak Laporan',
      mobileLabel: 'Cetak',
      icon: <FileSpreadsheet className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'pengaturan',
      label: 'Pengaturan',
      mobileLabel: 'Atur',
      icon: <Settings className="h-4 w-4 shrink-0" />,
      hidden: !isKetua,
    },
  ];

  const visibleNavItems = navItems.filter((item) => !item.hidden);

  // Mobile bottom navigation: 5 role-relevant primary tabs
  const mobileBottomIds: NavTab[] = canEditFinance
    ? ['dashboard', 'pembayaran', 'verifikasi_qris', 'transaksi', 'forum']
    : showBayarQris
    ? ['dashboard', 'bayar_qris', 'pembayaran', 'transaksi', 'forum']
    : ['dashboard', 'pembayaran', 'transaksi', 'audit_log', 'cetak'];

  const mobileBottomItems = mobileBottomIds
    .map((id) => visibleNavItems.find((item) => item.id === id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const handleNavClick = (tab: NavTab) => {
    onChangeTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 bg-white no-print">
        <div className="flex h-14 items-center gap-2.5 border-b border-slate-200 px-5">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-900 text-white">
            <Wallet className="h-4 w-4" />
          </div>
          <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            Kas PPLG 1
          </span>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Navigasi utama">
          {visibleNavItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                      active
                        ? 'bg-amber-400/20 text-amber-200'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Class info & Profile actions */}
        <div className="border-t border-slate-200 p-4 space-y-3">
          <div className="text-xs text-slate-500 space-y-0.5">
            <p className="font-medium text-slate-700">{settings.namaKelas}</p>
            <p>Wali Kelas: {settings.waliKelas}</p>
          </div>

          <div className="border-t border-slate-100 pt-3">
            <p className="truncate text-sm font-semibold text-slate-900" title={currentUser.nama}>
              {currentUser.nama}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {getRoleLabel(currentUser.role)}
              {currentUser.role === 'wali_kelas' ? ' · Hanya Lihat' : ''}
            </p>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onOpenChangePassword}
                className="flex items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap"
              >
                <KeyRound className="h-3.5 w-3.5" />
                Password
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="flex items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-red-700 whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5" />
                Keluar
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-slate-200 bg-white">
            <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-900 text-white">
                  <Wallet className="h-4 w-4" />
                </div>
                <span className="text-base font-bold text-slate-900">Kas PPLG 1</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Tutup menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
              {visibleNavItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`flex w-full items-center justify-between gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-xs font-semibold tabular-nums ${
                          active
                            ? 'bg-amber-400/20 text-amber-200'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="border-t border-slate-200 p-4 space-y-3">
              <div>
                <p className="truncate text-sm font-semibold text-slate-900">{currentUser.nama}</p>
                <p className="text-xs text-slate-500">
                  {getRoleLabel(currentUser.role)} · {settings.namaKelas}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenChangePassword();
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  Password
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="flex items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Keluar
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Buka navigasi"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-400">Kas PPLG 1</span>
              <span className="hidden sm:inline text-slate-300">/</span>
              <h1 className="truncate font-semibold text-slate-900">
                {TAB_LABELS[activeTab]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenChangePassword}
              className="hidden md:inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 whitespace-nowrap"
              title="Buka Profil & Ubah Password"
            >
              <span>
                {currentUser.nama} · {getRoleLabel(currentUser.role)}
              </span>
            </button>

            {canEditFinance && onQuickNewTransaction && (
              <button
                type="button"
                onClick={onQuickNewTransaction}
                className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-emerald-700 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Catat Transaksi</span>
              </button>
            )}
          </div>
        </header>

        {/* Viewport Container */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-20 sm:px-6 lg:pb-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (5 primary actions, compact 56px) */}
      <nav
        aria-label="Navigasi seluler"
        className="fixed inset-x-0 bottom-0 z-30 grid h-14 grid-cols-5 border-t border-slate-200 bg-white lg:hidden no-print"
      >
        {mobileBottomItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                active ? 'text-emerald-700' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {item.icon}
              <span className="truncate max-w-[64px]">{item.mobileLabel}</span>
              {item.badge !== undefined && (
                <span className="absolute right-2 top-1.5 rounded-full bg-amber-500 px-1 text-[9px] font-bold leading-tight text-white tabular-nums">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
