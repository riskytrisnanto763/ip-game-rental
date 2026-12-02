'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Gamepad2,
  Play,
  Square,
  Coffee,
  Plus,
  Trash2,
  LogOut,
  Receipt,
  Clock,
  ShoppingBag,
  X,
  Package,
  ClipboardList,
  Send,
  AlertTriangle,
} from 'lucide-react';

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

interface PesananBilling {
  id: number;
  unit_id: number;
  produk_id: number;
  nama_barang: string;
  jumlah: number;
  harga_satuan: number;
  subtotal: number;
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

export default function KasirPage() {
  const [activeMenu, setActiveMenu] = useState<'billing' | 'stok_pengajuan'>('billing');
  const [units, setUnits] = useState<UnitPS[]>([]);
  const [produk, setProduk] = useState<ProdukStok[]>([]);
  const [pesananAktif, setPesananAktif] = useState<PesananBilling[]>([]);
  const [pengajuanList, setPengajuanList] = useState<PengajuanBelanja[]>([]);
  const [now, setNow] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<'semua' | 'kosong' | 'main'>('semua');

  // Modal Billing
  const [selectedUnitMulai, setSelectedUnitMulai] = useState<UnitPS | null>(null);
  const [durasiPaket, setDurasiPaket] = useState<number>(0);

  // Modal Order F&B per Billing
  const [selectedUnitOrder, setSelectedUnitOrder] = useState<UnitPS | null>(null);
  const [selectedProdukId, setSelectedProdukId] = useState<number | ''>('');
  const [qtyOrder, setQtyOrder] = useState<number>(1);
  const [submitting, setSubmitting] = useState(false);

  // Form Pengajuan Belanja ke Owner
  const [ajukanProdukId, setAjukanProdukId] = useState<string>('custom');
  const [ajukanNama, setAjukanNama] = useState('');
  const [ajukanKategori, setAjukanKategori] = useState<'Food' | 'Drink'>('Food');
  const [ajukanJumlah, setAjukanJumlah] = useState<number>(10);
  const [ajukanBiaya, setAjukanBiaya] = useState<string>('');
  const [ajukanCatatan, setAjukanCatatan] = useState('');

  useEffect(() => {
    const role = (
      localStorage.getItem('ipgame_role') ||
      sessionStorage.getItem('ipgame_role') ||
      ''
    ).toLowerCase();

    if (role !== 'kasir' && role !== 'owner') {
      window.location.href = '/';
    }
  }, []);

  useEffect(() => {
    const updateClock = () => setNow(Date.now());
    const initTimeout = setTimeout(updateClock, 0);
    const timer = setInterval(updateClock, 1000);
    return () => {
      clearTimeout(initTimeout);
      clearInterval(timer);
    };
  }, []);

  const refreshData = useCallback(async () => {
    const [resUnits, resProduk, resPesanan, resPengajuan] = await Promise.all([
      supabase.from('units_ps').select('*').order('id', { ascending: true }),
      supabase.from('produk_stok').select('*').order('nama_barang', { ascending: true }),
      supabase.from('pesanan_billing').select('*').order('id', { ascending: true }),
      supabase
        .from('pengajuan_belanja')
        .select('*')
        .order('tanggal_pengajuan', { ascending: false }),
    ]);

    if (resUnits.data) setUnits(resUnits.data);
    if (resProduk.data) setProduk(resProduk.data);
    if (resPesanan.data) setPesananAktif(resPesanan.data);
    if (resPengajuan.data) setPengajuanList(resPengajuan.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      supabase.from('units_ps').select('*').order('id', { ascending: true }),
      supabase.from('produk_stok').select('*').order('nama_barang', { ascending: true }),
      supabase.from('pesanan_billing').select('*').order('id', { ascending: true }),
      supabase
        .from('pengajuan_belanja')
        .select('*')
        .order('tanggal_pengajuan', { ascending: false }),
    ]).then(([resUnits, resProduk, resPesanan, resPengajuan]) => {
      if (!active) return;
      if (resUnits.data) setUnits(resUnits.data);
      if (resProduk.data) setProduk(resProduk.data);
      if (resPesanan.data) setPesananAktif(resPesanan.data);
      if (resPengajuan.data) setPengajuanList(resPengajuan.data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleMulaiMain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUnitMulai) return;
    setSubmitting(true);

    const { error } = await supabase
      .from('units_ps')
      .update({
        status: 'main',
        waktu_mulai: new Date().toISOString(),
        durasi_paket_jam: durasiPaket,
      })
      .eq('id', selectedUnitMulai.id);

    setSubmitting(false);
    if (error) {
      alert('Gagal memulai billing: ' + error.message);
    } else {
      setSelectedUnitMulai(null);
      setDurasiPaket(0);
      refreshData();
    }
  };

  const handleTambahPesanan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUnitOrder || !selectedProdukId || qtyOrder < 1) return;

    const itemProduk = produk.find((p) => p.id === Number(selectedProdukId));
    if (!itemProduk) return;

    if (itemProduk.stok < qtyOrder) {
      alert(`Stok ${itemProduk.nama_barang} tidak cukup (sisa ${itemProduk.stok}).`);
      return;
    }

    setSubmitting(true);
    const subtotal = itemProduk.harga_jual * qtyOrder;

    const existingOrder = pesananAktif.find(
      (p) => p.unit_id === selectedUnitOrder.id && p.produk_id === itemProduk.id
    );

    let errOrder;
    if (existingOrder) {
      const { error } = await supabase
        .from('pesanan_billing')
        .update({
          jumlah: existingOrder.jumlah + qtyOrder,
          subtotal: existingOrder.subtotal + subtotal,
        })
        .eq('id', existingOrder.id);
      errOrder = error;
    } else {
      const { error } = await supabase.from('pesanan_billing').insert([
        {
          unit_id: selectedUnitOrder.id,
          produk_id: itemProduk.id,
          nama_barang: itemProduk.nama_barang,
          jumlah: qtyOrder,
          harga_satuan: itemProduk.harga_jual,
          subtotal,
        },
      ]);
      errOrder = error;
    }

    if (errOrder) {
      setSubmitting(false);
      alert('Gagal mencatat pesanan: ' + errOrder.message);
      return;
    }

    await supabase
      .from('produk_stok')
      .update({ stok: itemProduk.stok - qtyOrder })
      .eq('id', itemProduk.id);

    setSubmitting(false);
    setSelectedProdukId('');
    setQtyOrder(1);
    refreshData();
  };

  const handleHapusItemPesanan = async (item: PesananBilling) => {
    const prod = produk.find((p) => p.id === item.produk_id);
    await supabase.from('pesanan_billing').delete().eq('id', item.id);

    if (prod) {
      await supabase
        .from('produk_stok')
        .update({ stok: prod.stok + item.jumlah })
        .eq('id', prod.id);
    }
    refreshData();
  };

  const hitungBillingPS = (unit: UnitPS) => {
    if (!unit.waktu_mulai || now === 0) return { teksDurasi: '00:00:00', biayaPS: 0 };
    const start = new Date(unit.waktu_mulai).getTime();
    const diffMs = Math.max(0, now - start);
    const totalDetik = Math.floor(diffMs / 1000);

    const jam = Math.floor(totalDetik / 3600);
    const menit = Math.floor((totalDetik % 3600) / 60);
    const detik = totalDetik % 60;
    const teksDurasi = `${String(jam).padStart(2, '0')}:${String(menit).padStart(2, '0')}:${String(
      detik
    ).padStart(2, '0')}`;

    let biayaPS = 0;
    if (unit.durasi_paket_jam > 0) {
      biayaPS = unit.durasi_paket_jam * unit.tarif_per_jam;
    } else {
      const rawBiaya = (diffMs / 3600000) * unit.tarif_per_jam;
      biayaPS = Math.max(1000, Math.ceil(rawBiaya / 500) * 500);
    }

    return { teksDurasi, biayaPS };
  };

  const handleSelesaiBayar = async (unit: UnitPS) => {
    const { teksDurasi, biayaPS } = hitungBillingPS(unit);
    const daftarOrder = pesananAktif.filter((p) => p.unit_id === unit.id);
    const totalFnB = daftarOrder.reduce((acc, item) => acc + item.subtotal, 0);
    const grandTotal = biayaPS + totalFnB;

    const rincianFnBText =
      daftarOrder.length > 0
        ? daftarOrder
            .map((o) => `- ${o.nama_barang} (${o.jumlah}x): ${formatRp(o.subtotal)}`)
            .join('\n')
        : '- Tidak ada pesanan F&B';

    const konfirmasi = confirm(
      `=== STRUK PEMBAYARAN ${unit.nama_unit} ===\n` +
        `Konsol: ${unit.tipe_konsol} (${
          unit.durasi_paket_jam > 0 ? `Paket ${unit.durasi_paket_jam} Jam` : `Open Billing ${teksDurasi}`
        })\n` +
        `Biaya Rental PS: ${formatRp(biayaPS)}\n\n` +
        `Pesanan Makanan/Minuman:\n${rincianFnBText}\n` +
        `Subtotal F&B: ${formatRp(totalFnB)}\n\n` +
        `TOTAL BAYAR: ${formatRp(grandTotal)}\n\n` +
        `Konfirmasi pelunasan dan kosongkan unit?`
    );

    if (!konfirmasi) return;

    await supabase.from('transaksi_keuangan').insert([
      {
        unit_id: unit.id,
        jenis: 'pemasukan_ps',
        keterangan: `Sewa ${unit.nama_unit} (${unit.tipe_konsol}) - ${
          unit.durasi_paket_jam > 0 ? `Paket ${unit.durasi_paket_jam} Jam` : teksDurasi
        }`,
        nominal: biayaPS,
      },
    ]);

    if (daftarOrder.length > 0 && totalFnB > 0) {
      const ringkasanItem = daftarOrder.map((o) => `${o.nama_barang} x${o.jumlah}`).join(', ');
      await supabase.from('transaksi_keuangan').insert([
        {
          unit_id: unit.id,
          jenis: 'pemasukan_fnb',
          keterangan: `Order Billing ${unit.nama_unit}: ${ringkasanItem}`,
          nominal: totalFnB,
        },
      ]);
    }

    await supabase.from('pesanan_billing').delete().eq('unit_id', unit.id);
    await supabase
      .from('units_ps')
      .update({ status: 'kosong', waktu_mulai: null, durasi_paket_jam: 0 })
      .eq('id', unit.id);

    refreshData();
  };

  // ================= PENGAJUAN BELANJA KE OWNER =================
  const handlePilihProdukAjukan = (val: string) => {
    setAjukanProdukId(val);
    if (val === 'custom') {
      setAjukanNama('');
      setAjukanKategori('Food');
    } else {
      const prod = produk.find((p) => p.id === Number(val));
      if (prod) {
        setAjukanNama(prod.nama_barang);
        setAjukanKategori(prod.kategori.toLowerCase() === 'drink' ? 'Drink' : 'Food');
      }
    }
  };

  const handleQuickAjukan = (prod: ProdukStok) => {
    setAjukanProdukId(String(prod.id));
    setAjukanNama(prod.nama_barang);
    setAjukanKategori(prod.kategori.toLowerCase() === 'drink' ? 'Drink' : 'Food');
    setAjukanJumlah(15);
    setAjukanCatatan(`Stok tersisa ${prod.stok} pcs, perlu segera restock`);
  };

  const handleKirimPengajuan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ajukanNama.trim() || ajukanJumlah < 1) return;

