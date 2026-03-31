
const songsGrid = document.getElementById("songsGrid");
const searchInput = document.getElementById("searchInput");
const songCountSpan = document.getElementById("songCount");
const modal = document.getElementById("songModal");
const modalTitle = document.getElementById("modalTitle");
const songForm = document.getElementById("songForm");
const closeModalBtn = document.getElementById("closeModalBtn");
const cancelModalBtn = document.getElementById("cancelModalBtn");
const heroAddBtn = document.getElementById("heroAddBtn");
const openAddModalBtn = document.getElementById("openAddModalBtn");
const mobileMenuBtn = document.getElementById("mobileMenuBtn");
const navLinks = document.getElementById("navLinks");

// Audio elements
const audio = document.getElementById("audioPlayer");
const playPauseBtn = document.getElementById("playPauseBtn");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const progressBar = document.getElementById("progressBar");
const progressFill = document.getElementById("progressFill");
const currentTimeSpan = document.getElementById("currentTime");
const durationSpan = document.getElementById("duration");
const volumeSlider = document.getElementById("volumeSlider");
const currentTitle = document.getElementById("currentTitle");
const currentArtist = document.getElementById("currentArtist");
const currentCover = document.getElementById("currentCover");

// Form fields
const songTitle = document.getElementById("songTitle");
const songArtist = document.getElementById("songArtist");
const songAudioUrl = document.getElementById("songAudioUrl");
const songCover = document.getElementById("songCover");

// ---------- Global State ----------
let songs = [];
let currentSongId = null;
let currentIndex = -1;
let isPlaying = false;

// ---------- Default Demo Songs (with working MP3s) ----------
const DEFAULT_SONGS = [
  {
    id: "song1",
    title: "SoundHelix Song 1",
    artist: "SoundHelix",
    audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    cover:
      "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300&auto=format",
  },
  {
    id: "song2",
    title: "SoundHelix Song 2",
    artist: "SoundHelix",
    audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
    cover:
      "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&auto=format",
  },
  {
    id: "song3",
    title: "SoundHelix Song 3",
    artist: "SoundHelix",
    audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
    cover:
      "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&auto=format",
  },
];

// ---------- Helper Functions ----------
function loadSongsFromStorage() {
  const stored = localStorage.getItem("melodify_songs");
  if (stored) {
    songs = JSON.parse(stored);
  } else {
    songs = [...DEFAULT_SONGS];
    saveSongsToStorage();
  }
  updateSongCount();
  renderSongs();
}

function saveSongsToStorage() {
  localStorage.setItem("melodify_songs", JSON.stringify(songs));
  updateSongCount();
}

function updateSongCount() {
  const count = songs.length;
  songCountSpan.textContent = `${count} song${count !== 1 ? "s" : ""}`;
}

// ---------- Rendering Playlist ----------
function renderSongs() {
  const searchTerm = searchInput.value.trim().toLowerCase();
  let filteredSongs = songs;
  if (searchTerm) {
    filteredSongs = songs.filter(
      (song) =>
        song.title.toLowerCase().includes(searchTerm) ||
        song.artist.toLowerCase().includes(searchTerm),
    );
  }

  if (filteredSongs.length === 0) {
    songsGrid.innerHTML = `<div class="loading-state"><i class="fas fa-headphones"></i> No songs found. Add your first track!</div>`;
    return;
  }

  songsGrid.innerHTML = filteredSongs
    .map(
      (song) => `
    <div class="song-card" data-id="${song.id}">
      <div class="card-img" style="background-image: url('${song.cover || "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300&auto=format"}'); background-size: cover;">
        <div class="play-overlay">
          <i class="fas fa-play-circle"></i>
        </div>
      </div>
      <div class="card-content">
        <h3>${escapeHtml(song.title)}</h3>
        <p>${escapeHtml(song.artist)}</p>
        <div class="card-actions">
          <button class="edit-btn" data-id="${song.id}"><i class="fas fa-edit"></i> Edit</button>
          <button class="delete-btn" data-id="${song.id}"><i class="fas fa-trash-alt"></i> Delete</button>
        </div>
      </div>
    </div>
  `,
    )
    .join("");

  // Attach play event to whole card
  document.querySelectorAll(".song-card").forEach((card) => {
    card.addEventListener("click", (e) => {
      // Prevent if clicking on edit/delete buttons
      if (e.target.closest(".edit-btn") || e.target.closest(".delete-btn"))
        return;
      const id = card.getAttribute("data-id");
      playSongById(id);
    });
  });

  // Attach edit/delete events
  document.querySelectorAll(".edit-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const id = btn.getAttribute("data-id");
      openEditModal(id);
    });
  });

  document.querySelectorAll(".delete-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const id = btn.getAttribute("data-id");
      deleteSongById(id);
    });
  });
}

