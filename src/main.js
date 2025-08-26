import './main.css';

// ====== Config ======
const API_KEY = import.meta.env.VITE_OPENWEATHER_API_KEY; // 🔑 Replace with your API key
let units = "metric"; // default (Celsius)

// ====== DOM Refs ======
const els = {
  searchForm: document.getElementById("search-form"),
  searchInput: document.getElementById("search-input"),
  locBtn: document.getElementById("loc-btn"),
  unitBtn: document.getElementById("unit-btn"),
  place: document.getElementById("place"),
  desc: document.getElementById("desc"),
  temp: document.getElementById("temp"),
  meta: document.getElementById("meta"),
  currentIcon: document.getElementById("current-icon"),
  hourly: document.getElementById("hourly"),
  daily: document.getElementById("daily"),
  toast: document.getElementById("toast"),
  weatherBackground: document.getElementById("weather-background"), // Added
};

// ====== Helpers ======
function iconUrl(code) {
  return `https://openweathermap.org/img/wn/${code}@2x.png`;
}

function formatTemp(t) {
  return Math.round(t) + "°";
}

function toKmH(ms) {
  return Math.round(ms * 3.6);
}

function tzDate(sec, tz) {
  return new Date((sec + tz) * 1000);
}

function hhmm(sec, tz) {
  return tzDate(sec, tz).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function toast(msg, type = "error") {
  els.toast.textContent = msg;
  els.toast.className =
    "fixed bottom-4 right-4 px-4 py-2 rounded shadow text-white " +
    (type === "error" ? "bg-red-500" : "bg-green-500");
  els.toast.style.opacity = "1";
  setTimeout(() => (els.toast.style.opacity = "0"), 3000);
}

async function getJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("API Error: " + res.statusText);
  return res.json();
}

// ====== Weather Background Functions ======
function updateWeatherBackground(weatherData) {
  if (!els.weatherBackground) return;
  
  const weatherMain = weatherData.weather[0].main.toLowerCase();
  const weatherDesc = weatherData.weather[0].description.toLowerCase();
  const isNight = isCurrentlyNight(weatherData);
  
  // Reset classes
  els.weatherBackground.className = 'weather-bg';
  
  // Add weather class
  if (weatherMain.includes('cloud') || weatherDesc.includes('cloud')) {
    els.weatherBackground.classList.add('clouds');
  } else if (weatherMain.includes('rain') || weatherDesc.includes('drizzle') || weatherDesc.includes('shower')) {
    els.weatherBackground.classList.add('rain');
  } else if (weatherMain.includes('snow') || weatherDesc.includes('snow')) {
    els.weatherBackground.classList.add('snow');
  } else if (weatherMain.includes('thunder') || weatherDesc.includes('thunder')) {
    els.weatherBackground.classList.add('thunderstorm');
  } else if (weatherMain.includes('mist') || weatherMain.includes('fog') || weatherMain.includes('haze')) {
    els.weatherBackground.classList.add('mist');
  } else {
    els.weatherBackground.classList.add('clear');
  }
  
  // Add time of day class
  if (isNight) {
    els.weatherBackground.classList.add('night');
  } else if (isSunriseSunset(weatherData)) {
    els.weatherBackground.classList.add('sunrise-sunset');
  }
}

function isCurrentlyNight(weatherData) {
  if (!weatherData.dt || !weatherData.sys || !weatherData.sys.sunset || !weatherData.sys.sunrise) {
    // Default to night between 6 PM and 6 AM if no data
    const hours = new Date().getHours();
    return hours < 6 || hours >= 18;
  }
  
  const currentTime = weatherData.dt;
  return currentTime > weatherData.sys.sunset || currentTime < weatherData.sys.sunrise;
}

function isSunriseSunset(weatherData) {
  if (!weatherData.dt || !weatherData.sys || !weatherData.sys.sunset || !weatherData.sys.sunrise) {
    return false;
  }
  
  const currentTime = weatherData.dt;
  const oneHour = 3600; // seconds
  
  // Check if current time is within 1 hour of sunrise or sunset
  const nearSunrise = Math.abs(currentTime - weatherData.sys.sunrise) < oneHour;
  const nearSunset = Math.abs(currentTime - weatherData.sys.sunset) < oneHour;
  
  return nearSunrise || nearSunset;
}

// ====== API Calls ======
async function geocodeCity(q) {
  const url = new URL("https://api.openweathermap.org/geo/1.0/direct");
  url.searchParams.set("q", q);
  url.searchParams.set("limit", "1");
  url.searchParams.set("appid", API_KEY);
  const list = await getJSON(url.toString());
  if (!list.length) throw new Error("City not found");
  const { lat, lon, name, state, country } = list[0];
  return { lat, lon, label: [name, state, country].filter(Boolean).join(", ") };
}

async function reverseGeocode(lat, lon) {
  const url = new URL("https://api.openweathermap.org/geo/1.0/reverse");
  url.searchParams.set("lat", lat);
  url.searchParams.set("lon", lon);
  url.searchParams.set("limit", "1");
  url.searchParams.set("appid", API_KEY);
  const list = await getJSON(url.toString());
  if (!list.length) return null;
  const { name, state, country } = list[0];
  return [name, state, country].filter(Boolean).join(", ");
}

