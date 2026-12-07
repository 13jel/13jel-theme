# 13jel – butik för handritade sömlösa mönster

Inlämningsuppgift i e-handel, FSU25D, Medieinstitutet.
Julia Lindström · december 2026

13jel är en Shopify-butik som säljer mina egna digitala mönster, ritade i Procreate. Varje mönster säljs med tre licenser – **Personlig**, **Kommersiell** och **Utökad** – och levereras digitalt direkt efter köp.

Projektet består av två delar:

| Del | Repo | Beskrivning |
|---|---|---|
| **Tema** | `13jel-theme` (det här repot) | Eget Shopify-tema byggt från grunden på Skeleton |
| **App** | [`13jel-studio`](https://github.com/13jel/13jel-studio) | Node/Express-app med digital leverans, färgpalettmotor, batch-verktyg och loggning |

## Länkar

| | |
|---|---|
| Butik | https://13jel.myshopify.com (lösenord: `loldow`) |
| App – batch | https://13jel-studio.vercel.app/batch |
| App – logg | https://13jel-studio.vercel.app/logs |
| Inloggning app | Skickas separat i inlämningen |

## Kravuppfyllnad

### Betyg G

| Krav | Uppfyllt genom |
|---|---|
| Val av e-handelsplattform | Shopify |
| Produkter administreras i plattformens admin | 12 mönster med licensvarianter, SKU:er, taggar, automatiska och manuella kollektioner och metafält – allt i Shopify admin |
| Eget tema | Eget tema byggt på Skeleton: egna sektioner för startsida, kollektion, produkt, varukorg, mönsterförhandsvisning och färgpalett. Allt redigerbart i temaeditorn |
| Google Analytics via Google Tag Manager | GTM i `theme.liquid` med Consent Mode v2, e-handelshändelser via `dataLayer` och köp via Custom Pixel i kassan. Se [Analys](#analys) |
| Funktionalitet via API eller kod | Appen **13jel Studio**: webhook `orders/paid` → licensnycklar → metafält på ordern → levererad → mejl med säker nedladdningslänk. Plus färgpalett som räknas fram ur mönsterbilden |
| Deployat | Temat är publicerat i butiken, appen ligger på Vercel och deployas automatiskt vid push till `main` |

### Betyg VG

| Krav | Uppfyllt genom |
|---|---|
| Loggning av allt funktionaliteten gör, kontrollerbar på egen URL | `/logs` i appen: varje webhook, licens, leverans, mejl, nedladdning och batchändring loggas med tid, källa, status, mål, meddelande samt **före- och eftervärden**. Filter, sök, sidnumrering och gruppering per batch |
| Batch-funktionalitet där administratören väljer vilka delar som justeras och hur | `/batch` i appen: välj mönster (filter, välj alla), välj åtgärd och hur den ska köras, **förhandsgranska före/efter**, bekräfta. Åtgärder: ändra pris per licenstyp (procent/kronor/fast pris, avrundning), taggar, kollektioner (lägg till/ta bort/flytta), status och färgpalett |

## Köpflödet

```mermaid
flowchart LR
  A["Besökare"] --> B["Kollektion<br>färg- och motivfilter"]
  B --> C["Produktsida<br>licenskort + förhandsvisning"]
  C --> D["Varukorg<br>samtycke digital leverans"]
  D --> E["Shopify-kassa"]
  E -->|orders/paid| F["13jel Studio"]
  F --> G["Licensnycklar<br>Supabase"]
  G --> H["Metafält + tagg<br>på ordern"]
  H --> I["Order levererad"]
  I --> J["Mejl till kund"]
  J --> K["/download/nyckel<br>max 5 ggr, 30 dagar"]
```

## Temat

Allt är byggt med egna sektioner och snippets med prefixet `jel-`, så att inget krockar med Skeleton.

### Sektioner

| Fil | Används på | Innehåll |
|---|---|---|
| `header.liquid` | Alla sidor | Fast i toppen vid scroll, logga, meny, konto, varukorg med antal och mobilmeny utan JS (`<details>`) |
| `footer.liquid` | Alla sidor | Slogan, meny, betalikoner |
| `jel-hero.liquid` | Startsida | Eget mönster tilat som bakgrund, med justerbar rutstorlek i editorn |
| `jel-featured-patterns.liquid` | Startsida, produktsida | Rutnät med valfri kollektion |
| `jel-collection.liquid` | Kollektioner | Motivfilter (taggar), **färgfilter** (Search & Discovery-filter på metafält), sortering på svenska och sidnumrering |
| `jel-product.liquid` | Produkt | Licenser som klickbara kort (radioknappar, ingen JS), licenstexter redigerbara i editorn |
| `jel-palette.liquid` | Produkt | Mönstrets färgpalett från metafält – klicka för att kopiera hex-kod |
| `jel-pattern-preview.liquid` | Produkt | Mönstret på olika ytor (platt, kudde, tapet, mobilskal) med skalreglage – custom element i `assets/jel-pattern-preview.js` |
| `jel-cart.liquid` | Varukorg | Licens per rad, sammanfattning och obligatoriskt **samtycke till digital leverans** som sparas som orderattribut |

### Snippets och assets

| Fil | Innehåll |
|---|---|
| `snippets/jel-product-card.liquid` | Återanvänt produktkort med färgrutor |
| `snippets/jel-family-color.liquid` | Representativ färg per färgfamilj |
| `snippets/jel-gtm-head.liquid` | GTM + Consent Mode v2 |
| `snippets/jel-datalayer.liquid` | E-handelsdata till `dataLayer` |
| `assets/13jel.css` | Designvariabler, typografi, knappar, kort och rutnät |
| `assets/jel-analytics.js` | Samtycke och klickhändelser |

### Metafält

| Metafält | Typ | Sätts av | Används till |
|---|---|---|---|
| `product.custom.palette` | Lista med färger | Appens batch-verktyg | Färgrutor på kort och produktsida |
| `product.custom.dominant_color` | Färg | Appens batch-verktyg | – |
| `product.custom.color_families` | Lista med text | Appens batch-verktyg | Färgfilter på kollektionssidan |
| `order.custom.licenses` | JSON | Appens webhook | Licensnycklar och nedladdningslänkar på ordern i admin |

## Analys

GA4 är implementerat via GTM. Ingen spårning sker innan besökaren har godkänt cookies i Shopifys cookiebanner (Consent Mode v2, standardvärde `denied`).

| Händelse | Var | Hur |
|---|---|---|
| `view_item_list` | Kollektion | `jel-datalayer.liquid` |
| `view_item` | Produkt | `jel-datalayer.liquid` |
| `add_to_cart` | Produkt | `jel-analytics.js` – väntar på GTM innan formuläret skickas |
| `view_cart` | Varukorg | `jel-datalayer.liquid` |
| `begin_checkout` | Varukorg | `jel-analytics.js` |
| `purchase` | Kassa | Custom Pixel (`analytics/custom-pixel.js`) som laddar samma GTM-container |

**GTM-konfiguration:** Google-tagg (utlöses vid initiering, utom i pixeln) och en GA4-händelsetagg för alla e-handelshändelser, med e-handelsdata från datalagret.

| Tag Assistant | GA4 Realtid |
|---|---|
| ![Google Tag Assistant](docs/screenshots/google-tag-assistant.png) | ![GA4 Realtid](docs/screenshots/google-analytics.png) |

>Besökare med annonsblockerare eller webbläsare med inbyggt spårningsskydd (t.ex. Brave) blockerar av rutin GTM och syns inte i GA4. 

## Köra lokalt

Kräver [Shopify CLI](https://shopify.dev/docs/api/shopify-cli).

```bash
git clone https://github.com/[användarnamn]/13jel-theme.git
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

| Varukorg | Order i admin |
|---|---|
| ![Varukorg](docs/screenshots/varukorg.png) | ![Order](docs/screenshots/order-admin.png) |