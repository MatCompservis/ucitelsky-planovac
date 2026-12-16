UČITEĽSKÝ PLÁNOVAČ – cloudový projekt

ČO TENTO BALÍK OBSAHUJE
- Farebnú PWA aplikáciu pre iPhone a Mac.
- Formulár: typ, popis, trieda 5A–9C, predmet INF/TCH, dátum a poznámka.
- Cloudové ukladanie cez Supabase po nakonfigurovaní účtu.
- Registráciu web push predplatného.
- Serverový skript na ranné upozornenie o 7:00 v časovom pásme Europe/Bratislava.
- GitHub Actions plánovač (každých 15 minút; skript posiela iba počas 7:00–7:14).

ČO NIE JE MOŽNÉ UROBIŤ BEZ TVOJICH ÚČTOV
Aplikácia ešte nie je verejne nasadená a nie je pripojená k tvojmu iCloudu. Ja nemám možnosť vytvárať účty alebo prijímať tvoje heslá. Po nasadení sa používa cez HTTPS adresu na oboch zariadeniach.

POTREBNÉ BEZPLATNÉ ÚČTY
1. GitHub – repozitár a GitHub Pages/Actions (repo musí mať povolené Pages; Actions cron má obmedzenia a nie je garantovaný na minútu presne).
2. Supabase – projekt Free, databáza a Auth.
3. Cloudflare Pages – hostovanie webovej aplikácie cez HTTPS (alternatívne GitHub Pages).

KROKY
A. Supabase
1. Vytvor projekt na https://supabase.com/.
2. Otvor SQL Editor a spusti celý súbor supabase_schema.sql.
3. V Project Settings -> API skopíruj Project URL a anon/public key.
4. V public/config.js nahraď DOPLN_SUPABASE_PROJECT_URL a DOPLN_SUPABASE_ANON_KEY.
   Nikdy nedávaj service_role key do public/config.js.

B. VAPID kľúče (na počítači s Node.js)
V priečinku worker spusti:
  npm install
  npx web-push generate-vapid-keys
Skopíruj publicKey do public/config.js ako vapidPublicKey. Kľúče si bezpečne odlož.

C. GitHub
1. Nahraj obsah priečinka projektu do súkromného alebo verejného GitHub repozitára.
2. V Settings -> Secrets and variables -> Actions pridaj:
   SUPABASE_URL
   SUPABASE_SERVICE_ROLE_KEY (iba ako GitHub secret; nikdy do webového klienta)
   VAPID_PUBLIC_KEY
   VAPID_PRIVATE_KEY
   VAPID_SUBJECT (napr. mailto:tvoj-email@example.com)
3. Povoľ Actions. Workflow spúšťa kontrolu každých 15 minút a posiela iba o 7:00 miestneho času.

D. Nasadenie PWA
1. Nasad public/ na Cloudflare Pages (Build command prázdny, output directory public).
2. Otvor HTTPS adresu v Safari na iPhone, zdieľaj -> Pridať na plochu.
3. Otvor ju z ikony na ploche, prihlás sa rovnakým e-mailom a heslom na iPhone aj Macu.
4. V Nastaveniach stlač Povoliť upozornenia na každom zariadení.

DÔLEŽITÉ OBMEDZENIA
- iOS web push funguje pre webové aplikácie pridané na plochu (iOS/iPadOS 16.4+), po povolení notifikácií.
- Upozornenia vyžadujú internet, HTTPS a povolené systémové notifikácie.
- GitHub Actions cron nie je garantovaný presne na 7:00; úloha sa kontroluje v 15-minútových intervaloch a GitHub môže plánované spustenia oneskoriť.
- GitHub Actions bezplatné minúty/limity závisia od typu účtu/repozitára. Supabase Free má limity a pri nečinnosti môže projekt pozastaviť.
- Cloudová synchronizácia sa aktivuje až po vyplnení config.js a nasadení.
- Ranné upozornenie posiela súhrn udalostí s dátumom dneška.
- V tejto verzii sa ešte nepíše do Apple Kalendára; ranné upozornenia sú samostatné z plánovača.
- Nezdieľaj service role key ani VAPID private key.