async function getCurrent(lat, lon) {
  const url = new URL("https://api.openweathermap.org/data/2.5/weather");
  url.searchParams.set("lat", lat);
  url.searchParams.set("lon", lon);
  url.searchParams.set("units", units);
  url.searchParams.set("appid", API_KEY);
  return getJSON(url.toString());
}

async function getForecast(lat, lon) {
  const url = new URL("https://api.openweathermap.org/data/2.5/forecast");
  url.searchParams.set("lat", lat);
  url.searchParams.set("lon", lon);
  url.searchParams.set("units", units);
  url.searchParams.set("appid", API_KEY);
  return getJSON(url.toString());
}

// ====== Rendering ======
function renderCurrent(data, label) {
  const { weather, main, wind, sys, timezone } = data;
  const w = weather?.[0];
  if (w?.icon) {
    els.currentIcon.src = iconUrl(w.icon);
    els.currentIcon.alt = w.description || "";
  }
  els.place.textContent = label || data.name || "—";
  els.desc.textContent = w?.description
    ? w.description[0].toUpperCase() + w.description.slice(1)
    : "—";
  els.temp.textContent = formatTemp(main?.temp ?? 0);

  const meta = [
    `Feels like ${formatTemp(main?.feels_like ?? 0)}°`,
    `Humidity ${main?.humidity ?? 0}%`,
    `Wind ${toKmH(wind?.speed ?? 0)} km/h`,
    sys?.sunrise && sys?.sunset
      ? `Sunrise ${hhmm(sys.sunrise, timezone)} • Sunset ${hhmm(
          sys.sunset,
          timezone
        )}`
      : null,
  ]
    .filter(Boolean)
    .join(" • ");
  els.meta.textContent = meta;
  
  // Update background based on weather
  updateWeatherBackground(data);
}

function renderHourly(forecast, tz) {
  els.hourly.innerHTML = "";
  const next = forecast.slice(0, 8); // ~24h (3h * 8)
  for (const f of next) {
    const w = f.weather?.[0];
    const div = document.createElement("div");
    div.className = "hourly-item";
    div.innerHTML = `
      <p class="text-sm font-medium">${tzDate(f.dt, tz).getHours()}:00</p>
      <img src="${iconUrl(w.icon)}" alt="${w.description}" class="w-10 h-10 mx-auto my-2" />
      <p class="font-semibold">${formatTemp(f.main.temp)}</p>
    `;
    els.hourly.appendChild(div);
  }
}

function renderDaily(forecast, tz) {
  els.daily.innerHTML = "";
  const byDay = {};
  for (const f of forecast) {
    const d = tzDate(f.dt, tz).toDateString();
    if (!byDay[d]) byDay[d] = [];
    byDay[d].push(f);
  }
  Object.entries(byDay).slice(0, 5).forEach(([day, list]) => {
    const temps = list.map((f) => f.main.temp);
    const min = Math.min(...temps);
    const max = Math.max(...temps);
    const w = list[Math.floor(list.length / 2)].weather?.[0];
    const div = document.createElement("div");
    div.className = "daily-item";
    div.innerHTML = `
      <div class="flex items-center space-x-3">
        <p class="font-medium w-24">${day.split(" ")[0]}</p>
        <img src="${iconUrl(w.icon)}" alt="${w.description}" class="w-8 h-8" />
        <p class="text-sm text-blue-200 capitalize">${w.description}</p>
      </div>
      <div class="flex space-x-4">
        <p>${formatTemp(max)}</p>
        <p class="text-gray-400">${formatTemp(min)}</p>
      </div>
    `;
    els.daily.appendChild(div);
  });
}

// ====== Controller ======
async function loadByCoords(lat, lon, label) {
  try {
    const [current, forecast] = await Promise.all([
      getCurrent(lat, lon),
      getForecast(lat, lon),
    ]);
    renderCurrent(current, label);
    renderHourly(forecast.list, current.timezone);
    renderDaily(forecast.list, current.timezone);
  } catch (err) {
    toast(err.message);
  }
}

async function useMyLocation() {
  if (!navigator.geolocation) {
    toast("Geolocation not supported");
    return;
  }
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const { latitude, longitude } = pos.coords;
      const label = await reverseGeocode(latitude, longitude);
      loadByCoords(latitude, longitude, label);
    },
    () => toast("Location access denied")
  );
}

// ====== Events ======
els.searchForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const q = els.searchInput.value.trim();
  if (!q) return;
  try {
    const { lat, lon, label } = await geocodeCity(q);
    loadByCoords(lat, lon, label);
  } catch (err) {
    toast(err.message);
  }
});

els.locBtn.addEventListener("click", useMyLocation);

els.unitBtn.addEventListener("click", () => {
  units = units === "metric" ? "imperial" : "metric";
  const q = els.searchInput.value.trim();
  if (q) {
    geocodeCity(q).then(({ lat, lon, label }) =>
      loadByCoords(lat, lon, label)
    );
  } else {
    useMyLocation();
  }
  els.unitBtn.textContent = units === "metric" ? "°C" : "°F";
  els.unitBtn.innerHTML = units === "metric" 
    ? '<i class="fas fa-temperature-low mr-2"></i> °C' 
    : '<i class="fas fa-temperature-low mr-2"></i> °F';
});

// ====== Boot ======
// Initialize with default background
if (els.weatherBackground) {
  els.weatherBackground.className = 'weather-bg clear';
}

useMyLocation();