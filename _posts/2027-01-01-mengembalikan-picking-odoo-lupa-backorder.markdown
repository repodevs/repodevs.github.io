---
title:  "Cara Mengembalikan Picking Odoo yang Lupa Dibuatkan Backorder"
date:   2027-01-01 10:00:00 +0700
categories: [odoo]
tags: [python, odoo, tips]
description: Terlanjur klik No Backorder di Odoo 18 dan sisa barangnya ter-cancel? Begini cara mengembalikannya lewat OdooRPC.
---

Pernah validate picking di Odoo, terus baru sadar lupa bikin backorder? Sisa barangnya ikut ter-cancel, padahal masih harus dikirim. Di tulisan ini saya mau berbagi cara mengembalikannya lewat OdooRPC.

Cara ini saya pakai di Odoo 18. Untuk versi lain mungkin ada field yang berbeda, jadi cek dulu ya.

## Kenapa barangnya ter-cancel?

Waktu kita validate picking yang belum lengkap, Odoo akan bertanya: **Create Backorder** atau **No Backorder**. Kalau yang dipilih No Backorder, semua baris yang belum diproses statusnya menjadi `cancel`, dan picking-nya langsung `done`.

Masalahnya, picking yang sudah `done` tidak punya tombol untuk kembali. Quantity di baris yang `cancel` juga tidak bisa diubah. Jadi kita perlu mengembalikan `stock.move`-nya dulu.

## Sebelum mulai

Kita akan mengubah data stok secara langsung. **Coba dulu di database hasil copy, dan backup database aslinya.**

Install OdooRPC:

```bash
pip install odoorpc
```

Kemudian login. Gunakan user yang punya akses Inventory Administrator.

```python
import odoorpc

odoo = odoorpc.ODOO('localhost', port=8069)
odoo.login('mydb_test', 'admin', 'password')

Picking = odoo.env['stock.picking']
Move = odoo.env['stock.move']
```

## Cari move yang ter-cancel

Pertama, kita lihat baris mana saja yang ter-cancel.

```python
picking_id = Picking.search([('name', '=', 'WH/OUT/00042')])[0]

moves = Move.search_read(
    [('picking_id', '=', picking_id), ('state', '=', 'cancel')],
    ['product_id', 'product_uom_qty'],
)
for move in moves:
    print(move['id'], move['product_id'][1], move['product_uom_qty'])

move_ids = [move['id'] for move in moves]
```

Cek satu per satu. Kalau ada baris yang memang sengaja di-cancel, keluarkan dari `move_ids`.

## Kembalikan ke draft

Selanjutnya kita ubah status move tersebut menjadi `draft`.

```python
Move.write(move_ids, {'state': 'draft'})
```

Picking-nya otomatis ikut menjadi `draft`, karena status picking dihitung dari status semua move di dalamnya.

_NOTE: kalau picking-nya lanjut di-validate, `date_done` akan berubah menjadi hari ini. Kalau tanggal aslinya perlu dipertahankan, ganti langkah ini dengan [cara yang memakai picking baru](#kalau-tanggal-aslinya-tidak-boleh-berubah)._

## Reserve stoknya

Setelah itu, confirm picking-nya dan biarkan Odoo melakukan reserve.

```python
Picking.action_confirm([picking_id])
Picking.action_assign([picking_id])
```

Kenapa tidak langsung isi `quantity` sesuai demand saja? Karena dengan `action_assign`, Odoo ikut memilih lokasi dan lot yang stoknya memang ada.

Cek hasilnya sebelum lanjut:

```python
moves = Move.search_read(
    [('picking_id', '=', picking_id), ('state', 'not in', ['done', 'cancel'])],
    ['product_id', 'product_uom_qty', 'quantity', 'state'],
)
for move in moves:
    print(move['product_id'][1], move['quantity'], '/', move['product_uom_qty'], move['state'])
```

Semua baris seharusnya `assigned`. Kalau masih `confirmed` atau `partially_available`, berarti stoknya kurang. Benahi dulu stoknya, lalu jalankan `action_assign` lagi.

## Validate ulang

Kalau barangnya belum dikirim, berhenti di sini saja. Picking-nya sudah Ready, dan tim gudang bisa memprosesnya seperti biasa.

Kalau barangnya sudah keluar, tandai sebagai `picked` kemudian validate.

```python
Move.write([move['id'] for move in moves], {'picked': True})
Picking.with_context(skip_backorder=True).button_validate([picking_id])
```

`skip_backorder=True` gunanya untuk melewati popup backorder, karena lewat RPC tidak ada yang bisa klik popup-nya 😄

## Cek hasilnya

```python
print(Picking.read([picking_id], ['name', 'state', 'date_done']))
print(Move.search_count([('picking_id', '=', picking_id), ('state', '=', 'cancel')]))
```

Status picking-nya harus `done`, dan jumlah move yang `cancel` harus 0, kecuali ada yang tadi sengaja kamu lewati.

## Kalau tanggal aslinya tidak boleh berubah

Untuk picking yang sudah lama, lebih aman membuat picking backorder baru. Picking lama tetap `done` dengan tanggal aslinya, dan move yang ter-cancel kita pindahkan ke picking baru.

```python
backorder_id = Picking.copy([picking_id], {
    'name': '/',
    'move_ids': [],
    'move_line_ids': [],
    'backorder_id': picking_id,
})[0]

Move.write(move_ids, {'state': 'draft', 'picking_id': backorder_id})
```

Setelah itu lanjutkan dari bagian reserve, tetapi pakai `backorder_id` sebagai pengganti `picking_id`.

## Kalau pengirimannya dua langkah (Pick + Ship)

Waktu move di-cancel, Odoo juga memutus hubungannya dengan move sebelumnya. Jadi kalau warehouse-mu memakai Pick lalu Ship, sambungkan dulu move OUT ke move PICK yang sudah `done`. Lakukan ini sebelum `action_confirm`.

```python
for move in Move.read(move_ids, ['product_id', 'group_id', 'location_id']):
    if not move['group_id']:
        print('Lewati, tidak ada procurement group:', move['id'])
        continue
    pick_ids = Move.search([
        ('state', '=', 'done'),
        ('group_id', '=', move['group_id'][0]),
        ('product_id', '=', move['product_id'][0]),
        ('location_dest_id', '=', move['location_id'][0]),
    ])
    Move.write([move['id']], {'move_orig_ids': [(6, 0, pick_ids)]})
```

Dengan begitu, yang di-reserve adalah barang yang memang sudah diambil di langkah Pick.

## Yang perlu diperhatikan

- Cara ini hanya untuk baris yang ter-cancel seluruhnya. Kalau satu baris terkirim sebagian, misalnya 6 dari 10, tidak ada move `cancel` untuk sisa 4. Sisanya perlu dibuatkan picking baru.
- Stock move-nya tercatat dengan tanggal hari ini. Kalau bulannya sudah tutup buku, tanya tim accounting dulu.
- Supaya tidak terulang, buka **Inventory > Configuration > Operations Types** dan ubah **Create Backorder** menjadi **Always**. Odoo akan selalu membuat backorder tanpa bertanya.

Selamat mencoba! Silakan tulis di komentar kalau ada pertanyaan.
