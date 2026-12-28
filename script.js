
const audio = document.getElementById("audioPlayer");

let tracks = [];
let albums = [];
let favorites = new Set();
let currentIndex = -1;
let selectedFile = null;
let isShuffle = false;
let repeat = false;

const $ = id => document.getElementById(id);

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function goToPage(name) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active-page"));
  const page = $("page-" + name);
  if (page) page.classList.add("active-page");

  document.querySelectorAll(".nav-item[data-page]").forEach(b => {
    b.classList.toggle("active", b.dataset.page === name);
  });

  if (name === "library") renderTracks("libraryTracks", tracks);
  if (name === "search") renderSearch($("pageSearch").value);
  if (name === "playlists") renderFavorites();
  if (name === "admin") renderAdmin();
  if (name === "albums") renderAlbums();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => goToPage(button.dataset.page));
});

document.querySelectorAll("[data-goto]").forEach(button => {
  button.addEventListener("click", () => goToPage(button.dataset.goto));
});

function renderTracks(targetId, list) {
  const container = $(targetId);
  if (!list.length) {
    container.innerHTML = '<div class="empty-state">Nie ma tu jeszcze utworów.</div>';
    return;
  }

  container.innerHTML = list.map(track => {
    const index = tracks.indexOf(track);
    const liked = favorites.has(track.id);
    return `
      <div class="track-row">
        <div class="track-thumb">256</div>
        <div class="track-meta">
          <b>${escapeHTML(track.title)}</b>
          <small>${escapeHTML(track.artist)}</small>
        </div>
        <div class="track-album">${escapeHTML(track.album || "Single")}</div>
        <button class="track-action ${liked ? "liked" : ""}" data-like="${track.id}" title="Ulubione">${liked ? "♥" : "♡"}</button>
        <button class="track-action" data-play="${index}" title="Odtwarzaj">▶</button>
      </div>`;
  }).join("");

  container.querySelectorAll("[data-play]").forEach(button => {
    button.addEventListener("click", () => playTrack(Number(button.dataset.play)));
  });

  container.querySelectorAll("[data-like]").forEach(button => {
    button.addEventListener("click", () => toggleFavorite(button.dataset.like));
  });
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#039;"
  })[char]);
}

function renderHome() {
  renderTracks("homeTracks", [...tracks].reverse());
  $("adminTrackCount").textContent = tracks.length;
  $("adminAlbumCount").textContent = albums.length;
}

$("audioFile").addEventListener("change", event => {
  selectedFile = event.target.files[0] || null;
  $("selectedFile").textContent = selectedFile
    ? selectedFile.name
    : "Nie wybrano pliku";
});

$("publishTrack").addEventListener("click", () => {
  if (!selectedFile) {
    alert("Najpierw wybierz plik audio.");
    return;
  }

  if (!selectedFile.type.startsWith("audio/")) {
    alert("Wybierz prawidłowy plik audio.");
    return;
  }

  const title = $("trackTitle").value.trim() || selectedFile.name.replace(/\.[^.]+$/, "");
  const artist = $("trackArtist").value.trim() || "Nieznany artysta";
  const album = $("trackAlbum").value.trim();

  const track = {
    id: crypto.randomUUID(),
    title,
    artist,
    album,
    file: URL.createObjectURL(selectedFile),
    fileName: selectedFile.name
  };

  tracks.push(track);
  selectedFile = null;
  $("audioFile").value = "";
  $("selectedFile").textContent = "Nie wybrano pliku";
  $("trackTitle").value = "";
  $("trackArtist").value = "";
  $("trackAlbum").value = "";

  renderHome();
  alert("Utwór dodany do lokalnego odtwarzacza!");
  playTrack(tracks.length - 1);
});

function playTrack(index) {
  if (index < 0 || index >= tracks.length) return;

  currentIndex = index;
  const track = tracks[index];

  audio.src = track.file;
  audio.play().then(() => {
    $("playBtn").textContent = "Ⅱ";
  }).catch(() => {
    $("playBtn").textContent = "▶";
  });

  $("playerTitle").textContent = track.title;
  $("playerArtist").textContent = track.artist;
  $("playerLike").textContent = favorites.has(track.id) ? "♥" : "♡";
  $("playerLike").classList.toggle("liked", favorites.has(track.id));
}

$("playBtn").addEventListener("click", () => {
  if (currentIndex === -1) {
    if (tracks.length) playTrack(0);
    return;
  }

  if (audio.paused) {
    audio.play();
    $("playBtn").textContent = "Ⅱ";
  } else {
    audio.pause();
    $("playBtn").textContent = "▶";
  }
});

$("nextBtn").addEventListener("click", nextTrack);
$("prevBtn").addEventListener("click", () => {
  if (audio.currentTime > 3) {
    audio.currentTime = 0;
  } else {
    playTrack((currentIndex - 1 + tracks.length) % tracks.length);
  }
});

