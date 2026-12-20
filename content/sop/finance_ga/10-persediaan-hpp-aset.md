---
title: Persediaan, HPP & aset tetap
---

Bab ini mengatur audit persediaan dan HPP, penelusuran anomali, koreksi penyesuaian persediaan, pembayaran pekerjaan pesanan, dan pencatatan serta audit aset tetap.

### Audit persediaan dan HPP
Audit adalah pemeriksaan dan evaluasi pekerjaan, data, atau laporan untuk memastikan semuanya benar, sesuai prosedur, dan bebas kesalahan atau kecurangan. Tujuannya memastikan pekerjaan sesuai SOP, menemukan kesalahan atau risiko, meningkatkan kualitas kerja, dan menjaga transparansi dan kepercayaan.

Objektif audit persediaan:

- Nilai persediaan tidak terlalu besar atau kecil.

- Nilai persediaan aktual.

- Biaya satuan sesuai dengan data aktual.

- Harga jual sesuai dengan standar.

#### Prosedur A: Monitoring HPP
1. Buka menu Laporan, Daftar Laporan, Penjualan, Monitoring HPP (gambar 1).

2. Pilih kategori dan barang, lalu Tampilkan (gambar 2).

3. Cek HPP yang anomali dari standar (gambar 3).

4. Bandingkan hasil monitoring dengan harga raw material.

<img src="img/f0077-14.webp" alt="" loading="lazy">

_Gambar 8.5-1 Monitoring HPP (gambar 1 dari 4)_

<img src="img/f0078-00.webp" alt="" loading="lazy">

_Gambar 8.5-1 Monitoring HPP (gambar 2 dari 4)_

<img src="img/f0078-02.webp" alt="" loading="lazy">

_Gambar 8.5-1 Monitoring HPP (gambar 3 dari 4)_

<img src="img/f0079-00.webp" alt="" loading="lazy">

_Gambar 8.5-1 Monitoring HPP (gambar 4 dari 4)_

Standar:

|**Item**|**Standar**|
|---|---|
|HPP produk Official|5% sampai 45%|
|HPP produk Diamonds|5% sampai 90%|
|HPP atau biaya satuan|Sesuai harga beli di invoice pembelian|

Monitoring HPP baru muncul bila sudah ada faktur penjualan. Biaya satuan dihitung dari faktur pembelian, pembayaran pembelian, dan penyelesaian pekerjaan, bukan dari harga jual yang ada di Barang dan Jasa (gambar 4).

#### Prosedur B: Menelusuri HPP anomali
1. Buka Persediaan, pilih Barang dan Jasa (gambar 1 pada Gambar 8.5-2).

2. Cek mutasi barang dari 01/01/1000 sampai hari ini (gambar 2).

3. Cek data anomali, yaitu lebih tinggi atau lebih rendah dari nilai satuan. Nilai satuan adalah HPP yang diambil dari faktur pembelian terakhir (ditelusuri dari pembayaran, penerimaan, produksi atau pekerjaan, penyesuaian stok, dan pesanan pembelian) serta penyelesaian pekerjaan atau produksi terakhir (gambar 3).

4. Klik data yang anomali, lalu cek penyelesaian pesanan (gambar 4).

5. Klik nomor pekerjaan untuk cek ulang di Pekerjaan Pesanan (produksi) (gambar 1 pada Gambar 8.5-3). Ini berarti barang masuk FG inhouse untuk produksi. Kuantitas gram harus sama dengan harga beli.

6. Klik raw material, lalu kode raw material (gambar 2).

7. Pilih mutasi barang yang dicek dari tanggal 01/01/1000 (gambar 3).

8. Cek penerimaan barang terakhir (gambar 4).

9. Salin nomor PO penerimaan barang (gambar 1 pada Gambar 8.5-4).

10. Buka Pembelian, pilih Pesanan Pembelian (gambar 2), lalu cari nomor PO (gambar 3).

