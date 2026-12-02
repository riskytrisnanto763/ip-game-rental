'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { UnitPS, ProdukStok, formatRp } from '@/lib/types';
import {
  Gamepad2,
  ShoppingBag,
  LogOut,
  Play,
  Square,
  RefreshCw,
} from 'lucide-react';

export default function KasirDashboard() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'billing' | 'operasional'>('billing');
  const [units, setUnits] = useState<UnitPS[]>([]);
  const [produk, setProduk] = useState<ProdukStok[]>([]);
  const [now, setNow] = useState<Date | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPaket, setSelectedPaket] = useState<{ [key: number]: number }>({});

  // Form Pengeluaran Harian
  const [ketPengeluaran, setKetPengeluaran] = useState('');
  const [nomPengeluaran, setNomPengeluaran] = useState('');

  // Proteksi Rute & Timer Real-time
  useEffect(() => {
    const role = sessionStorage.getItem('ps_ops_role');
    if (role !== 'kasir' && role !== 'owner') {
      router.replace('/');
      return;
    }

    const initTimer = setTimeout(() => setNow(new Date()), 0);
    const interval = setInterval(() => setNow(new Date()), 1000);

    return () => {
      clearTimeout(initTimer);
      clearInterval(interval);
    };
  }, [router]);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [resUnits, resProduk] = await Promise.all([
        supabase.from('units_ps').select('*').order('id', { ascending: true }),
        supabase.from('produk_stok').select('*').order('nama_barang', { ascending: true }),
      ]);
      if (resUnits.data) setUnits(resUnits.data);
      if (resProduk.data) setProduk(resProduk.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    Promise.all([
      supabase.from('units_ps').select('*').order('id', { ascending: true }),
      supabase.from('produk_stok').select('*').order('nama_barang', { ascending: true }),
    ])
      .then(([resUnits, resProduk]) => {
        if (!isMounted) return;
        if (resUnits.data) setUnits(resUnits.data);
        if (resProduk.data) setProduk(resProduk.data);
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

  // Billing PS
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

    if (error) return alert(`Gagal memulai: ${error.message}`);
    fetchAllData();
  };

  const hitungBiayaBerjalan = (unit: UnitPS) => {
    if (!unit.waktu_mulai || !now) return { durasiTeks: '00:00:00', estimasiBiaya: 0 };
    const start = new Date(unit.waktu_mulai).getTime();
    const totalDetik = Math.floor(Math.max(0, now.getTime() - start) / 1000);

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
      estimasiBiaya = Math.ceil(Math.round((menitBerjalan / 60) * unit.tarif_per_jam) / 500) * 500;
    }
    return { durasiTeks, estimasiBiaya };
  };

  const handleSelesaiMain = async (unit: UnitPS) => {
    const { durasiTeks, estimasiBiaya } = hitungBiayaBerjalan(unit);
    if (
      !window.confirm(
        `Selesaikan ${unit.nama_unit} (${unit.tipe_konsol})?\nDurasi: ${durasiTeks}\nTotal Tagihan: ${formatRp(estimasiBiaya)}`
      )
    )
      return;

    const { error: errTrx } = await supabase.from('transaksi_keuangan').insert({
      jenis: 'pemasukan_ps',
      keterangan: `Sewa ${unit.nama_unit} (${unit.tipe_konsol}) - ${
        unit.durasi_paket_jam > 0 ? `Paket ${unit.durasi_paket_jam} Jam` : `Open (${durasiTeks})`
      }`,
      nominal: estimasiBiaya,
    });
    if (errTrx) return alert(`Gagal mencatat transaksi: ${errTrx.message}`);

    await supabase
      .from('units_ps')
      .update({ status: 'kosong', waktu_mulai: null, durasi_paket_jam: 0 })
      .eq('id', unit.id);

    fetchAllData();
  };

  // Penjualan F&B & Pengeluaran
  const handleJualProduk = async (item: ProdukStok) => {
    if (item.stok <= 0) return alert('Stok habis!');

    const [resStok, resTrx] = await Promise.all([
      supabase.from('produk_stok').update({ stok: item.stok - 1 }).eq('id', item.id),
      supabase.from('transaksi_keuangan').insert({
        jenis: 'pemasukan_fnb',
        keterangan: `Penjualan ${item.nama_barang} (1x)`,
        nominal: item.harga_jual,
      }),
    ]);

    if (resStok.error || resTrx.error) {
      return alert(`Gagal memproses penjualan: ${resStok.error?.message || resTrx.error?.message}`);
    }
    fetchAllData();
  };

  const handleCatatPengeluaran = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ketPengeluaran || !nomPengeluaran) return;

    const { error } = await supabase.from('transaksi_keuangan').insert({
      jenis: 'pengeluaran',
      keterangan: ketPengeluaran,
      nominal: parseInt(nomPengeluaran),
    });

    if (error) return alert(`Gagal menyimpan pengeluaran: ${error.message}`);

    setKetPengeluaran('');
    setNomPengeluaran('');
    alert('Pengeluaran harian berhasil dicatat!');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans">
      <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-600 p-2.5 rounded-xl">
              <Gamepad2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-lg leading-tight">Portal Kasir</h1>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400">
                  Operasional Harian
                </span>
              </div>
              <p className="text-xs text-slate-400">IP Game Rental</p>
            </div>
          </div>

          <nav className="flex bg-slate-800 p-1 rounded-xl gap-1">
            <button
              onClick={() => setActiveTab('billing')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
                activeTab === 'billing'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Gamepad2 className="w-4 h-4" /> Billing PS
            </button>
            <button
              onClick={() => setActiveTab('operasional')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition ${
                activeTab === 'operasional'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ShoppingBag className="w-4 h-4" /> Jual F&B & Pengeluaran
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
        {activeTab === 'billing' && (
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

        {activeTab === 'operasional' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <h2 className="text-lg font-bold mb-1">Kasir Makanan & Minuman</h2>
              <p className="text-xs text-slate-400 mb-4">
                Daftar menu & stok dikelola oleh Owner. Klik tombol Terjual saat ada transaksi.
              </p>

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
                          <span
                            className={`font-bold px-2.5 py-0.5 rounded-full text-xs ${
                              item.stok <= 0
                                ? 'bg-rose-500/20 text-rose-400'
                                : item.stok <= 5
                                ? 'bg-amber-500/20 text-amber-400'
                                : 'bg-emerald-500/20 text-emerald-400'
                            }`}
                          >
                            {item.stok} pcs
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <button
                            onClick={() => handleJualProduk(item)}
                            disabled={item.stok <= 0}
                            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold rounded-lg transition"
                          >
                            {item.stok > 0 ? '+ Terjual (1x)' : 'Stok Habis'}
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
                onSubmit={handleCatatPengeluaran}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4"
              >
                <h2 className="text-lg font-bold text-rose-400">Catat Pengeluaran Harian</h2>
                <p className="text-xs text-slate-400">
                  Input pengeluaran harian seperti beli token listrik, galon air, atau servis stik.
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
      </main>
    </div>
  );
}