# Panggala

Panggala is a mobile-first tourist guide prototype for Pangasinan. The interface
uses plain HTML, CSS, and vanilla JavaScript. A small PHP/MySQL API stores spots,
favorites, trips, and supporting reference data. The screens are optimized for
a 390 × 844 phone viewport and adapt to other widths.

## Run the web prototype

### Requirements

- XAMPP with Apache, PHP 8+, and MySQL/MariaDB.
- Node.js is only needed for the optional Capacitor Android build.

### Setup

1. Start **Apache** and **MySQL** in the XAMPP Control Panel.
2. In phpMyAdmin, import `database/schema.sql`, then import
   `database/seed.sql`. The seed data is explicitly unverified sample data.
3. Copy `.env.example` to `.env`. Set the database username and password to
   match your local MySQL setup. Never commit `.env`.
4. From this folder, start PHP's local server:

   ```powershell
   C:\xampp\php\php.exe -S 127.0.0.1:8081 router.php
   ```

5. Open `http://127.0.0.1:8081/` in a browser. Use the launcher to open a
   screen. Do not open the HTML files with `file://`; the app uses `fetch()`.

The API is under `api/`. PHP's local server routes requests through `router.php`,
which blocks private configuration, database, and build files from web access.
On Apache, the included `.htaccess` rules provide the corresponding protections.
No Composer packages or frontend build step are needed.

## Optional Android build

1. Install Node.js LTS, Android Studio, and the Android SDK platform/build tools
   matching `android/variables.gradle`.
2. Run `npm install`, then:

   ```powershell
   npm run android:apk
   ```

3. The debug APK is written to
   `android/app/build/outputs/apk/debug/app-debug.apk`.

Capacitor packages the web screens; it does not bundle PHP or MySQL. The APK
therefore needs a reachable PHP/MySQL API server for database-backed screens.
The local `127.0.0.1` setup above is only reachable on the development computer.

## Folder structure

- `index.html` — screen launcher.
- `1-splash.html` through `35-help-about.html` — the 35 prototype screens.
- `app.js`, `screens/styles.css`, and `css/motion.css` — shared app behavior,
  design tokens, responsive layout, and motion.
- `js/` — screen and data behavior modules (see below).
- `data/spots.json` — source spot records used to generate database seed data.
  Spot details and coordinates are estimates and must be verified.
- `data/photos.json` — photo source, license, author, and review status.
- `assets/img/spots/` — locally stored, resized spot photos.
- `api/` — PHP JSON endpoints.
- `config/` — private database/session configuration.
- `database/` — SQL schema, sample seed, and migration notes.
- `tools/photo-review.html` — local review gallery for every available photo
  candidate.
- `android/` — generated Capacitor Android project.

## JavaScript modules

- `js/data.js` — loads and normalizes spot records from `api/spots.php`; caches
  the last successful response for offline use.
- `js/i18n.js` — English, Filipino, Pangasinan, and Ilocano interface strings.
- `js/location.js` — browser geolocation, the Dagupan sample-location fallback,
  and distance calculations.
- `js/map.js` — Leaflet map, OpenStreetMap tiles, spot markers, and filters.
- `js/motion.js` — shared motion and scroll-reveal helpers.
- `js/routing.js` — OSRM road estimates and simulated active-navigation display.
- `js/search-filter.js` — recent searches, category/distance filters, and sort.
- `js/contacts.js` — renders only verified emergency contacts.
- `js/travel-info.js` — loads travel tips and verified transport entries.
- `js/credits.js` and `js/feedback.js` — photo credits and app feedback.
- `js/gallery.js` — loads the selected spot image and its photo credit.
- `js/spots-screens.js` — data-driven home, explore, category, detail, saved,
  and nearby screens.
- `js/trips.js` — local trip cache and PHP trip synchronization, stop ordering,
  and estimated totals.
- `js/weather.js` — Open-Meteo weather request and labeled sample fallback.

## Data, services, and limitations

- **Spot details:** The supplied descriptions, fees, hours, and coordinates
  remain sample data. `date_verified` is empty until a human verifies a record.
  Ratings are not supplied by the spot dataset; the interface must not invent
  them.
- **Map:** Leaflet displays live OpenStreetMap tiles when online. The map shows
  OpenStreetMap attribution and requires an internet connection.
- **Routing:** Route preview requests a driving route and estimate from the
  public OSRM service. Active navigation displays OpenStreetMap tiles and the
  OSRM route geometry. Spot coordinates are sample values; routes are
  illustrative and not guaranteed directions or live GPS guidance. When OSRM
  is unavailable, the screen shows a labeled straight-line sample route.
  Active-navigation progress and rerouting remain simulated. Trip ordering uses
  nearest-neighbor straight-line distance on approximate coordinates and
  assumes 40 km/h for drive time.
- **Weather:** The PHP endpoint fetches current conditions and a five-day
  forecast from Open-Meteo. If the request fails or the browser is offline,
  labeled sample values are shown.
- **Photos:** Approved local photo paths come from `data/photos.json`, which
  also fills missing or stale database paths. All 24 spots have a selected
  local photo; related images are identified in the gallery and image credits.
  The gradient placeholder appears only when an image is unavailable.
- **Persistence:** Preferences use this browser's local storage. Favorites and
  saved trips are synchronized to the PHP API and scoped to the browser's PHP
  session. There are no user accounts.
- **Offline:** Previously cached spots, favorites, and the last trip remain
  available in the same browser. Live map tiles, weather, and API updates need
  the network. There is no service worker.

For manual checks, see [`TESTING.md`](./TESTING.md). Image and service sources
are listed in [`CREDITS.md`](./CREDITS.md).
