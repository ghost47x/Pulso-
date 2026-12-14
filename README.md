<p align="center"><img src="assets/logo-wordmark.png" alt="Pulso" width="260"></p>

<h1 align="center">Pulso · 智慧工廠即時監控系統</h1>

<p align="center">
<a href="https://github.com/ghost47x/Pulso-/actions/workflows/ci.yml"><img src="https://github.com/ghost47x/Pulso-/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI status"></a>
<img src="https://img.shields.io/badge/PWA-installable%20%C2%B7%20offline-0ea5e9" alt="Installable PWA">
<img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license">
</p>

<p align="center">
Smart factory monitoring for industrial IoT: live machine status, alerts, downtime,
predictive maintenance and service bookings, in English and 繁體中文.
</p>

<p align="center">
<a href="https://ghost47x.github.io/Pulso-/"><b>Live site</b></a> ·
<a href="https://claude.ai/artifact/DnFGRQPYiYB2k54sshNjgr">Preview</a> ·
Demo login <code>demo@pulso.app</code> / <code>demo1234</code> ·
Invite code <code>DEMO-2026</code>
</p>

![Pulso dashboard](docs/screenshots/dashboard.png)

Pulso shows how a factory floor can be watched and maintained from one screen. It solves
real plant problems: spotting a machine that is drifting before it fails, logging every
stop with its cause, turning sensor trends into a maintenance date, and booking a service
company for that date. It is a portfolio project, so the machines and readings are
simulated, but the data layer is built so a real source (MQTT, OPC UA, a backend API) can
be plugged in.

**Built with:** vanilla JavaScript (ES modules, no framework, no build step), HTML and
CSS, hand-written SVG charts, Node's built-in test runner, and an optional Node
Server-Sent Events server for shared live data.

| Landing page | Predictive maintenance |
|---|---|
| ![Landing page](docs/screenshots/landing.png) | ![Predictive maintenance](docs/screenshots/maintenance.png) |

## Features

- **Company setup.** After sign-up you introduce your company (name, industry, city).
  Pulso suggests a typical set of lines and machines for that industry, which you can
  rename, add to or remove. Coworkers join with an invite code (try `DEMO-2026`).
- **Live monitoring.** Plain-language "Today at a glance", KPIs, a floor map laid out from
  your lines, and machine cards with temperature, load, utilization and health.
- **Alerts and downtime.** Rule-based alerts with acknowledge, a stop log, causes and MTTR.
- **Calculated predictive maintenance.** Remaining life comes from a least-squares trend of
  each machine's measured health (`js/core/predict.js`), with a vibration z-score check for
  unusual readings. The UI explains each prediction in one sentence.
- **Book a maintenance company.** Choose the machine, a service company that handles that
  machine type, a day (next 14 days, closed Sundays) and a free time slot. You get a
  confirmation with a reference number and a calendar file, and can change or cancel it.
- **Install as an app.** Pulso is a Progressive Web App. On a phone choose *Add to Home
  Screen* (or the **Install app** button in Chrome and Edge); it opens full screen and keeps
  working offline, because a service worker (`sw.js`) stores every page, script, icon and
  photo on the device.
- **Reports.** Machine status, downtime log, OEE by line and bookings as CSV (opens in
  Excel with Chinese text intact), with download or copy.
- **Machinery news.** Curated articles with links to the original publishers.
- **Roles.** Operators watch and acknowledge; maintenance technicians can also book;
  supervisors and managers can also manage the company and see the invite code.
- **Easy for everyone.** Light/dark theme, three text sizes, `?` explanations for every
  term, a help page with a glossary, and a welcome tour.

### About accounts and data

Accounts, companies and bookings are stored in this browser (`localStorage`), with salted
SHA-256 password hashes, so the project runs as a static site. The service companies are
fictional examples (`.example` addresses) and no messages are sent. For production, replace
`js/core/auth.js`, `company.js` and `bookings.js` with calls to a backend such as Supabase;
the views only use their small public functions.

## Run it