11. Cek harga beli raw material dan FG outhouse sesuai penyelesaian pesanan; harus sama dengan invoice aktual (gambar 4). Invoice aktual dicek dari: keterangan ID order di website 1688; invoice tracking 1688 Zupa Purchasing; data lama sheet 1688 Database PDP SKU New Impor bagian main data FG dan main data RM; data pembelian lokal lama (Purchasing Lokal Worksheets); data finance sheets lama 2024.

12. Bila ada yang tidak sesuai, tarik faktur pembelian dan pembayaran, lalu minta purchasing mengganti sesuai harga di invoice.

13. Setelah diperbarui, cek ulang.

14. Minta tim produksi atau stok memperbarui semua penyelesaian pekerjaan dengan PO pembelian raw material tersebut.

15. HPP atau biaya satuan berubah otomatis.

<img src="img/f0080-00.webp" alt="" loading="lazy">

_Gambar 8.5-2 Telusuri HPP, langkah 1 sampai 4 (gambar 1 dari 4)_

<img src="img/f0080-02.webp" alt="" loading="lazy">

_Gambar 8.5-2 Telusuri HPP, langkah 1 sampai 4 (gambar 2 dari 4)_

<img src="img/f0080-04.webp" alt="" loading="lazy">

_Gambar 8.5-2 Telusuri HPP, langkah 1 sampai 4 (gambar 3 dari 4)_

<img src="img/f0080-06.webp" alt="" loading="lazy">

_Gambar 8.5-2 Telusuri HPP, langkah 1 sampai 4 (gambar 4 dari 4)_

<img src="img/f0081-00.webp" alt="" loading="lazy">

_Gambar 8.5-3 Telusuri HPP, langkah 5 sampai 8 (gambar 1 dari 4)_

<img src="img/f0081-02.webp" alt="" loading="lazy">

_Gambar 8.5-3 Telusuri HPP, langkah 5 sampai 8 (gambar 2 dari 4)_

<img src="img/f0081-04.webp" alt="" loading="lazy">

_Gambar 8.5-3 Telusuri HPP, langkah 5 sampai 8 (gambar 3 dari 4)_

<img src="img/f0082-00.webp" alt="" loading="lazy">

_Gambar 8.5-3 Telusuri HPP, langkah 5 sampai 8 (gambar 4 dari 4)_

<img src="img/f0082-02.webp" alt="" loading="lazy">

_Gambar 8.5-4 Telusuri HPP, langkah 9 sampai 11 (gambar 1 dari 4)_

<img src="img/f0082-04.webp" alt="" loading="lazy">

_Gambar 8.5-4 Telusuri HPP, langkah 9 sampai 11 (gambar 2 dari 4)_

<img src="img/f0083-00.webp" alt="" loading="lazy">

_Gambar 8.5-4 Telusuri HPP, langkah 9 sampai 11 (gambar 3 dari 4)_

<img src="img/f0083-02.webp" alt="" loading="lazy">

_Gambar 8.5-4 Telusuri HPP, langkah 9 sampai 11 (gambar 4 dari 4)_

#### Risiko kesalahan dan solusi
|**Kesalahan**|**Solusi**|
|---|---|
|PO pembelian salah input harga beli per gramasi atau per pcs|Input ulang kuantitas dan nominal di pesanan pembelian; tarik faktur pembelian dan pembayaran pembelian; tarik penerimaan pembelian; update ulang penyelesaian pekerjaan; input ulang penerimaan, faktur, dan pembayaran|
|Penyelesaian pekerjaan salah input raw material produksi|Salin data penyelesaian pekerjaan; minta tim produksi dan stok input ulang raw material di nomor pekerjaan pesanan dan input ulang penyelesaian pesanan|
|Harga jual salah input|Tarik data dari Barang dan Jasa, impor, sesuaikan harga; kirim Excel ke admin dan finance untuk mengganti harga di marketplace dan Accurate|
|Pekerjaan pesanan menimbulkan beban selisih proses persediaan|Input ulang kuantitas dan nominal di PO pesanan pembelian (purchasing); kirim nomor penyelesaian pekerjaan dari raw material PO ke tim produksi dan stok untuk input ulang|
|Penyesuaian persediaan salah input per 1 Januari 2025 (saat pindah data Excel ke Accurate)|Langsung ubah nilai penyesuaian persediaan; telusuri lewat Prosedur C|

