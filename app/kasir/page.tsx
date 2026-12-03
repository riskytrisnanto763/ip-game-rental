'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import BillingGrid, { UnitPS, ProdukStok, PesananBilling } from './BillingGrid';
import OrderNonBilling from './OrderNonBilling';
import StokPengajuanKasir, { PengajuanBelanja } from './StokPengajuanKasir';
import { Gamepad2, ShoppingCart, Package, LogOut, Menu, X } from 'lucide-react';

export default function KasirPage() {
  const [activeMenu, setActiveMenu] = useState<'billing' | 'non_billing' | 'stok_pengajuan'>(
    'billing'
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [units, setUnits] = useState<UnitPS[]>([]);
  const [produk, setProduk] = useState<ProdukStok[]>([]);
  const [pesananAktif, setPesananAktif] = useState<PesananBilling[]>([]);
  const [pengajuanList, setPengajuanList] = useState<PengajuanBelanja[]>([]);
  const [loading, setLoading] = useState(true);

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

  const handleLogout = () => {
    localStorage.removeItem('ipgame_role');
    localStorage.removeItem('ipgame_name');
    sessionStorage.clear();
    window.location.href = '/';
  };

  const stokMenipisCount = produk.filter((p) => p.stok <= 5).length;

  const menuItems = [
    {
      id: 'billing' as const,
      label: 'Billing & Sewa PS',
      desc: 'Tagihan per nomor billing',
      icon: Gamepad2,
      activeColor: 'bg-indigo-600 text-white shadow-sm',
    },
    {
      id: 'non_billing' as const,
      label: 'Order Luar Billing',
      desc: 'Jual F&B langsung / takeaway',
      icon: ShoppingCart,
      activeColor: 'bg-amber-500 text-white shadow-sm',
    },
    {
      id: 'stok_pengajuan' as const,
      label: 'Stok & Pengajuan',
      desc: 'Sisa stok & lapor belanja',
      icon: Package,
      badge: stokMenipisCount > 0 ? stokMenipisCount : undefined,
      activeColor: 'bg-emerald-600 text-white shadow-sm',
    },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-700 flex items-center justify-center font-medium">
        Memuat panel kasir...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden"
        />
      )}

      {/* SIDEBAR KIRI KASIR */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-68 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-indigo-600 rounded-xl shadow-xs">
                <Gamepad2 className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-base font-bold text-slate-900 leading-tight">IP Game Rental</h1>
                <span className="text-[11px] font-semibold text-indigo-600">Panel Kasir</span>
              </div>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden text-slate-400 hover:text-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-3.5 space-y-1.5">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeMenu === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveMenu(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full text-left px-3.5 py-3 rounded-xl flex items-center justify-between transition ${
                    isActive
                      ? item.activeColor
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-5 h-5 shrink-0" />
                    <div>
                      <div className="text-sm font-semibold leading-tight">{item.label}</div>
                      <div
                        className={`text-[10px] mt-0.5 ${
                          isActive ? 'text-white/80' : 'text-slate-400'
                        }`}
                      >
                        {item.desc}
                      </div>
                    </div>
                  </div>
                  {item.badge !== undefined && (
                    <span
                      className={`px-2 py-0.5 text-xs rounded-full font-bold ${
                        isActive ? 'bg-white text-emerald-700' : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-100">
          <button
            onClick={handleLogout}
            className="w-full py-2.5 px-4 bg-slate-50 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-slate-700 hover:text-rose-600 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition"
          >
            <LogOut className="w-4 h-4" /> Keluar Akun
          </button>
        </div>
      </aside>

      {/* KONTEN UTAMA KANAN */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 md:px-8 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h2 className="text-base md:text-lg font-bold text-slate-900">
              {menuItems.find((m) => m.id === activeMenu)?.label}
            </h2>
          </div>
          <span className="text-xs font-medium text-slate-500 hidden sm:inline">
            IP Game Rental • Operasional Kasir
          </span>
        </header>

        <main className="p-4 md:p-8 max-w-7xl w-full mx-auto">
          {activeMenu === 'billing' && (
            <BillingGrid
              units={units}
              produk={produk}
              pesananAktif={pesananAktif}
              stokMenipisCount={stokMenipisCount}
              onRefresh={refreshData}
              onGoToStok={() => setActiveMenu('stok_pengajuan')}
            />
          )}

          {activeMenu === 'non_billing' && (
            <OrderNonBilling produk={produk} onRefresh={refreshData} />
          )}

          {activeMenu === 'stok_pengajuan' && (
            <StokPengajuanKasir
              produk={produk}
              pengajuanList={pengajuanList}
              onRefresh={refreshData}
            />
          )}
        </main>
      </div>
    </div>
  );
}