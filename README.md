# Nifty Over Fifty – niftyoverfifty.ie

The website for Rush Senior Citizens – Nifty Over Fifty.

## What's here
- `index.html` – home page (meeting details, what's on, weather, join us)
- `directory.html` – the local directory. Each listing is one `<div class="entry">` block: copy one to add a listing, delete one to remove it.
- `assets/` – styles, fonts (self-hosted, so no cookies or tracking), images and the weather script
- `scripts/fetch_weather.py` – gets Met Éireann warnings for Dublin and a 4-day forecast for Rush
- `.github/workflows/deploy.yml` – publishes the site on every change, and every 30 minutes to refresh the weather

## Editing
Open a file on GitHub, click the pencil, make the change and press **Commit changes**. The site updates within a couple of minutes.

The winter-break notice is near the top of `index.html` (look for `CLUB NOTICE`).

## Good to know
- GitHub pauses scheduled jobs on repositories with no changes for 60 days. If the weather stops updating, make any small edit (or re-enable the workflow under the Actions tab).
- Weather warnings: Met Éireann. Forecast: Open-Meteo.com (CC BY 4.0). Fonts: Atkinson Hyperlegible and Bricolage Grotesque (SIL Open Font License).