#### Prosedur C: Cek penyesuaian persediaan lewat rincian jurnal akun
1. Buka Daftar Laporan, pilih Buku Besar, lalu Rincian Jurnal Akun (gambar 1 pada Gambar 8.5-5).

2. Pilih tanggal dari sampai dengan (gambar 2).

3. Klik Kolom, pilih parameter kolom, Tambah, ketik nama akun di bagian Nilai, Simpan, lalu Tampilkan (gambar 3).

4. Pilih Modifikasi (gambar 4).

5. Pilih Grup, klik Tambah (gambar 1 pada Gambar 8.5-6).

6. Pilih tanggal, klik Simpan (gambar 2).

7. Untuk cek kurs selain IDR: Modifikasi, centang variabel nilai per mata uang dan variabel kurs. Untuk filter tipe transaksi: Modifikasi, tab Penyaringan, ikon plus, kolom Tipe Transaksi, operator Adalah, centang Transfer Bank, Simpan (gambar 3).

8. Cocokkan dengan mutasi atau rekening koran aktual: KlikBCA, kartu kredit BCA, SeaBank.

9. Cocokkan dengan data marketplace. TikTok: dashboard, Keuangan, Penarikan dana, pilih rentang tanggal, lalu Ekspor (gambar 1 dan 2 pada Gambar 8.5-7). Shopee: Keuangan, Saldo Saya, pilih tanggal, pilih transaksi keluar, Terapkan, lalu Export dan Download (gambar 3 sampai 5).

<img src="img/f0084-01.webp" alt="" loading="lazy">

_Gambar 8.5-5 Rincian jurnal akun, langkah 1 sampai 4 (gambar 1 dari 4)_

<img src="img/f0084-03.webp" alt="" loading="lazy">

_Gambar 8.5-5 Rincian jurnal akun, langkah 1 sampai 4 (gambar 2 dari 4)_

<img src="img/f0085-00.webp" alt="" loading="lazy">

_Gambar 8.5-5 Rincian jurnal akun, langkah 1 sampai 4 (gambar 3 dari 4)_

<img src="img/f0085-02.webp" alt="" loading="lazy">

_Gambar 8.5-5 Rincian jurnal akun, langkah 1 sampai 4 (gambar 4 dari 4)_

<img src="img/f0085-04.webp" alt="" loading="lazy">

_Gambar 8.5-6 Rincian jurnal akun, langkah 5 sampai 7 (gambar 1 dari 3)_

<img src="img/f0086-00.webp" alt="" loading="lazy">

_Gambar 8.5-6 Rincian jurnal akun, langkah 5 sampai 7 (gambar 2 dari 3)_

<img src="img/f0086-02.webp" alt="" loading="lazy">

_Gambar 8.5-6 Rincian jurnal akun, langkah 5 sampai 7 (gambar 3 dari 3)_

#### Prosedur D: Pembayaran pekerjaan pesanan bulanan
Dilakukan setiap tanggal 1 awal bulan oleh tim stok atau produksi.

1. Buka Persediaan, pilih Pekerjaan Pesanan (gambar 1).

2. Pilih seluruh pekerjaan pesanan pada bulan tersebut, lalu Proses dan Pembayaran (gambar 2).

3. Pilih Kas atau Bank, Bank BCA (gambar 3).

4. Pilih Cetak dan kirim ke N+1 untuk diproses pembayarannya.

Jurnal biaya admin online Shopee dan TikTok terbentuk otomatis.

<img src="img/f0087-00.webp" alt="" loading="lazy">

_Gambar 8.5-8 Pembayaran pekerjaan pesanan (gambar 1 dari 3)_

