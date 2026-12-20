---
title: Stok: cek HPP, data analisa & SLA
---

Accurate [tutorial cek
hpp](https://drive.google.com/open?id=1aNZP4xXCrAL7oWufd48rhK-s9F7211hj)

1.  Daftar laporan

<img src="img/image64.webp" alt="" loading="lazy">

2.  Menu persediaan -\> Nilai persediaan

<img src="img/image16.webp" alt="" loading="lazy">

3.  Per tanggal hari ini. Kategori: semua kategori. Klik
    tampilkan<img src="media/media/image196.png"
    style="width:6.26772in;height:3.91667in" />

4.  Cek modifikasi

<img src="img/image161.webp" alt="" loading="lazy">

6\. Klik dua kali bagian **Kolom Strip Khusus 1**

<img src="img/image230.webp" alt="" loading="lazy">

7\. Klik icon pengaturan di kolom strip khusus 1

<img src="img/image251.webp" alt="" loading="lazy">

8\. Input
**<mark>\$F{inventoryValue.quantity}.compareTo(BigDecimal.ZERO)
== 0 ? BigDecimal.ZERO :
\$F{inventoryValue.amount}.divide(\$F{inventoryValue.quantity}, 6,
RoundingMode.DOWN)</mark>**

<img src="img/image151.webp" alt="" loading="lazy">

9\. Ke bagian **analisa**

<img src="img/image257.webp" alt="" loading="lazy">

10\. Pilih **data analisa**

11\. Isi kolom **analisa = kolom strip khusus 1**  
Isi jenis **perhitungan = total nilai**

Klik simpan

<img src="img/image116.webp" alt="" loading="lazy">

12\. Centang **“lebar kertas
fleksibel”**<img src="img/image45.webp" alt="" loading="lazy">

13\. Klik kolom analisa

<img src="img/image278.webp" alt="" loading="lazy">

14\. Ganti **kolom analisa = kolom strip khusus
1**<img src="img/image82.webp" alt="" loading="lazy">

<mark>Stok dalam Industri Retail: Jantung dari
Bisnis</mark>

<mark>Stok dalam industri retail adalah semua barang yang
dimiliki oleh suatu toko atau perusahaan retail, mulai dari bahan mentah
hingga produk jadi yang siap dijual kepada konsumen.</mark>

<mark>\_\_\_**  
Data dari detsy:**</mark>

1.  <mark>Inventory by product</mark>

2.  <mark>Sales by variant</mark>

### Data analisa

1.  <mark>STOCK STR (weekly, already in desty)</mark>

2.  <mark>STOCK Price Points (weekly, already in
    desty)</mark>

3.  <mark>STOCK Inventory Remaining (already in
    desty)</mark>

4.  <mark>STOCK Turn Rate (monthly, already in
    desty)</mark>

5.  <mark>STOCK The 90-Day Clearance sales (monthly) **  
    **After 3 months launching = clearance sales.  
    Launching awal maret = akhir may clearance sale.  
    </mark>

### SLA stok

1.  accurate penerimaan barang: in 7 hours after barang sampai di gudang

2.  QC barang: in 7 hours after sampai di gudang / penyerahan ke gudang
    dari freelance

3.  hantag barang: in 3 days after QC barang

4.  input accurate dan susun barang di gudang utama / rusak / rm /
    packing: in 7 hours after sampai di gudang / penyerahan ke gudang
    dari freelance

5.  input accurate dan susun barang di display : in 7 hours after sampai
    di gudang

6.  input accurate dan produksi barang (penyerahan ke freelance) : in 7
    hours after sampai di gudang

7.  input accurate dan produksi barang (penyerahan ke gudang) : in 5
    days after penyerahan barang

8.  input accurate dan stock opname : in 2 days
