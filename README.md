# 🌿 Carbon Trace

**Stellar blok zinciri üzerinde çalışan, düşük karbonlu yaşamı ödüllendiren bir sürdürülebilirlik uygulaması.**

---

## 📖 Bu Proje Ne?

Carbon Trace, günlük hayatında çevre dostu davranışlar sergileyen kullanıcıları **Yeşil Puan (YP)** ile ödüllendiren bir **dApp**'tir (merkeziyetsiz uygulama).

Uygulama şu şekilde çalışır:

1. Kullanıcı Stellar cüzdanını bağlar
2. Bir aktivite kartında "Kaydet"e basar
3. Kanıt fotoğrafı ekler (zorunlu)
4. Yapay zekâ (Google Gemini) fotoğrafın aktiviteye uyup uymadığını kontrol eder
5. Uygunsa kullanıcı **Yeşil Puan** kazanır; uygun değilse nedeni gösterilir ve puan verilmez
6. Kullanıcı işlemi cüzdanında onaylar; kayıt Stellar Testnet'teki kontrata yazılır

> **Şu anki durum:** Kayıtlar Testnet'e yazılıyor. Ekrandaki puan özeti hâlâ tarayıcıda tutulan kayıtlardan hesaplanıyor, sıralama tablosu örnek veridir.

---

## 🔐 Güven Modeli ve Sınırlar

- **Puanı kim onaylıyor?** Sunucu. Fotoğrafı yapay zekâya sorar, uygunsa kayıt işlemini kendi anahtarıyla imzalar. Kontrat, puanı ancak sunucu **ve** cüzdan sahibi birlikte onaylarsa yazar. Yani onay adımı merkezidir.
- **Zincir neyi kanıtlar?** Sunucunun onayladığını ve sonradan değiştirilmediğini. Fotoğrafın gerçek olduğunu kanıtlamaz.
- **Zincire ne yazılır?** Cüzdan başına puan ve kayıt sayısı, fotoğrafın SHA-256 özeti. Fotoğrafın kendisi yazılmaz. Birebir aynı dosya ikinci kez puan vermez; kırpılmış veya yeniden çekilmiş fotoğraf yakalanmaz.
- **Veri nereye gider?** Fotoğraf Google Gemini'ye, o hata verirse (ayarlıysa) Nebius'a gönderilir.
- **Eksikler:** istek sınırı yok; yayına açmadan önce eklenmeli. Testnet ara sıra sıfırlanır.

---

## 🧠 Temel Kavramlar (Hiç Bilmiyorum Diyenler İçin)

### Blok Zinciri (Blockchain) Nedir?

Binlerce bilgisayarda aynı anda saklanan, değiştirilemeyen bir kayıt defteridir. Bir şeyi zincire yazdığında artık silinemez veya değiştirilemez. Bu yüzden "sen şu aktiviteyi gerçekten yaptın" demek için güvenilir bir kanıt sunar.

### Stellar Nedir?

Bitcoin ve Ethereum gibi bir blok zinciridir ama özellikle **hızlı ve ucuz işlemler** için tasarlanmıştır. İşlemler 3-5 saniyede tamamlanır ve ücreti bir kuruşun çok küçük bir parçasıdır. Carbon Trace bu zinciri kullanır.

### Soroban Nedir?

Stellar'ın **akıllı kontrat** platformudur. Akıllı kontrat, blok zinciri üzerinde çalışan bir programdır — "eğer A olursa B'yi yap" mantığıyla çalışır. Carbon Trace'in kontratı onaylanan aktivite için cüzdana Yeşil Puan ekler.

### dApp Nedir?

"Decentralized Application" — merkeziyetsiz uygulama. Normal uygulamalardan farkı, kayıtların yalnızca bir şirketin sunucusunda değil blok zincirinde de tutulmasıdır.

### Freighter Nedir?

Stellar için bir **tarayıcı cüzdan eklentisidir** (Chrome/Firefox). MetaMask'ı duymuşsan, Freighter onun Stellar versiyonudur. Kullanıcılar bu cüzdanla uygulamaya giriş yapar ve işlemleri imzalar.

### Yeşil Puan (YP) Nedir?

Uygulamaya özgü bir puan sistemidir. Her aktivitenin belirli bir YP değeri vardır:

| Aktivite | Yeşil Puan |
|---|---|
| İşe Bisikletle | +50 YP |
| Geri Dönüşüm | +30 YP |
| Ağaç Diktim | +100 YP |
| Toplu Taşıma | +25 YP |

---

## 🏗️ Proje Yapısı

```
carbon-trace/
├── app/
│   ├── api/verify-photo/route.ts  ← Fotoğrafı Gemini'ye soran sunucu kodu
│   ├── leaderboard/page.tsx       ← Sıralama sayfası
│   ├── layout.tsx                 ← Tüm sayfaları saran çerçeve
│   ├── page.tsx                   ← Ana sayfa
│   └── globals.css                ← Tasarım sistemi
├── components/
│   ├── WalletConnect.tsx          ← Üst menü ve cüzdan bağlantısı
│   ├── ActivityButtons.tsx        ← Aktivite kartları ve fotoğraf penceresi
│   ├── GreenStats.tsx             ← Puan özeti
│   └── ActionLog.tsx              ← Aktivite geçmişi
├── lib/
│   ├── AppContext.tsx             ← Ortak durum (cüzdan, aktiviteler)
│   ├── photoCheck.ts              ← Fotoğraf kabul kuralları
│   ├── photoCheck.test.mjs        ← Kural testi
│   ├── chain.ts                   ← Zincir işlemini hazırlayan sunucu kodu
│   ├── ipfs.ts                    ← İsteğe bağlı Pinata (IPFS) yüklemesi
│   └── stellar.ts                 ← Freighter bağlantısı ve işlem gönderimi
├── contracts/src/                 ← Soroban puan kontratı (Rust) ve testleri
└── types/index.ts                 ← TypeScript tipleri
```