<img src="img/f0087-02.webp" alt="" loading="lazy">

_Gambar 8.5-8 Pembayaran pekerjaan pesanan (gambar 2 dari 3)_

<img src="img/f0087-04.webp" alt="" loading="lazy">

_Gambar 8.5-8 Pembayaran pekerjaan pesanan (gambar 3 dari 3)_

### Aset tetap
Pencatatan aset tetap memakai tiga langkah berurutan: data barang dan jasa, faktur pembelian dengan transaksi aktiva tetap, lalu data di menu Aset Tetap. Penyusutan terjurnal otomatis lewat proses akhir bulan. **Pastikan klik proses akhir bulan di accurate secara rutin.**

#### Prosedur E: Membeli aset tetap baru
1. Bila barang belum ada, input dulu di Barang dan Jasa: Persediaan, Barang dan Jasa (gambar 1 pada Gambar 8.5-9); isi nama barang, kategori barang, jenis barang, dan satuan (gambar 2); pilih Simpan. Aturannya sama dengan SP-04.

2. Buka Pembelian, Faktur Pembelian; input nama barang dengan transaksi aktiva tetap (gambar 1 pada Gambar 8.5-10).

3. Isi dokumen dengan nota, invoice, atau screenshot bukti (gambar 2).

4. Pilih Cetak dan kirim ke N+1 sebagai approval (gambar 3).

5. Buka Aset Tetap, pilih Aset Tetap (gambar 1 pada Gambar 8.5-11).

6. Pilih Data Baru. Input metode penyusutan garis lurus, akun aset, akun akumulasi penyusutan, akun beban penyusutan, kuantitas dan umur aset, dan kategori aset (gambar 2 dan 3).

7. Pilih akun pembelian aset dengan jumlah sesuai harga pembelian (gambar 4).

8. Pilih Dokumen dan isi sesuai invoice, nota, atau screenshot pembelian (gambar 5), lalu Simpan.

Ulangi langkah yang sama untuk setiap aset yang dibeli.

<img src="img/f0088-12.webp" alt="" loading="lazy">

_Gambar 8.5-9 Data barang dan jasa untuk aset (gambar 1 dari 2)_

<img src="img/f0088-14.webp" alt="" loading="lazy">

_Gambar 8.5-9 Data barang dan jasa untuk aset (gambar 2 dari 2)_

<img src="img/f0089-00.webp" alt="" loading="lazy">

_Gambar 8.5-10 Faktur pembelian aktiva tetap (gambar 1 dari 3)_

<img src="img/f0089-02.webp" alt="" loading="lazy">

_Gambar 8.5-10 Faktur pembelian aktiva tetap (gambar 2 dari 3)_

<img src="img/f0089-04.webp" alt="" loading="lazy">

_Gambar 8.5-10 Faktur pembelian aktiva tetap (gambar 3 dari 3)_

<img src="img/f0090-00.webp" alt="" loading="lazy">

_Gambar 8.5-11 Data aset tetap (gambar 1 dari 5)_

<img src="img/f0090-02.webp" alt="" loading="lazy">

_Gambar 8.5-11 Data aset tetap (gambar 2 dari 5)_

<img src="img/f0090-04.webp" alt="" loading="lazy">

_Gambar 8.5-11 Data aset tetap (gambar 3 dari 5)_

<img src="img/f0091-00.webp" alt="" loading="lazy">

_Gambar 8.5-11 Data aset tetap (gambar 4 dari 5)_

<img src="img/f0091-02.webp" alt="" loading="lazy">

_Gambar 8.5-11 Data aset tetap (gambar 5 dari 5)_

#### Prosedur F: Input aset tetap lama
1. Buka Aset Tetap, Aset Tetap (gambar 1 pada Gambar 8.5-12).

2. Isi nama, tanggal beli, dan tanggal pakai.

3. Input metode penyusutan garis lurus; akun aset, akun akumulasi penyusutan, akun beban penyusutan; kuantitas dan umur aset; kategori aset (lihat gambar 2 dan 3 pada Gambar 8.5-11).

