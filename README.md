# Okul Araçları

Okul müdürleri ve müdür yardımcıları için ücretsiz, açık kaynaklı araçlar. Her şey tarayıcıda çalışır, girilen bilgiler bir sunucuya gönderilmez. Tek istisna araç talebi sayfasıdır, yazılanlar Google Formlar'a iletilir.

## Yeni modül ekleme

1. [`_sablon/index.html`](_sablon/index.html) dosyasının içeriğini kopyalayın.
2. Depoda **Add file → Create new file** deyin, adına `yeni-modul/index.html` yazın. Klasör adı adres olur; küçük harf ve tire kullanın, Türkçe karakter kullanmayın.
3. Şablonu yapıştırın, en üstteki bilgileri doldurup kaydedin.

Modül birkaç dakika içinde menüye, ana sayfaya ve site haritasına kendiliğinden eklenir.

| Alan | Ne işe yarar |
|---|---|
| `menu` | Menüdeki ve ana sayfadaki kısa ad |
| `title` | Tarayıcı sekmesi ve Google başlığı |
| `aciklama` | Google'daki açıklama |
| `kisa` | Ana sayfadaki tek cümlelik açıklama |
| `kategori` | Ana sayfadaki süzgeç düğmeleri; birden çok kategori varsa görünür |
| `anahtar` | Aramada modülü bulduran ek kelimeler |
| `sira` | Sıralama, küçük sayı önce gelir |
| `modul: true` | Silinirse sayfa menüde ve ana sayfada görünmez |

## Yeni yılın asgari ücretini girme

[`stajyer-maasi/index.html`](stajyer-maasi/index.html) dosyasının başındaki listede yılın karşısına tutarı yazın, örneğin `2028 = 45.000,00`.

## Dosyalar

- `_config.yml`: site adı ve genel ayarlar
- `_layouts/sayfa.html`: ortak menü, başlık ve alt bölüm
- `assets/stil.css`: ortak görünüm
- `arac-talebi/index.html`: araç talebi formu. Google formundaki sorular silinip yeniden eklenirse dosyadaki `entry.` numaraları da değişmelidir

## Katkı ve lisans

İndirin, değiştirin, geliştirin. Hata bildirmek için Issue, katkı vermek için Pull request açabilirsiniz. Lisans: [MIT](LICENSE).
