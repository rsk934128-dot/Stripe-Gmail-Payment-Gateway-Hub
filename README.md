# 💳 Stripe, BD Gateways & Gmail Payment Hub (PWA)

> **বাংলাদেশ ও আন্তর্জাতিক পেমেন্ট গেটওয়ে ডেভেলপমেন্ট স্যুইট — `aamarPay`, `SSLCommerz`, `Nagad / bKash`, `USDT (TRC20/ERC20/BEP20)`, `Stripe`, `Resend Transactional Email (SPF/DKIM/DMARC DNS Audit)` এবং অফিসিয়াল `Gmail` রসিদ ম্যানেজার।**
>
> *A full-stack, security-hardened payment gateway sandbox & production readiness console with live integration health checks (`/api/health-check`), server-side IPN validation, Resend domain authentication, and 100% PWABuilder compliance.*

<p align="center">
  <img src="./public/screenshots/hero_banner.jpg" alt="Payment Gateway Hub Hero Banner" width="100%" style="border-radius: 16px; box-shadow: 0 20px 40px rgba(0,0,0,0.6);" />
</p>

---

## 🌟 মূল বৈশিষ্ট্যসমূহ (Key Features)

### 1. 🇧🇩 বাংলাদেশ পেমেন্ট গেটওয়ে ও Resend DNS হাব (`aamarPay` · `SSLCommerz` · `Resend`)
- **অফিসিয়াল গেটওয়ে সেশন ও IPN ভেরিফিকেশন**: `aamarPay` ও `SSLCommerz`-এর জন্য সার্ভার-সাইড চেকআউট সেশন তৈরি (`Sandbox` ও `Live` মোড) এবং `validationserverAPI.php` / `trxcheck` সার্ভার-টু-সার্ভার যাচাই।
- **নিরাপত্তা ও টেম্পারিং প্রতিরোধ**: ডুপ্লিকেট কলব্যাক রিপ্লে ব্লক (`409 Conflict`), সঠিক অ্যামাউন্ট ম্যাচিং (`422`) এবং সিঙ্গেল-ইউজ `Order ID` যাচাই।
- **ডাইরেক্ট BDT ওয়ালেট (`NAGAD` · `BKASH` · `BKASH1`)**: ম্যানুয়াল রিসিভিং অ্যাকাউন্ট কনফিগারেশন, প্রিসেট অ্যামাউন্ট ক্যালকুলেশন এবং `TrxID` ভেরিফিকেশন লেজার।
- **Resend ইমেইল ও লাইভ DNS অডিট**: Node.js `dns/promises` ব্যবহার করে নিজস্ব ডোমেইনের **`SPF (TXT)`**, **`DKIM (TXT)`**, **`DMARC (TXT)`** এবং **`Return-Path (MX)`** রেকর্ড লাইভ যাচাই এবং HTML টেবিল-ভিত্তিক নিরাপদ রসিদ প্রেরণ।

### 2. 🪙 Custom Gateway & USDT (TRC20 · ERC20 · BEP20)
- **ডুয়েল-হেডার API অথেনটিকেশন**: প্রক্সি-নিরাপদ `Authorization: Bearer gw_...` এবং `x-gateway-api-key` হেডারের মাধ্যমে অ্যাক্সেস নিয়ন্ত্রণ।
- **অন-চেইন ও ম্যানুয়াল ভেরিফিকেশন**: Etherscan V2 মাল্টি-চেইন কী সাপোর্টসহ USDT ডিপোজিট যাচাই ও HMAC-SHA256 স্বাক্ষরিত ওয়েবহুক ডেলিভারি।

### 3. ⚡ Stripe স্যান্ডবক্স, পেমেন্ট সিমুলেটর, সাবস্ক্রিপশন ও ওয়েবহুক
- **Key Verifier & Sandbox**: Stripe Publishable (`pk_test_...`) ও Secret (`sk_test_...`) কী যাচাই এবং ব্যালেন্স/মোড ডায়াগনস্টিকস।
- **Payment Simulator & 3DS2**: Stripe Elements কার্ড টেস্ট, `3D Secure` চ্যালেঞ্জ ফ্লো এবং ইনভয়েস প্রিভিউ।
- **Webhook Studio**: Stripe ইভেন্ট সিমুলেশন (`payment_intent.succeeded`, `charge.refunded`, `customer.subscription.created`) ও পেলোড ইন্সপেক্টর।