4. Isi akun: Modal disetor, biaya ongkos kirim (bila ada), dan biaya admin (bila ada) (gambar 2 pada Gambar 8.5-12).

5. Pilih Simpan.

<img src="img/f0092-00.webp" alt="" loading="lazy">

_Gambar 8.5-12 Input aset tetap lama (gambar 1 dari 2)_

<img src="img/f0092-02.webp" alt="" loading="lazy">

_Gambar 8.5-12 Input aset tetap lama (gambar 2 dari 2)_

#### Prosedur G: Proses akhir bulan (penyusutan)
##### Dilakukan setiap akhir bulan.
1. Buka menu Perusahaan, pilih Proses Akhir Bulan (gambar 1 pada Gambar 8.5-13).

2. Pilih bulan (gambar 2), lalu Simpan (gambar 3).

3. Pengecekan: buka Buku Besar, Jurnal Umum (gambar 1 pada Gambar 8.5-14).

4. Pilih tipe transaksi Proses Akhir Bulan dan Proses Akhir Bulan (penyusutan) (gambar 2). Data ini adalah penyusutan yang terjurnal otomatis oleh Accurate.

<img src="img/f0093-00.webp" alt="" loading="lazy">

_Gambar 8.5-13 Proses akhir bulan (gambar 1 dari 3)_

<img src="img/f0093-02.webp" alt="" loading="lazy">

_Gambar 8.5-13 Proses akhir bulan (gambar 2 dari 3)_

<img src="img/f0093-04.webp" alt="" loading="lazy">

_Gambar 8.5-13 Proses akhir bulan (gambar 3 dari 3)_

<img src="img/f0094-00.webp" alt="" loading="lazy">

_Gambar 8.5-14 Pengecekan jurnal penyusutan (gambar 1 dari 2)_

<img src="img/f0094-02.webp" alt="" loading="lazy">

_Gambar 8.5-14 Pengecekan jurnal penyusutan (gambar 2 dari 2)_

#### Prosedur H: Aset hilang, rusak, atau dijual
1. Pilih menu Aset, Disposisi Aset Tetap (gambar 1).

2. Pilih akun laba atau rugi dan tambahkan catatan. Bila dijual, centang Dijual, lalu input harga dan akun yang menerima dana (gambar 2 dan 3).

3. Input dokumen bila diperlukan, misalnya nota penjualan atau foto kerusakan (gambar 4).

4. Pilih Save.

<img src="img/f0095-00.webp" alt="" loading="lazy">

_Gambar 8.5-15 Disposisi aset tetap (gambar 1 dari 4)_

<img src="img/f0095-02.webp" alt="" loading="lazy">

_Gambar 8.5-15 Disposisi aset tetap (gambar 2 dari 4)_

<img src="img/f0095-04.webp" alt="" loading="lazy">

_Gambar 8.5-15 Disposisi aset tetap (gambar 3 dari 4)_

<img src="img/f0096-00.webp" alt="" loading="lazy">

_Gambar 8.5-15 Disposisi aset tetap (gambar 4 dari 4)_

#### Prosedur I: Audit aset tetap
Dilakukan bila **diminta** N+1.

1. Buka Aset Tetap, Aset Tetap (gambar 1).

2. Pilih Ekspor, lalu Ekspor Excel (gambar 2).

3. Cetak Excel tersebut dan cek seluruh aset di setiap sudut kantor (gambar 3).

<img src="img/f0096-07.webp" alt="" loading="lazy">

_Gambar 8.5-16 Audit aset tetap (gambar 1 dari 3)_

<img src="img/f0097-00.webp" alt="" loading="lazy">

_Gambar 8.5-16 Audit aset tetap (gambar 2 dari 3)_

<img src="img/f0097-02.webp" alt="" loading="lazy">

_Gambar 8.5-16 Audit aset tetap (gambar 3 dari 3)_