function escapeHtml(str) {
  if (!str) return "";
  return str.replace(/[&<>]/g, function (m) {
    if (m === "&") return "&amp;";
    if (m === "<") return "&lt;";
    if (m === ">") return "&gt;";
    return m;
  });
}

// ---------- Audio Player Logic ----------
function playSongById(id) {
  const song = songs.find((s) => s.id === id);
  if (!song) return;

  if (currentSongId === id && !audio.paused) {
    // Same song, pause
    pauseAudio();
    return;
  }

  // Different song or same song but paused
  if (currentSongId !== id) {
    currentSongId = id;
    currentIndex = songs.findIndex((s) => s.id === id);
    audio.src = song.audioUrl;
    audio.load();
    updateNowPlayingDisplay(song);
  }

  audio
    .play()
    .then(() => {
      isPlaying = true;
      updatePlayPauseIcon();
    })
    .catch((err) => {
      console.error("Playback failed:", err);
      alert("Unable to play this audio. Check the URL or network.");
      isPlaying = false;
      updatePlayPauseIcon();
    });
}

function updateNowPlayingDisplay(song) {
  currentTitle.textContent = song.title;
  currentArtist.textContent = song.artist;
  currentCover.src =
    song.cover ||
    "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300&auto=format";
}

function pauseAudio() {
  audio.pause();
  isPlaying = false;
  updatePlayPauseIcon();
}

function togglePlayPause() {
  if (!currentSongId) {
    // No song selected, play first if available
    if (songs.length > 0) {
      playSongById(songs[0].id);
    }
    return;
  }

  if (isPlaying) {
    pauseAudio();
  } else {
    audio
      .play()
      .then(() => {
        isPlaying = true;
        updatePlayPauseIcon();
      })
      .catch((err) => console.error("Playback error:", err));
  }
}

function updatePlayPauseIcon() {
  const icon = playPauseBtn.querySelector("i");
  if (isPlaying) {
    icon.className = "fas fa-pause";
  } else {
    icon.className = "fas fa-play";
  }
}

function nextSong() {
  if (songs.length === 0) return;
  let nextIndex = currentIndex + 1;
  if (nextIndex >= songs.length) nextIndex = 0;
  playSongById(songs[nextIndex].id);
}

function prevSong() {
  if (songs.length === 0) return;
  let prevIndex = currentIndex - 1;
  if (prevIndex < 0) prevIndex = songs.length - 1;
  playSongById(songs[prevIndex].id);
}

// ---------- Audio Event Listeners ----------
audio.addEventListener("timeupdate", () => {
  if (audio.duration) {
    const percent = (audio.currentTime / audio.duration) * 100;
    progressFill.style.width = `${percent}%`;
    currentTimeSpan.textContent = formatTime(audio.currentTime);
    durationSpan.textContent = formatTime(audio.duration);
  }
});

audio.addEventListener("loadedmetadata", () => {
  durationSpan.textContent = formatTime(audio.duration);
});

audio.addEventListener("ended", () => {
  nextSong();
});

