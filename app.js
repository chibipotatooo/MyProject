(function (global) {
  const unitsStorageKey = "panggala.units";
  let csrfTokenPromise;

  async function getCsrfToken() {
    if (!csrfTokenPromise) {
      csrfTokenPromise = fetch("api/csrf.php", {
        credentials: "same-origin",
        headers: { Accept: "application/json" },
      }).then(async (response) => {
        const payload = await response.json();
        if (!response.ok || !payload.data || !payload.data.token) {
          throw new Error(payload.error || "Could not start a secure session.");
        }
        return payload.data.token;
      }).catch((error) => {
        csrfTokenPromise = null;
        throw error;
      });
    }
    return csrfTokenPromise;
  }

  async function apiRequest(path, options) {
    const requestOptions = options || {};
    const method = (requestOptions.method || "GET").toUpperCase();
    const headers = { Accept: "application/json" };
    const init = {
      method,
      credentials: "same-origin",
      headers,
    };

    if (requestOptions.body !== undefined) {
      headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(requestOptions.body);
    }
    if (!["GET", "HEAD"].includes(method)) {
      headers["X-CSRF-Token"] = await getCsrfToken();
    }

    const response = await fetch(`api/${path}`, init);
    let payload;
    try {
      payload = await response.json();
    } catch (error) {
      throw new Error(`The server returned an invalid response (${response.status}).`);
    }
    if (!response.ok) {
      throw new Error(payload.error || `The request failed (${response.status}).`);
    }
    return payload.data;
  }

  global.PanggalaApi = Object.freeze({ request: apiRequest });

  function getPhotoPath(spot) {
    if (typeof spot.photo === "string" && spot.photo.trim()) {
      return spot.photo.trim();
    }

    const gallery = Array.isArray(spot.photos) ? spot.photos : [];
    const firstPhoto = gallery[0];
    if (typeof firstPhoto === "string") {
      return firstPhoto;
    }
    return firstPhoto && (firstPhoto.large || firstPhoto.small || firstPhoto.path)
      ? firstPhoto.large || firstPhoto.small || firstPhoto.path
      : null;
  }

  function renderSpotPhoto(container, spot) {
    if (!container) {
      return;
    }

    const previousImage = container.querySelector("img.spot-photo");
    if (previousImage) {
      previousImage.remove();
    }
    const path = getPhotoPath(spot);
    if (!path) {
      container.classList.remove("has-photo");
      container.classList.add("no-photo");
      if (!container.classList.contains("card")) {
        container.setAttribute("role", "img");
        container.setAttribute(
          "aria-label",
          `No photo yet for ${spot.name}`
        );
      }
      return;
    }

    const image = document.createElement("img");
    image.className = "spot-photo";
    image.alt = spot.photoAlt || spot.name;
    image.width = Number.isFinite(spot.photoWidth) ? spot.photoWidth : 1200;
    image.height = Number.isFinite(spot.photoHeight)
      ? spot.photoHeight
      : Math.round(image.width * 0.67);
    image.loading = "lazy";
    image.decoding = "async";
    if (spot.photoSmall) {
      image.srcset = `${spot.photoSmall} 480w, ${path} 1200w`;
      image.sizes = "(max-width: 480px) 100vw, 480px";
    }
    image.addEventListener(
      "error",
      () => {
        image.remove();
        container.classList.remove("has-photo");
        container.classList.add("no-photo");
        if (!container.classList.contains("card")) {
          container.setAttribute("role", "img");
          container.setAttribute(
            "aria-label",
            `No photo yet for ${spot.name}`
          );
        }
      },
      { once: true }
    );
    container.classList.remove("no-photo");
    container.classList.add("has-photo");
    container.removeAttribute("role");
    container.removeAttribute("aria-label");
    container.prepend(image);
    image.src = path;
  }

  global.PanggalaPhotos = Object.freeze({ renderSpotPhoto });

  function getDistanceUnit() {
    return global.localStorage.getItem(unitsStorageKey) === "mi" ? "mi" : "km";
  }

  function formatDistanceKm(distanceKm) {
    const unit = getDistanceUnit();
    const value = distanceKm * (unit === "mi" ? 0.621371 : 1);
    const precisionThreshold = unit === "mi" ? 100 : 10;
    const formatted =
      value < precisionThreshold ? value.toFixed(1) : String(Math.round(value));
    return `${formatted} ${unit}`;
  }

  function formatSpeedKmh(speedKmh) {
    const unit = getDistanceUnit();
    const value = speedKmh * (unit === "mi" ? 0.621371 : 1);
    return `${Math.round(value)} ${unit === "mi" ? "mph" : "km/h"}`;
  }

  function formatDistanceMeters(distanceMeters) {
    if (getDistanceUnit() === "km" && distanceMeters < 1000) {
      return `${Math.round(distanceMeters)} m`;
    }
    return formatDistanceKm(distanceMeters / 1000);
  }

  global.PanggalaUnits = Object.freeze({
    formatDistanceKm,
    formatDistanceMeters,
    formatSpeedKmh,
    getDistanceUnit,
  });

  function createSkeleton(kind, count) {
    const skeleton = document.createElement("div");
    skeleton.className = `loading-skeleton loading-skeleton-${kind}`;
    skeleton.setAttribute("aria-hidden", "true");

    if (kind === "hero") {
      return skeleton;
    }

    for (let index = 0; index < count; index += 1) {
      const item = document.createElement("div");
      let itemClass = "loading-skeleton-card";
      if (kind === "horizontal") {
        itemClass = "loading-skeleton-tile";
      } else if (kind === "saved-trips") {
        itemClass = "loading-skeleton-trip";
      } else if (kind === "planner") {
        itemClass = "loading-skeleton-stop";
      }
      item.className = itemClass;

      if (kind === "horizontal") {
        skeleton.appendChild(item);
        continue;
      }

      if (kind === "saved-trips") {
        item.innerHTML =
          '<span class="loading-skeleton-icon"></span><span class="loading-skeleton-copy"><i></i><i></i></span>';
      } else if (kind === "planner") {
        item.innerHTML =
          '<span class="loading-skeleton-number"></span><span class="loading-skeleton-copy"><i></i><i></i></span>';
      } else {
        item.innerHTML =
          '<span class="loading-skeleton-thumb"></span><span class="loading-skeleton-copy"><i></i><i></i><i></i></span>';
      }
      skeleton.appendChild(item);
    }

    return skeleton;
  }

  function startLoading(configurations) {
    const startedAt = Date.now();
    const states = configurations.map((configuration) => {
      const kind = configuration.kind || "cards";
      const count = configuration.count || 3;
      const skeleton = createSkeleton(kind, count);

      if (configuration.element) {
        const element = configuration.element;
        const wasHidden = element.hidden;
        element.hidden = true;
        element.before(skeleton);
        return { element, wasHidden, skeleton };
      }

      const container = configuration.container;
      const preserved = (configuration.preserve || []).map((element) => ({
        element,
        hadAttribute: element.hasAttribute("data-loading-preserve"),
      }));
      preserved.forEach(({ element }) => {
        element.setAttribute("data-loading-preserve", "");
      });

      container.classList.add("loading-state");
      container.appendChild(skeleton);
      return { container, preserved, skeleton };
    });

    let finished = false;
    return {
      async finish() {
        if (finished) {
          return;
        }

        const remaining = 400 - (Date.now() - startedAt);
        if (remaining > 0) {
          await new Promise((resolve) => global.setTimeout(resolve, remaining));
        }

        states.forEach((state) => {
          state.skeleton.remove();
          if (state.element) {
            state.element.hidden = state.wasHidden;
          }
          if (state.container) {
            state.container.classList.remove("loading-state");
          }
          if (state.preserved) {
            state.preserved.forEach(({ element, hadAttribute }) => {
              if (!hadAttribute) {
                element.removeAttribute("data-loading-preserve");
              }
            });
          }
        });
        finished = true;
      },
    };
  }

  global.PanggalaLoading = Object.freeze({ start: startLoading });
  document.documentElement.dataset.panggalaUnits = getDistanceUnit();
  document.documentElement.dataset.panggalaLanguage =
    global.localStorage.getItem("panggala.language") || "en";

  const activeTabByPage = {
    "2-home.html": "home",
    "29-loading-skeleton.html": "home",
    "3-map.html": "map",
    "9-explore.html": "explore",
    "6-spot-details.html": "explore",
    "19-category-list.html": "explore",
    "21-search-recent.html": "explore",
    "22-no-results.html": "explore",
    "23-nearby-spots.html": "explore",
    "12-search-results.html": "explore",
    "10-favorites.html": "saved",
    "11-trip-planner.html": "saved",
    "26-trip-add-spot.html": "saved",
    "27-my-trips.html": "saved",
    "28-favorites-empty.html": "saved",
    "13-profile-settings.html": "profile",
    "14-weather-tips.html": "profile",
    "15-emergency-contacts.html": "profile",
    "32-edit-profile.html": "profile",
    "33-language-units.html": "profile",
    "34-notifications.html": "profile",
    "35-help-about.html": "profile",
  };
  const activePage = global.location.pathname.split("/").pop();
  const activeTab = activeTabByPage[activePage];
  document.body.dataset.page = activePage;

  if (!document.querySelector("[data-material-symbols]")) {
    const iconFont = document.createElement("link");
    iconFont.rel = "stylesheet";
    iconFont.href =
      "https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,300..700,0..1,-50..200&display=swap";
    iconFont.dataset.materialSymbols = "";
    document.head.appendChild(iconFont);
  }

  const pagesWithoutBottomNav = new Set([
    "1-splash.html",
    "4-active-navigation.html",
    "5-onboarding.html",
    "7-route-preview.html",
    "8-arrival.html",
    "16-onboarding-2.html",
    "17-onboarding-3.html",
    "18-location-permission.html",
    "20-filter-sheet.html",
    "24-photo-gallery.html",
    "25-nav-rerouting.html",
    "30-gps-off.html",
    "31-offline.html",
  ]);
  if (
    document.body.classList.contains("app") &&
    !document.querySelector(".nav") &&
    !pagesWithoutBottomNav.has(activePage)
  ) {
    const navigation = document.createElement("nav");
    navigation.className = "nav";
    navigation.setAttribute("aria-label", "Main navigation");
    [
      ["home", "2-home.html", "home", "Home"],
      ["map", "3-map.html", "map", "Map"],
      ["explore", "9-explore.html", "explore", "Explore"],
      ["saved", "10-favorites.html", "bookmark", "Saved"],
      ["profile", "13-profile-settings.html", "person", "Profile"],
    ].forEach(([tab, href, iconName, label]) => {
      const link = document.createElement("a");
      link.className = "tab";
      link.dataset.tab = tab;
      link.dataset.href = href;
      link.href = href;

      const icon = document.createElement("span");
      icon.className = "material-symbols-rounded";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = iconName;

      const text = document.createElement("span");
      text.textContent = label;
      link.append(icon, text);
      navigation.appendChild(link);
    });
    document.body.appendChild(navigation);
  }

  document.body.classList.toggle("has-nav", Boolean(document.querySelector(".nav")));

  document.querySelectorAll(".row").forEach((row) => {
    if (
      global.getComputedStyle(row).flexWrap !== "wrap" &&
      Array.from(row.children).some((child) =>
        child.classList.contains("chip")
      )
    ) {
      row.classList.add("chip-row");
    }
  });
  if (activePage === "29-loading-skeleton.html") {
    const cards = Array.from(document.querySelectorAll(".row")).find((row) =>
      Array.from(row.children).some((child) => child.style.width === "170px")
    );
    if (cards) {
      cards.classList.add("card-row");
    }
  }
  if (activePage === "24-photo-gallery.html") {
    const thumbnails = document.querySelector(".row[style*='bottom:40px']");
    if (thumbnails) {
      thumbnails.classList.add("card-row");
    }
  }

  let stickyHeader = document.querySelector(".top + .row");
  if (activePage === "9-explore.html") {
    stickyHeader = document.querySelector("body > div[style*='padding:8px 20px 0'] > h1");
  } else if (activePage === "12-search-results.html" || activePage === "21-search-recent.html") {
    stickyHeader = document.querySelector(".top + div");
  } else if (activePage === "13-profile-settings.html") {
    stickyHeader = document.querySelector(".top + div");
  } else if (activePage === "28-favorites-empty.html") {
    stickyHeader = document.querySelector("body > div[style*='padding:8px 20px 0'] > h1");
  } else if (activePage === "29-loading-skeleton.html") {
    stickyHeader = document.querySelector(".top + div");
  } else if (activePage === "3-map.html") {
    stickyHeader = null;
  }
  if (stickyHeader) {
    stickyHeader.classList.add("sticky-header");
    const updateStickyShadow = () => {
      stickyHeader.classList.toggle("is-scrolled", global.scrollY > 4);
    };
    global.addEventListener("scroll", updateStickyShadow, { passive: true });
    document.addEventListener("scroll", updateStickyShadow, {
      capture: true,
      passive: true,
    });
    updateStickyShadow();
  }

  if (document.body.classList.contains("app")) {
    const rotatePrompt = document.createElement("div");
    rotatePrompt.className = "rotate-prompt";
    rotatePrompt.setAttribute("role", "status");
    rotatePrompt.textContent = "Rotate your phone to portrait";
    document.body.appendChild(rotatePrompt);
  }

  const savedStorageKey = "panggala.saved";
  const savedColor = "#FF6B4A";

  function getSavedIds() {
    const stored = global.localStorage.getItem(savedStorageKey);
    if (stored === null) {
      return [];
    }

    const ids = JSON.parse(stored);
    if (!Array.isArray(ids) || !ids.every((id) => typeof id === "string")) {
      throw new Error('The "panggala.saved" value must be an array of spot ids.');
    }

    return Array.from(new Set(ids));
  }

  function updateSaveButton(button, savedIds) {
    const spotId = button.dataset.saveSpot;
    const icon = button.querySelector("svg");
    const heart = icon && icon.querySelector("path");
    if (!spotId || !icon || !heart) {
      throw new Error("A save button needs a spot id and heart icon.");
    }

    const isSaved = savedIds.includes(spotId);
    const originalStroke =
      button.dataset.unsavedStroke ||
      icon.getAttribute("stroke") ||
      "#6B7C8F";
    button.dataset.unsavedStroke = originalStroke;
    icon.setAttribute("stroke", isSaved ? savedColor : originalStroke);
    heart.setAttribute("fill", isSaved ? savedColor : "none");
    if (heart.hasAttribute("stroke")) {
      heart.setAttribute("stroke", isSaved ? savedColor : originalStroke);
    }
    button.setAttribute("aria-pressed", String(isSaved));

    const card = button.closest("[data-spot-id]");
    const heading = card && card.querySelector("h3");
    const spotName =
      button.dataset.spotName || (heading ? heading.textContent.trim() : "spot");
    button.setAttribute(
      "aria-label",
      `${isSaved ? "Remove" : "Save"} ${spotName}`
    );
  }

  function updateSavedCounts(savedIds) {
    document.querySelectorAll("[data-saved-count]").forEach((element) => {
      if (element.dataset.savedCount === "summary") {
        element.textContent =
          `${savedIds.length} ${savedIds.length === 1 ? "spot" : "spots"} ready for your trip`;
      } else if (element.dataset.savedCount === "all-chip") {
        element.textContent = `All ${savedIds.length}`;
      } else if (element.dataset.savedCount === "number") {
        element.textContent = String(savedIds.length);
      }
    });
  }

  function syncSavedUI() {
    const savedIds = getSavedIds();
    document.querySelectorAll("[data-save-spot]").forEach((button) => {
      updateSaveButton(button, savedIds);
    });
    updateSavedCounts(savedIds);
  }

  function bindSaveButton(button, spotId, spotName) {
    button.dataset.saveSpot = spotId;
    if (spotName) {
      button.dataset.spotName = spotName;
    }
    updateSaveButton(button, getSavedIds());
  }

  function toggleSaved(spotId) {
    if (!spotId) {
      throw new Error("Cannot save a spot without an id.");
    }

    const savedIds = getSavedIds();
    const nextIds = savedIds.includes(spotId)
      ? savedIds.filter((id) => id !== spotId)
      : [...savedIds, spotId];

    global.localStorage.setItem(savedStorageKey, JSON.stringify(nextIds));
    syncSavedUI();
    document.dispatchEvent(
      new CustomEvent("panggala:savedchange", {
        detail: { spotId, saved: nextIds.includes(spotId) },
      })
    );

    global.PanggalaApi.request("favorites.php", {
      method: nextIds.includes(spotId) ? "POST" : "DELETE",
      body: { destinationId: spotId },
    }).catch((error) => {
      console.error("Could not sync this favorite with the server.", error);
      document.dispatchEvent(
        new CustomEvent("panggala:syncerror", { detail: { error } })
      );
    });
  }

  global.PanggalaSaved = Object.freeze({
    bindSaveButton,
    getSavedIds,
    syncSavedUI,
    toggleSaved,
  });
  syncSavedUI();

  global.PanggalaApi.request("favorites.php")
    .then(async (serverFavorites) => {
      const localIds = getSavedIds();
      const serverIds = serverFavorites.map((spot) => spot.destination_id);
      const missingIds = localIds.filter((id) => !serverIds.includes(id));
      for (const id of missingIds) {
        await global.PanggalaApi.request("favorites.php", {
          method: "POST",
          body: { destinationId: id },
        });
      }

      const mergedIds = Array.from(new Set([...serverIds, ...localIds]));
      global.localStorage.setItem(savedStorageKey, JSON.stringify(mergedIds));
      syncSavedUI();
      document.dispatchEvent(new CustomEvent("panggala:savedchange"));
    })
    .catch((error) => {
      console.error("Could not load saved places from the database.", error);
    });

  global.addEventListener("storage", (event) => {
    if (event.key === savedStorageKey) {
      syncSavedUI();
      document.dispatchEvent(new CustomEvent("panggala:savedchange"));
    }
  });

  document.querySelectorAll(".tab[data-tab][data-href]").forEach((tab) => {
    const isActive = tab.dataset.tab === activeTab;
    const color = isActive ? "#FF6B4A" : "#7C8DA0";
    tab.style.color = color;

    if (isActive) {
      tab.setAttribute("aria-current", "page");
    } else {
      tab.removeAttribute("aria-current");
    }

    const icon = tab.querySelector("svg");
    if (icon) {
      icon.setAttribute("stroke", color);
      icon.querySelectorAll("[stroke]").forEach((part) => {
        part.setAttribute("stroke", color);
      });
    }
  });

  const pointerStyle = document.createElement("style");
  pointerStyle.textContent = ".tab,.btn,.chip,.card,.icb{cursor:pointer}";
  document.head.appendChild(pointerStyle);

  function updateOfflineBanner() {
    const existing = document.querySelector("[data-network-offline-banner]");
    if (
      !global.navigator ||
      global.navigator.onLine !== false ||
      activePage === "31-offline.html"
    ) {
      if (existing) {
        existing.remove();
      }
      return;
    }
    if (existing) {
      return;
    }

    const banner = document.createElement("div");
    banner.className = "row g8";
    banner.dataset.networkOfflineBanner = "";
    banner.setAttribute("role", "status");
    banner.setAttribute("aria-live", "polite");
    banner.style.cssText =
      "margin:8px 20px 0;height:44px;padding:0 14px;border-radius:14px;background:#FFE6DF;color:#D4492B;font-weight:600";
    banner.innerHTML =
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#D4492B" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 8c6-5 14-5 20 0M5 12c4-3 10-3 14 0M9 16c2-1.5 4-1.5 6 0M3 3l18 18"/></svg>';
    banner.appendChild(document.createTextNode("You're offline"));

    const top = document.querySelector(".top");
    if (top) {
      top.insertAdjacentElement("afterend", banner);
    } else {
      document.body.prepend(banner);
    }
  }

  global.addEventListener("online", updateOfflineBanner);
  global.addEventListener("offline", updateOfflineBanner);
  updateOfflineBanner();

  document.addEventListener(
    "click",
    (event) => {
      const target =
        event.target instanceof Element
          ? event.target.closest(
              "[data-save-spot], [data-trip-action], [data-drag-handle], [data-back], [data-href]"
            )
          : null;
      if (!target) {
        return;
      }

      if (target.hasAttribute("data-save-spot")) {
        event.preventDefault();
        event.stopPropagation();
        toggleSaved(target.dataset.saveSpot);
        return;
      }

      if (
        target.hasAttribute("data-trip-action") ||
        target.hasAttribute("data-drag-handle")
      ) {
        event.preventDefault();
        return;
      }

      if (target.hasAttribute("data-back")) {
        event.preventDefault();
        global.history.back();
        return;
      }

      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const href = target.dataset.href;
      if (href) {
        event.preventDefault();
        global.location.assign(href);
      }
    },
    true
  );

  if (activePage === "1-splash.html") {
    global.setTimeout(() => {
      global.location.assign("5-onboarding.html");
    }, 2000);
  }

  global.addEventListener("pageshow", () => {
    const unitsChanged =
      document.documentElement.dataset.panggalaUnits !== getDistanceUnit();
    const languageChanged =
      document.documentElement.dataset.panggalaLanguage !==
      (global.localStorage.getItem("panggala.language") || "en");
    if (unitsChanged || languageChanged) {
      global.location.reload();
    }
  });

  const translationScript = document.createElement("script");
  translationScript.src = "js/i18n.js";
  document.body.appendChild(translationScript);

  const motionScript = document.createElement("script");
  motionScript.src = "js/motion.js";
  document.body.appendChild(motionScript);
})(globalThis);
