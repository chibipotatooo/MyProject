# Testing Panggala

## API integration checks

Start Apache/MySQL, import the schema and seed if needed, then run the PHP
server from the project root:

```powershell
C:\xampp\php\php.exe -S 127.0.0.1:8081 router.php
```

In another PowerShell window:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\tests\api-smoke.ps1
```

The script checks CSRF rejection, trip creation, trip update, stop reordering,
and duplicate-stop validation. It creates a temporary trip in its own PHP
session and deletes it in a `finally` block. It requires two seeded spots.

## Browser checks

Use the integrated screen launcher at `http://127.0.0.1:8081/`:

1. Open **Trip planner**, edit the name, remove or drag a stop, then save.
2. Open **My trips**, rename the trip, reopen it, and delete it. Confirm the
   list count updates and the trip is removed from this session.
3. Open **Home**, **Explore**, a category list, **Search results**, **Saved**,
   and **Nearby**. Confirm spot names and counts come from the API and missing
   ratings are not rendered as `0.0`.
4. Open **Weather & tips**. Confirm weather is live when Open-Meteo is reachable,
   the fallback is labeled sample data, general tips load, and unverified fares
   are not shown.
5. Open **Emergency contacts**. Only database contacts with a verification
   date should be callable; the current seed intentionally has no verified
   local contacts, so the empty state is expected.
6. Open **Help & about**. Submit sample app feedback using scores 1–5, and
   verify image credits link to each photo's source and license.
7. Open `tools/photo-review.html` through the local server. Confirm the selected
   primary photos and remaining candidates appear beside their spot names.
8. Use browser responsive mode at 320, 360, 390, 430, 600, 768, and 1024 px.
   At 390 × 844 check the screen layout; at 768 × 1024 verify the centered
   phone column.
9. Toggle offline mode after the app has loaded. Check the offline banner and
   local cached spot/trip/favorite behavior. Restore network to test API writes.

## Android build check

After installing a matching Android SDK platform and build tools, run
`npm run android:apk`. Verify the debug APK exists at
`android/app/build/outputs/apk/debug/app-debug.apk`. The Capacitor package
does not contain PHP/MySQL; database-backed flows need a reachable API host.
