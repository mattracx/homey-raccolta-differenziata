# Raccolta Differenziata

Homey SDK v3 app (`it.raciti.raccolta-differenziata`) for a **100% offline** Italian weekly waste-collection schedule. No network permission, no cloud account, no address lookup: the calendar lives in App Settings and is evaluated on the Homey in the local timezone (fallback `Europe/Rome`).

App Homey SDK v3 per il calendario settimanale della raccolta differenziata, **interamente offline**. Nessun permesso di rete e nessun indirizzo: il calendario si configura nelle impostazioni e viene calcolato sull’Homey nel fuso orario locale.

## Features / Funzioni

- **Weekly schedule / Calendario settimanale.** Seven built-in fractions, plus custom ones. A sample week is seeded on first start (Mon organic, Tue plastic and metals, Wed paper, Thu organic + glass, Fri general waste, Sat organic, Sun none) and is meant to be replaced with your municipality’s calendar.
- **UNI 11686 colours / Colori UNI 11686.** Built-in badges follow the standard colour families:

  | Fraction | Frazione | Colour | Colore |
  | --- | --- | --- | --- |
  | Organic | Umido / Organico | `#8B5A2B` | Marrone |
  | Plastic and metals | Plastica e Metalli | `#EAB308` | Giallo |
  | Paper and cardboard | Carta e Cartone | `#2563EB` | Blu |
  | Glass | Vetro | `#16A34A` | Verde |
  | General waste | Indifferenziato | `#6B7280` | Grigio |
  | Garden waste | Sfalci e Potature | `#15803D` | Verde |
  | Diapers / textiles | Pannolini / Tessili | `#9333EA` | Viola |

- **App Settings.** Tap the fractions collected each weekday, hide built-in types you do not use, add a custom fraction (name and colour), and set the evening reminder hour (default 18:00).
- **Dashboard widget.** Shows today’s collection. From the evening cutoff onward it highlights **tomorrow** (“Stasera esponi”) so you put the bins out the night before. Optional 7-day strip (`showWeekStrip`); tap a day to read that day’s fractions.
- **Flow.**
  - Trigger **A new collection day has started** / **È iniziato un nuovo giorno di raccolta** (`schedule_day_changed`), once per local day at 00:01. Local tokens: `oggi`, `domani`.
  - Conditions **Today collection** / **Oggi raccolta** (`today_has_waste`) and **Tomorrow collection** / **Domani raccolta** (`tomorrow_has_waste`): there is / there is no collection of a chosen type (`any`, or one of the built-in fractions).
- **Global tokens.** `raccolta_oggi` (collection today) and `raccolta_domani` (collection tomorrow). Empty days read `Nessuna raccolta`.

Requires Homey Pro with app compatibility `>=12.3.0` (local platform, SDK 3).

## Install

From this repository, with the [Homey CLI](https://apps.developer.homey.app/) logged in:

```bash
homey app install
```

## Test

```bash
npm test
```

`npm test` runs `node test/schedule.test.js` (timezone, evening cutoff, formatting, Flow matching). The Homey runtime is not required.

## Layout

| Path | Role |
| --- | --- |
| `app.js` | App lifecycle, tokens, midnight trigger, settings refresh |
| `lib/schedule.js` | Pure schedule logic |
| `settings/` | App Settings page |
| `widgets/raccolta-differenziata/` | Dashboard widget |
| `.homeycompose/` | Flow cards and app manifest source |

Edit `.homeycompose/app.json` rather than the generated `app.json`.

## License

MIT. Copyright 2026 Matteo Raciti. See [LICENSE](LICENSE).
