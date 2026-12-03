'use client';

import React, { useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Play,
  Coffee,
  Plus,
  Trash2,
  Receipt,
  ShoppingBag,
  X,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Edit3,
  Search,
  ChevronDown,
} from 'lucide-react';

export interface UnitPS {
  id: number;
  nama_unit: string;
  tipe_konsol: string;
  tarif_per_jam: number;
  status: 'kosong' | 'main';
  waktu_mulai: string | null;
  durasi_paket_jam: number;
}

export interface ProdukStok {
  id: number;
  nama_barang: string;
  kategori: string;
  harga_jual: number;
  stok: number;
}

export interface PesananBilling {
  id: number;
  unit_id: number;
  produk_id: number;
  nama_barang: string;
  jumlah: number;
  harga_satuan: number;
  subtotal: number;
}

interface BillingGridProps {
  units: UnitPS[];
  produk: ProdukStok[];
  pesananAktif: PesananBilling[];
  stokMenipisCount: number;
  onRefresh: () => void;
  onGoToStok: () => void;
}

const formatRp = (angka: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(angka);

export default function BillingGrid({
  units,
  produk,
  pesananAktif,
  stokMenipisCount,
  onRefresh,
  onGoToStok,
}: BillingGridProps) {
  const [filterStatus, setFilterStatus] = useState<'semua' | 'kosong' | 'main'>('semua');

  const [selectedUnitDurasi, setSelectedUnitDurasi] = useState<UnitPS | null>(null);
  const [inputJam, setInputJam] = useState<number>(1);

  const [selectedUnitOrder, setSelectedUnitOrder] = useState<UnitPS | null>(null);
  const [selectedProdukId, setSelectedProdukId] = useState<number | ''>('');
  const [searchProdukQuery, setSearchProdukQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [qtyOrder, setQtyOrder] = useState<number>(1);
  const [submitting, setSubmitting] = useState(false);

  const openOrderModal = (unit: UnitPS) => {
    setSelectedUnitOrder(unit);
    setSelectedProdukId('');
    setSearchProdukQuery('');
    setDropdownOpen(false);
    setQtyOrder(1);
  };

  const handleSimpanDurasiBilling = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUnitDurasi || inputJam < 1) return;
    setSubmitting(true);

    const { error } = await supabase
      .from('units_ps')
      .update({
        status: 'main',
        waktu_mulai: null,
        durasi_paket_jam: Number(inputJam),
      })
      .eq('id', selectedUnitDurasi.id);

    setSubmitting(false);
    if (error) {
      alert('Gagal menyimpan billing: ' + error.message);
    } else {
      setSelectedUnitDurasi(null);
      setInputJam(1);
      onRefresh();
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

    const { error: errOrder } = existingOrder
      ? await supabase
          .from('pesanan_billing')
          .update({
            jumlah: existingOrder.jumlah + qtyOrder,
            subtotal: existingOrder.subtotal + subtotal,
          })
          .eq('id', existingOrder.id)
      : await supabase.from('pesanan_billing').insert([
          {
            unit_id: selectedUnitOrder.id,
            produk_id: itemProduk.id,
            nama_barang: itemProduk.nama_barang,
            jumlah: qtyOrder,
            harga_satuan: itemProduk.harga_jual,
            subtotal,
          },
        ]);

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
    setSearchProdukQuery('');
    setDropdownOpen(false);
    setQtyOrder(1);
    onRefresh();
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
    onRefresh();
  };

  const handleLunasiBilling = async (unit: UnitPS) => {
    const durasiJam = unit.durasi_paket_jam || 1;
    const biayaPS = durasiJam * unit.tarif_per_jam;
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
      `=== KONFIRMASI PELUNASAN BILLING #${unit.id} (${unit.nama_unit}) ===\n` +
        `Konsol: ${unit.tipe_konsol} — Sewa ${durasiJam} Jam\n` +
        `Biaya Rental PS: ${formatRp(biayaPS)}\n\n` +
        `Pesanan Makanan/Minuman:\n${rincianFnBText}\n` +
        `Subtotal F&B: ${formatRp(totalFnB)}\n\n` +
        `TOTAL TAGIHAN LUNAS: ${formatRp(grandTotal)}\n\n` +
        `Tandai tagihan ini LUNAS dan kosongkan Billing #${unit.id}?`
    );

    if (!konfirmasi) return;

    await supabase.from('transaksi_keuangan').insert([
      {
        unit_id: unit.id,
        jenis: 'pemasukan_ps',
        keterangan: `Billing #${unit.id} ${unit.nama_unit} (${unit.tipe_konsol}) - ${durasiJam} Jam`,
        nominal: biayaPS,
      },
    ]);

    if (daftarOrder.length > 0 && totalFnB > 0) {
      const ringkasanItem = daftarOrder.map((o) => `${o.nama_barang} x${o.jumlah}`).join(', ');
      await supabase.from('transaksi_keuangan').insert([
        {
          unit_id: unit.id,
          jenis: 'pemasukan_fnb',
          keterangan: `Billing #${unit.id} ${unit.nama_unit} (F&B): ${ringkasanItem}`,
          nominal: totalFnB,
        },
      ]);
    }

    await supabase.from('pesanan_billing').delete().eq('unit_id', unit.id);
    await supabase
      .from('units_ps')
      .update({ status: 'kosong', waktu_mulai: null, durasi_paket_jam: 0 })
      .eq('id', unit.id);

    onRefresh();
  };

  const filteredUnits = units.filter((u) =>
    filterStatus === 'semua' ? true : u.status === filterStatus
  );

  const filteredProdukDropdown = produk.filter((item) => {
    const q = searchProdukQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      item.nama_barang.toLowerCase().includes(q) || item.kategori.toLowerCase().includes(q)
    );
  });

  const selectedProdukObj = produk.find((p) => p.id === Number(selectedProdukId));

  return (
    <div className="space-y-6">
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
            Semua Billing ({units.length})
          </button>
          <button
            onClick={() => setFilterStatus('main')}
            className={`px-3.5 py-1.5 rounded-lg transition ${
              filterStatus === 'main'
                ? 'bg-rose-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Belum Lunas ({units.filter((u) => u.status === 'main').length})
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
            onClick={onGoToStok}
            className="flex items-center gap-2 text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 px-3.5 py-2 rounded-xl transition"
          >
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            {stokMenipisCount} produk F&B menipis — Ajukan belanja
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredUnits.map((unit) => {
          const isAktif = unit.status === 'main';
          const durasiJam = unit.durasi_paket_jam || 1;
          const biayaPS = isAktif ? durasiJam * unit.tarif_per_jam : 0;
          const pesananUnit = pesananAktif.filter((p) => p.unit_id === unit.id);
          const totalFnB = pesananUnit.reduce((sum, p) => sum + p.subtotal, 0);
          const totalTagihan = biayaPS + totalFnB;

          return (
            <div
              key={unit.id}
              className={`rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                isAktif
                  ? 'bg-white border-rose-300 shadow-lg shadow-rose-100/60 ring-1 ring-rose-300/40'
                  : 'bg-white border-slate-200 shadow-xs hover:shadow-md'
              }`}
            >
              <div>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <span className="inline-block px-2.5 py-0.5 rounded-md bg-indigo-50 text-xs font-bold uppercase tracking-wider text-indigo-600 mb-1">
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
                      isAktif ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {isAktif ? '● BELUM LUNAS' : 'KOSONG'}
                  </span>
                </div>

                {isAktif ? (
                  <div className="space-y-4">
                    <div className="bg-indigo-50/70 rounded-xl p-3.5 border border-indigo-200/80 flex items-center justify-between">
                      <div>
                        <p className="text-[11px] font-semibold text-indigo-700 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" /> Durasi Sewa PS
                        </p>
                        <p className="text-base font-extrabold text-slate-900 mt-0.5">
                          {durasiJam} Jam{' '}
                          <span className="text-xs font-semibold text-indigo-700">
                            ({formatRp(biayaPS)})
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedUnitDurasi(unit);
                          setInputJam(durasiJam);
                        }}
                        className="px-2.5 py-1.5 bg-white hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-semibold flex items-center gap-1 transition"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Ubah Jam
                      </button>
                    </div>

                    <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200/80">
                      <div className="flex items-center justify-between mb-2.5">
                        <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                          <ShoppingBag className="w-3.5 h-3.5 text-amber-600" />
                          Pesanan F&B ({pesananUnit.length})
                        </span>
                        <button
                          onClick={() => openOrderModal(unit)}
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
                      <div>
                        <span className="block text-[11px] font-bold uppercase text-rose-600">
                          Status: Belum Lunas
                        </span>
                        <span className="text-xs text-slate-500">Total Tagihan Billing:</span>
                      </div>
                      <span className="text-xl font-extrabold text-slate-900">
                        {formatRp(totalTagihan)}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="py-12 text-center bg-slate-50/70 rounded-xl border border-dashed border-slate-200 text-slate-400 text-xs">
                    Billing #{unit.id} kosong — siap digunakan
                  </div>
                )}
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100">
                {!isAktif ? (
                  <button
                    onClick={() => {
                      setSelectedUnitDurasi(unit);
                      setInputJam(1);
                    }}
                    className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl flex items-center justify-center gap-2 shadow-sm transition"
                  >
                    <Play className="w-4 h-4" /> Buka Billing #{unit.id}
                  </button>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      onClick={() => openOrderModal(unit)}
                      className="py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition"
                    >
                      <Coffee className="w-4 h-4" /> Input F&B
                    </button>
                    <button
                      onClick={() => handleLunasiBilling(unit)}
                      className="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Bayar Lunas
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Input / Ubah Durasi Jam Billing */}
      {selectedUnitDurasi && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleSimpanDurasiBilling}
            className="bg-white border border-slate-200 shadow-2xl rounded-2xl p-6 w-full max-w-md space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {selectedUnitDurasi.status === 'main' ? 'Ubah Durasi' : 'Buka'} Billing #
                  {selectedUnitDurasi.id}
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedUnitDurasi.nama_unit} ({selectedUnitDurasi.tipe_konsol} •{' '}
                  {formatRp(selectedUnitDurasi.tarif_per_jam)}/jam)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUnitDurasi(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-2">
                Pilih Cepat Paket Jam
              </label>
              <div className="grid grid-cols-5 gap-2 mb-3">
                {[1, 2, 3, 4, 5].map((jam) => (
                  <button
                    key={jam}
                    type="button"
                    onClick={() => setInputJam(jam)}
                    className={`py-2 rounded-xl text-xs font-bold border transition ${
                      inputJam === jam
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {jam} Jam
                  </button>
                ))}
              </div>

              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Atau Ketik Jumlah Jam Manual
              </label>
              <input
                type="number"
                min={1}
                max={24}
                required
                value={inputJam}
                onChange={(e) => setInputJam(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-bold text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600">Subtotal Sewa PS:</span>
              <span className="text-base font-extrabold text-indigo-600">
                {formatRp((inputJam || 0) * selectedUnitDurasi.tarif_per_jam)}
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedUnitDurasi(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-medium"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow-sm"
              >
                {submitting ? 'Menyimpan...' : 'Simpan Billing (Belum Lunas)'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Input F&B dengan Searchable Dropdown */}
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
                    Input Pesanan — Billing #{selectedUnitOrder.id}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {selectedUnitOrder.nama_unit} ({selectedUnitOrder.tipe_konsol}) • Status: Belum
                    Lunas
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
              {/* Searchable Dropdown Produk */}
              <div className="relative">
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Cari & Pilih Makanan / Minuman
                </label>

                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Ketik nama makanan/minuman untuk mencari..."
                    value={searchProdukQuery}
                    onFocus={() => setDropdownOpen(true)}
                    onChange={(e) => {
                      setSearchProdukQuery(e.target.value);
                      setSelectedProdukId('');
                      setDropdownOpen(true);
                    }}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-10 pr-16 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-amber-500 focus:outline-none"
                  />

                  <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    {(searchProdukQuery || selectedProdukId) && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchProdukQuery('');
                          setSelectedProdukId('');
                          setDropdownOpen(true);
                        }}
                        className="p-1 text-slate-400 hover:text-slate-700"
                        title="Reset pilihan"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDropdownOpen((prev) => !prev)}
                      className="p-1 text-slate-400 hover:text-slate-700"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Badge produk terpilih */}
                {selectedProdukObj && !dropdownOpen && (
                  <div className="mt-1.5 px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-center justify-between">
                    <span>
                      Dipilih: <b>{selectedProdukObj.nama_barang}</b> (
                      {formatRp(selectedProdukObj.harga_jual)})
                    </span>
                    <span className="font-semibold">Stok: {selectedProdukObj.stok}</span>
                  </div>
                )}

                {/* Daftar hasil pencarian dropdown */}
                {dropdownOpen && (
                  <div className="mt-1.5 max-h-48 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-lg divide-y divide-slate-100 z-20">
                    {filteredProdukDropdown.length === 0 ? (
                      <div className="px-3.5 py-4 text-xs text-slate-400 text-center">
                        Produk &ldquo;{searchProdukQuery}&rdquo; tidak ditemukan.
                      </div>
                    ) : (
                      filteredProdukDropdown.map((item) => {
                        const habis = item.stok <= 0;
                        const isSelected = Number(selectedProdukId) === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            disabled={habis}
                            onClick={() => {
                              setSelectedProdukId(item.id);
                              setSearchProdukQuery(item.nama_barang);
                              setDropdownOpen(false);
                            }}
                            className={`w-full text-left px-3.5 py-2.5 text-xs flex items-center justify-between transition ${
                              habis
                                ? 'bg-slate-50 text-slate-400 cursor-not-allowed'
                                : isSelected
                                ? 'bg-amber-50 text-amber-900 font-semibold'
                                : 'hover:bg-slate-50 text-slate-800'
                            }`}
                          >
                            <div>
                              <span
                                className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold mr-1.5 ${
                                  item.kategori.toLowerCase() === 'drink'
                                    ? 'bg-sky-50 text-sky-700'
                                    : 'bg-orange-50 text-orange-700'
                                }`}
                              >
                                {item.kategori}
                              </span>
                              <span className="font-semibold">{item.nama_barang}</span>
                            </div>
                            <div className="text-right shrink-0 ml-2">
                              <span className="font-bold text-amber-700">
                                {formatRp(item.harga_jual)}
                              </span>
                              <span
                                className={`block text-[10px] ${
                                  habis ? 'text-rose-600 font-bold' : 'text-slate-400'
                                }`}
                              >
                                {habis ? 'Habis' : `Stok: ${item.stok}`}
                              </span>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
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
                {submitting ? 'Menyimpan...' : `+ Masukkan ke Billing #${selectedUnitOrder.id}`}
              </button>
            </form>

            <div className="pt-3 border-t border-slate-100">
              <p className="text-xs font-bold text-slate-600 mb-2">
                Tagihan F&B Belum Lunas di Billing #{selectedUnitOrder.id}:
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