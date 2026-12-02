'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Gamepad2,
  ShoppingBag,
  BarChart3,
  Settings,
  Lock,
  LogOut,
  Play,
  Square,
  Plus,
  Minus,
  Download,
  RefreshCw,
  ArrowDownCircle,
  ArrowUpCircle,
  Trash2,
} from 'lucide-react';

// PENGATURAN PIN AKSES (Ubah sesuai kesepakatan dengan Owner sebelum deploy)
const PIN_KASIR = '1111';
const PIN_OWNER = '9999';

interface UnitPS {
  id: number;
  nama_unit: string;
  tipe_konsol: string;
  tarif_per_jam: number;
  status: 'kosong' | 'main';
  waktu_mulai: string | null;
  durasi_paket_jam: number;
}

interface ProdukStok {
  id: number;
  nama_barang: string;
  kategori: string;
  harga_jual: number;
  stok: number;
}

interface Transaksi {
  id: number;
  jenis: 'pemasukan_ps' | 'pemasukan_fnb' | 'pengeluaran';
  keterangan: string;
  nominal: number;
  tanggal: string;
}

export default function RentalPSApp() {
  // State Autentikasi Role & PIN
  const [role, setRole] = useState<'guest' | 'kasir' | 'owner'>('guest');
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  // State Navigasi & Data Utama
  const [activeTab, setActiveTab] = useState<'kasir' | 'barang' | 'laporan' | 'pengaturan'>('kasir');
  const [units, setUnits] = useState<UnitPS[]>([]);
  const [produk, setProduk] = useState<ProdukStok[]>([]);
  const [transaksi, setTransaksi] = useState<Transaksi[]>([]);
  const [now, setNow] = useState<Date | null>(null);
  const [loading, setLoading] = useState(true);

  // State Pilihan Durasi Paket per Unit
  const [selectedPaket, setSelectedPaket] = useState<{ [key: number]: number }>({});

  // State Form Barang & Pengeluaran
  const [namaBarangBaru, setNamaBarangBaru] = useState('');
  const [hargaBarangBaru, setHargaBarangBaru] = useState('');
  const [stokBarangBaru, setStokBarangBaru] = useState('');
  const [ketPengeluaran, setKetPengeluaran] = useState('');
  const [nomPengeluaran, setNomPengeluaran] = useState('');

  // State Form Tambah & Edit Unit PS (Khusus Owner)
  const [editingUnitId, setEditingUnitId] = useState<number | null>(null);
  const [namaUnitBaru, setNamaUnitBaru] = useState('');
  const [tipeKonsolBaru, setTipeKonsolBaru] = useState('PS5');
  const [tarifUnitBaru, setTarifUnitBaru] = useState('');

  // State Filter Laporan Bulanan
  const [filterBulan, setFilterBulan] = useState<string>('');

  // Pemulihan sesi login & timer real-time setiap 1 detik
  useEffect(() => {
    const initTimer = setTimeout(() => {
      const savedRole = sessionStorage.getItem('ps_ops_role') as 'kasir' | 'owner' | null;
      if (savedRole === 'kasir' || savedRole === 'owner') {
        setRole(savedRole);
        setActiveTab(savedRole === 'owner' ? 'laporan' : 'kasir');
      }

      const current = new Date();
      setNow(current);
      setFilterBulan((prev) => prev || current.toISOString().slice(0, 7));
    }, 0);

    const interval = setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => {
      clearTimeout(initTimer);
      clearInterval(interval);
    };
  }, []);

  // Ambil semua data dari Supabase (Manual Refresh & Post-Transaksi)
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
    } catch (err) {
      console.error('Gagal mengambil data dari Supabase:', err);
    } finally {
      setLoading(false);
    }
  };

  // Pemuatan data awal saat aplikasi dibuka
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
      .catch((err) => {
        console.error('Gagal mengambil data awal:', err);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Handler Login & Logout PIN
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === PIN_KASIR) {
      setRole('kasir');
      sessionStorage.setItem('ps_ops_role', 'kasir');
      setActiveTab('kasir');
      setPinError('');
      setPinInput('');
    } else if (pinInput === PIN_OWNER) {
      setRole('owner');
      sessionStorage.setItem('ps_ops_role', 'owner');
      setActiveTab('laporan');
      setPinError('');
      setPinInput('');
    } else {
      setPinError('PIN salah! Gunakan PIN Kasir atau PIN Owner.');
    }
  };

  const handleLogout = () => {
    setRole('guest');
    sessionStorage.removeItem('ps_ops_role');
    setPinInput('');
  };

  // Format Rupiah
  const formatRp = (angka: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(angka);

  // --- LOGIKA MODUL 1: KASIR RENTAL PS ---
  const handleMulaiMain = async (unit: UnitPS) => {
    const durasi = selectedPaket[unit.id] || 0;
    const { error } = await supabase
      .from('units_ps')
      .update({
        status: 'main',
        waktu_mulai: new Date().toISOString(),
        durasi_paket_jam: durasi,
      })
      .eq('id', unit.id);

    if (!error) fetchAllData();
  };

  const hitungBiayaBerjalan = (unit: UnitPS) => {
    if (!unit.waktu_mulai || !now) return { durasiTeks: '00:00:00', estimasiBiaya: 0 };
    const start = new Date(unit.waktu_mulai).getTime();
    const diffMs = Math.max(0, now.getTime() - start);
    const totalDetik = Math.floor(diffMs / 1000);

    const jam = Math.floor(totalDetik / 3600);
    const menit = Math.floor((totalDetik % 3600) / 60);
    const detik = totalDetik % 60;
    const durasiTeks = `${String(jam).padStart(2, '0')}:${String(menit).padStart(
      2,
      '0'
    )}:${String(detik).padStart(2, '0')}`;

    let estimasiBiaya = 0;
    if (unit.durasi_paket_jam > 0) {
      estimasiBiaya = unit.durasi_paket_jam * unit.tarif_per_jam;
    } else {
      const menitBerjalan = Math.max(15, Math.ceil(totalDetik / 60));
      estimasiBiaya = Math.round((menitBerjalan / 60) * unit.tarif_per_jam);
      estimasiBiaya = Math.ceil(estimasiBiaya / 500) * 500;
    }

    return { durasiTeks, estimasiBiaya };
  };

  const handleSelesaiMain = async (unit: UnitPS) => {
    const { durasiTeks, estimasiBiaya } = hitungBiayaBerjalan(unit);
    const konfirmasi = window.confirm(
      `Selesaikan ${unit.nama_unit} (${unit.tipe_konsol})?\nDurasi: ${durasiTeks}\nTotal Tagihan: ${formatRp(estimasiBiaya)}`
    );
    if (!konfirmasi) return;

    await supabase.from('transaksi_keuangan').insert({
      jenis: 'pemasukan_ps',
      keterangan: `Sewa ${unit.nama_unit} (${unit.tipe_konsol}) - ${
        unit.durasi_paket_jam > 0 ? `Paket ${unit.durasi_paket_jam} Jam` : `Open (${durasiTeks})`
      }`,
      nominal: estimasiBiaya,
    });

    await supabase
      .from('units_ps')
      .update({
        status: 'kosong',
        waktu_mulai: null,
        durasi_paket_jam: 0,
      })
      .eq('id', unit.id);

    fetchAllData();
  };

  // --- LOGIKA MODUL 2: BARANG, STOK & PENGELUARAN ---
  const handleJualProduk = async (item: ProdukStok) => {
    if (item.stok <= 0) {
      alert('Stok barang habis!');
      return;
    }

    await Promise.all([
      supabase
        .from('produk_stok')
        .update({ stok: item.stok - 1 })
        .eq('id', item.id),
      supabase.from('transaksi_keuangan').insert({
        jenis: 'pemasukan_fnb',
        keterangan: `Penjualan ${item.nama_barang} (1x)`,
        nominal: item.harga_jual,
      }),
    ]);

    fetchAllData();
  };

  const handleTambahStok = async (item: ProdukStok, tambahan: number) => {
    const stokBaru = Math.max(0, item.stok + tambahan);
    await supabase.from('produk_stok').update({ stok: stokBaru }).eq('id', item.id);
    fetchAllData();
  };

  const handleTambahProdukBaru = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaBarangBaru || !hargaBarangBaru) return;

    await supabase.from('produk_stok').insert({
      nama_barang: namaBarangBaru,
      kategori: 'F&B',
      harga_jual: parseInt(hargaBarangBaru),
      stok: parseInt(stokBarangBaru) || 0,
    });

    setNamaBarangBaru('');
    setHargaBarangBaru('');
    setStokBarangBaru('');
    fetchAllData();
  };

  const handleCatatPengeluaran = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ketPengeluaran || !nomPengeluaran) return;

    await supabase.from('transaksi_keuangan').insert({
      jenis: 'pengeluaran',
      keterangan: ketPengeluaran,
      nominal: parseInt(nomPengeluaran),
    });

    setKetPengeluaran('');
    setNomPengeluaran('');
    fetchAllData();
  };

  // --- LOGIKA MODUL 3: LAPORAN BULANAN ---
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
    link.setAttribute('download', `Laporan_Rental_PS_${filterBulan || 'Semua'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- LOGIKA MODUL 4: TAMBAH & EDIT UNIT PS (KHUSUS OWNER) ---
  const handleSimpanUnitPS = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaUnitBaru || !tarifUnitBaru) return;

    if (editingUnitId) {
      await supabase
        .from('units_ps')
        .update({
          nama_unit: namaUnitBaru,
          tipe_konsol: tipeKonsolBaru,
          tarif_per_jam: parseInt(tarifUnitBaru),
        })
        .eq('id', editingUnitId);
    } else {
      await supabase.from('units_ps').insert({
        nama_unit: namaUnitBaru,
        tipe_konsol: tipeKonsolBaru,
        tarif_per_jam: parseInt(tarifUnitBaru),
        status: 'kosong',
      });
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

  const handleBatalEditUnit = () => {
    setEditingUnitId(null);
    setNamaUnitBaru('');
    setTipeKonsolBaru('PS5');
    setTarifUnitBaru('');
  };

  const handleHapusUnitPS = async (unit: UnitPS) => {
    if (unit.status === 'main') {
      alert('Tidak dapat menghapus unit yang sedang digunakan bermain!');
      return;
    }
    if (!window.confirm(`Yakin ingin menghapus ${unit.nama_unit}?`)) return;

    await supabase.from('units_ps').delete().eq('id', unit.id);
    if (editingUnitId === unit.id) handleBatalEditUnit();
    fetchAllData();
  };

  // ================= TAMPILAN LAYAR KUNCI PIN =================
  if (role === 'guest') {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="max-w-sm w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="bg-indigo-600/20 text-indigo-400 p-3 rounded-2xl mb-3">
              <Lock className="w-8 h-8" />
            </div>
            <h1 className="text-xl font-bold">IP Game Rental Ops</h1>
            <p className="text-xs text-slate-400 mt-1">
              Masukkan PIN Kasir atau PIN Owner untuk melanjutkan
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                placeholder="Masukkan PIN..."
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                className="w-full text-center tracking-widest text-xl font-bold bg-slate-950 border border-slate-700 focus:border-indigo-500 rounded-xl px-4 py-3 outline-none"
                autoFocus
                required
              />
              {pinError && <p className="text-xs text-rose-400 text-center mt-2">{pinError}</p>}
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl transition"
            >
              Masuk Sistem
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ================= TAMPILAN DASHBOARD UTAMA =================
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans">
      <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2.5 rounded-xl">
              <Gamepad2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-lg leading-tight">IP Game Rental</h1>
                <span
                  className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                    role === 'owner'
                      ? 'bg-amber-500/20 text-amber-400'
                      : 'bg-emerald-500/20 text-emerald-400'
                  }`}
                >
                  {role}
                </span>
              </div>
              <p className="text-xs text-slate-400">Sistem Operasional & Monitoring</p>
            </div>
          </div>

          {/* Navigasi Tab sesuai Hak Akses */}
          <nav className="flex flex-wrap bg-slate-800 p-1 rounded-xl gap-1">
            <button
              onClick={() => setActiveTab('kasir')}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition ${
                activeTab === 'kasir'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Gamepad2 className="w-4 h-4" /> Kasir PS
            </button>
            <button
              onClick={() => setActiveTab('barang')}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition ${
                activeTab === 'barang'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ShoppingBag className="w-4 h-4" /> Barang & Kas
            </button>

            {role === 'owner' && (
              <>
                <button
                  onClick={() => setActiveTab('laporan')}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition ${
                    activeTab === 'laporan'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <BarChart3 className="w-4 h-4" /> Laporan
                </button>
                <button
                  onClick={() => setActiveTab('pengaturan')}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition ${
                    activeTab === 'pengaturan'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Settings className="w-4 h-4" /> Unit & Tarif
                </button>
              </>
            )}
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
              title="Keluar / Kunci Layar"
            >
              <LogOut className="w-4 h-4" /> Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {/* ================= TAB 1: KASIR RENTAL PS ================= */}
        {activeTab === 'kasir' && (
          <div>
            <div className="mb-6 flex justify-between items-center">
              <h2 className="text-xl font-bold">Status Unit PlayStation</h2>
              <span className="text-sm text-slate-400">
                Aktif: {units.filter((u) => u.status === 'main').length} / {units.length} Unit
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {units.map((unit) => {
                const { durasiTeks, estimasiBiaya } = hitungBiayaBerjalan(unit);
                const isMain = unit.status === 'main';

                return (
                  <div
                    key={unit.id}
                    className={`rounded-2xl p-5 border transition ${
                      isMain
                        ? 'bg-slate-900 border-emerald-500/60 shadow-lg shadow-emerald-950/20'
                        : 'bg-slate-900/60 border-slate-800'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-slate-800 text-indigo-400">
                          {unit.tipe_konsol}
                        </span>
                        <h3 className="text-xl font-bold mt-2">{unit.nama_unit}</h3>
                      </div>
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                          isMain
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {isMain ? 'SEDANG MAIN' : 'KOSONG'}
                      </span>
                    </div>

                    <p className="text-sm text-slate-400 mb-4">
                      Tarif: {formatRp(unit.tarif_per_jam)} / jam
                    </p>

                    {isMain ? (
                      <div className="space-y-4">
                        <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-center">
                          <p className="text-xs text-slate-400">
                            {unit.durasi_paket_jam > 0
                              ? `Paket ${unit.durasi_paket_jam} Jam`
                              : 'Open Billing'}
                          </p>
                          <p className="text-2xl font-mono font-bold text-emerald-400 my-1">
                            {durasiTeks}
                          </p>
                          <p className="text-sm font-semibold text-white">
                            Tagihan: {formatRp(estimasiBiaya)}
                          </p>
                        </div>

                        <button
                          onClick={() => handleSelesaiMain(unit)}
                          className="w-full py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-semibold rounded-xl flex items-center justify-center gap-2 transition"
                        >
                          <Square className="w-4 h-4 fill-current" /> Selesai & Bayar
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <select
                          value={selectedPaket[unit.id] || 0}
                          onChange={(e) =>
                            setSelectedPaket({
                              ...selectedPaket,
                              [unit.id]: parseInt(e.target.value),
                            })
                          }
                          className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
                        >
                          <option value={0}>Open Billing (Bebas)</option>
                          <option value={1}>Paket 1 Jam ({formatRp(unit.tarif_per_jam)})</option>
                          <option value={2}>Paket 2 Jam ({formatRp(unit.tarif_per_jam * 2)})</option>
                          <option value={3}>Paket 3 Jam ({formatRp(unit.tarif_per_jam * 3)})</option>
                          <option value={5}>Paket 5 Jam ({formatRp(unit.tarif_per_jam * 5)})</option>
                        </select>

                        <button
                          onClick={() => handleMulaiMain(unit)}
                          className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl flex items-center justify-center gap-2 transition"
                        >
                          <Play className="w-4 h-4 fill-current" /> Mulai Main
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= TAB 2: BARANG, STOK & PENGELUARAN ================= */}
        {activeTab === 'barang' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                <h2 className="text-lg font-bold mb-4">Kasir Makanan, Minuman & Stok</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-800 text-slate-400">
                      <tr>
                        <th className="pb-3">Nama Barang</th>
                        <th className="pb-3">Harga</th>
                        <th className="pb-3">Sisa Stok</th>
                        <th className="pb-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {produk.map((item) => (
                        <tr key={item.id}>
                          <td className="py-3 font-medium">{item.nama_barang}</td>
                          <td className="py-3 text-slate-300">{formatRp(item.harga_jual)}</td>
                          <td className="py-3">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleTambahStok(item, -1)}
                                className="p-1 bg-slate-800 hover:bg-slate-700 rounded"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span
                                className={`font-bold px-2 ${
                                  item.stok <= 5 ? 'text-rose-400' : 'text-emerald-400'
                                }`}
                              >
                                {item.stok}
                              </span>
                              <button
                                onClick={() => handleTambahStok(item, 1)}
                                className="p-1 bg-slate-800 hover:bg-slate-700 rounded"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          </td>
                          <td className="py-3 text-right">
                            <button
                              onClick={() => handleJualProduk(item)}
                              disabled={item.stok <= 0}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-500 text-white text-xs font-semibold rounded-lg transition"
                            >
                              + Terjual (1x)
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <form
                onSubmit={handleTambahProdukBaru}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-5"
              >
                <h3 className="font-bold mb-3">Tambah Menu / Barang Baru</h3>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input
                    type="text"
                    placeholder="Nama (mis: Teh Botol)"
                    value={namaBarangBaru}
                    onChange={(e) => setNamaBarangBaru(e.target.value)}
                    className="sm:col-span-2 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm"
                    required
                  />
                  <input
                    type="number"
                    placeholder="Harga Jual"
                    value={hargaBarangBaru}
                    onChange={(e) => setHargaBarangBaru(e.target.value)}
                    className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm"
                    required
                  />
                  <input
                    type="number"
                    placeholder="Stok Awal"
                    value={stokBarangBaru}
                    onChange={(e) => setStokBarangBaru(e.target.value)}
                    className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm"
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="mt-3 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold rounded-xl"
                >
                  Simpan Barang Baru
                </button>
              </form>
            </div>

            <div>
              <form
                onSubmit={handleCatatPengeluaran}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4"
              >
                <h2 className="text-lg font-bold text-rose-400">Catat Pengeluaran Kas</h2>
                <p className="text-xs text-slate-400">
                  Catat pembelian stok kulakan, token listrik, galon, atau servis stik di sini.
                </p>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Keterangan Pengeluaran</label>
                  <input
                    type="text"
                    placeholder="Contoh: Beli Token Listrik / Galon"
                    value={ketPengeluaran}
                    onChange={(e) => setKetPengeluaran(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Nominal (Rp)</label>
                  <input
                    type="number"
                    placeholder="Contoh: 50000"
                    value={nomPengeluaran}
                    onChange={(e) => setNomPengeluaran(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-semibold rounded-xl text-sm transition"
                >
                  Simpan Pengeluaran
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ================= TAB 3: LAPORAN BULANAN (KHUSUS OWNER) ================= */}
        {activeTab === 'laporan' && role === 'owner' && (
          <div className="space-y-6">
            <div className="flex flex-wrap justify-between items-center gap-4">
              <div>
                <h2 className="text-xl font-bold">Laporan Keuangan Bulanan</h2>
                <p className="text-sm text-slate-400">
                  Pantauan real-time pemasukan rental, F&B, dan pengeluaran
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
              <div className="bg-indigo-950/50 border border-indigo-500/40 p-5 rounded-2xl">
                <p className="text-xs text-indigo-300">Laba Bersih Bulan Ini</p>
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
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {transaksiBulanIni.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-slate-500">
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

        {/* ================= TAB 4: PENGATURAN UNIT PS & TARIF (KHUSUS OWNER) ================= */}
        {activeTab === 'pengaturan' && role === 'owner' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <h2 className="text-lg font-bold mb-4">Daftar Unit PlayStation & Tarif</h2>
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
                            className="px-3 py-1 bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 rounded-lg text-xs font-medium transition"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleHapusUnitPS(unit)}
                            className="p-1.5 bg-rose-950/60 hover:bg-rose-900 text-rose-400 rounded-lg inline-flex items-center transition"
                            title="Hapus Unit"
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
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold">
                    {editingUnitId ? 'Edit Unit TV' : 'Tambah Unit TV Baru'}
                  </h2>
                  {editingUnitId && (
                    <span className="text-xs px-2 py-0.5 rounded bg-amber-500/20 text-amber-400">
                      Mode Edit
                    </span>
                  )}
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Nama Unit / Nomor TV</label>
                  <input
                    type="text"
                    placeholder="Contoh: TV 5 atau VIP 1"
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
                  <label className="block text-xs text-slate-400 mb-1">Tarif Sewa per Jam (Rp)</label>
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
                      onClick={handleBatalEditUnit}
                      className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl text-sm transition"
                    >
                      Batal
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}