<p align="center">
  <img src="./public/screenshots/payment_flow.jpg" alt="Digital Payment Flow & Gateway Simulation" width="100%" style="border-radius: 16px; box-shadow: 0 16px 36px rgba(0,0,0,0.5);" />
  <em style="color: #94a3b8; font-size: 13px;">চিত্র: মাল্টি-গেটওয়ে চেকআউট ফ্লো, 3D Secure যাচাইকরণ এবং স্বয়ংক্রিয় ট্রানজ্যাকশনাল রসিদ সিস্টেম</em>
</p>

### 4. 🩺 লাইভ সার্ভার হেলথ ও কনফিগারেশন চেকলিস্ট (`/api/health-check`)
- **রিয়েল-টাইম কী ও কানেক্টিভিটি প্রোব**: Deployment Guide ট্যাবের **`ConfigurationChecklist`** কম্পোনেন্ট মাউন্ট হওয়ার সাথে সাথেই `/api/health-check` এন্ডপয়েন্টে কল করে `AAMARPAY_STORE_ID`, `SSLCOMMERZ_STORE_ID`, `RESEND_API_KEY`, `STRIPE_SECRET_KEY`, `ETHERSCAN_API_KEY` ইত্যাদির ফরম্যাট ও আপস্ট্রিম API রিচেবিলিটি যাচাই করে।
- **কালার-কোডেড স্ট্যাটাস**: প্রতিটি ভেরিয়েবলের জন্য স্পষ্ট **সবুজ (`VALID`)** ও **লাল (`MISSING` / `INVALID`)** নির্দেশক, ল্যাটেন্সি (`ms`) ও ডায়াগনস্টিক সারসংক্ষেপ (কোনো গোপন মান প্রকাশ না করেই)।

### 5. 📬 Gmail রসিদ হাব ও কাস্টম HTML টেমপ্লেট
- **অফিশিয়াল Google Workspace OAuth**: ক্লায়েন্ট-সাইড OAuth টোকেনের মাধ্যমে নিরাপদ Gmail API v1 সংযোগ।
- **অটো-লেবেলিং ও টেমপ্লেট কাস্টমাইজার**: ইনকামিং Stripe/পেমেন্ট রসিদে স্বয়ংক্রিয় `'Payments'` লেবেলিং এবং মোবাইল/জিমেইল-নিরাপদ HTML `<table>` রসিদ প্রেরণ।

### 6. 📱 সিস্টেম হেলথ, API ট্রাফিক, `$BC` টোকেন ও PWABuilder রেডি
- **সিস্টেম ও ট্রাফিক অডিট**: মেমোরি, ল্যাটেন্সি, বটলনেক ডায়াগনস্টিকস ও API ট্রাফিক মনিটরিং।
- **100% PWABuilder কমপ্লায়েন্ট**: Workbox অফলাইন সার্ভিস ওয়ার্কার (`/sw.js`), মাস্কেবল আইকন, ইন-অ্যাপ ইনস্টল প্রম্পট ও iOS Safari গাইড।

<p align="center">
  <img src="./public/screenshots/pwa_showcase.jpg" alt="PWA Multi-Device & PWABuilder Store Packaging" width="100%" style="border-radius: 16px; box-shadow: 0 16px 36px rgba(0,0,0,0.5);" />
  <em style="color: #94a3b8; font-size: 13px;">চিত্র: মাল্টি-ডিভাইস রেসপন্সিভ প্রোগ্রেসিভ ওয়েব অ্যাপ (PWA) এবং PWABuilder স্টোর প্যাকেজিং ইন্টারফেস</em>
</p>

---

## 🛠️ প্রযুক্তি স্ট্যাক (Tech Stack)

| কম্পোনেন্ট | প্রযুক্তি |
| :--- | :--- |
| **Frontend UI** | React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Recharts, Motion |
| **Bundler & PWA** | Vite 8, `vite-plugin-pwa`, Workbox, Web App Manifest |
| **Backend Server** | Node.js, Express 4, TSX, esbuild, `dns/promises` |
| **BD & Global Payments** | aamarPay API, SSLCommerz API v4, Stripe SDK, Custom USDT Gateway, Etherscan V2 |
| **Email & Auth** | Resend REST API (`api.resend.com`), Gmail REST API v1, Firebase Auth |
| **AI Capabilities** | Google Gemini SDK (`@google/genai`) |

---

## 🔐 এনভায়রনমেন্ট ভেরিয়েবল রেফারেন্স (`.env` / Secrets)

সার্ভার-সাইড ইন্টিগ্রেশন চালু করতে `.env` ফাইলে বা **Settings → Secrets**-এ নিচের ভেরিয়েবলগুলো যোগ করুন (কোনো গোপন কী কখনোই `VITE_` প্রিফিক্স দিয়ে ফ্রন্টএন্ডে রাখবেন না):

