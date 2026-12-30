# Predbat Savings Card

A Home Assistant dashboard card showing the financial benefit of Predbat's optimisation separately from the overall value of your solar and battery system.

## Screenshot

![Predbat Savings Card](images/predbat-savings-card.png)

## Features

- Total Predbat savings, average daily savings and the date tracking began.
- Yesterday's real and battery-adjusted savings.
- Total system savings compared with no solar or battery.
- Yesterday's actual energy cost vs Predbat's simulated alternatives.
- 7-day, 30-day, 1-year and lifetime history views with clearly labelled partial history.
- Automatically detects native Predbat entities; visual editor and optional entity overrides.
- Responsive layout tested on Home Assistant 2026.11, Mac and iPhone.
- No additional helpers, integrations or JavaScript libraries required.

Companion card: [Predbat Visual Timeline Card](https://github.com/peterbuch4/predbat-visual-timeline).

## Installation

### Marketplace (formerly HACS) — recommended

1. Open **Settings → Marketplace** in Home Assistant (HACS on older installations).
2. Search for **Predbat Savings Card** and download it.
3. Refresh Home Assistant.
4. Add the card using the visual card picker, or use the configuration below.

No custom repository is required: the card is included in the default Marketplace catalogue.

If the card does not appear yet, allow time for the Marketplace catalogue to refresh, or add `https://github.com/peterbuch4/predbat-savings-card` under **Custom repositories** as a Dashboard repository.

### Manual installation

Copy `predbat-savings-card.js` into `/config/www/` and add the resource `/local/predbat-savings-card.js` as a JavaScript Module in Settings → Dashboards → Resources. Refresh Home Assistant.

```yaml
type: custom:predbat-savings-card
```

The visual editor allows a custom title, automatic or ISO currency selection, history, cost comparison and explanatory details. The default currency fallback is GBP.

## How the savings are calculated

Predbat's default simulated baseline already charges the battery at the cheapest rate, so **Predbat savings are the extra benefit of optimisation**, not all savings from owning solar and batteries. The total system savings already includes that extra benefit; do not add the totals together.

The cumulative Predbat counter uses real (unadjusted) savings. The daily adjusted figure also takes changes in battery value into account. Monetary values come from native Predbat entities and are converted from minor currency units. The figures are Predbat estimates, not verified supplier bills. The tracking start date comes from Predbat; it may be more recent than the original installation date.

[Predbat cost-saving documentation](https://springfall2008.github.io/batpred/output-data/#cost-saving-data)

## Required entities

| Entity | Configuration override |
| --- | --- |
| `predbat.savings_total_predbat` | `total_predbat` |
| `predbat.savings_total_pvbat` | `total_pvbat` |
| `predbat.savings_total_actual` | `total_actual` |
| `predbat.savings_yesterday_predbat` | `yesterday_predbat` |
| `predbat.savings_yesterday_pvbat` | `yesterday_pvbat` |

Use `prefix:` or individual entity overrides for a custom Predbat installation. Enable Predbat's own savings calculation if the entities are missing.

## Recorder and historical data

The cumulative total is read directly from Predbat. History uses Home Assistant's Recorder data for the cumulative Predbat savings entity, so no additional helpers are necessary. Where Recorder uses an include-only list, ensure this entity is included:

```yaml
recorder:
  include:
    entities:
      - predbat.savings_total_predbat
```

Merge the entity into your existing Recorder configuration; do not duplicate the Recorder section. Other savings entities may also be recorded if desired. No previously purged data can be reconstructed by this card.

Full period totals require both matching cumulative snapshots and the same tracking start date. Partial graphs show only retained records. Lifetime always displays the native cumulative total even if earlier history has been purged. An annual period requires sufficient Recorder retention, not merely that the installation is a year old.

## Support and licence

Report reproducible issues via GitHub Issues, including your Home Assistant and Predbat versions, relevant entity states and a screenshot (redact personal information).

MIT License. Independent community dashboard card, not an official Predbat integration.

## Support development

If you find this card useful and would like to support future development, you are welcome to buy me a coffee. All contributions are entirely optional and the card will always remain free.

[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/peterbuch4)