```bash
python3 -m http.server 8080      # then open http://localhost:8080
npm test                         # 24 unit tests, Node 18+ (no packages to install)
```

Demo login: `demo@pulso.app` / `demo1234`. To join the demo company as a new user,
sign up and enter the invite code `DEMO-2026`.

### Host it on GitHub Pages

The site is fully static, so GitHub Pages can serve it as is: in the repository go to
**Settings → Pages**, choose **Deploy from a branch**, pick `main` and `/ (root)`, and save.
The site appears at `https://<user>.github.io/<repo>/` after a minute.

### Automatic checks

Every push and pull request runs `.github/workflows/ci.yml` on GitHub Actions: a syntax
check of every JavaScript file, a manifest check, and the full test suite on Node 20 and 22.
`tests/pwa.test.js` makes sure every file a page loads is in the offline cache and that all
paths stay relative, so the app keeps working under the `/Pulso-/` subpath on GitHub Pages.

When you change a cached file, bump `VERSION` at the top of `sw.js` so installed copies
pick up the new release.

### Optional live data server

```bash
npm run stream                   # http://localhost:8787/stream (Server-Sent Events)
# open http://localhost:8080/dashboard.html?stream=http://localhost:8787/stream
```

The server runs the simulation once and pushes a snapshot every 1.5 s, so every browser
sees the same factory. To monitor real machines, replace `Sim.step()` in
`server/stream-server.mjs` with readings from an MQTT broker or OPC UA client and keep the
snapshot format.

## Structure

| Path | What it does |
|---|---|
| `index.html` | Landing page: live preview, features, machine gallery, news, credits |
| `login.html`, `register.html`, `setup.html` | Log in, sign up, company setup |
| `dashboard.html` | The app shell and its views |
| `js/core/` | Logic without UI, testable in Node: `store`, `auth` (roles), `company` (templates, invites), `sim` (simulator), `predict` (trend maths), `bookings`, `report` (CSV), `theme`, `news-data` |
| `js/ui/shared.js` | Shared helpers and dashboard state |
| `js/views/` | One file per dashboard view: overview, alerts, downtime, maintenance, service, analytics, reports, news, company, detail, help |
| `js/app.js` | Navigation, routing, live clock and events |
| `js/setup.js`, `js/authpage.js`, `js/landing.js` | Page scripts |
| `js/i18n.js`, `js/icons.js`, `js/photos.js`, `js/charts.js` | Text, Lucide icons, photo credits, SVG charts |
| `manifest.webmanifest`, `sw.js`, `js/pwa.js` | Installable app: name and icons, offline cache, install button |
| `tests/` | `node:test` unit tests |
| `.github/workflows/ci.yml` | Runs the checks and tests on every push and pull request |
| `assets/` | Logo, favicon, app icons and machine photos |
| `docs/screenshots/` | Images used in this README |
| `server/stream-server.mjs` | Optional live data server |

## How the simulation works

One tick is one minute of factory time (1.5 s at 1×). Each machine's temperature follows
its load and wear, vibration rises as health falls, and health drops at a wear rate set by
machine type. Faults happen on overheating, on badly worn machines and at random; stops
and changeovers create downtime records. OEE is availability × performance × quality.
Health is logged every 10 minutes; the forecast fits a line through those readings and
projects when health reaches 40.

## Photo credits

Machine photos are openly licensed images from Flickr, found through Openverse
and resized. Full credits with links are in `js/photos.js` and at the bottom of
the landing page.

| Photo | Author | License |
|---|---|---|
| CNC vertical machining center | Kitmondo.com | CC BY 2.0 |
| Fanuc robot | Kitmondo.com | CC BY 2.0 |
| Injection molding machine | HaiflyMachine | CC BY-SA 2.0 |
| Pick and place machine | SparkFun Electronics | CC BY 2.0 |
| Vitronics reflow oven | SparkFun Electronics | CC BY 2.0 |
| Robotic welding cell, assembly line | jurvetson | CC BY 2.0 |
