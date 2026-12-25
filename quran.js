// quran.js
const BASE_URL = "https://api.quran.com/api/v4";

// ---------- Éléments HTML ----------
const reciterSelect = document.getElementById("reciterSelect");
const searchInput = document.getElementById("searchInput");
const sortBtn = document.getElementById("sortBtn");
const randomBtn = document.getElementById("randomBtn");
const highlight = document.getElementById("highlight");
const statusMessage = document.getElementById("statusMessage");
const trackCount = document.getElementById("trackCount");
const tracksContainer = document.getElementById("tracksContainer");

// ---------- Données ----------
let chapters = [];
let reciters = [];
let sortedByVerses = false;   // true si le tri par versets est actif

// ---------- Chargement des données ----------
async function loadChapters() {
  try {
    const response = await fetch(`${BASE_URL}/chapters?language=fr`);
    if (!response.ok) throw new Error("Erreur HTTP : " + response.status);
    const data = await response.json();
    return data.chapters;
  } catch (error) {
    console.error("Chargement des sourates impossible :", error.message);
    throw error;
  }
}

async function loadReciters() {
  try {
    const response = await fetch(`${BASE_URL}/resources/recitations?language=fr`);
    if (!response.ok) throw new Error("Erreur HTTP : " + response.status);
    const data = await response.json();
    return data.recitations;
  } catch (error) {
    console.error("Chargement des récitants impossible :", error.message);
    throw error;
  }
}

// Récupère l'audio d'une sourate pour un récitant
// Retourne l'objet audio_file, ou null si le fichier n'existe pas (404)
async function loadAudio(reciterId, chapterId) {
  const url = `${BASE_URL}/chapter_recitations/${reciterId}/${chapterId}`;
  const response = await fetch(url);

  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Erreur de récupération audio : " + response.status);

  const data = await response.json();
  return data.audio_file;
}

// ---------- Affichage ----------
function renderTracks(list) {
  tracksContainer.innerHTML = "";

  list.forEach((chapter) => {
    const { id, name_simple, name_arabic, verses_count } = chapter;

    tracksContainer.innerHTML += `
      <div class="track-card">
        <h3>${id}. ${name_simple}</h3>
        <p class="arabic">${name_arabic}</p>
        <p>${verses_count} versets</p>
        <button class="listen-btn" data-id="${id}">Écouter</button>
        <div class="audio-box"></div>
      </div>
    `;
  });

  trackCount.textContent = `${list.length} sourate(s) affichée(s)`;
}

function populateReciters(list) {
  reciterSelect.innerHTML = "";

  list.forEach((reciter) => {
    const style = reciter.style ? ` (${reciter.style})` : "";
    reciterSelect.innerHTML += `
      <option value="${reciter.id}">${reciter.reciter_name}${style}</option>
    `;
  });
}

// Applique la recherche + le tri, puis affiche
function updateDisplay() {
  const keyword = searchInput.value.trim().toLowerCase();

  let result = chapters.filter((chapter) =>
    chapter.name_simple.toLowerCase().includes(keyword)
  );

  if (sortedByVerses) {
    result = [...result].sort((a, b) => b.verses_count - a.verses_count);
  }

  renderTracks(result);

  if (result.length === 0) {
    statusMessage.textContent = "Aucune sourate trouvée.";
  } else {
    statusMessage.textContent = "";
  }
}

// ---------- Événements ----------
searchInput.addEventListener("input", updateDisplay);

sortBtn.addEventListener("click", () => {
  sortedByVerses = !sortedByVerses;
  sortBtn.textContent = sortedByVerses ? "Ordre normal" : "Trier par versets";
  updateDisplay();
});

randomBtn.addEventListener("click", () => {
  if (chapters.length === 0) return;

  const index = Math.floor(Math.random() * chapters.length);
  const randomChapter = chapters[index];

  highlight.innerHTML = `
    <h2>${randomChapter.name_simple} - ${randomChapter.name_arabic}</h2>
    <p>${randomChapter.verses_count} versets</p>
  `;
});

// Changement de récitant : on réaffiche les cartes (les anciens lecteurs disparaissent)
reciterSelect.addEventListener("change", () => {
  updateDisplay();
});

// Clic sur un bouton "Écouter" (délégation d'événement sur le conteneur)
tracksContainer.addEventListener("click", async (event) => {
  const button = event.target.closest(".listen-btn");
  if (!button) return;

  const chapterId = button.dataset.id;
  const card = button.closest(".track-card");
  const audioBox = card.querySelector(".audio-box");

  button.disabled = true;
  button.textContent = "Chargement...";
  audioBox.textContent = "";

  try {
    const audioFile = await loadAudio(reciterSelect.value, chapterId);

    if (!audioFile || !audioFile.audio_url) {
      audioBox.textContent = "Audio non disponible pour ce récitant.";
      button.textContent = "Écouter";
      button.disabled = false;
      return;
    }

    audioBox.innerHTML = `
      <audio controls>
        <source src="${audioFile.audio_url}" type="audio/mpeg">
        Votre navigateur ne prend pas en charge la lecture audio.
      </audio>
    `;
    button.remove();
  } catch (error) {
    console.error(error.message);
    audioBox.textContent = "Erreur lors du chargement de l'audio.";
    button.textContent = "Réessayer";
    button.disabled = false;
  }
});

// ---------- Initialisation ----------
async function init() {
  statusMessage.textContent = "Chargement en cours...";

  try {
    [chapters, reciters] = await Promise.all([
      loadChapters(),
      loadReciters()
    ]);

    populateReciters(reciters);
    updateDisplay();
    statusMessage.textContent = "";
  } catch (error) {
    statusMessage.textContent =
      "Erreur : impossible de charger les données. Vérifiez votre connexion.";
  }
}

init();