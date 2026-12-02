'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import {
  ShieldCheck,
  LogOut,
  TrendingUp,
  TrendingDown,
  Wallet,
  Gamepad2,
  Package,
  Users,
  Plus,
  Pencil,
  Trash2,
  Calendar,
  X,
  ClipboardCheck,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

interface UnitPS {
  id: number;
  nama_unit: string;
  tipe_konsol: string;
  tarif_per_jam: number;
  status: string;
}

interface ProdukStok {
  id: number;
  nama_barang: string;
  kategori: string;
  harga_jual: number;
  stok: number;
}

interface TransaksiKeuangan {
  id: number;
  jenis: string;
  keterangan: string;
  nominal: number;
  tanggal: string;
}

interface Pengguna {
  id: number;
  nama: string;
  peran: string;
  pin_akses: string;
}

interface PengajuanBelanja {
  id: number;
  produk_id: number | null;
  nama_barang: string;
  kategori: string;
  jumlah_diminta: number;
  estimasi_biaya: number;
  catatan: string | null;
  diajukan_oleh: string;
  status: 'menunggu' | 'disetujui' | 'ditolak';
  tanggal_pengajuan: string;
}

const formatRp = (angka: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(angka);

export default function OwnerPage() {
  const [activeTab, setActiveTab] = useState<
    'keuangan' | 'pengajuan' | 'units' | 'produk' | 'pengguna'
  >('keuangan');
  const [loading, setLoading] = useState(true);

  const [units, setUnits] = useState<UnitPS[]>([]);
  const [produk, setProduk] = useState<ProdukStok[]>([]);
  const [transaksi, setTransaksi] = useState<TransaksiKeuangan[]>([]);
  const [penggunaList, setPenggunaList] = useState<Pengguna[]>([]);
  const [pengajuanList, setPengajuanList] = useState<PengajuanBelanja[]>([]);

  const [selectedMonth, setSelectedMonth] = useState<string>('');

  const [ketPengeluaran, setKetPengeluaran] = useState('');
  const [nomPengeluaran, setNomPengeluaran] = useState('');

  const [editUnitId, setEditUnitId] = useState<number | null>(null);
  const [namaUnit, setNamaUnit] = useState('');
  const [tipeKonsol, setTipeKonsol] = useState('PS4 Slim');
  const [tarifPerJam, setTarifPerJam] = useState('');

  const [editProdukId, setEditProdukId] = useState<number | null>(null);
  const [namaBarang, setNamaBarang] = useState('');
  const [kategoriBarang, setKategoriBarang] = useState<'Food' | 'Drink'>('Food');
  const [hargaJual, setHargaJual] = useState('');
  const [stokBarang, setStokBarang] = useState('');

  const [editUserId, setEditUserId] = useState<number | null>(null);
  const [namaUser, setNamaUser] = useState('');
  const [peranUser, setPeranUser] = useState<'kasir' | 'owner'>('kasir');
  const [pinUser, setPinUser] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      const d = new Date();
      setSelectedMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const role = (
      localStorage.getItem('ipgame_role') ||
      sessionStorage.getItem('ipgame_role') ||
      ''
    ).toLowerCase();

    if (role !== 'owner') {
      window.location.href = '/';
    }
  }, []);

  const refreshAllData = useCallback(async () => {
    const [resUnits, resProduk, resTrx, resUsers, resPengajuan] = await Promise.all([
      supabase.from('units_ps').select('*').order('id', { ascending: true }),
      supabase.from('produk_stok').select('*').order('id', { ascending: true }),
      supabase.from('transaksi_keuangan').select('*').order('tanggal', { ascending: false }),
      supabase.from('pengguna').select('*').order('id', { ascending: true }),
      supabase
        .from('pengajuan_belanja')
        .select('*')
        .order('tanggal_pengajuan', { ascending: false }),
    ]);

    if (resUnits.data) setUnits(resUnits.data);
    if (resProduk.data) setProduk(resProduk.data);
    if (resTrx.data) setTransaksi(resTrx.data);
    if (resUsers.data) setPenggunaList(resUsers.data);
    if (resPengajuan.data) setPengajuanList(resPengajuan.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      supabase.from('units_ps').select('*').order('id', { ascending: true }),
      supabase.from('produk_stok').select('*').order('id', { ascending: true }),
      supabase.from('transaksi_keuangan').select('*').order('tanggal', { ascending: false }),
      supabase.from('pengguna').select('*').order('id', { ascending: true }),
      supabase
        .from('pengajuan_belanja')
        .select('*')
        .order('tanggal_pengajuan', { ascending: false }),
    ]).then(([resUnits, resProduk, resTrx, resUsers, resPengajuan]) => {
      if (!active) return;
      if (resUnits.data) setUnits(resUnits.data);
      if (resProduk.data) setProduk(resProduk.data);
      if (resTrx.data) setTransaksi(resTrx.data);
      if (resUsers.data) setPenggunaList(resUsers.data);
      if (resPengajuan.data) setPengajuanList(resPengajuan.data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  // ================= PERSETUJUAN PENGAJUAN BELANJA =================
  const handleSetujuiPengajuan = async (item: PengajuanBelanja) => {
    const konfirmasi = confirm(
      `Setujui belanja "${item.nama_barang}" (+${item.jumlah_diminta} pcs) dengan estimasi biaya ${formatRp(
        item.estimasi_biaya
      )}?\n\nStok produk akan otomatis bertambah dan biaya dicatat ke pengeluaran.`
    );
    if (!konfirmasi) return;

    // 1. Update status pengajuan menjadi disetujui
    const { error: errUpdate } = await supabase
      .from('pengajuan_belanja')
      .update({ status: 'disetujui' })
      .eq('id', item.id);

    if (errUpdate) {
      alert('Gagal menyetujui pengajuan: ' + errUpdate.message);
      return;
    }

    // 2. Tambah stok ke tabel produk_stok jika terhubung dengan produk yang sudah ada
    if (item.produk_id) {
      const existingProd = produk.find((p) => p.id === item.produk_id);
      if (existingProd) {
        await supabase
          .from('produk_stok')
          .update({ stok: existingProd.stok + item.jumlah_diminta })
          .eq('id', existingProd.id);
      }
    }

    // 3. Catat ke pengeluaran keuangan jika estimasi_biaya > 0
    if (item.estimasi_biaya > 0) {
      await supabase.from('transaksi_keuangan').insert([
        {
          produk_id: item.produk_id,
          jenis: 'pengeluaran',
          keterangan: `Belanja Stok (${item.kategori}): ${item.nama_barang} (+${item.jumlah_diminta} pcs)`,
          nominal: item.estimasi_biaya,
        },
      ]);
    }

    refreshAllData();
  };

  const handleTolakPengajuan = async (item: PengajuanBelanja) => {
    if (!confirm(`Tolak pengajuan belanja "${item.nama_barang}"?`)) return;

    const { error } = await supabase
      .from('pengajuan_belanja')
      .update({ status: 'ditolak' })
      .eq('id', item.id);

    if (error) alert('Gagal menolak pengajuan: ' + error.message);
    else refreshAllData();
  };

  const handleHapusPengajuan = async (id: number) => {
    if (!confirm('Hapus riwayat pengajuan ini?')) return;
    await supabase.from('pengajuan_belanja').delete().eq('id', id);
    refreshAllData();
  };

  // ================= CRUD KEUANGAN =================
  const handleTambahPengeluaran = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ketPengeluaran || !nomPengeluaran) return;

    const { error } = await supabase.from('transaksi_keuangan').insert([
      {
        jenis: 'pengeluaran',
        keterangan: ketPengeluaran.trim(),
        nominal: Number(nomPengeluaran),
      },
    ]);

    if (error) alert('Gagal mencatat pengeluaran: ' + error.message);
    else {
      setKetPengeluaran('');
      setNomPengeluaran('');
      refreshAllData();
    }
  };

  const handleHapusTransaksi = async (id: number) => {
    if (!confirm('Hapus catatan transaksi ini?')) return;
    const { error } = await supabase.from('transaksi_keuangan').delete().eq('id', id);
    if (error) alert('Gagal menghapus transaksi: ' + error.message);
    else refreshAllData();
  };

  // ================= CRUD UNIT PS =================
  const handleSimpanUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaUnit || !tarifPerJam) return;

    const payload = {
      nama_unit: namaUnit.trim(),
      tipe_konsol: tipeKonsol,
      tarif_per_jam: Number(tarifPerJam),
    };

    const { error } = editUnitId
      ? await supabase.from('units_ps').update(payload).eq('id', editUnitId)
      : await supabase.from('units_ps').insert([{ ...payload, status: 'kosong', durasi_paket_jam: 0 }]);

    if (error) alert('Gagal menyimpan unit: ' + error.message);
    else {
      setEditUnitId(null);
      setNamaUnit('');
      setTipeKonsol('PS4 Slim');
      setTarifPerJam('');
      refreshAllData();
    }
  };

  const handleEditUnitClick = (u: UnitPS) => {
    setEditUnitId(u.id);
    setNamaUnit(u.nama_unit);
    setTipeKonsol(u.tipe_konsol);
    setTarifPerJam(String(u.tarif_per_jam));
  };

  const handleHapusUnit = async (id: number) => {
    if (!confirm('Yakin ingin menghapus unit PS ini?')) return;
    const { error } = await supabase.from('units_ps').delete().eq('id', id);
    if (error) alert('Gagal menghapus unit: ' + error.message);
    else refreshAllData();
  };

  // ================= CRUD PRODUK FOOD & DRINK =================
  const handleSimpanProduk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaBarang || !hargaJual) return;

    const payload = {
      nama_barang: namaBarang.trim(),
      kategori: kategoriBarang,
      harga_jual: Number(hargaJual),
      stok: Number(stokBarang || 0),
    };

    const { error } = editProdukId
      ? await supabase.from('produk_stok').update(payload).eq('id', editProdukId)
      : await supabase.from('produk_stok').insert([payload]);

    if (error) alert('Gagal menyimpan produk: ' + error.message);
    else {
      setEditProdukId(null);
      setNamaBarang('');
      setKategoriBarang('Food');
      setHargaJual('');
      setStokBarang('');
      refreshAllData();
    }
  };

  const handleEditProdukClick = (p: ProdukStok) => {
    setEditProdukId(p.id);
    setNamaBarang(p.nama_barang);
    setKategoriBarang(p.kategori.toLowerCase() === 'drink' ? 'Drink' : 'Food');
    setHargaJual(String(p.harga_jual));
    setStokBarang(String(p.stok));
  };

  const handleHapusProduk = async (id: number) => {
    if (!confirm('Yakin ingin menghapus produk ini?')) return;
    const { error } = await supabase.from('produk_stok').delete().eq('id', id);
    if (error) alert('Gagal menghapus produk: ' + error.message);
    else refreshAllData();
  };

  // ================= CRUD PENGGUNA =================
  const handleSimpanPengguna = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaUser || !pinUser) return;

    const payload = {
      nama: namaUser.trim(),
      peran: peranUser,
      pin_akses: pinUser.trim(),
    };

    const { error } = editUserId
      ? await supabase.from('pengguna').update(payload).eq('id', editUserId)
      : await supabase.from('pengguna').insert([payload]);

    if (error) alert('Gagal menyimpan pengguna: ' + error.message);
    else {
      setEditUserId(null);
      setNamaUser('');
      setPeranUser('kasir');
      setPinUser('');
      refreshAllData();
    }
  };

  const handleEditUserClick = (usr: Pengguna) => {
    setEditUserId(usr.id);
    setNamaUser(usr.nama);
    setPeranUser(usr.peran === 'owner' ? 'owner' : 'kasir');
    setPinUser(usr.pin_akses);
  };

  const handleHapusPengguna = async (id: number) => {
    if (!confirm('Hapus pengguna ini?')) return;
    const { error } = await supabase.from('pengguna').delete().eq('id', id);
    if (error) alert('Gagal menghapus pengguna: ' + error.message);
    else refreshAllData();
  };

  const handleLogout = () => {
    localStorage.removeItem('ipgame_role');
    localStorage.removeItem('ipgame_name');
    sessionStorage.clear();
    window.location.href = '/';
  };

  const transaksiBulanIni = selectedMonth
    ? transaksi.filter((t) => t.tanggal && t.tanggal.startsWith(selectedMonth))
    : transaksi;
  const totalPemasukanPS = transaksiBulanIni
    .filter((t) => t.jenis === 'pemasukan_ps')
    .reduce((sum, t) => sum + t.nominal, 0);
  const totalPemasukanFnB = transaksiBulanIni
    .filter((t) => t.jenis === 'pemasukan_fnb')
    .reduce((sum, t) => sum + t.nominal, 0);
  const totalPengeluaran = transaksiBulanIni
    .filter((t) => t.jenis === 'pengeluaran')
    .reduce((sum, t) => sum + t.nominal, 0);
  const labaBersih = totalPemasukanPS + totalPemasukanFnB - totalPengeluaran;

  const pengajuanMenungguCount = pengajuanList.filter((p) => p.status === 'menunggu').length;

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-700 flex items-center justify-center font-medium">
        Memuat dashboard owner...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header Sticky Putih */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 md:px-8 py-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-600 rounded-xl shadow-sm">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg md:text-xl font-bold text-slate-900">
                IP Game Rental — Dashboard Owner
              </h1>
              <p className="text-xs text-slate-500">
                Laporan Arus Kas, Persetujuan Belanja Kasir, Master Unit PS & Stok Food/Drink
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => (window.location.href = '/kasir')}
              className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-sm font-semibold transition"
            >
              Buka Panel Kasir
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 hover:border-rose-300 hover:bg-rose-50 text-slate-700 hover:text-rose-600 rounded-xl text-sm font-medium transition"
            >
              <LogOut className="w-4 h-4" /> Keluar
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 md:px-8 py-6">
        {/* Navigasi Tab */}
        <nav className="flex items-center gap-2 overflow-x-auto pb-2 mb-6">
          <button
            onClick={() => setActiveTab('keuangan')}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 whitespace-nowrap transition ${
              activeTab === 'keuangan'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            <Wallet className="w-4 h-4" /> Laporan Keuangan
          </button>

          <button
            onClick={() => setActiveTab('pengajuan')}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 whitespace-nowrap transition ${
              activeTab === 'pengajuan'
                ? 'bg-violet-600 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            <ClipboardCheck className="w-4 h-4" /> Pengajuan Belanja Kasir
            {pengajuanMenungguCount > 0 && (
              <span
                className={`px-2 py-0.5 text-xs rounded-full font-bold ${
                  activeTab === 'pengajuan'
                    ? 'bg-white text-violet-700'
                    : 'bg-rose-100 text-rose-700'
                }`}
              >
                {pengajuanMenungguCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('units')}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 whitespace-nowrap transition ${
              activeTab === 'units'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            <Gamepad2 className="w-4 h-4" /> Unit PlayStation ({units.length})
          </button>

          <button
            onClick={() => setActiveTab('produk')}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 whitespace-nowrap transition ${
              activeTab === 'produk'
                ? 'bg-amber-500 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            <Package className="w-4 h-4" /> Stok Food & Drink ({produk.length})
          </button>

          <button
            onClick={() => setActiveTab('pengguna')}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 whitespace-nowrap transition ${
              activeTab === 'pengguna'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-4 h-4" /> Pengguna & PIN ({penggunaList.length})
          </button>
        </nav>

        <main>
          {/* ================= TAB 1: LAPORAN KEUANGAN ================= */}
          {activeTab === 'keuangan' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <Calendar className="w-4 h-4 text-emerald-600" />
                  <span>Periode Laporan Bulanan:</span>
                </div>
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:bg-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs">
                  <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-indigo-600" /> Pemasukan Rental PS
                  </p>
                  <p className="text-2xl font-bold text-indigo-600 mt-2">
                    {formatRp(totalPemasukanPS)}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs">
                  <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-amber-600" /> Pemasukan Food & Drink
                  </p>
                  <p className="text-2xl font-bold text-amber-600 mt-2">
                    {formatRp(totalPemasukanFnB)}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs">
                  <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                    <TrendingDown className="w-4 h-4 text-rose-600" /> Total Pengeluaran
                  </p>
                  <p className="text-2xl font-bold text-rose-600 mt-2">
                    {formatRp(totalPengeluaran)}
                  </p>
                </div>
                <div className="bg-emerald-50/70 border border-emerald-200 p-5 rounded-2xl shadow-xs">
                  <p className="text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
                    <Wallet className="w-4 h-4 text-emerald-600" /> Laba Bersih Bulan Ini
                  </p>
                  <p
                    className={`text-2xl font-extrabold mt-2 ${
                      labaBersih >= 0 ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    {formatRp(labaBersih)}
                  </p>
                </div>
              </div>

              <form
                onSubmit={handleTambahPengeluaran}
                className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs flex flex-wrap items-end gap-4"
              >
                <div className="flex-1 min-w-[220px]">
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Catat Pengeluaran Operasional Manual
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Bayar token listrik / servis stik"
                    value={ketPengeluaran}
                    onChange={(e) => setKetPengeluaran(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-rose-500 focus:outline-none"
                  />
                </div>
                <div className="w-48">
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Nominal (Rp)
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    placeholder="50000"
                    value={nomPengeluaran}
                    onChange={(e) => setNomPengeluaran(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-rose-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold rounded-xl flex items-center gap-1.5 shadow-sm transition"
                >
                  <Plus className="w-4 h-4" /> Catat Pengeluaran
                </button>
              </form>

              <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase font-bold">
                      <tr>
                        <th className="px-5 py-3.5">Waktu</th>
                        <th className="px-5 py-3.5">Kategori</th>
                        <th className="px-5 py-3.5">Keterangan</th>
                        <th className="px-5 py-3.5 text-right">Nominal</th>
                        <th className="px-5 py-3.5 text-center">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {transaksiBulanIni.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                            Belum ada transaksi pada periode bulan ini.
                          </td>
                        </tr>
                      ) : (
                        transaksiBulanIni.map((t) => (
                          <tr key={t.id} className="hover:bg-slate-50/80">
                            <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                              {new Date(t.tanggal).toLocaleString('id-ID')}
                            </td>
                            <td className="px-5 py-3.5">
                              <span
                                className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                                  t.jenis === 'pemasukan_ps'
                                    ? 'bg-indigo-50 text-indigo-700'
                                    : t.jenis === 'pemasukan_fnb'
                                    ? 'bg-amber-50 text-amber-700'
                                    : 'bg-rose-50 text-rose-700'
                                }`}
                              >
                                {t.jenis === 'pemasukan_ps'
                                  ? 'Sewa PS'
                                  : t.jenis === 'pemasukan_fnb'
                                  ? 'Food & Drink'
                                  : 'Pengeluaran'}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-slate-800">{t.keterangan}</td>
                            <td
                              className={`px-5 py-3.5 text-right font-bold ${
                                t.jenis === 'pengeluaran' ? 'text-rose-600' : 'text-emerald-600'
                              }`}
                            >
                              {t.jenis === 'pengeluaran' ? '-' : '+'}
                              {formatRp(t.nominal)}
                            </td>
                            <td className="px-5 py-3.5 text-center">
                              <button
                                onClick={() => handleHapusTransaksi(t.id)}
                                className="text-slate-400 hover:text-rose-600 p-1 transition"
                                title="Hapus transaksi"
                              >
                                <Trash2 className="w-4 h-4 inline" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 2: HASIL PELAPORAN & PERSETUJUAN BELANJA KASIR ================= */}
          {activeTab === 'pengajuan' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl shadow-xs p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Daftar Pelaporan Pengajuan Belanja dari Kasir
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Menyetujui pengajuan akan otomatis menambah stok barang terdaftar dan mencatat
                    estimasi biaya ke pengeluaran keuangan.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200">
                    Menunggu Persetujuan: {pengajuanMenungguCount}
                  </span>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase font-bold">
                      <tr>
                        <th className="px-5 py-3.5">Waktu & Pelapor</th>
                        <th className="px-5 py-3.5">Barang Diajukan</th>
                        <th className="px-5 py-3.5">Kategori</th>
                        <th className="px-5 py-3.5">Jumlah</th>
                        <th className="px-5 py-3.5">Estimasi Biaya</th>
                        <th className="px-5 py-3.5">Catatan</th>
                        <th className="px-5 py-3.5 text-center">Persetujuan Owner</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pengajuanList.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                            Belum ada laporan pengajuan belanja dari kasir.
                          </td>
                        </tr>
                      ) : (
                        pengajuanList.map((item) => (
                          <tr key={item.id} className="hover:bg-slate-50/80">
                            <td className="px-5 py-3.5 whitespace-nowrap">
                              <div className="text-xs font-semibold text-slate-800">
                                {item.diajukan_oleh}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                {new Date(item.tanggal_pengajuan).toLocaleString('id-ID')}
                              </div>
                            </td>
                            <td className="px-5 py-3.5 font-bold text-slate-900">
                              {item.nama_barang}
                              {!item.produk_id && (
                                <span className="ml-2 px-1.5 py-0.5 text-[10px] rounded bg-violet-100 text-violet-700 font-semibold">
                                  Item Baru
                                </span>
                              )}
                            </td>
                            <td className="px-5 py-3.5">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                  item.kategori.toLowerCase() === 'drink'
                                    ? 'bg-sky-50 text-sky-700'
                                    : 'bg-orange-50 text-orange-700'
                                }`}
                              >
                                {item.kategori}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 font-bold text-indigo-600">
                              +{item.jumlah_diminta} pcs
                            </td>
                            <td className="px-5 py-3.5 font-semibold text-slate-800">
                              {formatRp(item.estimasi_biaya)}
                            </td>
                            <td className="px-5 py-3.5 text-xs text-slate-500 max-w-xs">
                              {item.catatan || '-'}
                            </td>
                            <td className="px-5 py-3.5 text-center whitespace-nowrap">
                              {item.status === 'menunggu' ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    onClick={() => handleSetujuiPengajuan(item)}
                                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1 shadow-2xs transition"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" /> Setujui
                                  </button>
                                  <button
                                    onClick={() => handleTolakPengajuan(item)}
                                    className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold rounded-lg inline-flex items-center gap-1 transition"
                                  >
                                    <XCircle className="w-3.5 h-3.5" /> Tolak
                                  </button>
                                </div>
                              ) : (
                                <div className="inline-flex items-center gap-2">
                                  <span
                                    className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                                      item.status === 'disetujui'
                                        ? 'bg-emerald-100 text-emerald-700'
                                        : 'bg-rose-100 text-rose-700'
                                    }`}
                                  >
                                    {item.status}
                                  </span>
                                  <button
                                    onClick={() => handleHapusPengajuan(item.id)}
                                    title="Hapus riwayat"
                                    className="text-slate-400 hover:text-rose-600 p-1"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 3: UNITS PS ================= */}
          {activeTab === 'units' && (
            <div className="space-y-6">
              <form
                onSubmit={handleSimpanUnit}
                className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs flex flex-wrap items-end gap-4"
              >
                <div className="flex-1 min-w-[180px]">
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Nama Unit / TV
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: TV 4 atau VIP 2"
                    value={namaUnit}
                    onChange={(e) => setNamaUnit(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div className="w-44">
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Tipe Konsol
                  </label>
                  <select
                    value={tipeKonsol}
                    onChange={(e) => setTipeKonsol(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="PS3">PS3</option>
                    <option value="PS4 Slim">PS4 Slim</option>
                    <option value="PS4 Pro">PS4 Pro</option>
                    <option value="PS5">PS5</option>
                  </select>
                </div>
                <div className="w-44">
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Tarif per Jam (Rp)
                  </label>
                  <input
                    type="number"
                    required
                    min={1000}
                    placeholder="6000"
                    value={tarifPerJam}
                    onChange={(e) => setTarifPerJam(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl flex items-center gap-1.5 shadow-sm transition"
                  >
                    <Plus className="w-4 h-4" />
                    {editUnitId ? 'Simpan Perubahan' : 'Tambah Unit'}
                  </button>
                  {editUnitId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditUnitId(null);
                        setNamaUnit('');
                        setTarifPerJam('');
                      }}
                      className="p-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </form>

              <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase font-bold">
                      <tr>
                        <th className="px-5 py-3.5">No. Billing</th>
                        <th className="px-5 py-3.5">Nama Unit</th>
                        <th className="px-5 py-3.5">Tipe Konsol</th>
                        <th className="px-5 py-3.5">Tarif / Jam</th>
                        <th className="px-5 py-3.5">Status</th>
                        <th className="px-5 py-3.5 text-center">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {units.map((u) => (
                        <tr key={u.id} className="hover:bg-slate-50/80">
                          <td className="px-5 py-3.5 font-mono font-semibold text-indigo-600">
                            #{u.id}
                          </td>
                          <td className="px-5 py-3.5 font-bold text-slate-900">{u.nama_unit}</td>
                          <td className="px-5 py-3.5 text-slate-700">{u.tipe_konsol}</td>
                          <td className="px-5 py-3.5 font-semibold text-emerald-600">
                            {formatRp(u.tarif_per_jam)}
                          </td>
                          <td className="px-5 py-3.5">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                u.status === 'main'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {u.status}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-center space-x-2">
                            <button
                              onClick={() => handleEditUnitClick(u)}
                              className="text-amber-600 hover:text-amber-700 p-1"
                              title="Edit unit"
                            >
                              <Pencil className="w-4 h-4 inline" />
                            </button>
                            <button
                              onClick={() => handleHapusUnit(u.id)}
                              className="text-rose-500 hover:text-rose-700 p-1"
                              title="Hapus unit"
                            >
                              <Trash2 className="w-4 h-4 inline" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 4: PRODUK FOOD & DRINK ================= */}
          {activeTab === 'produk' && (
            <div className="space-y-6">
              <form
                onSubmit={handleSimpanProduk}
                className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs flex flex-wrap items-end gap-4"
              >
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Nama Makanan / Minuman
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Kopi Good Day"
                    value={namaBarang}
                    onChange={(e) => setNamaBarang(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div className="w-40">
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Kategori
                  </label>
                  <select
                    value={kategoriBarang}
                    onChange={(e) => setKategoriBarang(e.target.value as 'Food' | 'Drink')}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-amber-500 focus:outline-none"
                  >
                    <option value="Food">Food</option>
                    <option value="Drink">Drink</option>
                  </select>
                </div>
                <div className="w-40">
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Harga Jual (Rp)
                  </label>
                  <input
                    type="number"
                    required
                    min={500}
                    placeholder="5000"
                    value={hargaJual}
                    onChange={(e) => setHargaJual(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div className="w-32">
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Stok</label>
                  <input
                    type="number"
                    required
                    min={0}
                    placeholder="25"
                    value={stokBarang}
                    onChange={(e) => setStokBarang(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold rounded-xl flex items-center gap-1.5 shadow-sm transition"
                  >
                    <Plus className="w-4 h-4" />
                    {editProdukId ? 'Simpan Perubahan' : 'Tambah Produk'}
                  </button>
                  {editProdukId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditProdukId(null);
                        setNamaBarang('');
                        setKategoriBarang('Food');
                        setHargaJual('');
                        setStokBarang('');
                      }}
                      className="p-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </form>

              <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase font-bold">
                      <tr>
                        <th className="px-5 py-3.5">Nama Produk</th>
                        <th className="px-5 py-3.5">Kategori</th>
                        <th className="px-5 py-3.5">Harga Jual</th>
                        <th className="px-5 py-3.5">Sisa Stok</th>
                        <th className="px-5 py-3.5 text-center">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {produk.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50/80">
                          <td className="px-5 py-3.5 font-bold text-slate-900">{p.nama_barang}</td>
                          <td className="px-5 py-3.5">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                p.kategori.toLowerCase() === 'drink'
                                  ? 'bg-sky-50 text-sky-700'
                                  : 'bg-orange-50 text-orange-700'
                              }`}
                            >
                              {p.kategori}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 font-semibold text-amber-700">
                            {formatRp(p.harga_jual)}
                          </td>
                          <td className="px-5 py-3.5">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                p.stok <= 5
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-emerald-100 text-emerald-700'
                              }`}
                            >
                              {p.stok} pcs
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-center space-x-2">
                            <button
                              onClick={() => handleEditProdukClick(p)}
                              className="text-amber-600 hover:text-amber-700 p-1"
                              title="Edit produk"
                            >
                              <Pencil className="w-4 h-4 inline" />
                            </button>
                            <button
                              onClick={() => handleHapusProduk(p.id)}
                              className="text-rose-500 hover:text-rose-700 p-1"
                              title="Hapus produk"
                            >
                              <Trash2 className="w-4 h-4 inline" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 5: PENGGUNA & PIN ================= */}
          {activeTab === 'pengguna' && (
            <div className="space-y-6">
              <form
                onSubmit={handleSimpanPengguna}
                className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs flex flex-wrap items-end gap-4"
              >
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Nama Pengguna
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Kasir Shift Malam"
                    value={namaUser}
                    onChange={(e) => setNamaUser(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div className="w-40">
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Peran (Role)
                  </label>
                  <select
                    value={peranUser}
                    onChange={(e) => setPeranUser(e.target.value as 'kasir' | 'owner')}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-sky-500 focus:outline-none"
                  >
                    <option value="kasir">Kasir</option>
                    <option value="owner">Owner</option>
                  </select>
                </div>
                <div className="w-40">
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    PIN Akses
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={10}
                    placeholder="1234"
                    value={pinUser}
                    onChange={(e) => setPinUser(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-mono text-slate-900 focus:bg-white focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold rounded-xl flex items-center gap-1.5 shadow-sm transition"
                  >
                    <Plus className="w-4 h-4" />
                    {editUserId ? 'Simpan Perubahan' : 'Tambah Pengguna'}
                  </button>
                  {editUserId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditUserId(null);
                        setNamaUser('');
                        setPinUser('');
                      }}
                      className="p-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </form>

              <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase font-bold">
                      <tr>
                        <th className="px-5 py-3.5">Nama</th>
                        <th className="px-5 py-3.5">Peran</th>
                        <th className="px-5 py-3.5">PIN Akses</th>
                        <th className="px-5 py-3.5 text-center">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {penggunaList.map((usr) => (
                        <tr key={usr.id} className="hover:bg-slate-50/80">
                          <td className="px-5 py-3.5 font-bold text-slate-900">{usr.nama}</td>
                          <td className="px-5 py-3.5">
                            <span
                              className={`px-2.5 py-0.5 rounded-full uppercase text-xs font-bold ${
                                usr.peran === 'owner'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-indigo-100 text-indigo-700'
                              }`}
                            >
                              {usr.peran}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 font-mono text-slate-700">{usr.pin_akses}</td>
                          <td className="px-5 py-3.5 text-center space-x-2">
                            <button
                              onClick={() => handleEditUserClick(usr)}
                              className="text-amber-600 hover:text-amber-700 p-1"
                              title="Edit pengguna"
                            >
                              <Pencil className="w-4 h-4 inline" />
                            </button>
                            <button
                              onClick={() => handleHapusPengguna(usr.id)}
                              className="text-rose-500 hover:text-rose-700 p-1"
                              title="Hapus pengguna"
                            >
                              <Trash2 className="w-4 h-4 inline" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}