'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import LaporanKeuangan, { TransaksiKeuangan } from './LaporanKeuangan';
import PersetujuanBelanja, { PengajuanBelanjaOwner } from './PersetujuanBelanja';
import KelolaUnitPS, { UnitPSOwner } from './KelolaUnitPS';
import KelolaProduk, { ProdukOwner } from './KelolaProduk';
import KelolaPengguna, { PenggunaOwner } from './KelolaPengguna';
import {
  ShieldCheck,
  Wallet,
  ClipboardCheck,
  Gamepad2,
  Package,
  Users,
  LogOut,
  ExternalLink,
  Menu,
  X,
} from 'lucide-react';

export default function OwnerPage() {
  const [activeTab, setActiveTab] = useState<
    'keuangan' | 'pengajuan' | 'units' | 'produk' | 'pengguna'
  >('keuangan');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const [units, setUnits] = useState<UnitPSOwner[]>([]);
  const [produk, setProduk] = useState<ProdukOwner[]>([]);
  const [transaksi, setTransaksi] = useState<TransaksiKeuangan[]>([]);
  const [penggunaList, setPenggunaList] = useState<PenggunaOwner[]>([]);
  const [pengajuanList, setPengajuanList] = useState<PengajuanBelanjaOwner[]>([]);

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

  const handleLogout = () => {
    localStorage.removeItem('ipgame_role');
    localStorage.removeItem('ipgame_name');
    sessionStorage.clear();
    window.location.href = '/';
  };

  const pengajuanMenungguCount = pengajuanList.filter((p) => p.status === 'menunggu').length;

  const menuItems = [
    {
      id: 'keuangan' as const,
      label: 'Laporan Keuangan',
      desc: 'Arus kas & laba bulanan',
      icon: Wallet,
      activeColor: 'bg-emerald-600 text-white shadow-sm',
    },
    {
      id: 'pengajuan' as const,
      label: 'Pengajuan Belanja',
      desc: 'Persetujuan restock kasir',
      icon: ClipboardCheck,
      badge: pengajuanMenungguCount > 0 ? pengajuanMenungguCount : undefined,
      activeColor: 'bg-violet-600 text-white shadow-sm',
    },
    {
      id: 'units' as const,
      label: 'Unit PlayStation',
      desc: `${units.length} unit terdaftar`,
      icon: Gamepad2,
      activeColor: 'bg-indigo-600 text-white shadow-sm',
    },
    {
      id: 'produk' as const,
      label: 'Stok Food & Drink',
      desc: `${produk.length} item menu`,
      icon: Package,
      activeColor: 'bg-amber-500 text-white shadow-sm',
    },
    {
      id: 'pengguna' as const,
      label: 'Pengguna & PIN',
      desc: `${penggunaList.length} akun akses`,
      icon: Users,
      activeColor: 'bg-sky-600 text-white shadow-sm',
    },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-700 flex items-center justify-center font-medium">
        Memuat dashboard owner...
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

      {/* SIDEBAR KIRI OWNER */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-68 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-600 rounded-xl shadow-xs">
                <ShieldCheck className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-base font-bold text-slate-900 leading-tight">IP Game Rental</h1>
                <span className="text-[11px] font-semibold text-emerald-600">Dashboard Owner</span>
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
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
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
                        isActive ? 'bg-white text-violet-700' : 'bg-rose-100 text-rose-700'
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

        <div className="p-4 border-t border-slate-100 space-y-2">
          <button
            onClick={() => (window.location.href = '/kasir')}
            className="w-full py-2.5 px-4 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Buka Panel Kasir
          </button>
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
              {menuItems.find((m) => m.id === activeTab)?.label}
            </h2>
          </div>
          <span className="text-xs font-medium text-slate-500 hidden sm:inline">
            IP Game Rental • Manajemen Owner
          </span>
        </header>

        <main className="p-4 md:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'keuangan' && (
            <LaporanKeuangan transaksi={transaksi} onRefresh={refreshAllData} />
          )}

          {activeTab === 'pengajuan' && (
            <PersetujuanBelanja
              pengajuanList={pengajuanList}
              produk={produk}
              onRefresh={refreshAllData}
            />
          )}

          {activeTab === 'units' && <KelolaUnitPS units={units} onRefresh={refreshAllData} />}

          {activeTab === 'produk' && <KelolaProduk produk={produk} onRefresh={refreshAllData} />}

          {activeTab === 'pengguna' && (
            <KelolaPengguna penggunaList={penggunaList} onRefresh={refreshAllData} />
          )}
        </main>
      </div>
    </div>
  );
}