function nextTrack() {
  if (!tracks.length) return;
  let next = currentIndex + 1;
  if (isShuffle) next = Math.floor(Math.random() * tracks.length);
  else if (next >= tracks.length) next = 0;
  playTrack(next);
}

$("shuffleBtn").addEventListener("click", () => {
  isShuffle = !isShuffle;
  $("shuffleBtn").style.color = isShuffle ? "var(--orange)" : "";
});

$("repeatBtn").addEventListener("click", () => {
  repeat = !repeat;
  audio.loop = repeat;
  $("repeatBtn").style.color = repeat ? "var(--orange)" : "";
});

audio.addEventListener("ended", () => {
  if (!repeat) nextTrack();
});

audio.addEventListener("timeupdate", () => {
  $("currentTime").textContent = formatTime(audio.currentTime);
  $("duration").textContent = formatTime(audio.duration);
  if (audio.duration) {
    $("progress").value = audio.currentTime / audio.duration * 100;
  }
});

$("progress").addEventListener("input", () => {
  if (audio.duration) {
    audio.currentTime = Number($("progress").value) / 100 * audio.duration;
  }
});

$("volume").addEventListener("input", () => {
  audio.volume = Number($("volume").value);
});
audio.volume = 0.8;

function toggleFavorite(id) {
  if (favorites.has(id)) favorites.delete(id);
  else favorites.add(id);

  renderHome();
  renderTracks("libraryTracks", tracks);
  renderFavorites();

  if (currentIndex >= 0) {
    $("playerLike").textContent = favorites.has(tracks[currentIndex].id) ? "♥" : "♡";
    $("playerLike").classList.toggle("liked", favorites.has(tracks[currentIndex].id));
  }
}

$("playerLike").addEventListener("click", () => {
  if (currentIndex >= 0) toggleFavorite(tracks[currentIndex].id);
});

function renderFavorites() {
  renderTracks("favoriteTracks", tracks.filter(t => favorites.has(t.id)));
}

function renderSearch(query) {
  const q = query.trim().toLowerCase();
  const results = tracks.filter(t =>
    `${t.title} ${t.artist} ${t.album}`.toLowerCase().includes(q)
  );
  renderTracks("searchResults", results);
}

$("pageSearch").addEventListener("input", event => renderSearch(event.target.value));
$("globalSearch").addEventListener("keydown", event => {
  if (event.key === "Enter") {
    $("pageSearch").value = event.target.value;
    goToPage("search");
    renderSearch(event.target.value);
  }
});

$("globalSearch").addEventListener("input", event => {
  if (event.target.value.trim()) {
    $("pageSearch").value = event.target.value;
    goToPage("search");
    renderSearch(event.target.value);
  }
});

$("createAlbum").addEventListener("click", () => {
  const title = $("albumTitle").value.trim();
  const artist = $("albumArtist").value.trim();

  if (!title || !artist) {
    alert("Podaj nazwę albumu i wykonawcę.");
    return;
  }

  albums.push({
    id: crypto.randomUUID(),
    title,
    artist,
    description: $("albumDescription").value.trim()
  });

  $("albumTitle").value = "";
  $("albumArtist").value = "";
  $("albumDescription").value = "";

  renderAlbums();
  renderAdmin();
  alert("Album utworzony!");
});

function renderAlbums() {
  $("adminAlbumCount").textContent = albums.length;

  if (!albums.length) {
    $("albumGrid").innerHTML = '<div class="empty-state">Nie utworzono jeszcze albumów.</div>';
    return;
  }

  $("albumGrid").innerHTML = albums.map(album => `
    <article class="music-card">
      <div class="cover cover-one"><span>256<br>ALBUM</span></div>
      <b>${escapeHTML(album.title)}</b>
      <small>${escapeHTML(album.artist)}</small>
      <p class="form-note">${escapeHTML(album.description)}</p>
    </article>
  `).join("");
}

function renderAdmin() {
  $("adminTrackCount").textContent = tracks.length;
  $("adminAlbumCount").textContent = albums.length;
  renderTracks("adminTracks", tracks);
}

$("loginOpen").addEventListener("click", openAccountModal);
$("loginTop").addEventListener("click", openAccountModal);
$("registerOpen").addEventListener("click", openAccountModal);

function openAccountModal() {
  $("accountModal").classList.add("show");
}
document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", () => {
    $(button.dataset.close).classList.remove("show");
  });
});
$("accountModal").addEventListener("click", event => {
  if (event.target === $("accountModal")) {
    $("accountModal").classList.remove("show");
  }
});

$("openAI").addEventListener("click", () => {
  $("aiPanel").classList.add("open");
  $("openAI").style.display = "none";
});
$("closeAI").addEventListener("click", closeAI);

function closeAI() {
  $("aiPanel").classList.remove("open");
  $("openAI").style.display = "block";
}

