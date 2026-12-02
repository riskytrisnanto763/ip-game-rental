'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { UnitPS, ProdukStok, Transaksi, formatRp } from '@/lib/types';
import {
  BarChart3,
  Settings,
  LogOut,
  Plus,
  Minus,
  Download,
  RefreshCw,
  ArrowDownCircle,
  ArrowUpCircle,
  Trash2,
  Pencil,
  Gamepad2,
} from 'lucide-react';

export default function OwnerDashboard() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'laporan' | 'master_crud'>('laporan');
  const [units, setUnits] = useState<UnitPS[]>([]);
  const [produk, setProduk] = useState<ProdukStok[]>([]);
  const [transaksi, setTransaksi] = useState<Transaksi[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterBulan, setFilterBulan] = useState<string>('');

  // State CRUD Unit PS
  const [editingUnitId, setEditingUnitId] = useState<number | null>(null);
  const [namaUnitBaru, setNamaUnitBaru] = useState('');
  const [tipeKonsolBaru, setTipeKonsolBaru] = useState('PS5');
  const [tarifUnitBaru, setTarifUnitBaru] = useState('');

  // State CRUD Produk/Barang
  const [editingProdukId, setEditingProdukId] = useState<number | null>(null);
  const [namaBarangBaru, setNamaBarangBaru] = useState('');
  const [hargaBarangBaru, setHargaBarangBaru] = useState('');
  const [stokBarangBaru, setStokBarangBaru] = useState('');

  // Proteksi Rute Khusus Owner
  useEffect(() => {
    const role = sessionStorage.getItem('ps_ops_role');
    if (role !== 'owner') {
      router.replace('/');
      return;
    }

    const initFilter = setTimeout(() => {
      setFilterBulan(new Date().toISOString().slice(0, 7));
    }, 0);

    return () => clearTimeout(initFilter);
  }, [router]);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [resUnits, resProduk, resTransaksi] = await Promise.all([
        supabase.from('units_ps').select('*').order('id', { ascending: true }),
        supabase.from('produk_stok').select('*').order('nama_barang', { ascending: true }),
        supabase.from('transaksi_keuangan').select('*').order('tanggal', { ascending: false }),
      ]);
      if (resUnits.data) setUnits(resUnits.data);
      if (resProduk.data) setProduk(resProduk.data);
      if (resTransaksi.data) setTransaksi(resTransaksi.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    Promise.all([
      supabase.from('units_ps').select('*').order('id', { ascending: true }),
      supabase.from('produk_stok').select('*').order('nama_barang', { ascending: true }),
      supabase.from('transaksi_keuangan').select('*').order('tanggal', { ascending: false }),
    ])
      .then(([resUnits, resProduk, resTransaksi]) => {
        if (!isMounted) return;
        if (resUnits.data) setUnits(resUnits.data);
        if (resProduk.data) setProduk(resProduk.data);
        if (resTransaksi.data) setTransaksi(resTransaksi.data);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const handleLogout = () => {
    sessionStorage.removeItem('ps_ops_role');
    router.replace('/');
  };

  // --- CRUD UNIT PS ---
  const handleSimpanUnitPS = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaUnitBaru || !tarifUnitBaru) return;

    if (editingUnitId) {
      const { error } = await supabase
        .from('units_ps')
        .update({
          nama_unit: namaUnitBaru,
          tipe_konsol: tipeKonsolBaru,
          tarif_per_jam: parseInt(tarifUnitBaru),
        })
        .eq('id', editingUnitId);
      if (error) return alert(`Gagal update unit: ${error.message}`);
    } else {
      const { error } = await supabase.from('units_ps').insert({
        nama_unit: namaUnitBaru,
        tipe_konsol: tipeKonsolBaru,
        tarif_per_jam: parseInt(tarifUnitBaru),
        status: 'kosong',
      });
      if (error) return alert(`Gagal tambah unit: ${error.message}`);
    }

    setEditingUnitId(null);
    setNamaUnitBaru('');
    setTipeKonsolBaru('PS5');
    setTarifUnitBaru('');
    fetchAllData();
  };

  const handleMulaiEditUnit = (unit: UnitPS) => {
    setEditingUnitId(unit.id);
    setNamaUnitBaru(unit.nama_unit);
    setTipeKonsolBaru(unit.tipe_konsol);
    setTarifUnitBaru(String(unit.tarif_per_jam));
  };

  const handleHapusUnitPS = async (unit: UnitPS) => {
    if (unit.status === 'main') return alert('Unit sedang digunakan bermain!');
    if (!window.confirm(`Hapus ${unit.nama_unit}?`)) return;

    const { error } = await supabase.from('units_ps').delete().eq('id', unit.id);
    if (error) return alert(`Gagal menghapus unit: ${error.message}`);
    fetchAllData();
  };

  // --- CRUD PRODUK / BARANG ---
  const handleSimpanProduk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaBarangBaru || !hargaBarangBaru) return;

    if (editingProdukId) {
      const { error } = await supabase
        .from('produk_stok')
        .update({
          nama_barang: namaBarangBaru,
          harga_jual: parseInt(hargaBarangBaru),
          stok: parseInt(stokBarangBaru) || 0,
        })
        .eq('id', editingProdukId);
      if (error) return alert(`Gagal update barang: ${error.message}`);
    } else {
      const { error } = await supabase.from('produk_stok').insert({
        nama_barang: namaBarangBaru,
        kategori: 'F&B',
        harga_jual: parseInt(hargaBarangBaru),
        stok: parseInt(stokBarangBaru) || 0,
      });
      if (error) return alert(`Gagal tambah barang: ${error.message}`);
    }

    setEditingProdukId(null);
    setNamaBarangBaru('');
    setHargaBarangBaru('');
    setStokBarangBaru('');
    fetchAllData();
  };

  const handleMulaiEditProduk = (item: ProdukStok) => {
    setEditingProdukId(item.id);
    setNamaBarangBaru(item.nama_barang);
    setHargaBarangBaru(String(item.harga_jual));
    setStokBarangBaru(String(item.stok));
  };

  const handleUbahStok = async (item: ProdukStok, delta: number) => {
    const stokBaru = Math.max(0, item.stok + delta);
    const { error } = await supabase
      .from('produk_stok')
      .update({ stok: stokBaru })
      .eq('id', item.id);
    if (error) return alert(`Gagal ubah stok: ${error.message}`);
    fetchAllData();
  };

  const handleHapusProduk = async (item: ProdukStok) => {
    if (!window.confirm(`Hapus barang "${item.nama_barang}"?`)) return;
    const { error } = await supabase.from('produk_stok').delete().eq('id', item.id);
    if (error) return alert(`Gagal hapus barang: ${error.message}`);
    fetchAllData();
  };

  // --- LAPORAN & TRANSAKSI ---
  const handleHapusTransaksi = async (id: number) => {
    if (!window.confirm('Hapus riwayat transaksi ini?')) return;
    const { error } = await supabase.from('transaksi_keuangan').delete().eq('id', id);
    if (error) return alert(`Gagal hapus transaksi: ${error.message}`);
    fetchAllData();
  };

  const transaksiBulanIni = filterBulan
    ? transaksi.filter((t) => t.tanggal.startsWith(filterBulan))
    : transaksi;

  const totalPemasukanPS = transaksiBulanIni
    .filter((t) => t.jenis === 'pemasukan_ps')
    .reduce((acc, curr) => acc + curr.nominal, 0);

  const totalPemasukanFnB = transaksiBulanIni
    .filter((t) => t.jenis === 'pemasukan_fnb')
    .reduce((acc, curr) => acc + curr.nominal, 0);

  const totalPengeluaran = transaksiBulanIni
    .filter((t) => t.jenis === 'pengeluaran')
    .reduce((acc, curr) => acc + curr.nominal, 0);

  const labaBersih = totalPemasukanPS + totalPemasukanFnB - totalPengeluaran;

  const handleExportCSV = () => {
    const headers = ['Tanggal,Jenis Transaksi,Keterangan,Nominal'];
    const rows = transaksiBulanIni.map(
      (t) =>
        `"${new Date(t.tanggal).toLocaleString('id-ID')}","${t.jenis}","${t.keterangan}",${t.nominal}`
    );
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Laporan_Owner_PS_${filterBulan || 'Semua'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans">
      <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-amber-600 p-2.5 rounded-xl">
              <BarChart3 className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-lg leading-tight">Dashboard Owner</h1>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400">
                  Admin & Monitoring
                </span>
              </div>
              <p className="text-xs text-slate-400">IP Game Rental</p>
            </div>
          </div>

          <nav className="flex flex-wrap bg-slate-800 p-1 rounded-xl gap-1">
            <button
              onClick={() => setActiveTab('laporan')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
                activeTab === 'laporan'
                  ? 'bg-amber-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <BarChart3 className="w-4 h-4" /> Laporan Bulanan
            </button>
            <button
              onClick={() => setActiveTab('master_crud')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
                activeTab === 'master_crud'
                  ? 'bg-amber-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Settings className="w-4 h-4" /> Master Data (CRUD)
            </button>
            <button
              onClick={() => router.push('/kasir')}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-emerald-400 hover:bg-slate-700 transition"
            >
              <Gamepad2 className="w-4 h-4" /> Buka Layar Kasir
            </button>
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchAllData}
              className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-300"
              title="Segarkan Data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-rose-950 hover:text-rose-400 rounded-lg text-xs font-medium text-slate-300 transition"
            >
              <LogOut className="w-4 h-4" /> Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {/* ================= TAB 1: LAPORAN BULANAN ================= */}
        {activeTab === 'laporan' && (
          <div className="space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-4">
              <div>
                <h2 className="text-xl font-bold">Laporan Keuangan Bulanan</h2>
                <p className="text-sm text-slate-400">
                  Pantauan real-time pemasukan sewa PS, penjualan F&B, dan pengeluaran
                </p>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="month"
                  value={filterBulan}
                  onChange={(e) => setFilterBulan(e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm"
                />
                <button
                  onClick={handleExportCSV}
                  className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold rounded-xl"
                >
                  <Download className="w-4 h-4" /> Export Excel/CSV
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                <p className="text-xs text-slate-400">Pemasukan Sewa PS</p>
                <p className="text-xl font-bold text-indigo-400 mt-1">
                  {formatRp(totalPemasukanPS)}
                </p>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                <p className="text-xs text-slate-400">Pemasukan Makanan/Minuman</p>
                <p className="text-xl font-bold text-emerald-400 mt-1">
                  {formatRp(totalPemasukanFnB)}
                </p>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                <p className="text-xs text-slate-400">Total Pengeluaran</p>
                <p className="text-xl font-bold text-rose-400 mt-1">
                  {formatRp(totalPengeluaran)}
                </p>
              </div>
              <div className="bg-amber-950/40 border border-amber-500/40 p-5 rounded-2xl">
                <p className="text-xs text-amber-300">Laba Bersih Bulan Ini</p>
                <p className="text-2xl font-bold text-white mt-1">{formatRp(labaBersih)}</p>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <h3 className="font-bold mb-4">
                Rincian Transaksi ({transaksiBulanIni.length} Transaksi)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-800 text-slate-400">
                    <tr>
                      <th className="pb-3">Waktu</th>
                      <th className="pb-3">Kategori</th>
                      <th className="pb-3">Keterangan</th>
                      <th className="pb-3 text-right">Nominal</th>
                      <th className="pb-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {transaksiBulanIni.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-slate-500">
                          Belum ada transaksi pada bulan ini.
                        </td>
                      </tr>
                    ) : (
                      transaksiBulanIni.map((t) => {
                        const isKeluar = t.jenis === 'pengeluaran';
                        return (
                          <tr key={t.id}>
                            <td className="py-3 text-slate-400">
                              {new Date(t.tanggal).toLocaleString('id-ID', {
                                day: '2-digit',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </td>
                            <td className="py-3">
                              <span
                                className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-0.5 rounded-full ${
                                  isKeluar
                                    ? 'bg-rose-500/20 text-rose-400'
                                    : 'bg-emerald-500/20 text-emerald-400'
                                }`}
                              >
                                {isKeluar ? (
                                  <ArrowDownCircle className="w-3 h-3" />
                                ) : (
                                  <ArrowUpCircle className="w-3 h-3" />
                                )}
                                {t.jenis === 'pemasukan_ps'
                                  ? 'Rental PS'
                                  : t.jenis === 'pemasukan_fnb'
                                  ? 'F&B'
                                  : 'Pengeluaran'}
                              </span>
                            </td>
                            <td className="py-3">{t.keterangan}</td>
                            <td
                              className={`py-3 text-right font-semibold ${
                                isKeluar ? 'text-rose-400' : 'text-emerald-400'
                              }`}
                            >
                              {isKeluar ? '-' : '+'} {formatRp(t.nominal)}
                            </td>
                            <td className="py-3 text-right">
                              <button
                                onClick={() => handleHapusTransaksi(t.id)}
                                className="p-1.5 text-slate-500 hover:text-rose-400 transition"
                                title="Hapus Transaksi"
                              >
                                <Trash2 className="w-4 h-4 inline" />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 2: MASTER DATA CRUD (UNIT PS & BARANG) ================= */}
        {activeTab === 'master_crud' && (
          <div className="space-y-8">
            {/* CRUD UNIT PS */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <h2 className="text-lg font-bold mb-4">CRUD Unit PlayStation & Tarif</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-800 text-slate-400">
                      <tr>
                        <th className="pb-3">Nama Unit</th>
                        <th className="pb-3">Konsol</th>
                        <th className="pb-3">Tarif / Jam</th>
                        <th className="pb-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {units.map((unit) => (
                        <tr
                          key={unit.id}
                          className={editingUnitId === unit.id ? 'bg-indigo-950/30' : ''}
                        >
                          <td className="py-3 font-medium">{unit.nama_unit}</td>
                          <td className="py-3 text-indigo-400">{unit.tipe_konsol}</td>
                          <td className="py-3 font-semibold">{formatRp(unit.tarif_per_jam)}</td>
                          <td className="py-3 text-right space-x-2">
                            <button
                              onClick={() => handleMulaiEditUnit(unit)}
                              className="px-3 py-1 bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 rounded-lg text-xs font-medium inline-flex items-center gap-1 transition"
                            >
                              <Pencil className="w-3 h-3" /> Edit
                            </button>
                            <button
                              onClick={() => handleHapusUnitPS(unit)}
                              className="p-1.5 bg-rose-950/60 hover:bg-rose-900 text-rose-400 rounded-lg inline-flex items-center transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <form
                  onSubmit={handleSimpanUnitPS}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4"
                >
                  <h2 className="text-lg font-bold">
                    {editingUnitId ? 'Edit Unit TV' : 'Tambah Unit TV'}
                  </h2>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Nama Unit / Nomor TV</label>
                    <input
                      type="text"
                      placeholder="Contoh: TV 5"
                      value={namaUnitBaru}
                      onChange={(e) => setNamaUnitBaru(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Tipe Konsol</label>
                    <select
                      value={tipeKonsolBaru}
                      onChange={(e) => setTipeKonsolBaru(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm"
                    >
                      <option value="PS3">PS3</option>
                      <option value="PS4 Slim">PS4 Slim</option>
                      <option value="PS4 Pro">PS4 Pro</option>
                      <option value="PS5">PS5</option>
                      <option value="PS5 Digital">PS5 Digital</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Tarif / Jam (Rp)</label>
                    <input
                      type="number"
                      placeholder="Contoh: 15000"
                      value={tarifUnitBaru}
                      onChange={(e) => setTarifUnitBaru(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm"
                      required
                    />
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-sm transition"
                    >
                      {editingUnitId ? 'Simpan Perubahan' : 'Tambah Unit'}
                    </button>
                    {editingUnitId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingUnitId(null);
                          setNamaUnitBaru('');
                          setTarifUnitBaru('');
                        }}
                        className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl text-sm transition"
                      >
                        Batal
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </div>

            {/* CRUD BARANG & STOK */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <h2 className="text-lg font-bold mb-1">CRUD Barang & Stok F&B</h2>
                <p className="text-xs text-slate-400 mb-4">
                  Kelola daftar barang yang tampil di layar Kasir.
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-800 text-slate-400">
                      <tr>
                        <th className="pb-3">Nama Barang</th>
                        <th className="pb-3">Harga Jual</th>
                        <th className="pb-3">Stok</th>
                        <th className="pb-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {produk.map((item) => (
                        <tr
                          key={item.id}
                          className={editingProdukId === item.id ? 'bg-indigo-950/30' : ''}
                        >
                          <td className="py-3 font-medium">{item.nama_barang}</td>
                          <td className="py-3">{formatRp(item.harga_jual)}</td>
                          <td className="py-3">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleUbahStok(item, -1)}
                                className="p-1 bg-slate-800 hover:bg-slate-700 rounded"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="font-bold px-2 text-emerald-400">{item.stok}</span>
                              <button
                                onClick={() => handleUbahStok(item, 1)}
                                className="p-1 bg-slate-800 hover:bg-slate-700 rounded"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          </td>
                          <td className="py-3 text-right space-x-2">
                            <button
                              onClick={() => handleMulaiEditProduk(item)}
                              className="px-3 py-1 bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 rounded-lg text-xs font-medium inline-flex items-center gap-1 transition"
                            >
                              <Pencil className="w-3 h-3" /> Edit
                            </button>
                            <button
                              onClick={() => handleHapusProduk(item)}
                              className="p-1.5 bg-rose-950/60 hover:bg-rose-900 text-rose-400 rounded-lg inline-flex items-center transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <form
                  onSubmit={handleSimpanProduk}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4"
                >
                  <h2 className="text-lg font-bold">
                    {editingProdukId ? 'Edit Barang' : 'Tambah Barang Baru'}
                  </h2>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Nama Barang</label>
                    <input
                      type="text"
                      placeholder="Contoh: Indomie Goreng"
                      value={namaBarangBaru}
                      onChange={(e) => setNamaBarangBaru(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Harga Jual (Rp)</label>
                    <input
                      type="number"
                      placeholder="Contoh: 10000"
                      value={hargaBarangBaru}
                      onChange={(e) => setHargaBarangBaru(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Jumlah Stok</label>
                    <input
                      type="number"
                      placeholder="Contoh: 20"
                      value={stokBarangBaru}
                      onChange={(e) => setStokBarangBaru(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm"
                      required
                    />
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-sm transition"
                    >
                      {editingProdukId ? 'Simpan Perubahan' : 'Tambah Barang'}
                    </button>
                    {editingProdukId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProdukId(null);
                          setNamaBarangBaru('');
                          setHargaBarangBaru('');
                          setStokBarangBaru('');
                        }}
                        className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl text-sm transition"
                      >
                        Batal
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}