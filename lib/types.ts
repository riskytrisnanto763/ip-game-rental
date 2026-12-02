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

export interface Transaksi {
  id: number;
  jenis: 'pemasukan_ps' | 'pemasukan_fnb' | 'pengeluaran';
  keterangan: string;
  nominal: number;
  tanggal: string;
}

export const formatRp = (angka: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(angka);