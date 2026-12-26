# ဖဲဂိမ်း ခွဲခြားစိတ်ဖြာစနစ် (Card Game Analyzer)

ဖဲချပ် ၅၂ ချပ် ရွေးချယ်မှုနှင့် ကာလာ၊ ပုံသဏ္ဍာန်၊ နံပါတ်၊ ကိန်းဂဏန်းအကြီးအသေးတို့ကို တိကျစွာ ခွဲခြားစိတ်ဖြာနိုင်သော Standalone Website (HTML/CSS/JS — ပြင်ပ dependency မလိုပါ) ဖြစ်ပါသည်။

## ဖိုင်ဖွဲ့စည်းပုံ
- `index.html` — ပင်မ Website စာမျက်နှာ
- `styles.css` — Light / Dark Mode ပါဝင်သော Responsive CSS
- `app.js` — ဖဲခွဲခြားစိတ်ဖြာမှု၊ လက်နှစ်ဖက်နှိုင်းယှဉ်မှု၊ ကျန်ရှိဖဲ ခန့်မှန်းချက် (%) နှင့် မှတ်တမ်းစနစ်

## ဖွင့်သုံးနည်း
1. `index.html` ကို Browser တစ်ခုခုဖြင့် တိုက်ရိုက် ဖွင့်သုံးနိုင်ပါသည်။
2. Local server ဖြင့် ဖွင့်လိုပါက:
   ```bash
   python3 -m http.server 4173
   ```

## အွန်လိုင်း Public Link အဖြစ် တင်နည်း
- **GitHub Pages:** ဤဖိုဒါကို GitHub repository သို့ တင်ပြီး **Settings → Pages** တွင် `main` branch (`/root`) ရွေးချယ်ပါက `https://<username>.github.io/<repo>/` လင့်ခ် ရရှိပါမည်။
- **Netlify Drop:** `card-game-analyzer` ဖိုဒါကို https://app.netlify.com/drop သို့ ဆွဲတင်လိုက်ရုံဖြင့် ချက်ချင်း Public URL ရရှိပါမည်။
