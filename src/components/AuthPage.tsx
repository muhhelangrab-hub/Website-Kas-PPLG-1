import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  HelpCircle,
  Lock,
  ShieldCheck,
  UserPlus,
  Wallet,
  X,
} from 'lucide-react';
import { KasSettings, Student, UserAccount } from '../types/kas';
import { formatRupiah } from '../utils/format';

interface AuthPageProps {
  accounts: UserAccount[];
  students: Student[];
  settings: KasSettings;
  totalSaldo: number;
  onLogin: (account: UserAccount) => void;
  onRegisterStudent: (payload: {
    studentId: string;
    username: string;
    password: string;
  }) => { ok: boolean; error?: string };
}

const DEMO_PRESENTATION_ACCOUNTS = [
  {
    role: 'Ketua Kelas (Super Admin & Moderator)',
    nama: 'MUHAMMAD ELANG RABBANI',
    username: 'elang.ketua',
    password: 'KetuaPPLG1',
  },
  {
    role: 'Wali Kelas (Monitoring Read-Only)',
    nama: 'Pak Kusnadi',
    username: 'pak.kusnadi',
    password: 'WaliPPLG1',
  },
  {
    role: 'Bendahara 1 (Verifikasi QRIS & Kas)',
    nama: 'CAHAYA SABNAH SAHFITRI',
    username: 'cahaya.bendahara',
    password: 'Bendahara1',
  },
  {
    role: 'Bendahara 2 (Verifikasi QRIS & Kas)',
    nama: 'NUR AISYAH MEL SABILA',
    username: 'aisyah.bendahara',
    password: 'Bendahara2',
  },
];

