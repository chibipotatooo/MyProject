# Five-minute Panggala demo

Before presenting, start XAMPP Apache and MySQL, open the app at
`http://127.0.0.1:8081/`, and use a 390 × 844 mobile viewport. Mention that
spot details are sample data and that map/weather require internet access.

| Time | Click path | Show and say |
| --- | --- | --- |
| 0:00–0:35 | Launcher → **2 Home** | Point out the featured Pangasinan spot, categories, nearby cards, and sample-data labels. |
| 0:35–1:20 | Search → type **Patar Beach** → result → spot details | Show live filtering, sample fee/hour labels, and save the spot. Favorites are tied to the current browser session. |
| 1:20–2:00 | Back → **3 Map** → select a pin and category chip | Show the OpenStreetMap tiles, pin preview, and attribution. Mention that map tiles and the Leaflet CDN need internet. |
| 2:00–3:10 | Open a spot → **Navigate** → **Start Navigation** → Trip planner → add a spot → reorder or remove a stop → **Save trip** | Show an OSRM road estimate, then the simulated progress display. The trip planner uses approximate coordinates and a 40 km/h drive-time estimate. |
| 3:10–3:45 | **My trips** → rename the saved trip → reopen it | Show saved trip management and PHP/MySQL synchronization for this browser session. |
| 3:45–4:20 | Profile → **Weather & tips** | Show Open-Meteo weather when online. Explain that the screen falls back to labeled sample weather when unavailable. |
| 4:20–5:00 | Profile → **Edit profile** or **Language & units**, then **Saved places** | Demonstrate a locally saved preference and finish by noting there are no accounts or verified spot ratings. Spot photos are local, licensed samples. |

## Optional offline check

After loading a screen, switch the browser to offline mode without reloading.
The offline banner should appear; cached spots and local saved state remain
available. Live map tiles, weather, and server synchronization will not work.
There is no service worker, so do not promise that unloaded pages or assets can
be reopened offline. Restore the network before continuing.