---

## 🛠️ Kullanılan Teknolojiler

| Teknoloji | Ne İşe Yarıyor? |
|---|---|
| **Next.js 14** | React tabanlı web framework. Sayfaları ve routing'i yönetir. App Router mimarisi kullanır. |
| **TypeScript** | JavaScript'in tip güvenli versiyonu. Hataları geliştirme aşamasında yakalar. Strict mode açık. |
| **Tailwind CSS** | Utility-first CSS framework. Sınıf isimleriyle hızlı stil yazılmasını sağlar. |
| **React Context API** | Global state yönetimi. Cüzdan durumu ve aktivite listesi tüm bileşenler tarafından paylaşılır. `useReducer` ile yönetilir. |
| **@stellar/stellar-sdk** | Stellar blok zinciriyle iletişim için resmi JavaScript kütüphanesi. İşlemi hazırlar ve Testnet'e gönderir. |
| **DM Sans + DM Mono** | Google Fonts. DM Sans başlık ve metin, DM Mono cüzdan adresi ve işlem numarası için. |
| **Google Gemini API** | Kanıt fotoğrafını sunucu tarafında kontrol eder. |
| **Nebius Token Factory** | İsteğe bağlı yedek görsel model. |
| **Rust + Soroban SDK** | Puan kontratı. |

---

## 🚀 Kurulum ve Çalıştırma

### Gereksinimler

- Node.js 22.18 veya üzeri
- npm
- Freighter (yeni adıyla Varial) tarayıcı eklentisi, ağ: Testnet, hesapta test XLM
- Kontrat için: Rust ve Stellar CLI

### Adımlar

```bash
# 1. Bağımlılıkları yükle
npm install

# 2. .env.local.example dosyasını .env.local adıyla kopyala ve anahtarları yaz

# 3. Geliştirme sunucusunu başlat
npm run dev

# 4. Freighter yüklü tarayıcıda aç (ağ: Testnet)
# http://localhost:3000

# Testler
node lib/photoCheck.test.mjs
cd contracts && cargo test
```

### Kendi kontratını kurma (zorunlu)

Depodaki kontrat kimliği, yalnızca onu kuranın gizli anahtarıyla çalışır. Kendi kopyanı kur:

```bash
stellar keys generate carbon-trace-admin --network testnet --fund
cd contracts
stellar contract build
stellar contract deploy --wasm <build çıktısındaki .wasm yolu> --source carbon-trace-admin --network testnet -- --admin carbon-trace-admin
```

Çıkan kimliği `lib/stellar.ts` içindeki `CONTRACT_ADDRESS` değerine yaz. `stellar keys show carbon-trace-admin` çıktısını `.env.local` dosyasında `STELLAR_ADMIN_SECRET` olarak kaydet; kimseyle paylaşma.

### Anahtarlar

```env
GEMINI_API_KEY=senin_anahtarin     # zorunlu: https://aistudio.google.com/apikey
STELLAR_ADMIN_SECRET=S...           # zorunlu: kontratı kuran anahtar
NEBIUS_API_KEY=...                 # isteğe bağlı: Gemini hata verirse yedek
NEBIUS_MODEL=...                   # görsel destekleyen model adı
PINATA_API_KEY=senin_api_key       # isteğe bağlı: onaylanan fotoğraf IPFS'e yüklenir
PINATA_API_SECRET=senin_api_secret
```

Bu anahtarlar yalnızca sunucuda kullanılır; başlarına `NEXT_PUBLIC_` ekleme, yoksa tarayıcıya sızar.

> Fotoğraflar kontrol için Google'a (yedek devredeyse Nebius'a) gönderilir. Pinata açıksa onaylanan fotoğraf herkese açık IPFS'e yüklenir ve geri alınamaz.

## 🗺️ Geliştirme Yol Haritası

Bu proje 4 aşamalı olarak planlanmıştır:

```
✅ Aşama 1 — Frontend
   Arayüz, mobil uyumlu tasarım, state yönetimi.

✅ Aşama 2 — Cüzdan ve fotoğraf doğrulama
   Freighter ile gerçek bağlantı.
   Fotoğrafın yapay zekâ ile kontrolü.

✅ Aşama 3 — Akıllı Kontrat
   Soroban kontratı Testnet'te, her onaylanan aktivite gerçek bir işlem.

⏳ Sıradaki
   Puan özetini ve sıralamayı zincirden okumak, istek sınırı.

⏳ Aşama 4 — Mainnet & Ürün
   Testnet'ten Mainnet'e geçiş.
   Liderlik tablosu, sosyal paylaşım, ek aktivite türleri.
   PWA (Progressive Web App) desteği.
```

---

## 📄 Lisans

MIT — Özgürce kullanabilir, değiştirebilir ve dağıtabilirsin.

---
