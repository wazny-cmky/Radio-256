
const audio = document.getElementById("audioPlayer");

const elements = {
  home: document.getElementById("homeTracks"),
  search: document.getElementById("searchTracks"),
  library: document.getElementById("libraryTracks"),
  favorites: document.getElementById("favoriteTracks"),
  count: document.getElementById("trackCount"),
  searchInput: document.getElementById("searchInput"),
  clearSearch: document.getElementById("clearSearch"),
  title: document.getElementById("playerTitle"),
  artist: document.getElementById("playerArtist"),
  cover: document.getElementById("playerCover"),
  favorite: document.getElementById("playerFavorite"),
  play: document.getElementById("playBtn"),
  seek: document.getElementById("seekBar"),
  current: document.getElementById("currentTime"),
  total: document.getElementById("totalTime"),
  volume: document.getElementById("volumeBar")
};

let tracks = [];
let currentTrackIndex = -1;
let favorites = JSON.parse(localStorage.getItem("radio256-favorites") || "[]");
let currentView = "home";

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "0:00";
  const minutes = Math.floor(seconds / 60);
  const remaining = Math.floor(seconds % 60);
  return `${minutes}:${String(remaining).padStart(2, "0")}`;
}

function safeText(value) {
  return String(value ?? "");
}

function getTrackIndex(id) {
  return tracks.findIndex(track => String(track.id) === String(id));
}

function isFavorite(id) {
  return favorites.includes(String(id));
}

function saveFavorites() {
  localStorage.setItem("radio256-favorites", JSON.stringify(favorites));
}

function toggleFavorite(id) {
  id = String(id);

  if (isFavorite(id)) {
    favorites = favorites.filter(item => item !== id);
  } else {
    favorites.push(id);
  }

  saveFavorites();
  renderAll();
  updatePlayerFavorite();
}

function makeCover(track, className = "track-cover") {
  if (track.cover) {
    const img = document.createElement("img");
    img.className = className;
    img.src = track.cover;
    img.alt = `Okładka: ${safeText(track.album || track.title)}`;
    img.loading = "lazy";
    img.onerror = () => {
      const fallback = document.createElement("div");
      fallback.className = `${className} track-cover-placeholder`;
      fallback.textContent = "256";
      img.replaceWith(fallback);
    };
    return img;
  }

  const fallback = document.createElement("div");
  fallback.className = `${className} track-cover-placeholder`;
  fallback.textContent = "256";
  return fallback;
}

function renderTrackList(container, list) {
  container.innerHTML = "";

  if (!list.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";

    if (container === elements.favorites) {
      empty.innerHTML = "<strong>Nie masz jeszcze ulubionych.</strong> Kliknij serce przy utworze, aby go tutaj zapisać.";
    } else if (container === elements.search) {
      empty.innerHTML = "<strong>Nic tu nie znaleziono.</strong> Spróbuj wpisać inny tytuł lub nazwę artysty.";
    } else {
      empty.innerHTML = "<strong>Katalog czeka na muzykę.</strong> Dodaj pliki MP3 do folderu music i wpisz je do tracks.json.";
    }

    container.appendChild(empty);
    return;
  }

  list.forEach((track, index) => {
    const row = document.createElement("div");
    row.className = "track-row";

    const number = document.createElement("span");
    number.className = "track-number";
    number.textContent = String(index + 1).padStart(2, "0");

    const cover = makeCover(track);

    const main = document.createElement("div");
    main.className = "track-main";

    const title = document.createElement("strong");
    title.textContent = safeText(track.title);

    const artist = document.createElement("span");
    artist.textContent = safeText(track.artist || "Nieznany artysta");

    main.append(title, artist);

    const album = document.createElement("span");
    album.className = "track-album";
    album.textContent = safeText(track.album || "Singiel");

    const duration = document.createElement("span");
    duration.className = "track-duration";
    duration.textContent = track.duration || "—";

    const play = document.createElement("button");
    play.className = "track-play";
    play.type = "button";
    play.textContent = "▶";
    play.title = "Odtwórz";
    play.addEventListener("click", () => playTrackById(track.id));

    const heart = document.createElement("button");
    heart.className = `track-heart ${isFavorite(track.id) ? "active" : ""}`;
    heart.type = "button";
    heart.textContent = isFavorite(track.id) ? "♥" : "♡";
    heart.title = "Ulubione";
    heart.addEventListener("click", () => toggleFavorite(track.id));

    row.append(number, cover, main, album, duration, play, heart);
    container.appendChild(row);
  });
}

function renderAll() {
  elements.count.textContent = `${tracks.length} ${tracks.length === 1 ? "UTWÓR" : "UTWORÓW"}`;

  renderTrackList(elements.home, tracks);
  renderTrackList(elements.library, tracks);
  renderTrackList(
    elements.favorites,
    tracks.filter(track => isFavorite(track.id))
  );

  renderSearch();
}

function renderSearch() {
  const query = elements.searchInput.value.trim().toLowerCase();

  const results = tracks.filter(track => {
    const searchable = [
      track.title,
      track.artist,
      track.album
    ].join(" ").toLowerCase();

    return searchable.includes(query);
  });

  renderTrackList(elements.search, results);
}