function formatTime(seconds) {
  if (isNaN(seconds)) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function seek(e) {
  const rect = progressBar.getBoundingClientRect();
  const clickX = e.clientX - rect.left;
  const width = rect.width;
  const percent = clickX / width;
  if (audio.duration) {
    audio.currentTime = percent * audio.duration;
  }
}

function setVolume() {
  audio.volume = volumeSlider.value;
}

// ---------- CRUD Operations ----------
function addSong(songData) {
  const newSong = {
    id: Date.now().toString() + Math.random().toString(36).substr(2, 6),
    title: songData.title.trim(),
    artist: songData.artist.trim(),
    audioUrl: songData.audioUrl.trim(),
    cover: songData.cover.trim() || "",
  };
  songs.push(newSong);
  saveSongsToStorage();
  renderSongs();
  closeModal();
}

function updateSong(updatedSong) {
  const index = songs.findIndex((s) => s.id === updatedSong.id);
  if (index !== -1) {
    songs[index] = {
      ...songs[index],
      title: updatedSong.title.trim(),
      artist: updatedSong.artist.trim(),
      audioUrl: updatedSong.audioUrl.trim(),
      cover: updatedSong.cover.trim() || "",
    };
    saveSongsToStorage();
    renderSongs();
    // If currently playing this song, update display
    if (currentSongId === updatedSong.id) {
      updateNowPlayingDisplay(songs[index]);
    }
    closeModal();
  }
}

function deleteSongById(id) {
  if (confirm("Are you sure you want to delete this song?")) {
    const wasPlaying = currentSongId === id;
    songs = songs.filter((song) => song.id !== id);
    saveSongsToStorage();
    renderSongs();

    if (wasPlaying) {
      // Stop playback and clear display
      audio.pause();
      isPlaying = false;
      currentSongId = null;
      currentIndex = -1;
      currentTitle.textContent = "No song selected";
      currentArtist.textContent = "—";
      currentCover.src =
        "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300&auto=format";
      updatePlayPauseIcon();
      progressFill.style.width = "0%";
      currentTimeSpan.textContent = "0:00";
      durationSpan.textContent = "0:00";
    }
  }
}

// ---------- Modal Handlers ----------
let editMode = false;
let editId = null;

function openAddModal() {
  editMode = false;
  editId = null;
  modalTitle.innerHTML = '<i class="fas fa-plus-circle"></i> Add New Song';
  songForm.reset();
  modal.style.display = "flex";
}

function openEditModal(id) {
  const song = songs.find((s) => s.id === id);
  if (!song) return;
  editMode = true;
  editId = id;
  modalTitle.innerHTML = '<i class="fas fa-pen-alt"></i> Edit Song';
  songTitle.value = song.title;
  songArtist.value = song.artist;
  songAudioUrl.value = song.audioUrl;
  songCover.value = song.cover || "";
  modal.style.display = "flex";
}

function closeModal() {
  modal.style.display = "none";
  editMode = false;
  editId = null;
  songForm.reset();
}

function handleFormSubmit(e) {
  e.preventDefault();
  if (
    !songTitle.value.trim() ||
    !songArtist.value.trim() ||
    !songAudioUrl.value.trim()
  ) {
    alert("Please fill in Title, Artist, and Audio URL.");
    return;
  }

  const formData = {
    title: songTitle.value,
    artist: songArtist.value,
    audioUrl: songAudioUrl.value,
    cover: songCover.value,
  };

  if (editMode && editId) {
    updateSong({ id: editId, ...formData });
  } else {
    addSong(formData);
  }
}

// ---------- Search ----------
function handleSearch() {
  renderSongs();
}

// ---------- Mobile Menu Toggle ----------
function toggleMobileMenu() {
  navLinks.classList.toggle("active");
}

// ---------- Nav Active Link (simple scroll) ----------
function setActiveNavLink() {
  const scrollPos = window.scrollY + 100;
  const sections = ["playlist-section"];
  let activeFound = false;
  for (let sectionId of sections) {
    const section = document.getElementById(sectionId);
    if (section) {
      const offsetTop = section.offsetTop;
      const offsetBottom = offsetTop + section.offsetHeight;
      if (scrollPos >= offsetTop && scrollPos < offsetBottom) {
        document
          .querySelectorAll(".nav-link")
          .forEach((link) => link.classList.remove("active"));
        const correspondingLink = document.querySelector(
          `.nav-link[data-nav="library"]`,
        );
        if (correspondingLink) correspondingLink.classList.add("active");
        activeFound = true;
        break;
      }
    }
  }
  if (!activeFound && window.scrollY < 200) {
    document
      .querySelectorAll(".nav-link")
      .forEach((link) => link.classList.remove("active"));
    const homeLink = document.querySelector('.nav-link[data-nav="home"]');
    if (homeLink) homeLink.classList.add("active");
  }
}

// ---------- Event Listeners ----------
document.addEventListener("DOMContentLoaded", () => {
  loadSongsFromStorage();

  // Player controls
  playPauseBtn.addEventListener("click", togglePlayPause);
  prevBtn.addEventListener("click", prevSong);
  nextBtn.addEventListener("click", nextSong);
  progressBar.addEventListener("click", seek);
  volumeSlider.addEventListener("input", setVolume);

  // Modal
  heroAddBtn.addEventListener("click", openAddModal);
  openAddModalBtn.addEventListener("click", (e) => {
    e.preventDefault();
    openAddModal();
    if (navLinks.classList.contains("active"))
      navLinks.classList.remove("active");
  });
  closeModalBtn.addEventListener("click", closeModal);
  cancelModalBtn.addEventListener("click", closeModal);
  songForm.addEventListener("submit", handleFormSubmit);

  // Search
  searchInput.addEventListener("input", handleSearch);

  // Mobile menu
  mobileMenuBtn.addEventListener("click", toggleMobileMenu);
  document.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", () => {
      if (navLinks.classList.contains("active"))
        navLinks.classList.remove("active");
    });
  });

  // Scroll active nav
  window.addEventListener("scroll", setActiveNavLink);
  setActiveNavLink();

  // Close modal on outside click
  window.addEventListener("click", (e) => {
    if (e.target === modal) {
      closeModal();
    }
  });

  // Set initial volume
  audio.volume = volumeSlider.value;
});

// Optional: handle audio errors gracefully
audio.addEventListener("error", () => {
  console.error("Audio error");
  if (currentSongId) {
    alert("Failed to load audio. Please check the URL.");
    pauseAudio();
  }
});