| ভেরিয়েবল | সার্ভিস | কাজ / স্যান্ডবক্স উদাহরণ |
| :--- | :--- | :--- |
| `AAMARPAY_STORE_ID` | aamarPay | মার্চেন্ট Store ID (পাবলিক স্যান্ডবক্স টেস্টের জন্য `aamarpaytest`) |
| `AAMARPAY_SIGNATURE_KEY` | aamarPay | সার্ভার-সাইড Signature Key (পাবলিক স্যান্ডবক্স: `dbb74894e82415a2f7ff0ec3a97e4183`) |
| `SSLCOMMERZ_STORE_ID` | SSLCommerz | `developer.sslcommerz.com` (স্যান্ডবক্স) বা লাইভ মার্চেন্ট Store ID |
| `SSLCOMMERZ_STORE_PASSWD` | SSLCommerz | Store Password — সেশন ও `validationserverAPI.php` IPN যাচাইয়ের জন্য |
| `RESEND_API_KEY` | Resend | `resend.com` থেকে প্রাপ্ত Bearer API কী (`re_...`) |
| `RESEND_FROM_EMAIL` | Resend | প্রেরক ইমেইল (টেস্টের জন্য `onboarding@resend.dev` বা ভেরিফায়েড ডোমেইন ইমেইল) |
| `STRIPE_SECRET_KEY` | Stripe | Stripe টেস্ট/লাইভ Secret Key (`sk_test_...`) |
| `STRIPE_PUBLISHABLE_KEY` | Stripe | Stripe Publishable Key (`pk_test_...`) |
| `STRIPE_WEBHOOK_SECRET` | Stripe | Webhook স্বাক্ষর যাচাই সিক্রেট (`whsec_...`) |
| `CUSTOM_GATEWAY_API_KEY` | Custom Gateway | ঐচ্ছিক স্থায়ী `gw_...` API কী |
| `CUSTOM_GATEWAY_WEBHOOK_SECRET` | Custom Gateway | ঐচ্ছিক ওয়েবহুক HMAC-SHA256 সিক্রেট |
| `ETHERSCAN_API_KEY` | Etherscan V2 | ঐচ্ছিক অন-চেইন USDT/EVM ট্রানজ্যাকশন অডিট কী |
| `GEMINI_API_KEY` | Gemini AI | সার্ভার-সাইড AI এজেন্ট কলের জন্য API কী |
| `PORT` | Express Server | সার্ভার পোর্ট (ডিফল্ট `3000`) |

---

## 🚀 লোকাল রান ও যাচাই করার নিয়ম (Getting Started)

### ১. ডিপেন্ডেন্সি ইনস্টল করুন
```bash
npm install
```

### ২. এনভায়রনমেন্ট ফাইল তৈরি করুন
```bash
cp .env.example .env
```
`.env` ফাইলে আপনার স্যান্ডবক্স বা প্রোডাকশন কী-সমূহ সেট করুন।

### ৩. ডেভেলপমেন্ট সার্ভার চালু করুন
```bash
npm run dev
```
ব্রাউজারে খুলুন: `http://localhost:3000`

### ৪. হেলথ ও বিল্ড যাচাই করুন
```bash
# লাইভ এনভায়রনমেন্ট ও গেটওয়ে কানেক্টিভিটি যাচাই
curl -s http://127.0.0.1:3000/api/health-check

# টাইপচেক ও প্রোডাকশন বিল্ড
npm run lint
npm run build
```

---

## 📂 প্রোজেক্টের গঠন (Project Structure)