function showView(viewName) {
  currentView = viewName;

  document.querySelectorAll(".view").forEach(view => {
    view.classList.remove("active");
  });

  document.querySelectorAll(".nav-link").forEach(button => {
    button.classList.toggle("active", button.dataset.view === viewName);
  });

  const view = document.getElementById(`${viewName}View`);
  if (view) view.classList.add("active");

  if (viewName === "search") {
    elements.searchInput.focus();
    renderSearch();
  }
}

function updatePlayerFavorite() {
  if (currentTrackIndex < 0) {
    elements.favorite.classList.remove("active");
    elements.favorite.textContent = "♡";
    return;
  }

  const track = tracks[currentTrackIndex];
  const active = isFavorite(track.id);

  elements.favorite.classList.toggle("active", active);
  elements.favorite.textContent = active ? "♥" : "♡";
}

function playTrackById(id) {
  const index = getTrackIndex(id);
  if (index < 0) return;

  currentTrackIndex = index;
  const track = tracks[index];

  audio.src = track.audio;
  audio.load();

  elements.title.textContent = safeText(track.title);
  elements.artist.textContent = safeText(track.artist || "Nieznany artysta");

  elements.cover.replaceWith(makeCover(track, "now-cover"));
  elements.cover = document.querySelector(".now-cover");

  updatePlayerFavorite();

  audio.play().then(() => {
    elements.play.textContent = "Ⅱ";
  }).catch(error => {
    console.error("Nie udało się odtworzyć utworu:", error);
    elements.play.textContent = "▶";
    alert("Nie udało się odtworzyć pliku. Sprawdź ścieżkę do MP3 w tracks.json.");
  });
}

function togglePlayback() {
  if (currentTrackIndex < 0) {
    if (tracks.length) playTrackById(tracks[0].id);
    return;
  }

  if (audio.paused) {
    audio.play().catch(error => console.error(error));
  } else {
    audio.pause();
  }
}

function playNext() {
  if (!tracks.length) return;

  const nextIndex = currentTrackIndex < 0
    ? 0
    : (currentTrackIndex + 1) % tracks.length;

  playTrackById(tracks[nextIndex].id);
}

function playPrevious() {
  if (!tracks.length) return;

  if (audio.currentTime > 3) {
    audio.currentTime = 0;
    return;
  }

  const previousIndex = currentTrackIndex <= 0
    ? tracks.length - 1
    : currentTrackIndex - 1;

  playTrackById(tracks[previousIndex].id);
}

async function loadTracks() {
  try {
    const response = await fetch(`tracks.json?v=${Date.now()}`, {
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error(`Błąd HTTP: ${response.status}`);
    }

    const data = await response.json();

    if (!data || !Array.isArray(data.tracks)) {
      throw new Error("Nieprawidłowy format tracks.json");
    }

    tracks = data.tracks.filter(track =>
      track.id &&
      track.title &&
      track.audio
    );

    renderAll();
  } catch (error) {
    console.error("Błąd wczytywania katalogu:", error);

    elements.home.innerHTML = `
      <div class="empty-state">
        <strong>Nie udało się wczytać katalogu.</strong>
        Sprawdź, czy plik tracks.json znajduje się obok index.html.
      </div>`;

    elements.library.innerHTML = elements.home.innerHTML;
    elements.favorites.innerHTML = elements.home.innerHTML;
  }
}

/* Nawigacja */
document.querySelectorAll(".nav-link").forEach(button => {
  button.addEventListener("click", () => showView(button.dataset.view));
});

document.getElementById("exploreBtn").addEventListener("click", () => {
  showView("library");
});

elements.searchInput.addEventListener("input", renderSearch);

elements.clearSearch.addEventListener("click", () => {
  elements.searchInput.value = "";
  renderSearch();
  elements.searchInput.focus();
});

/* Odtwarzacz */
elements.play.addEventListener("click", togglePlayback);
document.getElementById("nextBtn").addEventListener("click", playNext);
document.getElementById("previousBtn").addEventListener("click", playPrevious);

elements.favorite.addEventListener("click", () => {
  if (currentTrackIndex < 0) return;
  toggleFavorite(tracks[currentTrackIndex].id);
});

elements.volume.addEventListener("input", () => {
  audio.volume = Number(elements.volume.value);
});

audio.volume = Number(elements.volume.value);

audio.addEventListener("play", () => {
  elements.play.textContent = "Ⅱ";
});

audio.addEventListener("pause", () => {
  elements.play.textContent = "▶";
});

audio.addEventListener("loadedmetadata", () => {
  elements.total.textContent = formatTime(audio.duration);
});

audio.addEventListener("timeupdate", () => {
  elements.current.textContent = formatTime(audio.currentTime);

  if (Number.isFinite(audio.duration) && audio.duration > 0) {
    elements.seek.value = (audio.currentTime / audio.duration) * 100;
  }
});

elements.seek.addEventListener("input", () => {
  if (Number.isFinite(audio.duration) && audio.duration > 0) {
    audio.currentTime = (Number(elements.seek.value) / 100) * audio.duration;
  }
});

audio.addEventListener("ended", playNext);

audio.addEventListener("error", () => {
  console.error("Błąd odtwarzania pliku:", audio.src);
});

/* Start */
loadTracks();
