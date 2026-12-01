import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Eye,
  MessageSquarePlus,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  FeedbackCategory,
  FeedbackPost,
  FeedbackStatus,
  UserAccount,
} from '../types/kas';
import { formatTanggal, getRoleLabel } from '../utils/format';

interface ForumMasukanViewProps {
  currentUser: UserAccount;
  feedbacks: FeedbackPost[];
  onCreateFeedback: (payload: {
    kategori: FeedbackCategory;
    judul: string;
    pesan: string;
    isAnonymous: boolean;
  }) => void;
  onModerateAnonymous: (feedbackId: string, approve: boolean) => void;
  onReplyFeedback: (
    feedbackId: string,
    status: FeedbackStatus,
    balasanKetua: string
  ) => void;
  onDeleteFeedback: (feedbackId: string) => void;
}

const FEEDBACK_CATEGORIES: FeedbackCategory[] = [
  'Transparansi Kas',
  'Saran Kelas',
  'Kendala Pembayaran',
  'Lainnya',
];

export function ForumMasukanView({
  currentUser,
  feedbacks,
  onCreateFeedback,
  onModerateAnonymous,
  onReplyFeedback,
  onDeleteFeedback,
}: ForumMasukanViewProps) {
  const isKetua = currentUser.role === 'ketua_kelas';

  const [statusFilter, setStatusFilter] = useState<'semua' | FeedbackStatus>('semua');
  const [kategoriFilter, setKategoriFilter] = useState<string>('semua');

  // New feedback form
  const [kategori, setKategori] = useState<FeedbackCategory>('Transparansi Kas');
  const [judul, setJudul] = useState('');
  const [pesan, setPesan] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [formError, setFormError] = useState('');

  // Ketua reply state
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyStatus, setReplyStatus] = useState<FeedbackStatus>('Selesai');

  // Pending anonymous queue (Ketua Kelas only)
  const moderationQueue = useMemo(
    () =>
      feedbacks
        .filter((f) => f.moderationStatus === 'Menunggu Moderasi')
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [feedbacks]
  );

  // Public feed: Approved posts + current user's own pending anonymous posts (so sender knows it's queued)
  const visibleFeed = useMemo(() => {
    return [...feedbacks]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((f) => {
        const isPublicApproved = f.moderationStatus === 'Disetujui';
        const isOwnPending =
          f.moderationStatus === 'Menunggu Moderasi' && f.authorId === currentUser.id;
        if (!isPublicApproved && !isOwnPending) return false;

        const matchStatus = statusFilter === 'semua' || f.status === statusFilter;
        const matchKat = kategoriFilter === 'semua' || f.kategori === kategoriFilter;
        return matchStatus && matchKat;
      });
  }, [feedbacks, currentUser.id, statusFilter, kategoriFilter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (judul.trim().length < 4) {
      setFormError('Judul laporan/masukan minimal 4 karakter.');
      return;
    }
    if (pesan.trim().length < 8) {
      setFormError('Isi pesan minimal 8 karakter agar jelas ditindaklanjuti.');
      return;
    }
    onCreateFeedback({
      kategori,
      judul: judul.trim(),
      pesan: pesan.trim(),
      isAnonymous,
    });
    setJudul('');
    setPesan('');
    setIsAnonymous(false);
  };

  const openReplyBox = (post: FeedbackPost) => {
    setReplyingId(post.id);
    setReplyText(post.balasanKetua || '');
    setReplyStatus(post.status === 'Menunggu' ? 'Ditinjau' : post.status);
  };

  const handleSaveReply = (e: React.FormEvent, feedbackId: string) => {
    e.preventDefault();
    onReplyFeedback(feedbackId, replyStatus, replyText.trim());
    setReplyingId(null);
    setReplyText('');
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      {/* Left column: Submission Form */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-5">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <MessageSquarePlus className="h-4 w-4 text-emerald-700" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Kirim Laporan atau Masukan
            </h2>
            <p className="text-xs text-slate-500">
              Forum terbuka XII PPLG 1 · Pesan anonim dimoderasi Ketua Kelas
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {formError && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700">Kategori</label>
            <select
              value={kategori}
              onChange={(e) => setKategori(e.target.value as FeedbackCategory)}
              className="mt-1.5 block w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            >
              {FEEDBACK_CATEGORIES.map((kat) => (
                <option key={kat} value={kat}>
                  {kat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Judul Laporan / Masukan
            </label>
            <input
              type="text"
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              placeholder="Contoh: Klarifikasi nota pembelian alat tulis"
              className="mt-1.5 block w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Isi Pesan</label>
            <textarea
              rows={4}
              value={pesan}
              onChange={(e) => setPesan(e.target.value)}
              placeholder="Tuliskan kritik, saran, atau pertanyaan transparansi kas secara sopan dan jelas..."
              className="mt-1.5 block w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <label className="flex items-start gap-2.5 cursor-pointer select-none rounded-md border border-slate-200 bg-slate-50/60 p-3">
            <input
              type="checkbox"
              checked={isAnonymous}
              onChange={(e) => setIsAnonymous(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
            />
            <span className="text-xs leading-relaxed text-slate-600">
              <strong className="font-semibold text-slate-900">
                Kirim sebagai Anonim
              </strong>
              <br />
              Pesan akan masuk antrean moderasi Ketua Kelas (Muhammad Elang Rabbani) terlebih dahulu sebelum tayang ke publik tanpa menampilkan nama Anda.
            </span>
          </label>

          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 py-2.5 text-xs font-medium text-white transition-colors hover:bg-emerald-700"
          >
            <Send className="h-3.5 w-3.5" />
            {isAnonymous ? 'Kirim ke Moderasi (Anonim)' : 'Publikasikan ke Forum'}
          </button>
        </form>
      </section>

      {/* Right column: Moderation Queue (Ketua Kelas) + Open Forum Feed */}
      <section className="space-y-4 lg:col-span-7">
        {/* Ketua Kelas Anonymous Moderation Queue */}
        {isKetua && moderationQueue.length > 0 && (
          <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-800">
                <ShieldAlert className="h-4 w-4" />
                <span>
                  Antrean Moderasi Laporan Anonim ({moderationQueue.length})
                </span>
              </div>
              <span className="text-[11px] text-amber-700">
                Identitas tetap disembunyikan saat tayang
              </span>
            </div>

            <div className="space-y-3">
              {moderationQueue.map((item) => (
                <div
                  key={item.id}
                  className="rounded-md border border-amber-200 bg-white p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      {item.kategori} · Anonim · {formatTanggal(item.createdAt.slice(0, 10))}
                    </span>
                    <span className="font-semibold text-amber-700">
                      Menunggu Persetujuan
                    </span>
                  </div>
                  <h4 className="text-sm font-semibold text-slate-900">{item.judul}</h4>
                  <p className="text-xs leading-relaxed text-slate-700">{item.pesan}</p>

                  <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-2.5">
                    <button
                      type="button"
                      onClick={() => onModerateAnonymous(item.id, false)}
                      className="rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                    >
                      Tolak / Hapus
                    </button>
                    <button
                      type="button"
                      onClick={() => onModerateAnonymous(item.id, true)}
                      className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Setujui & Tayangkan (Anonim)
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Filter bar */}
        <div className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-1 rounded-md bg-slate-100 p-1 self-start">
            {(['semua', 'Menunggu', 'Ditinjau', 'Selesai'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st === 'semua' ? 'Semua' : st}
              </button>
            ))}
          </div>

          <select
            value={kategoriFilter}
            onChange={(e) => setKategoriFilter(e.target.value)}
            aria-label="Filter kategori masukan"
            className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:outline-none"
          >
            <option value="semua">Semua Kategori</option>
            {FEEDBACK_CATEGORIES.map((kat) => (
              <option key={kat} value={kat}>
                {kat}
              </option>
            ))}
          </select>
        </div>

        {/* Public Feed */}
        {visibleFeed.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-white p-10 text-center">
            <p className="text-sm font-medium text-slate-900">
              Belum ada laporan yang tayang pada filter ini
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Laporan bernama asli langsung tampil terbuka; laporan anonim tayang setelah disetujui Ketua Kelas.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {visibleFeed.map((post) => {
              const statusColor =
                post.status === 'Selesai'
                  ? 'text-emerald-700'
                  : post.status === 'Ditinjau'
                  ? 'text-slate-700'
                  : 'text-amber-700';

              const isPendingOwn = post.moderationStatus === 'Menunggu Moderasi';

              return (
                <article
                  key={post.id}
                  className="rounded-lg border border-slate-200 bg-white p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-medium text-slate-700">{post.kategori}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {post.isAnonymous
                            ? 'Anonim'
                            : `${post.authorName} (${getRoleLabel(post.authorRole)})`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {formatTanggal(post.createdAt.slice(0, 10))}
                        </span>
                        {isPendingOwn && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-amber-700">
                              Menunggu Moderasi Ketua Kelas
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="text-sm font-semibold text-slate-900">{post.judul}</h3>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${statusColor}`}
                      >
                        {post.status === 'Selesai' ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : post.status === 'Ditinjau' ? (
                          <Eye className="h-3.5 w-3.5" />
                        ) : (
                          <Clock className="h-3.5 w-3.5" />
                        )}
                        {post.status}
                      </span>

                      {isKetua && (
                        <button
                          type="button"
                          onClick={() => onDeleteFeedback(post.id)}
                          className="rounded p-1 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                          title="Hapus laporan"
                          aria-label="Hapus laporan"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-700 whitespace-pre-line">
                    {post.pesan}
                  </p>

                  {post.balasanKetua && replyingId !== post.id && (
                    <div className="border-t border-slate-100 pt-3">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                        <span>
                          Tanggapan Resmi Ketua Kelas ({post.dibalasOleh || 'MUHAMMAD ELANG RABBANI'})
                        </span>
                        {post.tanggalBalas && (
                          <span className="font-normal text-slate-400 tabular-nums">
                            · {formatTanggal(post.tanggalBalas)}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {post.balasanKetua}
                      </p>
                    </div>
                  )}

                  {isKetua && post.moderationStatus === 'Disetujui' && (
                    <div className="border-t border-slate-100 pt-3">
                      {replyingId === post.id ? (
                        <form
                          onSubmit={(e) => handleSaveReply(e, post.id)}
                          className="space-y-3"
                        >
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <div>
                              <label className="block text-[11px] font-medium text-slate-700">
                                Ubah Status
                              </label>
                              <select
                                value={replyStatus}
                                onChange={(e) =>
                                  setReplyStatus(e.target.value as FeedbackStatus)
                                }
                                className="mt-1 block w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-emerald-600 focus:outline-none"
                              >
                                <option value="Menunggu">Menunggu</option>
                                <option value="Ditinjau">Ditinjau</option>
                                <option value="Selesai">Selesai</option>
                              </select>
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] font-medium text-slate-700">
                              Balasan Resmi Ketua Kelas
                            </label>
                            <textarea
                              rows={2}
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              placeholder="Tulis tanggapan resmi untuk warga kelas..."
                              className="mt-1 block w-full rounded-md border border-slate-200 px-3 py-2 text-xs focus:border-emerald-600 focus:outline-none"
                            />
                          </div>

                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setReplyingId(null)}
                              className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              Batal
                            </button>
                            <button
                              type="submit"
                              className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                            >
                              Simpan Tanggapan
                            </button>
                          </div>
                        </form>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openReplyBox(post)}
                          className="text-xs font-semibold text-emerald-700 hover:underline"
                        >
                          {post.balasanKetua
                            ? 'Edit Balasan & Status'
                            : 'Balas & Ubah Status'}
                        </button>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