const helpAnswers = [
  {
    words: ["mp3", "utwór", "muzykę", "dodać", "plik"],
    answer: "Aby dodać muzykę, otwórz zakładkę „Dodaj muzykę”, wybierz plik audio, wpisz tytuł i wykonawcę, a następnie kliknij przycisk dodawania. W tej wersji plik działa lokalnie. Publiczne publikowanie uruchomimy po podłączeniu serwera."
  },
  {
    words: ["album", "ep", "płyta"],
    answer: "Przejdź do „Twoje albumy”. Wpisz nazwę albumu i wykonawcę, dodaj opis i kliknij „Utwórz album”. W pełnej wersji będzie można przypisywać utwory, ustalać kolejność i publikować całe wydawnictwo."
  },
  {
    words: ["profil", "artysty", "wykonawca"],
    answer: "Profil artysty będzie miejscem na nazwę, zdjęcie, opis, linki i wszystkie opublikowane utwory. System profili uruchomimy razem z rejestracją kont."
  },
  {
    words: ["playlist", "ulubion"],
    answer: "Kliknij serce przy utworze, aby dodać go do ulubionych. W zakładce „Ulubione” znajdziesz zapisane utwory."
  },
  {
    words: ["konto", "logowanie", "rejestracja", "hasło"],
    answer: "Konta uruchomimy po skonfigurowaniu bezpiecznego logowania. Będziesz mógł założyć konto, zalogować się i zarządzać swoim profilem."
  }
];

function getAIAnswer(question) {
  const q = question.toLowerCase();
  for (const item of helpAnswers) {
    if (item.words.some(word => q.includes(word))) return item.answer;
  }
  return "Mogę pomóc w sprawach dodawania utworów, tworzenia albumów, playlist i profili artystów. Napisz, co chcesz zrobić, a wyjaśnię to krok po kroku.";
}

function addAIMessage(text, type) {
  const msg = document.createElement("div");
  msg.className = "ai-message " + (type === "user" ? "user-message" : "bot-message");
  msg.textContent = text;
  $("aiMessages").appendChild(msg);
  $("aiMessages").scrollTop = $("aiMessages").scrollHeight;
}

function askAI(question) {
  if (!question.trim()) return;
  addAIMessage(question, "user");
  $("aiInput").value = "";
  setTimeout(() => addAIMessage(getAIAnswer(question), "bot"), 350);
}

$("aiForm").addEventListener("submit", event => {
  event.preventDefault();
  askAI($("aiInput").value);
});

document.querySelectorAll(".ai-suggestions button").forEach(button => {
  button.addEventListener("click", () => askAI(button.dataset.question));
});

const translations = {
  pl: { home: "Odkrywaj", search: "Szukaj", library: "Twoja biblioteka", upload: "Dodaj muzykę", albums: "Twoje albumy", favorites: "Ulubione" },
  en: { home: "Discover", search: "Search", library: "Your Library", upload: "Upload Music", albums: "Your Albums", favorites: "Favorites" },
  de: { home: "Entdecken", search: "Suchen", library: "Deine Bibliothek", upload: "Musik hochladen", albums: "Deine Alben", favorites: "Favoriten" },
  es: { home: "Descubrir", search: "Buscar", library: "Tu biblioteca", upload: "Subir música", albums: "Tus álbumes", favorites: "Favoritos" },
  fr: { home: "Découvrir", search: "Rechercher", library: "Ta bibliothèque", upload: "Ajouter musique", albums: "Tes albums", favorites: "Favoris" },
  it: { home: "Scopri", search: "Cerca", library: "La tua libreria", upload: "Carica musica", albums: "I tuoi album", favorites: "Preferiti" },
  uk: { home: "Відкрити", search: "Пошук", library: "Твоя бібліотека", upload: "Додати музику", albums: "Твої альбоми", favorites: "Улюблене" },
  ru: { home: "Обзор", search: "Поиск", library: "Моя библиотека", upload: "Добавить музыку", albums: "Мои альбомы", favorites: "Избранное" }
};

$("languageSelect").addEventListener("change", event => {
  const lang = event.target.value;
  localStorage.setItem("radio256-language", lang);
  const t = translations[lang];

  const labels = {
    home: t.home, search: t.search, library: t.library,
    upload: t.upload, albums: t.albums, playlists: t.favorites
  };

  document.querySelectorAll(".nav-item[data-page]").forEach(button => {
    const label = labels[button.dataset.page];
    if (label) button.lastChild.textContent = " " + label;
  });
});

const savedLanguage = localStorage.getItem("radio256-language");
if (savedLanguage && translations[savedLanguage]) {
  $("languageSelect").value = savedLanguage;
  $("languageSelect").dispatchEvent(new Event("change"));
}

$("backBtn").addEventListener("click", () => history.back());
$("forwardBtn").addEventListener("click", () => history.forward());

renderHome();
renderAlbums();
renderAdmin();
