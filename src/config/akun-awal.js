// Akun awal karyawan (19 akun). Dibuat lewat tombol "Buat akun awal" di halaman
// Akun karyawan (khusus direksi). Password dibuat acak dan ditampilkan SEKALI.
// Nama & tim bisa diubah setelahnya di halaman Akun karyawan.
// Email hanya dipakai sebagai ID login, tidak harus berupa kotak surat yang aktif.

const D = '@zupazupazuu.net';

module.exports = [
  // Finance & GA — 1 staff, 1 manager
  { name: 'Manajer Finance & GA', email: 'manager.finance' + D, role: 'manager', department: 'finance_ga', team: 'Finance & GA' },
  { name: 'Staf Finance & GA', email: 'staff.finance' + D, role: 'staff', department: 'finance_ga', team: 'Finance' },

  // HRD — 1 staff, 1 manager
  { name: 'Manajer HRD', email: 'manager.hrd' + D, role: 'manager', department: 'hrd', team: 'HRD' },
  { name: 'Staf HRD', email: 'staff.hrd' + D, role: 'staff', department: 'hrd', team: 'HRD' },

  // Operasional — 6 staff, 1 manager
  { name: 'Manajer Operasional', email: 'manager.operasional' + D, role: 'manager', department: 'operasional', team: 'Operasional' },
  { name: 'Staf Operasional 1', email: 'staff1.operasional' + D, role: 'staff', department: 'operasional', team: 'Packing & shipping' },
  { name: 'Staf Operasional 2', email: 'staff2.operasional' + D, role: 'staff', department: 'operasional', team: 'Merchandiser' },
  { name: 'Staf Operasional 3', email: 'staff3.operasional' + D, role: 'staff', department: 'operasional', team: 'Purchasing' },
  { name: 'Staf Operasional 4', email: 'staff4.operasional' + D, role: 'staff', department: 'operasional', team: 'Stock' },
  { name: 'Staf Operasional 5', email: 'staff5.operasional' + D, role: 'staff', department: 'operasional', team: 'Admin marketplace' },
  { name: 'Staf Operasional 6', email: 'staff6.operasional' + D, role: 'staff', department: 'operasional', team: 'Event' },

  // Sales — 4 staff, 1 manager
  { name: 'Manajer Sales', email: 'manager.sales' + D, role: 'manager', department: 'sales', team: 'Sales' },
  { name: 'Staf Sales 1', email: 'staff1.sales' + D, role: 'staff', department: 'sales', team: 'Host live' },
  { name: 'Staf Sales 2', email: 'staff2.sales' + D, role: 'staff', department: 'sales', team: 'Host live' },
  { name: 'Staf Sales 3', email: 'staff3.sales' + D, role: 'staff', department: 'sales', team: 'Host live' },
  { name: 'Staf Sales 4', email: 'staff4.sales' + D, role: 'staff', department: 'sales', team: 'SPG' },

  // Marketing — 2 staff, 1 manager
  { name: 'Manajer Marketing', email: 'manager.marketing' + D, role: 'manager', department: 'marketing', team: 'Marketing' },
  { name: 'Staf Marketing 1', email: 'staff1.marketing' + D, role: 'staff', department: 'marketing', team: 'Content creator' },
  { name: 'Staf Marketing 2', email: 'staff2.marketing' + D, role: 'staff', department: 'marketing', team: 'Visual' },
];
