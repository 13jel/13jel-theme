# 13jel – butik för handritade sömlösa mönster

Inlämningsuppgift i e-handel, FSU25D, Medieinstitutet.
Julia Lindström · december 2026

13jel är en Shopify-butik som säljer mina egna digitala mönster, ritade i Procreate. Varje mönster säljs med tre licenser – **Personlig**, **Kommersiell** och **Utökad** – och levereras digitalt direkt efter köp.

Projektet består av två delar:

| Del | Repo | Beskrivning |
|---|---|---|
| **Tema** | `13jel-theme` (det här repot) | Eget Shopify-tema byggt från grunden på Skeleton |
| **App** | [`13jel-studio`](https://github.com/13jel/13jel-studio) | Node/Express-app med digital leverans, färgpalettmotor, batch-verktyg, recensioner, statistik och loggning |

## Länkar

| | |
|---|---|
| Butik | https://13jel.myshopify.com (lösenord: `loldow`) |
| App – batch | https://13jel-studio.vercel.app/batch |
| App – statistik | https://13jel-studio.vercel.app/stats |
| App – recensioner | https://13jel-studio.vercel.app/reviews |
| App – logg | https://13jel-studio.vercel.app/logs |
| Inloggning app | Skickas separat i inlämningen |

## Kravuppfyllnad

### Betyg G

| Krav | Uppfyllt genom |
|---|---|
| Val av e-handelsplattform | Shopify |
| Produkter administreras i plattformens admin | 12 mönster med licensvarianter, SKU:er, taggar, automatiska och manuella kollektioner och metafält – allt i Shopify admin |
| Eget tema | Eget tema byggt på Skeleton: egna sektioner för startsida, kollektion, produkt, varukorg, minivarukorg, önskelista, mönsterförhandsvisning, färglägg mönstret själv, färgpalett, recensioner, liknande mönster och sök på färg. Levande produktkort, ljust och mörkt läge samt vinterläge i december. Textsidor, sök, 404 och kollektionslistan är omgjorda. Allt redigerbart i temaeditorn |
| Google Analytics via Google Tag Manager | GTM i `theme.liquid` med Consent Mode v2, e-handelshändelser via `dataLayer` och köp via Custom Pixel i kassan. Se [Analys](#analys) |
| Funktionalitet via API eller kod | Appen **13jel Studio**: webhook `orders/paid` → licensnycklar → metafält på ordern → levererad → mejl med säker nedladdningslänk. Färgpalett som räknas fram ur mönsterbilden och används i färgfilter, färgsök, färgläggning och liknande mönster. Recensioner från verifierade köpare som synkas till produktens metafält |
| Deployat | Temat är publicerat i butiken, appen ligger på Vercel och deployas automatiskt vid push till `main` |

### Betyg VG

| Krav | Uppfyllt genom |
|---|---|
| Loggning av allt funktionaliteten gör, kontrollerbar på egen URL | `/logs` i appen: varje webhook, licens, leverans, mejl, nedladdning, recension och batchändring loggas med tid, källa, status, mål, meddelande samt **före- och eftervärden**. Filter, sök, sidnumrering och gruppering per batch |
| Batch-funktionalitet där administratören väljer vilka delar som justeras och hur | `/batch` i appen: välj mönster (filter, välj alla), välj åtgärd och hur den ska köras, **förhandsgranska före/efter**, bekräfta. Åtgärder: ändra pris per licenstyp (procent/kronor/fast pris, avrundning), taggar, kollektioner (lägg till/ta bort/flytta), status och färgpalett |

## Köpflödet

```mermaid
flowchart LR
  A["Besökare"] --> B["Kollektion<br>färg- och motivfilter"]
  A --> S["Hitta på färg<br>ΔE i CIELAB"]
  B --> C["Produktsida<br>licenskort + förhandsvisning"]
  S --> C
  C --> M["Minivarukorg"]
  M --> D["Varukorg<br>samtycke digital leverans"]
  D --> E["Shopify-kassa"]
  E -->|orders/paid| F["13jel Studio"]
  F --> G["Licensnycklar<br>Supabase"]
  G --> H["Metafält + tagg<br>på ordern"]
  H --> I["Order levererad"]
  I --> J["Mejl till kund"]
  J --> K["/download/nyckel<br>max 5 ggr, 30 dagar"]
  K --> L["Recensionsförfrågan<br>efter 3 dagar"]
  L --> R["Granskas i appen<br>stjärnor på produktsidan"]
```

## Temat

Allt är byggt med egna sektioner och snippets med prefixet `jel-`, så att inget krockar med Skeleton.

### Filstruktur

★ = egen fil  ✎ = Skeleton-fil som jag har skrivit om eller ändrat  · = oförändrad från Skeleton

```
13jel-theme/
├── analytics/
│   └── custom-pixel.js ★          Kopia av Custom Pixel i Shopify (laddas inte upp)
├── assets/
│   ├── 13jel.css ★                Designvariabler, ljust/mörkt läge, vinterläge, komponenter, levande kort, stjärnbetyg och textstil
│   ├── favicon.png ★              Egen ikon
│   ├── jel-analytics.js ★         Samtycke, add_to_cart och begin_checkout
│   ├── jel-cart-drawer.js ★       Custom element för minivarukorgen
│   ├── jel-color-search.js ★      Custom element för sök på färg (CIELAB)
│   ├── jel-easter-egg.js ★        🥚
│   ├── jel-easter-egg.png ★       Egen illustration
│   ├── jel-pattern-preview.js ★   Custom element för förhandsvisningen
│   ├── jel-recolor.js ★           Custom element för färgläggning i canvas
│   ├── jel-wishlist.js ★          Önskelista i localStorage
│   ├── critical.css ✎             Temafärger borttagna
│   └── icon-*.svg ·
├── config/ ·
├── docs/
│   └── screenshots/ ★
├── layout/
│   ├── theme.liquid ✎             Lägesskript, typsnitt, favicon, egen CSS, GTM, strukturerad data, minivarukorg, önskelista och dataLayer
│   └── password.liquid ✎          GTM
├── locales/ ·
├── sections/
│   ├── header.liquid ✎            Fast header med vinterläge, mörkt läge, önskelista och mobilmeny
│   ├── footer.liquid ✎
│   ├── header-group.json ·
│   ├── footer-group.json ✎
│   ├── jel-hero.liquid ★
│   ├── jel-featured-patterns.liquid ★
│   ├── jel-collection.liquid ★
│   ├── jel-product.liquid ★
│   ├── jel-palette.liquid ★
│   ├── jel-pattern-preview.liquid ★
│   ├── jel-recolor.liquid ★
│   ├── jel-reviews.liquid ★
│   ├── jel-related-patterns.liquid ★
│   ├── jel-cart.liquid ★
│   ├── jel-cart-drawer.liquid ★
│   ├── jel-color-search.liquid ★
│   ├── jel-wishlist.liquid ★
│   ├── page.liquid ✎              Textsidor (licenser, villkor, om, FAQ, kontakt)
│   ├── 404.liquid ✎               Felsida med valbara mönsterförslag
│   ├── search.liquid ✎            Sök med produktkort och sidor
│   ├── collections.liquid ✎       Alla kollektioner som kort
│   ├── article.liquid ·
│   ├── blog.liquid ·
│   └── password.liquid ·
├── snippets/
│   ├── jel-product-card.liquid ★
│   ├── jel-stars.liquid ★
│   ├── jel-family-color.liquid ★
│   ├── jel-theme-toggle.liquid ★
│   ├── jel-winter.liquid ★
│   ├── jel-easter-egg.liquid ★
│   ├── jel-gtm-head.liquid ★
│   ├── jel-datalayer.liquid ★
│   ├── jel-structured-data.liquid ★
│   ├── css-variables.liquid ·
│   ├── image.liquid ·
│   └── meta-tags.liquid ·
├── templates/
│   ├── 404.json ✎                 Valda mönsterförslag
│   ├── article.json ·
│   ├── blog.json ·
│   ├── cart.json ✎                13jel-varukorg
│   ├── collection.json ✎          13jel-kollektion
│   ├── gift_card.liquid ·
│   ├── index.json ✎               Hero + utvalda mönster
│   ├── list-collections.json ·    Använder collections.liquid
│   ├── page.json ·                Använder page.liquid
│   ├── page.color-search.json ★   Sidan Hitta på färg
│   ├── page.wishlist.json ★       Sidan Önskelista
│   ├── password.json ·
│   ├── product.json ✎             Produkt, palett, förhandsvisning, färgläggning, recensioner, liknande mönster
│   └── search.json ·              Använder search.liquid
├── .shopifyignore ★
└── README.md ★
```

### Sektioner

| Fil | Används på | Innehåll |
|---|---|---|
| `header.liquid` | Alla sidor | Fast i toppen vid scroll, logga, meny, knappar för snöfall och ljust/mörkt läge, önskelista och varukorg med antal, konto och mobilmeny utan JS (`<details>`). Inställning för vinterläge i editorn |
| `footer.liquid` | Alla sidor | Slogan, meny, betalikoner |
| `jel-hero.liquid` | Startsida | Eget mönster tilat som bakgrund, med justerbar rutstorlek i editorn |
| `jel-featured-patterns.liquid` | Startsida | Rutnät med valfri kollektion |
| `jel-collection.liquid` | Kollektioner | Motivfilter (taggar), **färgfilter** (Search & Discovery-filter på metafält), sortering på svenska och sidnumrering |
| `jel-product.liquid` | Produkt | Stjärnbetyg som länkar till recensionerna, licenser som klickbara kort (radioknappar), utfällbar licensjämförelse, spara i önskelistan, klickbara miniatyrbilder och licenstexter redigerbara i editorn |
| `jel-palette.liquid` | Produkt | Mönstrets färgpalett från metafält – klicka för att kopiera hex-kod |
| `jel-pattern-preview.liquid` | Produkt | Mönstret på olika ytor (platt, kudde, tapet, mobilskal) med skalreglage – custom element i `assets/jel-pattern-preview.js` |
| `jel-recolor.liquid` | Produkt | Färglägg mönstret själv: fem färgväljare, slumpat färgtema, återställ, skalreglage och kopiera färgkoder. Ritas i `<canvas>` |
| `jel-reviews.liquid` | Produkt | Snittbetyg och de senaste recensionerna från verifierade köpare, läses från metafält |
| `jel-related-patterns.liquid` | Produkt | Liknande mönster rankade efter gemensamma taggar (2 p) och färgfamiljer (1 p) |
| `jel-cart.liquid` | Varukorg | Licens per rad, sammanfattning och obligatoriskt **samtycke till digital leverans** som sparas som orderattribut |
| `jel-cart-drawer.liquid` | Alla sidor | Minivarukorg (`<dialog>`) via Cart AJAX API och Section Rendering API. Stoppar dubbletter av samma licens |
| `jel-color-search.liquid` | Hitta på färg | Sök mönster på färg (väljare, hex, pipett, snabbval). Jämför mot alla palettfärger med ΔE i CIELAB |
| `jel-wishlist.liquid` | Önskelista | Sparade mönster från `localStorage`, hämtas via AJAX API (`/products/{handle}.js`). Borttagna mönster rensas automatiskt |
| `page.liquid` | Textsidor | Läsvänlig kolumn med stil för rubriker, listor och tabeller, plus valfri knapp |
| `404.liquid` | Felsida | Vänligt felmeddelande och mönsterförslag som väljs i editorn |
| `search.liquid` | Sök | Mönster som produktkort, sidor som länkar, sidnumrering och tomt läge |
| `collections.liquid` | `/collections` | Alla kollektioner som kort med bild och antal mönster |

### Snippets och assets

| Fil | Innehåll |
|---|---|
| `snippets/jel-product-card.liquid` | Återanvänt produktkort med stjärnbetyg, färgrutor, hjärta för önskelistan och levande mönster vid hover |
| `snippets/jel-stars.liquid` | Stjärnbetyg med halva stjärnor och uppläst betyg för skärmläsare |
| `snippets/jel-family-color.liquid` | Representativ färg per färgfamilj |
| `snippets/jel-theme-toggle.liquid` | Knapp för ljust/mörkt läge, valet sparas i `localStorage` |
| `snippets/jel-winter.liquid` | Vinterläge: snöfall och snö på headern, automatiskt 1 dec – 6 jan. Styrs i temaeditorn och kan stängas av av besökaren |
| `snippets/jel-easter-egg.liquid` | 🥚 |
| `snippets/jel-gtm-head.liquid` | GTM + Consent Mode v2 |
| `snippets/jel-datalayer.liquid` | E-handelsdata till `dataLayer` |
| `snippets/jel-structured-data.liquid` | Strukturerad data (schema.org) för produkter och startsida |
| `assets/13jel.css` | Designvariabler, ljust/mörkt läge, vinterläge, typografi, knappar, kort, levande kort, rutnät, stjärnbetyg, önskelista och textstil |
| `assets/jel-analytics.js` | Samtycke och klickhändelser |
| `assets/jel-cart-drawer.js` | Lägg till och ta bort utan omladdning, uppdaterar antalet i headern |
| `assets/jel-color-search.js` | Färgomvandling sRGB → CIELAB och rankning av mönster |
| `assets/jel-pattern-preview.js` | Ytor och skala i mönsterförhandsvisningen |
| `assets/jel-recolor.js` | Kopplar varje pixel till närmaste palettfärg och förskjuter den med färgskillnaden, så att kantutjämning och skuggning följer med |
| `assets/jel-wishlist.js` | Önskelista i `localStorage`, synk mellan flikar och `add_to_wishlist` till GA4 |

### Levande produktkort

När man håller musen över ett produktkort, eller tabbar till det, tonar mönstret in tilat i 2 × 2 rutor och glider sakta snett nedåt. Det är ren CSS: rutorna är exakt halva bildens storlek, så när de har glidit en hel ruta är bilden identisk med början och animationen loopar utan skarv – vilket visar att mönstret är sömlöst. Animationen stängs av vid `prefers-reduced-motion`.

### Färglägg mönstret själv

Kunden byter mönstrets palettfärger och ser resultatet tilat direkt på produktsidan. När sidan laddas kopplas varje pixel till närmaste palettfärg (samma idé som k-means i appen). Vid varje ändring **förskjuts** pixlarna med skillnaden mellan gammal och ny färg istället för att bytas ut – så följer kantutjämning, skuggning och textur med. Bilden ritas i `<canvas>` och uppdateras högst en gång per bildruta medan man drar i färgväljaren.

- **Slumpa färgtema** vrider alla färger lika mycket runt färgcirkeln (HSL), så att mönstrets harmoni behålls
- **Egen färgsättning:** när kunden har ändrat något visas en knapp för att kopiera färgkoderna och en länk till kontaktsidan
- Allt sker i webbläsaren – originalfilen påverkas aldrig

### Metafält

| Metafält | Typ | Sätts av | Används till |
|---|---|---|---|
| `product.custom.palette` | Lista med färger | Appen (webhook och batch) | Färgrutor på kort och produktsida, sök på färg, färgläggning |
| `product.custom.palette_source` | Text | Appen | Media-id för bilden paletten räknades fram från |
| `product.custom.dominant_color` | Färg | Appen (webhook och batch) | – |
| `product.custom.color_families` | Lista med text | Appen (webhook och batch) | Färgfilter, liknande mönster och strukturerad data |
| `product.reviews.rating` | Betyg (1–5) | Appen vid godkänd recension | Stjärnor på kort och produktsida, strukturerad data |
| `product.reviews.rating_count` | Heltal | Appen vid godkänd recension | Antal recensioner |
| `product.custom.reviews` | JSON | Appen vid godkänd recension | De 10 senaste recensionerna |
| `order.custom.licenses` | JSON | Appens webhook | Licensnycklar och nedladdningslänkar på ordern i admin |

## Mörkt läge

Temat följer systemets inställning (`prefers-color-scheme`) och har en knapp i headern för att välja själv. Valet sparas i `localStorage` och sätts med ett litet skript allra först i `<head>`, före CSS:en, så att sidan aldrig blinkar till i fel läge. Eftersom alla färger är CSS-variabler (`--jel-*`) räcker det att byta värdena på ett ställe – kraftpapperet blir mörk choklad och konturerna krämvita.

## Vinterläge

Mellan 1 december och 6 januari faller snö över butiken och snödroppar hänger från headerns underkant. Datumet kontrolleras i besökarens webbläsare, så Shopifys sidcache påverkar inte. Snöfallet ligger mellan innehållet och headern och släpper igenom alla klick.

- **Administratören** väljer *Automatiskt*, *Alltid på* eller *Av* under Header i temaeditorn
- **Besökaren** kan stänga av snöfallet med ❄-knappen i headern – valet sparas i `localStorage`
- **Vid `prefers-reduced-motion`** visas bara snön på headern, utan snöfall

## SEO

- Produktsidor har strukturerad data (`schema.org/Product`) med pris per licens, tillgänglighet, bild och färger
- Betyg och recensioner (`AggregateRating`, `Review`) när mönstret har recensioner
- Startsidan har `Organization` och `WebSite` med sökfunktion
- Egen favicon och delningsbild för sociala medier

## Analys

GA4 är implementerat via GTM. Ingen spårning sker innan besökaren har godkänt cookies i Shopifys cookiebanner (Consent Mode v2, standardvärde `denied`).

| Händelse | Var | Hur |
|---|---|---|
| `view_item_list` | Kollektion | `jel-datalayer.liquid` |
| `view_item` | Produkt | `jel-datalayer.liquid` |
| `add_to_cart` | Produkt | `jel-analytics.js` – via händelsen `jel:cart-added` från minivarukorgen |
| `add_to_wishlist` | Kort och produktsida | `jel-wishlist.js` |
| `view_cart` | Varukorg | `jel-datalayer.liquid` |
| `begin_checkout` | Varukorg | `jel-analytics.js` – väntar på GTM innan formuläret skickas |
| `purchase` | Kassa | Custom Pixel (`analytics/custom-pixel.js`) som laddar samma GTM-container |
| `easter_egg_found` | Alla sidor | `jel-easter-egg.js` 🥚 |

**GTM-konfiguration:** Google-tagg (utlöses vid initiering, utom i pixeln), en GA4-händelsetagg för alla e-handelshändelser med e-handelsdata från datalagret, och en separat GA4-händelsetagg för `easter_egg_found`.

| Tag Assistant | GA4 Realtid |
|---|---|
| ![Google Tag Assistant](docs/screenshots/google-tag-assistant.png) | ![GA4 Realtid](docs/screenshots/google-analytics.png) |

> Besökare med annonsblockerare eller webbläsare med inbyggt spårningsskydd (t.ex. Brave) blockerar GTM och syns inte i GA4.

## Köra lokalt

Kräver [Shopify CLI](https://shopify.dev/docs/api/shopify-cli).

```bash
git clone https://github.com/13jel/13jel-theme.git
cd 13jel-theme
shopify theme dev --store 13jel --theme-editor-sync
```

Öppna http://127.0.0.1:9292

## Deploy

```bash
shopify theme push --live
```

## Skärmdumpar

| Startsida | Kollektion med färgfilter |
|---|---|
| ![Startsida](docs/screenshots/startsida.png) | ![Kollektion](docs/screenshots/kollektion.png) |

| Produktsida | Mönsterförhandsvisning |
|---|---|
| ![Produkt](docs/screenshots/produkt.png) | ![Förhandsvisning](docs/screenshots/forhandsvisning.png) |

| Färglägg mönstret själv | Hitta på färg |
|---|---|
| ![Färglägg](docs/screenshots/farglagg.png) | ![Sök på färg](docs/screenshots/fargsok.png) |

| Levande produktkort | Önskelista |
|---|---|
| ![Levande produktkort](docs/screenshots/levande-kort.gif) | ![Önskelista](docs/screenshots/onskelista.png) |

| Recensioner | Minivarukorg |
|---|---|
| ![Recensioner](docs/screenshots/recensioner-butik.png) | ![Minivarukorg](docs/screenshots/minivarukorg.png) |

| Varukorg | Order i admin |
|---|---|
| ![Varukorg](docs/screenshots/varukorg.png) | ![Order](docs/screenshots/order-admin.png) |

| Mörkt läge | Vinterläge |
|---|---|
| ![Mörkt läge](docs/screenshots/morkt-lage.png) | ![Vinterläge](docs/screenshots/vinterlage.png) |

---

<details>
<summary>🥚 Det finns ett påskägg någonstans i butiken. Klicka för att se det – men bara om du ger upp!</summary>

<br>

![Påskägget](docs/screenshots/paskagg.png)

**Så hittar du det:**
- **Dator:** ↑ ↑ ↓ ↓ ← → ← → B A
- **Mobil:** tryck 13 gånger på sloganen i footern inom fem sekunder

</details>