export function AuthPage({
  accounts,
  students,
  settings,
  totalSaldo,
  onLogin,
  onRegisterStudent,
}: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Login state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Student self-registration state
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPass, setShowRegPass] = useState(false);
  const [regError, setRegError] = useState('');

  const unregisteredStudents = useMemo(
    () => students.filter((s) => !s.accountId).sort((a, b) => a.absen - b.absen),
    [students]
  );

  const registeredCount = students.length - unregisteredStudents.length;

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const cleanUser = username.trim().toLowerCase();
    if (!cleanUser || !password) {
      setLoginError('Masukkan username dan kata sandi Anda.');
      return;
    }

    const found = accounts.find((acc) => acc.username.toLowerCase() === cleanUser);
    if (!found || found.password !== password) {
      setLoginError('Username atau kata sandi tidak sesuai.');
      return;
    }

    onLogin(found);
  };

  const handleStudentSelectChange = (studentId: string) => {
    setSelectedStudentId(studentId);
    setRegError('');
    const stu = students.find((s) => s.id === studentId);
    if (stu) {
      const slug = stu.nama
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .join('.');
      setRegUsername(slug);
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');

    if (!selectedStudentId) {
      setRegError('Pilih nama resmi Anda dari daftar siswa PPLG 1.');
      return;
    }
    if (regUsername.trim().length < 3) {
      setRegError('Username minimal 3 karakter.');
      return;
    }
    if (/\s/.test(regUsername.trim())) {
      setRegError('Username tidak boleh mengandung spasi.');
      return;
    }
    if (regPassword.length < 6) {
      setRegError('Kata sandi minimal 6 karakter.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setRegError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    const res = onRegisterStudent({
      studentId: selectedStudentId,
      username: regUsername.trim(),
      password: regPassword,
    });

    if (!res.ok && res.error) {
      setRegError(res.error);
    }
  };

  const handleCopy = (key: string, text: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-50 text-slate-900 flex flex-col">
      {/* Lightweight GPU-accelerated CSS/SVG Background */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="animate-kas-grid absolute -inset-16 opacity-[0.35]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #cbd5e1 1px, transparent 1px), linear-gradient(to bottom, #cbd5e1 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
        <svg
          viewBox="0 0 1440 320"
          preserveAspectRatio="none"
          className="animate-kas-wave absolute -bottom-10 left-0 w-[110%] h-64 text-emerald-100/70"
        >
          <path
            fill="currentColor"
            d="M0,192L60,181.3C120,171,240,149,360,154.7C480,160,600,192,720,197.3C840,203,960,181,1080,165.3C1200,149,1320,139,1380,133.3L1440,128L1440,320L0,320Z"
          />
        </svg>
      </div>

      {/* Top Header */}
      <header className="relative z-10 border-b border-slate-200 bg-white/95">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-900 text-white">
              <Wallet className="h-4 w-4" />
            </div>
            <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
              Kas PPLG 1
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-xs text-slate-500">
              {settings.namaKelas} · Wali Kelas: {settings.waliKelas}
            </span>
            <button
              type="button"
              onClick={() => setDemoModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap"
            >
              <HelpCircle className="h-3.5 w-3.5 text-emerald-700" />
              Info Akun Demo (Presentasi)
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:items-start lg:py-12">
        {/* Left column: System Context */}
        <section className="lg:col-span-6 space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-semibold tracking-wide text-emerald-700">
              Portal Transparansi Keuangan Kelas · Juli – November 2026
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
              Manajemen Kas {settings.namaKelas} yang Aman, Transparan, dan Terintegrasi QRIS
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-slate-600">
              Pencatatan iuran mingguan Rp 5.000 (Rp 20.000/bulan), pembayaran QRIS dengan verifikasi Bendahara, bukti nota pengeluaran terbuka, log aktivitas anti-manipulasi, serta forum masukan kelas.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 rounded-lg border border-slate-200 bg-white p-5">
            <div>
              <p className="text-xs font-medium text-slate-500">Saldo Kas Saat Ini</p>
              <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
                {formatRupiah(totalSaldo)}
              </p>
            </div>
            <div className="border-l border-slate-200 pl-4">
              <p className="text-xs font-medium text-slate-500">Iuran Wajib Kelas XII</p>
              <p className="mt-1 text-xl font-bold text-emerald-700 tabular-nums">
                {formatRupiah(settings.nominalPerMinggu)}
                <span className="text-xs font-normal text-slate-500">/mgg</span>
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                {formatRupiah(settings.nominalPerBulan)} per bulan (4 minggu)
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Akses Berdasarkan 4 Peran Pengguna
            </h2>
            <ul className="space-y-2 text-xs text-slate-600">
              <li>
                <strong className="text-slate-900">Ketua Kelas (Muhammad Elang Rabbani):</strong>{' '}
                Super Admin, manajemen akun, reset password siswa, dan moderasi forum anonim.
              </li>
              <li>
                <strong className="text-slate-900">Wali Kelas (Pak Kusnadi):</strong>{' '}
                Pemantauan menyeluruh (hanya lihat) rekap kas, nota pengeluaran, dan audit log.
              </li>
              <li>
                <strong className="text-slate-900">Bendahara (Cahaya & Nur Aisyah):</strong>{' '}
                Verifikasi bukti QRIS, checklist mingguan, bayar rapel, tandai libur, dan cetak laporan.
              </li>
              <li>
                <strong className="text-slate-900">Siswa PPLG 1:</strong>{' '}
                Bayar kas via QRIS, pantau transparansi saldo & nota, serta kirim masukan kelas.
              </li>
            </ul>
            <div className="border-t border-slate-100 pt-3 flex items-center justify-between text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-700" />
                Status registrasi anggota:
              </span>
              <span className="font-semibold text-slate-800 tabular-nums">
                {registeredCount}/{students.length} siswa aktif
              </span>
            </div>
          </div>
        </section>

        {/* Right column: Strict Login & Register Card */}
        <section className="lg:col-span-6">
          <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8">
            <div className="grid grid-cols-2 gap-1 rounded-md bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setLoginError('');
                }}
                className={`flex items-center justify-center gap-2 rounded px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Lock className="h-3.5 w-3.5" />
                Masuk (Login)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setRegError('');
                }}
                className={`flex items-center justify-center gap-2 rounded px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  mode === 'register'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                Daftar Akun (Register)
              </button>
            </div>

            {mode === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    Masuk ke Kas PPLG 1
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Setiap pengguna wajib masuk menggunakan username dan kata sandi akun masing-masing.
                  </p>
                </div>

                {loginError && (
                  <div
                    role="alert"
                    className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                  >
                    {loginError}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="login-username"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Username
                  </label>
                  <input
                    id="login-username"
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Contoh: elang.ketua atau cahaya.bendahara"
                    className="mt-1.5 block w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Kata Sandi (Password)
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="login-password"
                      type={showLoginPass ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan kata sandi"
                      className="block w-full rounded-md border border-slate-200 bg-white px-3 py-2 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPass((v) => !v)}
                      className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600"
                      aria-label={showLoginPass ? 'Sembunyikan sandi' : 'Lihat sandi'}
                    >
                      {showLoginPass ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full rounded-md bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800"
                >
                  Masuk ke Dashboard
                </button>

                <div className="border-t border-slate-100 pt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span>
                    Siswa baru?{' '}
                    <button
                      type="button"
                      onClick={() => setMode('register')}
                      className="font-semibold text-emerald-700 hover:underline"
                    >
                      Daftar Akun Siswa
                    </button>
                  </span>
                  <button
                    type="button"
                    onClick={() => setDemoModalOpen(true)}
                    className="font-medium text-slate-700 hover:text-slate-900 hover:underline"
                  >
                    Lihat Info Akun Demo
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="mt-6 space-y-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    Registrasi Mandiri Siswa PPLG 1
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Pilih nama resmi Anda yang belum terdaftar, lalu buat username dan kata sandi pribadi.
                  </p>
                </div>

                {regError && (
                  <div
                    role="alert"
                    className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                  >
                    {regError}
                  </div>
                )}

                {unregisteredStudents.length === 0 ? (
                  <div className="rounded-md border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800">
                    <div className="flex items-center gap-2 font-semibold">
                      <CheckCircle2 className="h-4 w-4" />
                      Seluruh 36 siswa PPLG 1 sudah terdaftar
                    </div>
                    <p className="mt-1">
                      Silakan login menggunakan username dan password Anda. Hubungi Ketua Kelas jika lupa password.
                    </p>
                  </div>
                ) : (
                  <>
                    <div>
                      <label
                        htmlFor="reg-student"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Nama Resmi Siswa ({unregisteredStudents.length} belum terdaftar)
                      </label>
                      <select
                        id="reg-student"
                        value={selectedStudentId}
                        onChange={(e) => handleStudentSelectChange(e.target.value)}
                        className="mt-1.5 block w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                      >
                        <option value="">-- Pilih Nama Anda --</option>
                        {unregisteredStudents.map((s) => (
                          <option key={s.id} value={s.id}>
                            {String(s.absen).padStart(2, '0')}. {s.nama}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="reg-username"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Username Login (tanpa spasi)
                      </label>
                      <input
                        id="reg-username"
                        type="text"
                        value={regUsername}
                        onChange={(e) => setRegUsername(e.target.value)}
                        placeholder="mis. abdul.harits"
                        className="mt-1.5 block w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="reg-password"
                          className="block text-xs font-medium text-slate-700"
                        >
                          Kata Sandi (min. 6 karakter)
                        </label>
                        <div className="relative mt-1.5">
                          <input
                            id="reg-password"
                            type={showRegPass ? 'text' : 'password'}
                            value={regPassword}
                            onChange={(e) => setRegPassword(e.target.value)}
                            placeholder="Buat kata sandi"
                            className="block w-full rounded-md border border-slate-200 bg-white px-3 py-2 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                          />
                          <button
                            type="button"
                            onClick={() => setShowRegPass((v) => !v)}
                            className="absolute inset-y-0 right-0 flex items-center px-2.5 text-slate-400 hover:text-slate-600"
                            aria-label={showRegPass ? 'Sembunyikan sandi' : 'Lihat sandi'}
                          >
                            {showRegPass ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="reg-confirm-password"
                          className="block text-xs font-medium text-slate-700"
                        >
                          Ulangi Kata Sandi
                        </label>
                        <input
                          id="reg-confirm-password"
                          type={showRegPass ? 'text' : 'password'}
                          value={regConfirmPassword}
                          onChange={(e) => setRegConfirmPassword(e.target.value)}
                          placeholder="Konfirmasi kata sandi"
                          className="mt-1.5 block w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/15"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full rounded-md bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
                    >
                      Daftarkan Akun & Masuk
                    </button>
                  </>
                )}

                <div className="border-t border-slate-100 pt-4 text-center">
                  <p className="text-xs text-slate-500">
                    Sudah memiliki akun terdaftar?{' '}
                    <button
                      type="button"
                      onClick={() => setMode('login')}
                      className="font-semibold text-slate-900 hover:underline"
                    >
                      Masuk di sini
                    </button>
                  </p>
                </div>
              </form>
            )}
          </div>
        </section>
      </main>

      {/* Info Akun Demo (Presentasi) Modal */}
      {demoModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Info Akun Demo (Presentasi)
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Gunakan username & password di bawah ini untuk menguji setiap peran secara ketat.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDemoModalOpen(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 divide-y divide-slate-100 rounded-md border border-slate-200">
              {DEMO_PRESENTATION_ACCOUNTS.map((cred) => (
                <div
                  key={cred.username}
                  className="flex flex-col justify-between gap-2 px-4 py-3 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-xs font-semibold text-slate-900">{cred.role}</p>
                    <p className="text-[11px] text-slate-500">{cred.nama}</p>
                  </div>
                  <div className="flex items-center gap-2 text-xs tabular-nums-mono">
                    <div className="text-right">
                      <div className="text-slate-800">
                        User: <span className="font-semibold">{cred.username}</span>
                      </div>
                      <div className="text-slate-600">
                        Pass: <span className="font-semibold">{cred.password}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(cred.username, cred.username)}
                      title="Salin username"
                      className="rounded border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    >
                      {copiedKey === cred.username ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
              Untuk menguji peran <strong>Siswa</strong>, silakan buka tab{' '}
              <strong>Daftar Akun (Register)</strong> dan pilih nama siswa (mis. Abdul Harits atau Livo Marcelino) untuk membuat akun baru.
            </p>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setDemoModalOpen(false)}
                className="rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