```text
├── .env.example                  # এনভায়রনমেন্ট ভেরিয়েবল টেমপ্লেট
├── index.html                    # PWA মেটা ট্যাগ ও আইকন কনফিগারেশন
├── metadata.json                 # অ্যাপ মেটাডাটা ও ক্যাপাবিলিটি
├── package.json                  # স্ক্রিপ্ট (dev, build, start, lint) ও ডিপেনডেন্সি
├── server.ts                     # মেইন সার্ভার এন্ট্রি পয়েন্ট (Vite + Express, Port 3000)
├── server-api.ts                 # মূল API রাউটার, Stripe, System Health ও /api/health-check
├── server-bdt.ts                 # ডাইরেক্ট NAGAD / BKASH / BKASH1 ডিপোজিট রাউটার
├── server-bdt-resend.ts          # aamarPay, SSLCommerz, Resend, DNS Audit ও Health Probes
├── server-usdt.ts                # Custom API Key ও USDT (TRC20/ERC20/BEP20) রাউটার
├── server-bc-token.ts            # $BC টোকেন ও স্টেকিং এন্ডপয়েন্ট
├── server-traffic.ts             # API ট্রাফিক ক্যাপচার ও অডিট রাউটার
├── vercel.json                   # Vercel ডেপ্লয়মেন্ট কনফিগারেশন
│
├── public/                       # PWA আইকন, স্ক্রিনশট ও সার্ভিস ওয়ার্কার অ্যাসেট
│
└── src/
    ├── App.tsx                   # মূল ড্যাশবোর্ড ও ট্যাব নেভিগেশন
    ├── types.ts                  # শেয়ার্ড TypeScript ইন্টারফেস
    ├── firebase.ts               # Firebase Authentication কনফিগারেশন
    │
    ├── components/               # UI মডিউলসমূহ
    │   ├── BdGatewayResendPanel.tsx  # aamarPay, SSLCommerz, DNS Audit ও Resend রসিদ কনসোল
    │   ├── BdtDepositPanel.tsx       # BDT ডিপোজিট ওয়ালেট ও গেটওয়ে সুইচার
    │   ├── CustomApiUsdtTab.tsx      # Custom Gateway ও USDT পেমেন্ট কনসোল
    │   ├── DeploymentGuideTab.tsx    # ConfigurationChecklist, Gateway Docs ও ডেপ্লয়মেন্ট গাইড
    │   ├── GmailInboxTab.tsx         # Gmail ইনবক্স ও রসিদ অর্গানাইজার
    │   ├── KeyVerifierTab.tsx        # Stripe কী যাচাই ট্যাব
    │   ├── PaymentSimulatorTab.tsx   # কার্ড ও 3DS পেমেন্ট সিমুলেটর
    │   ├── ReceiptTemplateCustomizer.tsx # HTML রসিদ টেমপ্লেট এডিটর
    │   ├── SubscriptionTab.tsx       # সাবস্ক্রিপশন ম্যানেজার
    │   ├── SystemHealthTab.tsx       # সার্ভার হেলথ ও বটলনেক মনিটর
    │   ├── TransactionLogsTab.tsx    # লেনদেন লেজার
    │   ├── WebhookStudioTab.tsx      # ওয়েবহুক স্টুডিও
    │   └── ...                       # PWA মডাল, AI এজেন্ট, ট্রাফিক ও কার্ড কম্পোনেন্টস
    │
    ├── services/                 # ফ্রন্টএন্ড সার্ভিস (gmail.ts, receiptTemplate.ts, virtualCard.ts)
    └── utils/                    # অথেনটিকেশন ও সেফ ফেচ ইউটিলিটি (gatewayAuth.ts, safeFetchJson.ts)
```

---

## 🛡️ নিরাপত্তা ও গোপনীয়তা নীতি (Security Architecture)

1. **সার্ভার-সাইড সিক্রেট আইসোলেশন**: গেটওয়ে সিক্রেট (`AAMARPAY_SIGNATURE_KEY`, `SSLCOMMERZ_STORE_PASSWD`, `RESEND_API_KEY`, `STRIPE_SECRET_KEY`) শুধুমাত্র সার্ভার-সাইড এনভায়রনমেন্টে থাকে; হেলথ-চেক এন্ডপয়েন্ট কখনোই আসল কী বা টোকেন রিটার্ন করে না।
2. **কলব্যাক রিপ্লে ও অ্যামাউন্ট সুরক্ষা**: প্রতিটি পেমেন্ট কলব্যাকে অ্যামাউন্ট ম্যাচিং, ডুপ্লিকেট `Order ID` ব্লক এবং সার্ভার-টু-সার্ভার যাচাই প্রয়োগ করা হয়েছে।
3. **HTML এসকেপিং ও নিরাপদ রসিদ**: ট্রানজ্যাকশনাল রসিদের সব ডাইনামিক ফিল্ড HTML-এসকেপ করা হয় এবং টেবিল-ভিত্তিক লেআউট ব্যবহৃত হয়।
4. **ক্লায়েন্ট-সাইড Google Workspace OAuth**: Gmail API সরাসরি ব্রাউজার OAuth টোকেনের মাধ্যমে এনক্রিপ্টেড সংযোগে কাজ করে।

---

## 📄 লাইসেন্স (License)

এই প্রজেক্টটি MIT লাইসেন্সের অধীনে উন্মুক্ত। সফটওয়্যার ডেভেলপমেন্ট, টেস্টিং ও প্রোডাকশন ইন্টিগ্রেশনে এটি স্বাধীনভাবে ব্যবহার ও সম্প্রসারণ করতে পারেন।