    setSubmitting(true);
    const namaKasir =
      localStorage.getItem('ipgame_name') || sessionStorage.getItem('ipgame_name') || 'Kasir';

    const { error } = await supabase.from('pengajuan_belanja').insert([
      {
        produk_id: ajukanProdukId !== 'custom' ? Number(ajukanProdukId) : null,
        nama_barang: ajukanNama.trim(),
        kategori: ajukanKategori,
        jumlah_diminta: Number(ajukanJumlah),
        estimasi_biaya: Number(ajukanBiaya || 0),
        catatan: ajukanCatatan.trim() || null,
        diajukan_oleh: namaKasir,
        status: 'menunggu',
      },
    ]);

    setSubmitting(false);
    if (error) {
      alert('Gagal mengirim pengajuan belanja: ' + error.message);
    } else {
      setAjukanProdukId('custom');
      setAjukanNama('');
      setAjukanKategori('Food');
      setAjukanJumlah(10);
      setAjukanBiaya('');
      setAjukanCatatan('');
      refreshData();
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('ipgame_role');
    localStorage.removeItem('ipgame_name');
    sessionStorage.clear();
    window.location.href = '/';
  };

  const filteredUnits = units.filter((u) =>
    filterStatus === 'semua' ? true : u.status === filterStatus
  );
  const stokMenipisCount = produk.filter((p) => p.stok <= 5).length;

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-700 flex items-center justify-center font-medium">
        Memuat panel kasir & billing...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header Sticky */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 md:px-8 py-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600 rounded-xl shadow-sm">
              <Gamepad2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg md:text-xl font-bold text-slate-900">
                IP Game Rental — Kasir Billing
              </h1>
              <p className="text-xs text-slate-500">
                Kelola waktu bermain, pesanan F&B pelanggan, & pengajuan belanja stok
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Switcher Halaman Kasir */}
            <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-semibold">
              <button
                onClick={() => setActiveMenu('billing')}
                className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition ${
                  activeMenu === 'billing'
                    ? 'bg-white text-indigo-600 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Gamepad2 className="w-4 h-4" /> Billing PS
              </button>
              <button
                onClick={() => setActiveMenu('stok_pengajuan')}
                className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition ${
                  activeMenu === 'stok_pengajuan'
                    ? 'bg-white text-amber-600 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Package className="w-4 h-4" /> Stok & Pengajuan
                {stokMenipisCount > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-rose-100 text-rose-700 font-bold">
                    {stokMenipisCount}
                  </span>
                )}
              </button>
            </div>

            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 hover:border-rose-300 hover:bg-rose-50 text-slate-700 hover:text-rose-600 rounded-xl text-sm font-medium transition"
            >
              <LogOut className="w-4 h-4" /> Keluar
            </button>
          </div>
        </div>
      </header>

      {/* ================= MENU 1: BILLING PS ================= */}
      {activeMenu === 'billing' && (
        <div className="max-w-7xl mx-auto p-4 md:p-8 space-y-6">
          {/* Bar Filter Status */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex bg-white border border-slate-200 p-1 rounded-xl text-xs font-semibold shadow-2xs">
              <button
                onClick={() => setFilterStatus('semua')}
                className={`px-3.5 py-1.5 rounded-lg transition ${
                  filterStatus === 'semua'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Semua Unit ({units.length})
              </button>
              <button
                onClick={() => setFilterStatus('main')}
                className={`px-3.5 py-1.5 rounded-lg transition ${
                  filterStatus === 'main'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sedang Main ({units.filter((u) => u.status === 'main').length})
              </button>
              <button
                onClick={() => setFilterStatus('kosong')}
                className={`px-3.5 py-1.5 rounded-lg transition ${
                  filterStatus === 'kosong'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Kosong ({units.filter((u) => u.status === 'kosong').length})
              </button>
            </div>

            {stokMenipisCount > 0 && (
              <button
                onClick={() => setActiveMenu('stok_pengajuan')}
                className="flex items-center gap-2 text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 px-3.5 py-2 rounded-xl transition"
              >
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                {stokMenipisCount} produk F&B stok menipis — Ajukan belanja ke Owner
              </button>
            )}
          </div>

          {/* Grid Kartu Billing */}
          <main className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredUnits.map((unit) => {
              const isMain = unit.status === 'main';
              const { teksDurasi, biayaPS } = hitungBillingPS(unit);
              const pesananUnit = pesananAktif.filter((p) => p.unit_id === unit.id);
              const totalFnB = pesananUnit.reduce((sum, p) => sum + p.subtotal, 0);
              const totalSementara = biayaPS + totalFnB;

              return (
                <div
                  key={unit.id}
                  className={`rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                    isMain
                      ? 'bg-white border-emerald-400 shadow-lg shadow-emerald-100/70 ring-1 ring-emerald-400/30'
                      : 'bg-white border-slate-200 shadow-xs hover:shadow-md'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <span className="inline-block px-2 py-0.5 rounded-md bg-indigo-50 text-[11px] font-bold uppercase tracking-wider text-indigo-600 mb-1">
                          Billing #{unit.id}
                        </span>
                        <h2 className="text-2xl font-bold text-slate-900">{unit.nama_unit}</h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {unit.tipe_konsol} •{' '}
                          <span className="font-semibold text-slate-700">
                            {formatRp(unit.tarif_per_jam)}/jam
                          </span>
                        </p>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold ${
                          isMain
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {isMain ? '● SEDANG MAIN' : 'KOSONG'}
                      </span>
                    </div>

                    {isMain ? (
                      <div className="space-y-4">
                        <div className="bg-emerald-50/70 rounded-xl p-3.5 border border-emerald-200/80 flex items-center justify-between">
                          <div className="flex items-center gap-2 text-emerald-900">
                            <Clock className="w-4 h-4 text-emerald-600" />
                            <span className="font-mono text-lg font-bold">{teksDurasi}</span>
                          </div>
                          <div className="text-right">
                            <p className="text-[11px] font-medium text-emerald-700">
                              {unit.durasi_paket_jam > 0
                                ? `Paket ${unit.durasi_paket_jam} Jam`
                                : 'Open Billing'}
                            </p>
                            <p className="text-sm font-bold text-emerald-700">{formatRp(biayaPS)}</p>
                          </div>
                        </div>

                        <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200/80">
                          <div className="flex items-center justify-between mb-2.5">
                            <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                              <ShoppingBag className="w-3.5 h-3.5 text-amber-600" />
                              Pesanan F&B ({pesananUnit.length})
                            </span>
                            <button
                              onClick={() => {
                                setSelectedUnitOrder(unit);
                                setSelectedProdukId('');
                                setQtyOrder(1);
                              }}
                              className="text-xs bg-amber-100 hover:bg-amber-200 text-amber-800 px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1 transition"
                            >
                              <Plus className="w-3.5 h-3.5" /> Tambah Order
                            </button>
                          </div>

                          {pesananUnit.length === 0 ? (
                            <p className="text-xs text-slate-400 italic py-2 text-center">
                              Belum ada pesanan makanan/minuman
                            </p>
                          ) : (
                            <ul className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                              {pesananUnit.map((item) => (
                                <li
                                  key={item.id}
                                  className="flex items-center justify-between text-xs bg-white border border-slate-200/70 px-2.5 py-1.5 rounded-lg"
                                >
                                  <div>
                                    <span className="font-semibold text-slate-800">
                                      {item.nama_barang}
                                    </span>
                                    <span className="text-slate-500 ml-1.5">x{item.jumlah}</span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <span className="text-amber-700 font-semibold">
                                      {formatRp(item.subtotal)}
                                    </span>
                                    <button
                                      onClick={() => handleHapusItemPesanan(item)}
                                      title="Batalkan item ini"
                                      className="text-slate-400 hover:text-rose-600 transition"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-2.5 border-t border-slate-100">
                          <span className="text-xs font-medium text-slate-500">
                            Total Tagihan Sementara:
                          </span>
                          <span className="text-lg font-extrabold text-slate-900">
                            {formatRp(totalSementara)}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="py-12 text-center bg-slate-50/70 rounded-xl border border-dashed border-slate-200 text-slate-400 text-xs">
                        Unit siap digunakan untuk pelanggan baru
                      </div>
                    )}
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-100">
                    {!isMain ? (
                      <button
                        onClick={() => {
                          setSelectedUnitMulai(unit);
                          setDurasiPaket(0);
                        }}
                        className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl flex items-center justify-center gap-2 shadow-sm transition"
                      >
                        <Play className="w-4 h-4" /> Mulai Main
                      </button>
                    ) : (
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          onClick={() => {
                            setSelectedUnitOrder(unit);
                            setSelectedProdukId('');
                            setQtyOrder(1);
                          }}
                          className="py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition"
                        >
                          <Coffee className="w-4 h-4" /> Input F&B
                        </button>
                        <button
                          onClick={() => handleSelesaiBayar(unit)}
                          className="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition"
                        >
                          <Square className="w-4 h-4" /> Stop & Bayar
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </main>
        </div>
      )}

      {/* ================= MENU 2: CEK SISA STOK F&B & PENGAJUAN BELANJA ================= */}
      {activeMenu === 'stok_pengajuan' && (
        <div className="max-w-7xl mx-auto p-4 md:p-8 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Kolom Kiri (7 Kolom): Daftar Sisa Stok F&B */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
              <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-amber-50 rounded-lg">
                    <Package className="w-5 h-5 text-amber-600" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Sisa Stok Food & Drink Saat Ini
                    </h2>
                    <p className="text-xs text-slate-500">
                      Pantau ketersediaan stok harian dan klik Ajukan jika menipis
                    </p>
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase font-bold">
                    <tr>
                      <th className="px-4 py-3">Nama Produk</th>
                      <th className="px-4 py-3">Kategori</th>
                      <th className="px-4 py-3">Sisa Stok</th>
                      <th className="px-4 py-3 text-right">Tindakan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {produk.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/80">
                        <td className="px-4 py-3 font-semibold text-slate-900">
                          {p.nama_barang}
                          <div className="text-[11px] font-normal text-slate-400">
                            Jual: {formatRp(p.harga_jual)}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                              p.kategori.toLowerCase() === 'drink'
                                ? 'bg-sky-50 text-sky-700'
                                : 'bg-orange-50 text-orange-700'
                            }`}
                          >
                            {p.kategori}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              p.stok === 0
                                ? 'bg-rose-100 text-rose-700'
                                : p.stok <= 5
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {p.stok === 0 ? 'HABIS (0)' : `${p.stok} pcs`}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleQuickAjukan(p)}
                            className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-semibold transition"
                          >
                            + Ajukan Belanja
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Kolom Kanan (5 Kolom): Form Pelaporan Pengajuan Belanja */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl shadow-xs p-5 h-fit">
              <div className="flex items-center gap-2.5 pb-4 mb-4 border-b border-slate-100">
                <div className="p-2 bg-indigo-50 rounded-lg">
                  <ClipboardList className="w-5 h-5 text-indigo-600" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Form Pengajuan Belanja ke Owner
                  </h2>
                  <p className="text-xs text-slate-500">
                    Laporkan kebutuhan restock atau item baru untuk disetujui Owner
                  </p>
                </div>
              </div>

              <form onSubmit={handleKirimPengajuan} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Pilih Produk Terdaftar (atau Barang Baru)
                  </label>
                  <select
                    value={ajukanProdukId}
                    onChange={(e) => handlePilihProdukAjukan(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="custom">-- Ajukan Barang Baru / Manual --</option>
                    {produk.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nama_barang} (Sisa Stok: {p.stok})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Nama Barang yang Diajukan
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Indomie Goreng 1 Dus / Teh Botol"
                    value={ajukanNama}
                    onChange={(e) => setAjukanNama(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Kategori
                    </label>
                    <select
                      value={ajukanKategori}
                      onChange={(e) => setAjukanKategori(e.target.value as 'Food' | 'Drink')}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="Food">Food</option>
                      <option value="Drink">Drink</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Jumlah Tambah Stok (pcs)
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={ajukanJumlah}
                      onChange={(e) => setAjukanJumlah(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Estimasi Total Biaya Belanja (Rp)
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    placeholder="Contoh: 115000"
                    value={ajukanBiaya}
                    onChange={(e) => setAjukanBiaya(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Catatan Tambahan (Opsional)
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Beli 1 dus isi 40 bungkus di grosir"
                    value={ajukanCatatan}
                    onChange={(e) => setAjukanCatatan(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 shadow-sm transition"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Mengirim Laporan...' : 'Kirim Pengajuan ke Owner'}
                </button>
              </form>
            </div>
          </div>

          {/* Riwayat Status Pengajuan Belanja */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                Riwayat & Status Persetujuan Pengajuan Belanja
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase font-bold">
                  <tr>
                    <th className="px-5 py-3">Tanggal</th>
                    <th className="px-5 py-3">Barang</th>
                    <th className="px-5 py-3">Kategori</th>
                    <th className="px-5 py-3">Jumlah</th>
                    <th className="px-5 py-3">Estimasi Biaya</th>
                    <th className="px-5 py-3">Catatan</th>
                    <th className="px-5 py-3 text-center">Status Owner</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pengajuanList.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-8 text-center text-slate-400">
                        Belum ada riwayat pengajuan belanja barang.
                      </td>
                    </tr>
                  ) : (
                    pengajuanList.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/80">
                        <td className="px-5 py-3 text-xs text-slate-500 whitespace-nowrap">
                          {new Date(item.tanggal_pengajuan).toLocaleString('id-ID')}
                        </td>
                        <td className="px-5 py-3 font-semibold text-slate-900">
                          {item.nama_barang}
                        </td>
                        <td className="px-5 py-3 text-slate-600">{item.kategori}</td>
                        <td className="px-5 py-3 font-semibold">+{item.jumlah_diminta} pcs</td>
                        <td className="px-5 py-3 font-semibold text-slate-800">
                          {formatRp(item.estimasi_biaya)}
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-500">
                          {item.catatan || '-'}
                        </td>
                        <td className="px-5 py-3 text-center">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                              item.status === 'disetujui'
                                ? 'bg-emerald-100 text-emerald-700'
                                : item.status === 'ditolak'
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {item.status}
                          </span>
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

      {/* Modal Mulai Main */}
      {selectedUnitMulai && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleMulaiMain}
            className="bg-white border border-slate-200 shadow-2xl rounded-2xl p-6 w-full max-w-md space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">
                Mulai Billing — {selectedUnitMulai.nama_unit}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedUnitMulai(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Pilih Mode Waktu Bermain
              </label>
              <select
                value={durasiPaket}
                onChange={(e) => setDurasiPaket(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-none"
              >
                <option value={0}>Open Billing (Hitung Berjalan)</option>
                <option value={1}>Paket 1 Jam ({formatRp(selectedUnitMulai.tarif_per_jam)})</option>
                <option value={2}>Paket 2 Jam ({formatRp(selectedUnitMulai.tarif_per_jam * 2)})</option>
                <option value={3}>Paket 3 Jam ({formatRp(selectedUnitMulai.tarif_per_jam * 3)})</option>
                <option value={5}>Paket 5 Jam ({formatRp(selectedUnitMulai.tarif_per_jam * 5)})</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedUnitMulai(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-medium"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow-sm"
              >
                {submitting ? 'Memproses...' : 'Mulai Sekarang'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Input F&B per Nomor Billing */}
      {selectedUnitOrder && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-slate-200 shadow-2xl rounded-2xl p-6 w-full max-w-md space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-amber-100 rounded-lg">
                  <Receipt className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Input Pesanan — {selectedUnitOrder.nama_unit}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Billing #{selectedUnitOrder.id} ({selectedUnitOrder.tipe_konsol})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedUnitOrder(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleTambahPesanan} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Pilih Makanan / Minuman
                </label>
                <select
                  required
                  value={selectedProdukId}
                  onChange={(e) => setSelectedProdukId(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-amber-500 focus:outline-none"
                >
                  <option value="">-- Pilih Produk --</option>
                  {produk.map((item) => (
                    <option key={item.id} value={item.id} disabled={item.stok <= 0}>
                      [{item.kategori}] {item.nama_barang} — {formatRp(item.harga_jual)} (Stok:{' '}
                      {item.stok})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Jumlah Pesanan
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={qtyOrder}
                  onChange={(e) => setQtyOrder(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-amber-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !selectedProdukId}
                className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-semibold rounded-xl text-sm shadow-sm transition"
              >
                {submitting ? 'Menyimpan...' : '+ Tambahkan ke Tagihan Billing Ini'}
              </button>
            </form>

            <div className="pt-3 border-t border-slate-100">
              <p className="text-xs font-bold text-slate-600 mb-2">
                Tagihan F&B Aktif di {selectedUnitOrder.nama_unit}:
              </p>
              {pesananAktif.filter((p) => p.unit_id === selectedUnitOrder.id).length === 0 ? (
                <p className="text-xs text-slate-400 italic">Belum ada item.</p>
              ) : (
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {pesananAktif
                    .filter((p) => p.unit_id === selectedUnitOrder.id)
                    .map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between text-xs bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg"
                      >
                        <span className="text-slate-800">
                          {item.nama_barang} <b>x{item.jumlah}</b>
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-amber-700 font-semibold">
                            {formatRp(item.subtotal)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleHapusItemPesanan(item)}
                            className="text-rose-500 hover:text-rose-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}