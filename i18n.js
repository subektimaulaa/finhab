const S = {
  // kunci: [Indonesia, English]
  home: ['Beranda', 'Home'], tx: ['Transaksi', 'Transactions'], budget: ['Budget', 'Budget'], goals: ['Target', 'Goals'], profile: ['Profil', 'Profile'],
  demo: ['Mode demo: data hanya tersimpan di perangkat ini.', 'Demo mode: data is stored on this device only.'],
  login: ['Masuk', 'Log in'], signup: ['Daftar', 'Sign up'], email: ['Email', 'Email'], password: ['Kata sandi (min. 8)', 'Password (min. 8)'],
  noAccount: ['Belum punya akun? Daftar', 'No account? Sign up'], hasAccount: ['Sudah punya akun? Masuk', 'Have an account? Log in'],
  forgot: ['Lupa kata sandi?', 'Forgot password?'], resetSent: ['Cek email untuk mengatur ulang kata sandi.', 'Check your email to reset your password.'],
  needEmail: ['Isi email dulu.', 'Enter your email first.'], confirmEmail: ['Cek email untuk konfirmasi akun.', 'Check your email to confirm your account.'],
  newPassword: ['Kata sandi baru', 'New password'], tagline: ['Bangun kebiasaan finansial yang sehat', 'Build healthy money habits'],
  agree: ['Dengan mendaftar kamu menyetujui', 'By signing up you agree to the'], privacy: ['Kebijakan Privasi', 'Privacy Policy'],
  welcome: ['Selamat datang! Atur profilmu', 'Welcome! Set up your profile'], name: ['Nama', 'Name'], currency: ['Mata uang', 'Currency'], language: ['Bahasa', 'Language'],
  currencyNote: ['Mata uang tidak bisa diganti setelah ada data.', 'Currency cannot be changed once you have data.'],
  start: ['Mulai', 'Start'], save: ['Simpan', 'Save'], saved: ['Tersimpan', 'Saved'], cancel: ['Batal', 'Cancel'], delete: ['Hapus', 'Delete'],
  confirmDelete: ['Hapus data ini?', 'Delete this item?'],
  income: ['Pemasukan', 'Income'], expense: ['Pengeluaran', 'Expense'], balance: ['Selisih bulan ini', 'Net this month'],
  byCategory: ['Pengeluaran per kategori', 'Spending by category'], trend: ['Tren 6 bulan', '6-month trend'],
  empty: ['Belum ada data.', 'No data yet.'], alerts: ['Peringatan budget', 'Budget alerts'],
  over: ['melewati budget', 'is over budget'], near: ['sudah terpakai', 'used'],
  add: ['Tambah transaksi', 'Add transaction'], edit: ['Ubah transaksi', 'Edit transaction'], amount: ['Jumlah', 'Amount'],
  category: ['Kategori', 'Category'], date: ['Tanggal', 'Date'], note: ['Catatan (opsional)', 'Note (optional)'],
  budgetHint: ['Batas per bulan. Ketuk kategori untuk mengatur.', 'Monthly limit. Tap a category to set it.'],
  monthlyLimit: ['Batas bulanan (0 = hapus)', 'Monthly limit (0 = remove)'], noBudget: ['Belum diatur', 'Not set'], left: ['Sisa', 'Left'], overBy: ['Lebih', 'Over'],
  addGoal: ['Tambah target', 'Add goal'], editGoal: ['Ubah target', 'Edit goal'], goalName: ['Nama target', 'Goal name'], target: ['Jumlah target', 'Target amount'],
  savedAmount: ['Sudah terkumpul', 'Saved so far'], deadline: ['Tenggat (opsional)', 'Deadline (optional)'], reached: ['Tercapai!', 'Reached!'],
  logout: ['Keluar', 'Log out'], deleteAccount: ['Hapus akun dan semua data', 'Delete account and all data'],
  confirmAccount: ['Akun dan semua data akan dihapus permanen. Lanjutkan?', 'Your account and all data will be permanently deleted. Continue?'],
  exportCsv: ['Unduh transaksi (CSV)', 'Download transactions (CSV)'],
  error: ['Gagal', 'Something went wrong'],
  food: ['Makanan', 'Food'], transport: ['Transportasi', 'Transport'], shopping: ['Belanja', 'Shopping'], entertainment: ['Hiburan', 'Entertainment'],
  utilities: ['Tagihan', 'Utilities'], housing: ['Tempat tinggal', 'Housing'], health: ['Kesehatan', 'Health'], education: ['Pendidikan', 'Education'], other: ['Lainnya', 'Other'],
  salary: ['Gaji', 'Salary'], allowance: ['Uang saku', 'Allowance'], business: ['Usaha', 'Business'], gift: ['Hadiah', 'Gift'],
};
export const CATEGORIES = {
  expense: ['food', 'transport', 'shopping', 'entertainment', 'utilities', 'housing', 'health', 'education', 'other'],
  income: ['salary', 'allowance', 'business', 'gift', 'other'],
};
let index = 0;
export const setLang = l => { index = l === 'en' ? 1 : 0; document.documentElement.lang = l === 'en' ? 'en' : 'id'; };
export const t = key => S[key]?.[index] ?? key;
