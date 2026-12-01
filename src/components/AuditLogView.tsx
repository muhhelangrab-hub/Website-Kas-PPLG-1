import { useMemo, useState } from 'react';
import { Lock, Search, ShieldCheck } from 'lucide-react';
import { AuditCategory, AuditLogEntry } from '../types/kas';
import { formatTanggalJam, getRoleLabel } from '../utils/format';

interface AuditLogViewProps {
  logs: AuditLogEntry[];
}

const AUDIT_CATEGORIES: AuditCategory[] = [
  'QRIS',
  'Pembayaran Kas',
  'Transaksi',
  'Data Siswa',
  'Hari Libur',
  'Akun & Keamanan',
  'Forum Moderasi',
];

export function AuditLogView({ logs }: AuditLogViewProps) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<string>('semua');

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...logs]
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
      .filter((entry) => {
        const matchQ =
          !q ||
          entry.actorName.toLowerCase().includes(q) ||
          entry.actionText.toLowerCase().includes(q);
        const matchCat = catFilter === 'semua' || entry.category === catFilter;
        return matchQ && matchCat;
      });
  }, [logs, search, catFilter]);

  return (
    <div className="space-y-5">
      {/* Immutable Notice Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-lg border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
            <ShieldCheck className="h-4 w-4" />
            <span>Catatan Audit Otomatis · Permanen & Anti-Manipulasi</span>
          </div>
          <h2 className="text-base font-semibold text-slate-900">
            Log Aktivitas Sistem ({logs.length} Catatan)
          </h2>
          <p className="text-xs text-slate-500">
            Setiap perubahan saldo, verifikasi QRIS, checklist kas, dan moderasi dicatat otomatis beserta waktu & pelakunya dan tidak dapat dihapus oleh siapa pun.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600 shrink-0 self-start sm:self-center">
          <Lock className="h-3.5 w-3.5 text-slate-500" />
          <span>Hanya Baca (Terkunci)</span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama pelaku atau aktivitas..."
            className="w-full rounded-md border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
          />
        </div>

        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          aria-label="Filter kategori log"
          className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:outline-none"
        >
          <option value="semua">Semua Kategori</option>
          {AUDIT_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Audit Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                <th className="px-4 py-3 whitespace-nowrap">Waktu Kejadian</th>
                <th className="px-4 py-3 whitespace-nowrap">Pelaku & Peran</th>
                <th className="px-4 py-3 whitespace-nowrap">Kategori</th>
                <th className="px-4 py-3">Rincian Aktivitas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-10 text-center text-slate-500">
                    Tidak ada log aktivitas yang sesuai dengan filter.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-slate-500 tabular-nums whitespace-nowrap">
                      {formatTanggalJam(entry.timestamp)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-semibold text-slate-900">
                        {entry.actorName}
                      </span>
                      <span className="ml-1.5 text-slate-400">
                        ({getRoleLabel(entry.actorRole)})
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-700 whitespace-nowrap">
                      {entry.category}
                    </td>
                    <td className="px-4 py-3 text-slate-700 leading-relaxed">
                      {entry.actionText}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
