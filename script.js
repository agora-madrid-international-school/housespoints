/* =========================================================
   1. DATOS DE LAS CASAS Y PUNTOS
   ========================================================= */
const MAX_CAPACITY = 500; 
const HIGHLIGHT_DURATION = 10000; // ms que cada casa permanece resaltada
let highlightIndex = 0;

/* 📅 FECHA DE ÚLTIMA ACTUALIZACIÓN (EDITAR A MANO cada semana)
   Cambiar esta fecha hace que se ignore la localStorage anterior
   y se carguen los puntos frescos definidos aquí abajo.          */
const LAST_UPDATED = "22/12/2026";

/* houses[key].points      → total acumulado (ya incluye la semana actual)
   houses[key].weeklyGain  → puntos ganados ESTA semana (badge flotante)  */
const houses = {
    centauro: { name: "Centauro", points: 214, weeklyGain: 41, color: "var(--centauro)", glow: "var(--centauro-glow)", logo: "images/Centauro_cr.jpg" },
    dragon:   { name: "Dragon",   points: 167, weeklyGain: 27, color: "var(--dragon)",   glow: "var(--dragon-glow)",   logo: "images/Dragon_cr.jpg" },
    kraken:   { name: "Kraken",   points: 243, weeklyGain: 37, color: "var(--kraken)",   glow: "var(--kraken-glow)",   logo: "images/Kraken_cr.jpg" },
    pegasus:  { name: "Pegasus",  points: 196, weeklyGain: 35, color: "var(--pegasus)",  glow: "var(--pegasus-glow)",  logo: "images/Pegasus_cr.jpg" }
};

/* La clave de localStorage incluye la fecha → cada actualización parte de cero */
const STORAGE_KEY = `housePoints_${LAST_UPDATED}`;

const storedPoints = JSON.parse(localStorage.getItem(STORAGE_KEY));
if (storedPoints) {
    for (let house in houses) {
        if (storedPoints[house]) {
            if (storedPoints[house].points !== undefined) houses[house].points = storedPoints[house].points;
            if (storedPoints[house].weeklyGain !== undefined) houses[house].weeklyGain = storedPoints[house].weeklyGain;
        }
    }
}

/* Guardar en localStorage (helper usado por updatePoints / updateWeeklyGain) */
function saveToStorage() {
    const data = {};
    for (let key in houses) {
        data[key] = { points: houses[key].points, weeklyGain: houses[key].weeklyGain };
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

/* =========================================================
   2. REFERENCIAS DEL DOM
   ========================================================= */
const container = document.getElementById('houses-container');
const candlesLayer = document.getElementById('candlesLayer');
const bgMusic = document.getElementById('bgMusic');
const muteBtn = document.getElementById('muteBtn');
const volumeSlider = document.getElementById('volumeSlider');
const lastUpdatedEl = document.getElementById('last-updated');

/* =========================================================
   3. FONDO: VELAS FLOTANTES
   ========================================================= */
(function createCandles(){
    const numCandles = 25;
    for (let i = 0; i < numCandles; i++){
        const candle = document.createElement('div');
        candle.className = 'candle';
        candle.style.left = Math.random() * 100 + 'vw';
        candle.style.top = (10 + Math.random() * 80) + 'vh';
        candle.style.animationDuration = (4 + Math.random() * 4) + 's';
        candle.style.animationDelay = (Math.random() * -6) + 's';
        candle.style.transform = `scale(${0.6 + Math.random() * 0.8})`;
        candlesLayer.appendChild(candle);
    }
})();

/* =========================================================
   4. AUDIO
   ========================================================= */
if(bgMusic) bgMusic.volume = 0.5;

window.addEventListener('DOMContentLoaded', () => {
    if(bgMusic) {
        bgMusic.play().catch(e => {
            const startMusicOnInteract = () => {
                bgMusic.play().catch(err => console.log(err));
                document.body.removeEventListener('click', startMusicOnInteract);
            };
            document.body.addEventListener('click', startMusicOnInteract);
        });
    }
});

if(volumeSlider && bgMusic) {
    volumeSlider.addEventListener('input', (e) => {
        const vol = parseFloat(e.target.value);
        bgMusic.volume = vol;
        if (vol > 0 && muteBtn.textContent === '🔇') {
            muteBtn.textContent = '🔊';
            bgMusic.play().catch(() => {});
        } else if (vol === 0) {
            muteBtn.textContent = '🔇';
        }
    });
}

if(muteBtn && bgMusic) {
    muteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (muteBtn.textContent === '🔊') {
            bgMusic.pause();
            muteBtn.textContent = '🔇';
        } else {
            muteBtn.textContent = '🔊';
            bgMusic.play().catch(e => console.log(e));
        }
    });
}

/* =========================================================
   5. RENDERIZADO DE LOS TUBOS
   ========================================================= */
function renderHouses() {
    container.innerHTML = ''; 

    for (let key in houses) {
        const house = houses[key];
        
        let percentage = (house.points / MAX_CAPACITY) * 100;
        if (percentage > 100) percentage = 100; 
        if (house.points > 0 && percentage < 3) percentage = 3; 

        const houseEl = document.createElement('div');
        houseEl.className = 'house-card';
        houseEl.style.setProperty('--color', house.color);
        houseEl.style.setProperty('--glow', house.glow);

        // Badge flotante solo si hay ganancia esta semana
        const weeklyBadge = (house.weeklyGain && house.weeklyGain > 0) ? `
            <div class="weekly-gain" title="Points gained this week / Puntos ganados esta semana">
                <span class="wg-arrow">▲</span>
                <span class="wg-value">+${house.weeklyGain}</span>
                <span class="wg-label">this week</span>
            </div>
        ` : '';

        houseEl.innerHTML = `
            ${weeklyBadge}
            <img src="${house.logo}" alt="Logo de ${house.name}" class="house-logo">
            <div class="house-name">
                ${house.name}
            </div>
            
            <div class="tube-wrapper">
                <div class="points-display">${house.points}</div>
                <div class="tube">
                    <div class="tube-fill" style="height: ${percentage}%"></div>
                </div>
            </div>
        `;
        container.appendChild(houseEl);
    }

    // Reaplicar el resaltado tras reconstruir el DOM
    applyHighlight();
}

/* =========================================================
   6. ACTUALIZAR PUNTOS / GANANCIA SEMANAL (desde consola)
   ========================================================= */
function updatePoints(houseKey, newPoints) {
    if (houses[houseKey]) {
        houses[houseKey].points = newPoints;
        saveToStorage();
        renderHouses();
    }
}

function updateWeeklyGain(houseKey, newGain) {
    if (houses[houseKey]) {
        houses[houseKey].weeklyGain = newGain;
        saveToStorage();
        renderHouses();
    }
}

/* =========================================================
   7. RESALTADO CÍCLICO DE LAS CASAS
   ========================================================= */
function applyHighlight() {
    const cards = container.querySelectorAll('.house-card');
    if (!cards.length) return;
    cards.forEach(card => card.classList.remove('highlighted'));
    cards[highlightIndex % cards.length].classList.add('highlighted');
}

function highlightNextHouse() {
    highlightIndex++;
    applyHighlight();
}

/* =========================================================
   8. INICIALIZACIÓN
   ========================================================= */
// Mostrar la fecha de última actualización en la cabecera
if (lastUpdatedEl) lastUpdatedEl.textContent = LAST_UPDATED;

// Dibujar al cargar la página
renderHouses();

// Iniciar el ciclo de resaltado
setInterval(highlightNextHouse, HIGHLIGHT_DURATION);
