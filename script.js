/**
 * KidDSA World - Main JavaScript Core Engine
 * 
 * This script runs all 15 DSA educational mini-games for children.
 * Designed to look fun, but with strict algorithmic execution.
 * 
 * Features:
 * - LocalStorage state persistence (stars, completion, scores)
 * - True algorithmic step-by-step visualizations (Sorting, Searching, Stacks, Queues, Graphs, Trees, Recursion, Backtracking)
 * - Responsive layout control & speed animations
 */

// --- GLOBAL STATE ---
const STATE = {
  stars: 0,
  completedGames: {},
  highestScores: {},
  learnedAlgos: new Set(),
  activeGame: null,
  isSimulating: false,
  simulationSpeed: 500, // delay in ms
  animationTimeoutId: null
};

// --- DATASET & CONFIGS ---
const DICTIONARY = ["CAT", "CAR", "CATER", "DOG", "DSA", "KID", "KING", "STACK", "QUEUE", "TREE"];



// --- STATE STORAGE ---
function saveProgress() {
  try {
    localStorage.setItem("kid_dsa_stars", STATE.stars);
    localStorage.setItem("kid_dsa_completed", JSON.stringify(STATE.completedGames));
    localStorage.setItem("kid_dsa_scores", JSON.stringify(STATE.highestScores));
    localStorage.setItem("kid_dsa_algos", JSON.stringify(Array.from(STATE.learnedAlgos)));
  } catch (e) {
    console.error("Failed to save progress to localStorage:", e);
  }
}

function loadProgress() {
  try {
    STATE.stars = parseInt(localStorage.getItem("kid_dsa_stars") || "0") || 0;
    
    const completedStr = localStorage.getItem("kid_dsa_completed");
    STATE.completedGames = completedStr ? JSON.parse(completedStr) : {};
    
    const scoresStr = localStorage.getItem("kid_dsa_scores");
    STATE.highestScores = scoresStr ? JSON.parse(scoresStr) : {};
    
    const algosStr = localStorage.getItem("kid_dsa_algos");
    const savedAlgos = algosStr ? JSON.parse(algosStr) : [];
    STATE.learnedAlgos = new Set(savedAlgos);
  } catch (e) {
    console.error("Failed to load progress from localStorage, resetting state:", e);
    STATE.stars = 0;
    STATE.completedGames = {};
    STATE.highestScores = {};
    STATE.learnedAlgos = new Set();
  }
}

function awardStar(gameId, count = 1) {
  if (!STATE.completedGames[gameId]) {
    STATE.completedGames[gameId] = true;
    STATE.stars += count;
    STATE.learnedAlgos.add(gameId);
    saveProgress();
    updateDashboardStats();
    showNotification(`⭐ You earned ${count} Star! Fantastic job!`);
  }
}

// --- NAVIGATION & ROUTING ---
function setupNav() {
  const navLinks = document.querySelectorAll("nav a, .nav-btn-action");
  navLinks.forEach(link => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const href = link.getAttribute("href");
      if (!href || !href.startsWith("#")) return;
      const targetSection = href.substring(1);
      
      // Update active link style
      document.querySelectorAll("nav a").forEach(a => a.classList.remove("active"));
      const activeLink = document.querySelector(`nav a[href="#${targetSection}"]`);
      if (activeLink) activeLink.classList.add("active");

      stopSimulation();
      showSection(targetSection);
    });
  });

  // Hero Buttons
  document.getElementById("btn-start-playing")?.addEventListener("click", () => {
    document.getElementById("dashboard-section").scrollIntoView({ behavior: "smooth" });
  });

  document.getElementById("btn-explore-games")?.addEventListener("click", () => {
    document.getElementById("dashboard-section").scrollIntoView({ behavior: "smooth" });
  });

  // Game Back Button
  document.getElementById("btn-back-to-games")?.addEventListener("click", () => {
    stopSimulation();
    showSection("home");
    setTimeout(() => {
      document.getElementById("dashboard-section").scrollIntoView({ behavior: "smooth" });
    }, 100);
  });
}

function showSection(sectionId) {
  document.querySelectorAll("main section").forEach(section => {
    section.classList.remove("active");
  });
  
  const activeSection = document.getElementById(sectionId);
  if (activeSection) {
    activeSection.classList.add("active");
  }

  if (sectionId === "leaderboard") {
    renderLeaderboard();
  }
}

// --- DASHBOARD FILTERING ---
function setupFilters() {
  const filterBtns = document.querySelectorAll(".filter-btn");
  filterBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      filterBtns.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      
      const category = btn.getAttribute("data-category");
      renderGamesGrid(category);
    });
  });
}

// --- RENDER DASHBOARD GAMES ---
const GAMES_DATA = [
  { id: "bubble-sort", title: "Bubble Sort Race 🫧", category: "sorting", difficulty: "easy", desc: "Watch adjacent bubbly bubbles race and swap positions until they are perfectly ordered!", icon: "🫧", ds: "Array", timeComp: "O(n²)", spaceComp: "O(1)" },
  { id: "selection-sort", title: "Selection Sort Challenge 🔢", category: "sorting", difficulty: "easy", desc: "Crown the smallest number in the court and place it at the front of the queue!", icon: "🔢", ds: "Array", timeComp: "O(n²)", spaceComp: "O(1)" },
  { id: "binary-search", title: "Binary Search Treasure Hunt 🔍", category: "searching", difficulty: "medium", desc: "Halve the searching path at every step to open the secret golden treasure chest!", icon: "🔍", ds: "Sorted Array", timeComp: "O(log n)", spaceComp: "O(1)" },
  { id: "linear-search", title: "Linear Search Adventure 🧭", category: "searching", difficulty: "easy", desc: "Walk through each hidden bush one-by-one to find our cute animal friend!", icon: "🧭", ds: "Array", timeComp: "O(n)", spaceComp: "O(1)" },
  { id: "maze-bfs", title: "Maze Escape 🧩", category: "structures", difficulty: "medium", desc: "A smart mouse searches for a block of cheese using BFS wave scanning!", icon: "🧩", ds: "Queue / Grid Graph", timeComp: "O(V + E)", spaceComp: "O(V)" },
  { id: "tower-hanoi", title: "Tower of Hanoi 🗼", category: "recursion", difficulty: "medium", desc: "Stack the rings on pegs recursively without placing a larger ring on a smaller one!", icon: "🗼", ds: "Stack / Recursion", timeComp: "O(2ⁿ)", spaceComp: "O(n)" },
  { id: "memory-match", title: "Memory Card Match 🃏", category: "structures", difficulty: "easy", desc: "Match identical cards to learn arrays and memorize algorithm symbols!", icon: "🃏", ds: "Array / Hash Map", timeComp: "O(n)", spaceComp: "O(n)" },
  { id: "word-finder", title: "Word Finder 📚", category: "structures", difficulty: "medium", desc: "Build character nodes to create a dictionary lookup tree called a Trie!", icon: "📚", ds: "Trie (Prefix Tree)", timeComp: "O(L)", spaceComp: "O(AL)" },
  { id: "queue-playground", title: "Queue Playground 🚍", category: "structures", difficulty: "easy", desc: "Line up emoji kids to board the school bus in a First-In-First-Out queue line!", icon: "🚍", ds: "Queue", timeComp: "O(1)", spaceComp: "O(n)" },
  { id: "stack-builder", title: "Stack Builder 📦", category: "structures", difficulty: "easy", desc: "Stack shipping cargo boxes on a deck. Last box stacked is the first box un-stacked!", icon: "📦", ds: "Stack", timeComp: "O(1)", spaceComp: "O(n)" },
  { id: "min-heap", title: "Min Heap Playground 🌳", category: "structures", difficulty: "medium", desc: "Insert numbers to maintain a tree where parents are always smaller than children!", icon: "🌳", ds: "Min Heap (Binary Tree)", timeComp: "O(log n)", spaceComp: "O(n)" },
  { id: "sudoku-solver", title: "Sudoku Solver 🎯", category: "backtracking", difficulty: "medium", desc: "Animate recursive backtracking as it tries numbers and retracts moves!", icon: "🎯", ds: "Recursion Matrix", timeComp: "O(9^(n²))", spaceComp: "O(n²)" },
  { id: "nqueens-puzzle", title: "N-Queens Puzzle 👑", category: "backtracking", difficulty: "medium", desc: "Position 4 beautiful queens on a chessboard such that no queen blocks another!", icon: "👑", ds: "Array / Backtracking", timeComp: "O(n!)", spaceComp: "O(n)" },
  { id: "pattern-builder", title: "Pattern Builder 🎨", category: "recursion", difficulty: "easy", desc: "Draw recursive fractal patterns on a digital canvas that branch out symmetrically!", icon: "🎨", ds: "Recursion Stack", timeComp: "O(2ᵈ)", spaceComp: "O(d)" },
  { id: "number-guess", title: "Number Guess Game 🎲", category: "searching", difficulty: "easy", desc: "Think of a number! The computer will find it fast using binary search scaling!", icon: "🎲", ds: "Binary Search Strategy", timeComp: "O(log n)", spaceComp: "O(1)" }
];

function renderGamesGrid(filter = "all") {
  const grid = document.getElementById("games-grid");
  if (!grid) return;
  grid.innerHTML = "";

  const filtered = filter === "all" ? GAMES_DATA : GAMES_DATA.filter(g => g.category === filter);

  filtered.forEach(game => {
    const isCompleted = STATE.completedGames[game.id];
    const card = document.createElement("div");
    card.id = `card-${game.id}`;
    card.className = "game-card";
    
    card.innerHTML = `
      <div class="game-card-emoji">${game.icon}</div>
      <h3 class="game-card-title">${game.title} ${isCompleted ? '✅' : ''}</h3>
      <p class="game-card-desc">${game.desc}</p>
      <div class="game-card-meta">
        <span class="difficulty-badge difficulty-${game.difficulty}">${game.difficulty}</span>
        <button class="btn btn-sm btn-secondary" onclick="loadGamePlay('${game.id}')">Play Now 🎮</button>
      </div>
    `;
    grid.appendChild(card);
  });
}

function updateDashboardStats() {
  const starsEl = document.getElementById("stat-stars");
  const gamesEl = document.getElementById("stat-completed");
  const scoreEl = document.getElementById("stat-score");
  const algosEl = document.getElementById("stat-algos");

  if (starsEl) starsEl.textContent = STATE.stars;
  if (gamesEl) gamesEl.textContent = Object.keys(STATE.completedGames).length;
  if (scoreEl) scoreEl.textContent = calculateTotalScore();
  if (algosEl) algosEl.textContent = STATE.learnedAlgos.size;
}

function calculateTotalScore() {
  let total = 0;
  for (const k in STATE.highestScores) {
    total += STATE.highestScores[k];
  }
  return total === 0 ? 100 : total; // Baseline startup score
}

// --- SYSTEM GAME PLAY MANAGER ---
window.loadGamePlay = loadGamePlay;
function loadGamePlay(gameId) {
  const game = GAMES_DATA.find(g => g.id === gameId);
  if (!game) return;

  STATE.activeGame = gameId;
  showSection("game-play");

  // Load Metadata
  const emojiEl = document.getElementById("active-game-emoji");
  const titleEl = document.getElementById("active-game-title");
  const catEl = document.getElementById("active-game-category");
  if (emojiEl) emojiEl.textContent = game.icon;
  if (titleEl) titleEl.textContent = game.title;
  if (catEl) catEl.textContent = game.category.toUpperCase();

  // Load Viva Tech Specs
  const dsEl = document.getElementById("spec-ds");
  const timeEl = document.getElementById("spec-time");
  const spaceEl = document.getElementById("spec-space");
  if (dsEl) dsEl.textContent = game.ds;
  if (timeEl) timeEl.textContent = game.timeComp;
  if (spaceEl) spaceEl.textContent = game.spaceComp;

  // Clear counters
  updateStats(0, 0);

  // Load Instructions / Explanation
  const explanationEl = document.getElementById("game-explanation-text");
  if (explanationEl) {
    explanationEl.innerHTML = getExplanationHTML(gameId);
  }

  // Setup Speed Slider
  const speedSlider = document.getElementById("speed-slider");
  if (speedSlider) {
    STATE.simulationSpeed = 1000 - parseInt(speedSlider.value);
  }

  // Launch Game Sandbox
  const playground = document.getElementById("arena-playground");
  playground.innerHTML = ""; // Clear
  
  if (GAME_MODULES[gameId]) {
    GAME_MODULES[gameId].init(playground);
  } else {
    playground.innerHTML = `<div style="font-size: 1.5rem; text-align: center;">Coming Soon! 🚀</div>`;
  }
}

function setupSystemControls() {
  const speedSlider = document.getElementById("speed-slider");
  speedSlider?.addEventListener("input", (e) => {
    STATE.simulationSpeed = 1000 - parseInt(e.target.value);
  });
}

function updateStats(steps, ops) {
  const stepEl = document.getElementById("stat-steps");
  const opEl = document.getElementById("stat-ops");
  if (stepEl) stepEl.textContent = steps;
  if (opEl) opEl.textContent = ops;
}

// --- UTILITIES ---
const sleep = (ms) => new Promise(resolve => {
  STATE.animationTimeoutId = setTimeout(resolve, ms);
});

function stopSimulation() {
  STATE.isSimulating = false;
  if (STATE.animationTimeoutId) {
    clearTimeout(STATE.animationTimeoutId);
    STATE.animationTimeoutId = null;
  }
}

function showNotification(text) {
  const banner = document.createElement("div");
  banner.className = "notification-banner";
  banner.textContent = text;
  document.body.appendChild(banner);

  setTimeout(() => {
    banner.remove();
  }, 4000);
}


// --- LEADERBOARD LOGIC ---
const LEADERBOARD_DEFAULTS = [
  { name: "Super Bunny 🐰", stars: 15, avatar: "🐰" },
  { name: "Code Fox 🦊", stars: 12, avatar: "🦊" },
  { name: "Algorithm Owl 🦉", stars: 8, avatar: "🦉" },
  { name: "Sorting Squirrel 🐿️", stars: 5, avatar: "🐿️" }
];

function renderLeaderboard() {
  const list = document.getElementById("leaderboard-list");
  if (!list) return;
  list.innerHTML = "";

  // Merge custom user progress if exists
  let fullList = [...LEADERBOARD_DEFAULTS];
  const customName = localStorage.getItem("kid_dsa_username");
  if (customName) {
    // Replace or add user
    const existing = fullList.find(x => x.name === customName);
    if (!existing) {
      fullList.push({ name: customName, stars: STATE.stars, avatar: "⭐" });
    } else {
      existing.stars = Math.max(existing.stars, STATE.stars);
    }
  } else if (STATE.stars > 0) {
    fullList.push({ name: "You (Explorer) ⭐", stars: STATE.stars, avatar: "🐱" });
  }

  // Sort list by stars
  fullList.sort((a, b) => b.stars - a.stars);

  fullList.forEach((item, index) => {
    const li = document.createElement("div");
    li.className = "leaderboard-item";
    li.innerHTML = `
      <div class="leaderboard-rank">#${index + 1}</div>
      <div class="leaderboard-avatar">${item.avatar}</div>
      <div class="leaderboard-name">${item.name}</div>
      <div class="leaderboard-stars">⭐ ${item.stars} Stars</div>
    `;
    list.appendChild(li);
  });

  // Setup join board button
  const joinBtn = document.getElementById("btn-join-leaderboard");
  joinBtn?.addEventListener("click", () => {
    const input = document.getElementById("username-input");
    const name = input?.value.trim();
    if (name) {
      localStorage.setItem("kid_dsa_username", name);
      showNotification(`🎉 Added you to the Leaderboard as: ${name}!`);
      renderLeaderboard();
      if (input) input.value = "";
    }
  });
}


// --- 15 COMPREHENSIVE GAME MODULES ---
const GAME_MODULES = {};

// Helper: Bubble / Selection Sort Array Generator
let activeSortArray = [];
function generateSortArray(size = 7) {
  activeSortArray = [];
  for (let i = 0; i < size; i++) {
    activeSortArray.push(Math.floor(Math.random() * 80) + 15); // heights 15 to 95
  }
}

function renderSortArray(container, compareIdx1 = -1, compareIdx2 = -1, sortedBoundary = -1, minIdx = -1) {
  container.innerHTML = "";
  const arrDiv = document.createElement("div");
  arrDiv.className = "array-container";
  
  activeSortArray.forEach((val, idx) => {
    const bar = document.createElement("div");
    bar.className = "array-bar";
    bar.style.height = `${val * 2}px`; // scale for pixels
    bar.textContent = val;
    
    if (idx === compareIdx1 || idx === compareIdx2) {
      bar.classList.add("compare");
    }
    if (idx === minIdx) {
      bar.classList.add("min-found");
    }
    if (idx > sortedBoundary && sortedBoundary !== -1) {
      bar.classList.add("sorted");
    }
    arrDiv.appendChild(bar);
  });
  container.appendChild(arrDiv);
}

// 1. Bubble Sort Race 🫧
GAME_MODULES["bubble-sort"] = {
  init(container) {
    generateSortArray(7);
    renderSortArray(container);

    const controls = document.createElement("div");
    controls.className = "arena-controls";
    controls.innerHTML = `
      <button class="btn btn-primary" id="btn-bubble-random">Shuffle Array 🔀</button>
      <button class="btn btn-green" id="btn-bubble-run">Start Race 🫧</button>
    `;
    container.appendChild(controls);

    document.getElementById("btn-bubble-random").onclick = () => {
      stopSimulation();
      generateSortArray(7);
      renderSortArray(container);
      updateStats(0, 0);
    };

    document.getElementById("btn-bubble-run").onclick = async () => {
      if (STATE.isSimulating) return;
      STATE.isSimulating = true;
      const bRunBtn1 = document.getElementById("btn-bubble-run");
      if (bRunBtn1) bRunBtn1.disabled = true;

      let steps = 0;
      let swaps = 0;
      let n = activeSortArray.length;
      let arr = [...activeSortArray];

      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n - i - 1; j++) {
          if (!STATE.isSimulating) return;
          steps++;
          renderSortArray(container, j, j + 1, n - i);
          updateStats(steps, swaps);
          await sleep(STATE.simulationSpeed);

          if (arr[j] > arr[j+1]) {
            swaps++;
            let temp = arr[j];
            arr[j] = arr[j+1];
            arr[j+1] = temp;
            activeSortArray = [...arr];
            renderSortArray(container, j, j + 1, n - i);
            updateStats(steps, swaps);
            await sleep(STATE.simulationSpeed);
          }
        }
      }
      
      // Sorted state
      renderSortArray(container, -1, -1, -1);
      document.querySelectorAll(".array-bar").forEach(b => b.classList.add("sorted"));
      awardStar("bubble-sort");
      STATE.isSimulating = false;
      const bRunBtn2 = document.getElementById("btn-bubble-run");
      if (bRunBtn2) bRunBtn2.disabled = false;
    };
  }
};

// 2. Selection Sort Challenge 🔢
GAME_MODULES["selection-sort"] = {
  init(container) {
    generateSortArray(7);
    renderSortArray(container);

    const controls = document.createElement("div");
    controls.className = "arena-controls";
    controls.innerHTML = `
      <button class="btn btn-primary" id="btn-select-random">Shuffle Array 🔀</button>
      <button class="btn btn-green" id="btn-select-run">Sort Court 👑</button>
    `;
    container.appendChild(controls);

    document.getElementById("btn-select-random").onclick = () => {
      stopSimulation();
      generateSortArray(7);
      renderSortArray(container);
      updateStats(0, 0);
    };

    document.getElementById("btn-select-run").onclick = async () => {
      if (STATE.isSimulating) return;
      STATE.isSimulating = true;
      const sRunBtn1 = document.getElementById("btn-select-run");
      if (sRunBtn1) sRunBtn1.disabled = true;

      let steps = 0;
      let swaps = 0;
      let n = activeSortArray.length;
      let arr = [...activeSortArray];

      for (let i = 0; i < n - 1; i++) {
        let minIdx = i;
        for (let j = i + 1; j < n; j++) {
          if (!STATE.isSimulating) return;
          steps++;
          renderSortArray(container, j, minIdx, -1, minIdx);
          updateStats(steps, swaps);
          await sleep(STATE.simulationSpeed);

          if (arr[j] < arr[minIdx]) {
            minIdx = j;
            renderSortArray(container, j, minIdx, -1, minIdx);
            await sleep(STATE.simulationSpeed);
          }
        }
        
        if (minIdx !== i) {
          swaps++;
          let temp = arr[i];
          arr[i] = arr[minIdx];
          arr[minIdx] = temp;
          activeSortArray = [...arr];
        }
        
        // Render boundary update
        renderSortArray(container, -1, -1, i);
        updateStats(steps, swaps);
        await sleep(STATE.simulationSpeed);
      }

      renderSortArray(container, -1, -1, -1);
      document.querySelectorAll(".array-bar").forEach(b => b.classList.add("sorted"));
      awardStar("selection-sort");
      STATE.isSimulating = false;
      const sRunBtn2 = document.getElementById("btn-select-run");
      if (sRunBtn2) sRunBtn2.disabled = false;
    };
  }
};

// 3. Binary Search Treasure Hunt 🔍
GAME_MODULES["binary-search"] = {
  init(container) {
    const sortedVals = [4, 11, 18, 25, 32, 49, 56, 73, 90];
    let target = 56;

    const renderChests = (low = -1, high = -1, mid = -1, foundIdx = -1) => {
      container.innerHTML = "";
      
      const row = document.createElement("div");
      row.className = "chest-container";

      sortedVals.forEach((val, idx) => {
        const wrapper = document.createElement("div");
        wrapper.className = "chest-wrapper";

        const label = document.createElement("div");
        label.className = "chest-index";
        if (idx === low) label.innerHTML = "🚩 Low";
        else if (idx === high) label.innerHTML = "🚩 High";
        else label.textContent = `Index ${idx}`;

        const chest = document.createElement("div");
        chest.className = "chest-card";
        chest.innerHTML = idx === foundIdx ? "🪙" : "🔒";

        if (idx === mid) chest.classList.add("mid");
        if (idx === foundIdx) chest.classList.add("found");
        
        // Gray out eliminated regions
        if ((low !== -1 && idx < low) || (high !== -1 && idx > high)) {
          chest.classList.add("eliminated");
        }

        const valueDisplay = document.createElement("div");
        valueDisplay.className = "bush-value";
        valueDisplay.textContent = val;

        wrapper.appendChild(label);
        wrapper.appendChild(chest);
        wrapper.appendChild(valueDisplay);
        row.appendChild(wrapper);
      });
      container.appendChild(row);

      // Append Search Controls
      const controls = document.createElement("div");
      controls.className = "arena-controls";
      controls.innerHTML = `
        <span style="font-weight: 600;">Find Chest Value:</span>
        <input type="number" id="binary-target-input" value="${target}" class="trie-input" style="width: 80px;" min="1" max="100" />
        <button class="btn btn-green btn-sm" id="btn-binary-hunt">Seek Treasure 🗝️</button>
      `;
      container.appendChild(controls);

      document.getElementById("btn-binary-hunt").onclick = async () => {
        const inputVal = parseInt(document.getElementById("binary-target-input").value);
        if (isNaN(inputVal)) return;
        target = inputVal;

        if (STATE.isSimulating) return;
        STATE.isSimulating = true;

        let steps = 0;
        let low = 0;
        let high = sortedVals.length - 1;
        let found = -1;

        while (low <= high) {
          if (!STATE.isSimulating) return;
          steps++;
          let mid = Math.floor((low + high) / 2);
          renderChests(low, high, mid);
          updateStats(steps, 0);
          await sleep(STATE.simulationSpeed);

          if (sortedVals[mid] === target) {
            found = mid;
            renderChests(low, high, mid, found);
            break;
          } else if (sortedVals[mid] < target) {
            low = mid + 1;
          } else {
            high = mid - 1;
          }
        }

        if (found !== -1) {
          awardStar("binary-search");
          showNotification(`🎉 Secret treasure opened! Target ${target} found at chest ${found}!`);
        } else {
          renderChests(-1, -1, -1, -1);
          showNotification(`😥 Value ${target} was not hidden in any chest! Try another!`);
        }

        STATE.isSimulating = false;
      };
    };

    renderChests();
  }
};

// 4. Linear Search Adventure 🧭
GAME_MODULES["linear-search"] = {
  init(container) {
    const values = [12, 45, 7, 88, 31, 99, 14, 55];
    let target = 31;

    const renderBushes = (scanIdx = -1, foundIdx = -1) => {
      container.innerHTML = "";
      const row = document.createElement("div");
      row.className = "bush-container";

      values.forEach((val, idx) => {
        const bush = document.createElement("div");
        bush.className = "bush-card";
        
        if (idx === scanIdx) {
          bush.classList.add("scanning");
          bush.textContent = "🧭";
        } else if (idx === foundIdx) {
          bush.classList.add("found");
          bush.textContent = "🐰"; // Cute rabbit friend found!
        } else if (idx < scanIdx) {
          bush.classList.add("wrong");
          bush.textContent = "❌";
        } else {
          bush.textContent = "🌳";
        }

        const details = document.createElement("div");
        details.className = "bush-value";
        details.textContent = val;
        bush.appendChild(details);
        row.appendChild(bush);
      });
      container.appendChild(row);

      // Append Controls
      const controls = document.createElement("div");
      controls.className = "arena-controls";
      controls.innerHTML = `
        <span style="font-weight: 600;">Search Value:</span>
        <input type="number" id="linear-target-input" value="${target}" class="trie-input" style="width: 80px;" />
        <button class="btn btn-green btn-sm" id="btn-linear-hunt">Search Bush 🌿</button>
      `;
      container.appendChild(controls);

      document.getElementById("btn-linear-hunt").onclick = async () => {
        const inputVal = parseInt(document.getElementById("linear-target-input").value);
        if (isNaN(inputVal)) return;
        target = inputVal;

        if (STATE.isSimulating) return;
        STATE.isSimulating = true;

        let steps = 0;
        let found = -1;

        for (let i = 0; i < values.length; i++) {
          if (!STATE.isSimulating) return;
          steps++;
          renderBushes(i, -1);
          updateStats(steps, i);
          await sleep(STATE.simulationSpeed);

          if (values[i] === target) {
            found = i;
            renderBushes(-1, found);
            break;
          }
        }

        if (found !== -1) {
          awardStar("linear-search");
          showNotification(`🐰 Found our rabbit friend hiding in Bush ${found}!`);
        } else {
          renderBushes(-1, -1);
          showNotification(`😿 Oh no, rabbit was not hiding in these bushes. Try another number!`);
        }

        STATE.isSimulating = false;
      };
    };

    renderBushes();
  }
};

// 5. Maze Escape (BFS) 🧩
GAME_MODULES["maze-bfs"] = {
  init(container) {
    const size = 10;
    // 0 = empty, 1 = wall
    let grid = Array(size).fill().map(() => Array(size).fill(0));
    let start = [1, 1];
    let goal = [8, 8];

    // Add some initial default walls to make it interesting
    grid[3][1] = 1; grid[3][2] = 1; grid[3][3] = 1; grid[3][4] = 1;
    grid[6][5] = 1; grid[6][6] = 1; grid[6][7] = 1; grid[6][8] = 1;
    grid[4][7] = 1; grid[5][7] = 1;

    const renderMaze = (visited = new Set(), path = []) => {
      container.innerHTML = "";
      const wrapper = document.createElement("div");
      wrapper.className = "maze-wrapper";

      const mazeDiv = document.createElement("div");
      mazeDiv.className = "maze-grid";

      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          const cell = document.createElement("div");
          cell.className = "maze-cell";
          
          if (r === start[0] && c === start[1]) {
            cell.classList.add("start");
            cell.textContent = "🐭";
          } else if (r === goal[0] && c === goal[1]) {
            cell.classList.add("goal");
            cell.textContent = "🧀";
          } else if (grid[r][c] === 1) {
            cell.classList.add("wall");
          } else if (path.some(p => p[0] === r && p[1] === c)) {
            cell.classList.add("path");
            cell.textContent = "🐾";
          } else if (visited.has(`${r},${c}`)) {
            cell.classList.add("visited");
          }

          // Let kids draw/remove wall blocks by clicking
          cell.onclick = () => {
            if ((r === start[0] && c === start[1]) || (r === goal[0] && c === goal[1])) return;
            grid[r][c] = grid[r][c] === 1 ? 0 : 1;
            renderMaze(visited, path);
          };

          mazeDiv.appendChild(cell);
        }
      }

      wrapper.appendChild(mazeDiv);

      const controls = document.createElement("div");
      controls.className = "arena-controls";
      controls.innerHTML = `
        <button class="btn btn-primary" id="btn-clear-walls">Clear Board 🧹</button>
        <button class="btn btn-green" id="btn-run-bfs">BFS Escape! 🚀</button>
      `;
      wrapper.appendChild(controls);
      container.appendChild(wrapper);

      document.getElementById("btn-clear-walls").onclick = () => {
        stopSimulation();
        grid = Array(size).fill().map(() => Array(size).fill(0));
        renderMaze();
        updateStats(0, 0);
      };

      document.getElementById("btn-run-bfs").onclick = async () => {
        if (STATE.isSimulating) return;
        STATE.isSimulating = true;

        let steps = 0;
        let queue = [ { pos: start, path: [start] } ];
        let visitedSet = new Set();
        visitedSet.add(`${start[0]},${start[1]}`);

        let foundPath = null;

        while (queue.length > 0) {
          if (!STATE.isSimulating) return;
          steps++;
          
          let currentObj = queue.shift();
          let [r, c] = currentObj.pos;
          let currentPath = currentObj.path;

          if (r === goal[0] && c === goal[1]) {
            foundPath = currentPath;
            break;
          }

          // Visit directions: Down, Right, Up, Left
          const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];
          for (let [dr, dc] of dirs) {
            let nr = r + dr;
            let nc = c + dc;
            let key = `${nr},${nc}`;

            if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
              if (grid[nr][nc] === 0 && !visitedSet.has(key)) {
                visitedSet.add(key);
                queue.push({ pos: [nr, nc], path: [...currentPath, [nr, nc]] });
              }
            }
          }

          renderMaze(visitedSet);
          updateStats(steps, queue.length); // steps, active queue size
          await sleep(STATE.simulationSpeed / 2);
        }

        if (foundPath) {
          renderMaze(visitedSet, foundPath);
          awardStar("maze-bfs");
          showNotification(`🐭 Squeak! Mouse escape successful in ${foundPath.length - 1} movements!`);
        } else {
          renderMaze(visitedSet);
          showNotification(`🐭 Blocked! Mouse cannot find a pathway to cheese!`);
        }

        STATE.isSimulating = false;
      };
    };

    renderMaze();
  }
};

// 6. Tower of Hanoi 🗼
GAME_MODULES["tower-hanoi"] = {
  init(container) {
    let disksCount = 3;
    let pegs = { A: [3, 2, 1], B: [], C: [] };
    let selectedPeg = null;
    let moves = 0;

    const renderHanoi = () => {
      container.innerHTML = "";
      
      const wrap = document.createElement("div");
      wrap.style.display = "flex";
      wrap.style.flexDirection = "column";
      wrap.style.alignItems = "center";
      wrap.style.gap = "15px";
      wrap.style.width = "100%";

      const stage = document.createElement("div");
      stage.className = "hanoi-container";

      ["A", "B", "C"].forEach(pegId => {
        const peg = document.createElement("div");
        peg.className = "hanoi-peg";
        if (selectedPeg === pegId) peg.classList.add("selected");

        pegs[pegId].forEach(diskSize => {
          const disk = document.createElement("div");
          disk.className = `hanoi-disk disk-${diskSize}`;
          peg.appendChild(disk);
        });

        // Click peg to manual play
        peg.onclick = () => {
          if (STATE.isSimulating) return;

          if (selectedPeg === null) {
            if (pegs[pegId].length > 0) {
              selectedPeg = pegId;
            }
          } else {
            const from = selectedPeg;
            const to = pegId;
            selectedPeg = null;

            if (from !== to) {
              const disk = pegs[from][pegs[from].length - 1];
              const topTo = pegs[to][pegs[to].length - 1];

              if (!topTo || disk < topTo) {
                pegs[from].pop();
                pegs[to].push(disk);
                moves++;
                updateStats(moves, 0);

                if (pegs.C.length === disksCount) {
                  awardStar("tower-hanoi");
                  showNotification(`🗼 Congratulations! You solved Tower of Hanoi in ${moves} moves!`);
                }
              } else {
                showNotification(`⚠️ Invalid move! Cannot place larger disk on smaller disk.`);
              }
            }
          }
          renderHanoi();
        };

        stage.appendChild(peg);
      });

      wrap.appendChild(stage);

      // Controls
      const controls = document.createElement("div");
      controls.className = "arena-controls";
      controls.innerHTML = `
        <span style="font-weight:600;">Disks:</span>
        <select id="hanoi-disks-count" class="filter-btn" style="padding:4px 8px;">
          <option value="3" ${disksCount === 3 ? "selected" : ""}>3 Disks</option>
          <option value="4" ${disksCount === 4 ? "selected" : ""}>4 Disks</option>
          <option value="5" ${disksCount === 5 ? "selected" : ""}>5 Disks</option>
        </select>
        <button class="btn btn-primary btn-sm" id="btn-hanoi-reset">Reset Pegs 🔄</button>
        <button class="btn btn-green btn-sm" id="btn-hanoi-solve">Auto Solver 🤖</button>
      `;
      wrap.appendChild(controls);
      container.appendChild(wrap);

      // Select handler
      document.getElementById("hanoi-disks-count").onchange = (e) => {
        disksCount = parseInt(e.target.value);
        resetPegs();
      };

      document.getElementById("btn-hanoi-reset").onclick = () => {
        resetPegs();
      };

      document.getElementById("btn-hanoi-solve").onclick = async () => {
        if (STATE.isSimulating) return;
        STATE.isSimulating = true;
        resetPegs();

        let steps = 0;
        const movesList = [];

        // Generate movements recursively
        const solveHanoi = (n, from, to, aux) => {
          if (n === 1) {
            movesList.push([from, to]);
            return;
          }
          solveHanoi(n - 1, from, aux, to);
          movesList.push([from, to]);
          solveHanoi(n - 1, aux, to, from);
        };

        solveHanoi(disksCount, "A", "C", "B");

        for (let move of movesList) {
          if (!STATE.isSimulating) return;
          steps++;
          
          let [from, to] = move;
          let disk = pegs[from].pop();
          pegs[to].push(disk);

          renderHanoi();
          updateStats(steps, 0);
          await sleep(STATE.simulationSpeed);
        }

        awardStar("tower-hanoi");
        STATE.isSimulating = false;
      };

      const resetPegs = () => {
        stopSimulation();
        selectedPeg = null;
        moves = 0;
        pegs = { A: [], B: [], C: [] };
        for (let i = disksCount; i >= 1; i--) {
          pegs.A.push(i);
        }
        renderHanoi();
        updateStats(0, 0);
      };
    };

    renderHanoi();
  }
};

// 7. Memory Card Match 🃏
GAME_MODULES["memory-match"] = {
  init(container) {
    const symbols = ["🫧", "🔍", "🚍", "📦", "🌳", "👑", "🧩", "🗼"];
    let cards = [...symbols, ...symbols];
    
    // Shuffling Helper
    cards.sort(() => Math.random() - 0.5);

    let flippedIndices = [];
    let matchedIndices = new Set();
    let score = 0;
    let timer = 0;
    let timerId = null;

    const renderCards = () => {
      container.innerHTML = "";
      
      const wrap = document.createElement("div");
      wrap.style.display = "flex";
      wrap.style.flexDirection = "column";
      wrap.style.alignItems = "center";
      wrap.style.gap = "15px";

      const grid = document.createElement("div");
      grid.className = "memory-grid";

      cards.forEach((symbol, idx) => {
        const card = document.createElement("div");
        card.className = "memory-card";
        
        const isFlipped = flippedIndices.includes(idx) || matchedIndices.has(idx);
        if (isFlipped) {
          card.classList.add("flipped");
          card.textContent = symbol;
        } else {
          card.textContent = "❓";
        }

        card.onclick = () => {
          if (flippedIndices.length >= 2 || matchedIndices.has(idx) || flippedIndices.includes(idx)) return;
          
          // Start timer on first tap
          if (timer === 0 && !timerId) {
            timerId = setInterval(() => {
              timer++;
              updateStats(score, timer);
            }, 1000);
          }

          flippedIndices.push(idx);
          renderCards();

          if (flippedIndices.length === 2) {
            const [first, second] = flippedIndices;
            if (cards[first] === cards[second]) {
              // Match found
              matchedIndices.add(first);
              matchedIndices.add(second);
              score += 10;
              flippedIndices = [];
              renderCards();
              updateStats(score, timer);

              if (matchedIndices.size === cards.length) {
                clearInterval(timerId);
                awardStar("memory-match");
                STATE.highestScores["memory-match"] = score;
                saveProgress();
                updateDashboardStats();
                showNotification(`🎉 Matching completed! Score: ${score} in ${timer}s!`);
              }
            } else {
              // Mismatch - flip back
              setTimeout(() => {
                flippedIndices = [];
                renderCards();
              }, 1000);
            }
          }
        };

        grid.appendChild(card);
      });

      wrap.appendChild(grid);
      container.appendChild(wrap);
    };

    renderCards();
  }
};

// 8. Word Finder (Trie) 📚
class TrieNode {
  constructor() {
    this.children = {};
    this.isEndOfWord = false;
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode();
  }

  insert(word) {
    let current = this.root;
    for (let char of word) {
      if (!current.children[char]) {
        current.children[char] = new TrieNode();
      }
      current = current.children[char];
    }
    current.isEndOfWord = true;
  }

  getPrefixMatches(prefix) {
    let current = this.root;
    for (let char of prefix) {
      if (!current.children[char]) return [];
      current = current.children[char];
    }
    
    const results = [];
    const traverse = (node, path) => {
      if (node.isEndOfWord) results.push(path);
      for (let char in node.children) {
        traverse(node.children[char], path + char);
      }
    };
    traverse(current, prefix);
    return results;
  }
}

GAME_MODULES["word-finder"] = {
  init(container) {
    const trie = new Trie();
    DICTIONARY.forEach(w => trie.insert(w));

    container.innerHTML = "";
    
    const wrapper = document.createElement("div");
    wrapper.className = "trie-visualizer";

    const searchArea = document.createElement("div");
    searchArea.className = "trie-input-area";
    searchArea.innerHTML = `
      <input type="text" id="trie-search-input" placeholder="Type letters to search Trie (e.g. C, D, S)..." class="trie-input" style="text-transform: uppercase;" />
    `;
    wrapper.appendChild(searchArea);

    const suggestBox = document.createElement("div");
    suggestBox.className = "suggestions-box";
    wrapper.appendChild(suggestBox);

    // SVG canvas to draw trie branch path matching prefix
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "trie-svg-container");
    wrapper.appendChild(svg);

    container.appendChild(wrapper);

    const drawTriePath = (prefix) => {
      svg.innerHTML = "";
      if (!prefix) {
        svg.innerHTML = `<text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-weight="600" fill="var(--text-muted)">Prefix matches will show branching character nodes here!</text>`;
        return;
      }

      // Render a simple visual path of the search
      let current = trie.root;
      let pathNodes = ["ROOT"];
      let currentPrefix = "";

      for (let char of prefix) {
        if (current.children[char]) {
          currentPrefix += char;
          pathNodes.push(currentPrefix);
          current = current.children[char];
        } else {
          break;
        }
      }

      // Draw horizontal node chain representing active matching paths
      const width = svg.clientWidth || 320;
      const step = width / (pathNodes.length + 1);

      pathNodes.forEach((nodeName, idx) => {
        const x = step * (idx + 1);
        const y = 100;

        // Draw node line connection to next
        if (idx < pathNodes.length - 1) {
          const nextX = step * (idx + 2);
          const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
          line.setAttribute("x1", x);
          line.setAttribute("y1", y);
          line.setAttribute("x2", nextX);
          line.setAttribute("y2", y);
          line.setAttribute("stroke", "var(--border)");
          line.setAttribute("stroke-width", "3");
          svg.appendChild(line);
        }

        // Draw node circle
        const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        circle.setAttribute("cx", x);
        circle.setAttribute("cy", y);
        circle.setAttribute("r", "20");
        circle.setAttribute("fill", idx === pathNodes.length - 1 ? "var(--pastel-yellow)" : "var(--pastel-blue)");
        circle.setAttribute("stroke", "var(--border)");
        circle.setAttribute("stroke-width", "3");
        svg.appendChild(circle);

        // Character text
        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("x", x);
        text.setAttribute("y", y);
        text.setAttribute("dominant-baseline", "middle");
        text.setAttribute("text-anchor", "middle");
        text.setAttribute("font-weight", "700");
        text.setAttribute("font-size", "14px");
        text.setAttribute("fill", "var(--text)");
        text.textContent = nodeName === "ROOT" ? "★" : nodeName.slice(-1);
        svg.appendChild(text);

        // Label above circle
        const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
        label.setAttribute("x", x);
        label.setAttribute("y", y - 28);
        label.setAttribute("text-anchor", "middle");
        label.setAttribute("font-size", "10px");
        label.setAttribute("font-weight", "600");
        label.setAttribute("fill", "var(--text-muted)");
        label.textContent = nodeName;
        svg.appendChild(label);
      });
    };

    const runSearch = () => {
      const input = document.getElementById("trie-search-input");
      const prefix = input.value.toUpperCase().trim();
      
      const matches = trie.getPrefixMatches(prefix);
      suggestBox.innerHTML = "";

      if (matches.length > 0) {
        matches.forEach(m => {
          const pill = document.createElement("span");
          pill.className = "suggestion-pill";
          pill.textContent = m;
          pill.onclick = () => {
            input.value = m;
            runSearch();
          };
          suggestBox.appendChild(pill);
        });
        
        updateStats(prefix.length, matches.length);
        drawTriePath(prefix);

        if (matches.includes(prefix)) {
          awardStar("word-finder");
        }
      } else {
        suggestBox.innerHTML = prefix ? `<div style="font-weight:600; color:var(--pastel-red);">No dictionary words found!</div>` : ``;
        drawTriePath("");
        updateStats(0, 0);
      }
    };

    document.getElementById("trie-search-input").oninput = runSearch;
    runSearch();
  }
};

// 9. Queue Playground 🚍
GAME_MODULES["queue-playground"] = {
  init(container) {
    let queue = ["🐱", "🐶", "🦊", "🐰"];
    const candidates = ["🐱", "🐶", "🦊", "🐰", "🦁", "🐯", "🐨", "🐸", "🐹", "🐷"];

    const renderQueue = () => {
      container.innerHTML = "";
      
      const wrapper = document.createElement("div");
      wrapper.className = "queue-wrapper";

      const stage = document.createElement("div");
      stage.className = "queue-stage";

      const bus = document.createElement("div");
      bus.className = "bus-graphic";
      bus.textContent = "🚍";
      stage.appendChild(bus);

      const line = document.createElement("div");
      line.className = "queue-line";

      queue.forEach((emoji, idx) => {
        const member = document.createElement("div");
        member.className = "queue-member";
        if (idx === 0) member.classList.add("front");
        member.textContent = emoji;
        line.appendChild(member);
      });

      stage.appendChild(line);
      wrapper.appendChild(stage);

      // Controls
      const controls = document.createElement("div");
      controls.className = "arena-controls";
      controls.innerHTML = `
        <button class="btn btn-primary btn-sm" id="btn-enqueue">Enqueue (Line Up) ➕</button>
        <button class="btn btn-red btn-sm" id="btn-dequeue" ${queue.length === 0 ? "disabled" : ""}>Dequeue (Board Bus) 🚍</button>
        <button class="btn btn-purple btn-sm" id="btn-queue-peek" ${queue.length === 0 ? "disabled" : ""}>Peek Front 👑</button>
      `;
      wrapper.appendChild(controls);
      container.appendChild(wrapper);

      document.getElementById("btn-enqueue").onclick = () => {
        if (queue.length >= 8) {
          showNotification("⚠️ Bus stop line is full! Dequeue someone first.");
          return;
        }
        const randomEmoji = candidates[Math.floor(Math.random() * candidates.length)];
        queue.push(randomEmoji);
        renderQueue();
        updateStats(queue.length, 0);
        awardStar("queue-playground");
      };

      document.getElementById("btn-dequeue").onclick = () => {
        if (queue.length === 0) return;
        const removed = queue.shift();
        renderQueue();
        updateStats(queue.length, 0);
        showNotification(`👋 Animal ${removed} hopped onto the Bus! Shift forward!`);
      };

      document.getElementById("btn-queue-peek").onclick = () => {
        if (queue.length === 0) return;
        showNotification(`👑 Front of the queue element is ${queue[0]}!`);
      };
    };

    renderQueue();
  }
};

// 10. Stack Builder 📦
GAME_MODULES["stack-builder"] = {
  init(container) {
    let stack = ["📦", "🎁", "✉️"];
    const blocks = ["📦", "🎁", "✉️", "🧱", "💎", "🔋"];

    const renderStack = (peekedIdx = -1) => {
      container.innerHTML = "";
      
      const wrapper = document.createElement("div");
      wrapper.className = "stack-wrapper";

      const stage = document.createElement("div");
      stage.className = "stack-stage";

      const crane = document.createElement("div");
      crane.className = "crane-box";
      crane.textContent = "🏗️";
      stage.appendChild(crane);

      const pile = document.createElement("div");
      pile.className = "stack-pile";

      stack.forEach((emoji, idx) => {
        const cargo = document.createElement("div");
        cargo.className = "stack-cargo";
        if (idx === peekedIdx) cargo.classList.add("peeked");
        cargo.textContent = `${emoji} Box #${idx + 1}`;
        pile.appendChild(cargo);
      });

      stage.appendChild(pile);
      wrapper.appendChild(stage);

      // Controls
      const controls = document.createElement("div");
      controls.className = "arena-controls";
      controls.innerHTML = `
        <button class="btn btn-primary btn-sm" id="btn-stack-push">Push (Add Cargo) ➕</button>
        <button class="btn btn-red btn-sm" id="btn-stack-pop" ${stack.length === 0 ? "disabled" : ""}>Pop (Remove Top) 📤</button>
        <button class="btn btn-purple btn-sm" id="btn-stack-peek" ${stack.length === 0 ? "disabled" : ""}>Peek Top 👀</button>
      `;
      wrapper.appendChild(controls);
      container.appendChild(wrapper);

      document.getElementById("btn-stack-push").onclick = () => {
        if (stack.length >= 6) {
          showNotification("⚠️ Cargo stack is reaching the crane limits! Pop a cargo box first.");
          return;
        }
        const box = blocks[Math.floor(Math.random() * blocks.length)];
        stack.push(box);
        renderStack();
        updateStats(stack.length, 0);
        awardStar("stack-builder");
      };

      document.getElementById("btn-stack-pop").onclick = () => {
        if (stack.length === 0) return;
        const popped = stack.pop();
        renderStack();
        updateStats(stack.length, 0);
        showNotification(`🏗️ Unloaded top cargo: ${popped}!`);
      };

      document.getElementById("btn-stack-peek").onclick = () => {
        if (stack.length === 0) return;
        renderStack(stack.length - 1);
        showNotification(`👀 Top element peeked: ${stack[stack.length - 1]}!`);
      };
    };

    renderStack();
  }
};

// 11. Min Heap Playground 🌳
GAME_MODULES["min-heap"] = {
  init(container) {
    let heap = [10, 24, 30, 52, 44, 60, 75]; // Initial complete binary heap

    const drawHeapTree = (highlightIdx1 = -1, highlightIdx2 = -1) => {
      container.innerHTML = "";
      
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "heap-svg-container");
      svg.style.width = "100%";
      svg.style.height = "250px";

      // Perfect binary tree node mapping coordinates
      const coords = [
        { x: 160, y: 35 },  // Root (0)
        { x: 80, y: 95 },   // Left (1)
        { x: 240, y: 95 },  // Right (2)
        { x: 40, y: 170 },  // Left-Left (3)
        { x: 120, y: 170 }, // Left-Right (4)
        { x: 200, y: 170 }, // Right-Left (5)
        { x: 280, y: 170 }  // Right-Right (6)
      ];

      // Draw Connection Lines
      coords.forEach((coord, idx) => {
        if (idx >= heap.length) return;
        
        const leftChild = 2 * idx + 1;
        const rightChild = 2 * idx + 2;

        if (leftChild < heap.length) {
          const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
          line.setAttribute("x1", coord.x);
          line.setAttribute("y1", coord.y);
          line.setAttribute("x2", coords[leftChild].x);
          line.setAttribute("y2", coords[leftChild].y);
          line.setAttribute("stroke", "var(--border)");
          line.setAttribute("stroke-width", "3");
          svg.appendChild(line);
        }

        if (rightChild < heap.length) {
          const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
          line.setAttribute("x1", coord.x);
          line.setAttribute("y1", coord.y);
          line.setAttribute("x2", coords[rightChild].x);
          line.setAttribute("y2", coords[rightChild].y);
          line.setAttribute("stroke", "var(--border)");
          line.setAttribute("stroke-width", "3");
          svg.appendChild(line);
        }
      });

      // Draw Nodes
      coords.forEach((coord, idx) => {
        if (idx >= heap.length) return;

        const g = document.createElementNS("http://www.w3.org/2000/svg", "g");

        const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        circle.setAttribute("cx", coord.x);
        circle.setAttribute("cy", coord.y);
        circle.setAttribute("r", "20");
        
        let color = "var(--pastel-blue)";
        if (idx === highlightIdx1 || idx === highlightIdx2) {
          color = "var(--pastel-yellow)";
        }
        circle.setAttribute("fill", color);
        circle.setAttribute("stroke", "var(--border)");
        circle.setAttribute("stroke-width", "3");
        g.appendChild(circle);

        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("x", coord.x);
        text.setAttribute("y", coord.y);
        text.setAttribute("dominant-baseline", "middle");
        text.setAttribute("text-anchor", "middle");
        text.setAttribute("font-weight", "700");
        text.setAttribute("font-size", "14px");
        text.textContent = heap[idx];
        g.appendChild(text);

        svg.appendChild(g);
      });

      container.appendChild(svg);

      // Append Controls
      const controls = document.createElement("div");
      controls.className = "arena-controls";
      controls.innerHTML = `
        <span style="font-weight:600;">Value:</span>
        <input type="number" id="heap-insert-val" value="${Math.floor(Math.random() * 80) + 5}" class="trie-input" style="width: 70px;" />
        <button class="btn btn-primary btn-sm" id="btn-heap-insert">Insert Number 🌳</button>
        <button class="btn btn-red btn-sm" id="btn-heap-pop" ${heap.length === 0 ? "disabled" : ""}>Extract Min 👑</button>
      `;
      container.appendChild(controls);

      document.getElementById("btn-heap-insert").onclick = async () => {
        const val = parseInt(document.getElementById("heap-insert-val").value);
        if (isNaN(val)) return;

        if (heap.length >= 7) {
          showNotification("⚠️ Visual limit reached! Heap can show up to 7 nodes.");
          return;
        }

        if (STATE.isSimulating) return;
        STATE.isSimulating = true;

        // Bubble Up Algorithm
        heap.push(val);
        let idx = heap.length - 1;
        drawHeapTree(idx);
        updateStats(heap.length, 0);
        await sleep(STATE.simulationSpeed);

        while (idx > 0) {
          let parentIdx = Math.floor((idx - 1) / 2);
          if (heap[idx] < heap[parentIdx]) {
            // Swap
            let temp = heap[idx];
            heap[idx] = heap[parentIdx];
            heap[parentIdx] = temp;
            
            drawHeapTree(idx, parentIdx);
            await sleep(STATE.simulationSpeed);
            idx = parentIdx;
          } else {
            break;
          }
        }

        drawHeapTree();
        awardStar("min-heap");
        showNotification(`🌳 Successfully inserted ${val} and bubble-up completed!`);
        STATE.isSimulating = false;
        
        // Randomize next input value
        document.getElementById("heap-insert-val").value = Math.floor(Math.random() * 80) + 5;
      };

      document.getElementById("btn-heap-pop").onclick = async () => {
        if (heap.length === 0) return;
        if (STATE.isSimulating) return;
        STATE.isSimulating = true;

        const minVal = heap[0];
        
        if (heap.length === 1) {
          heap.pop();
          drawHeapTree();
          updateStats(0, 0);
          STATE.isSimulating = false;
          showNotification(`👑 Extracted root element: ${minVal}! Heap is now empty.`);
          return;
        }

        // Replace root with last element
        const lastVal = heap.pop();
        heap[0] = lastVal;
        let idx = 0;
        
        drawHeapTree(idx);
        await sleep(STATE.simulationSpeed);

        // Sift Down Algorithm
        while (2 * idx + 1 < heap.length) {
          let left = 2 * idx + 1;
          let right = 2 * idx + 2;
          let smallest = left;

          if (right < heap.length && heap[right] < heap[left]) {
            smallest = right;
          }

          if (heap[idx] > heap[smallest]) {
            // Swap
            let temp = heap[idx];
            heap[idx] = heap[smallest];
            heap[smallest] = temp;

            drawHeapTree(idx, smallest);
            await sleep(STATE.simulationSpeed);
            idx = smallest;
          } else {
            break;
          }
        }

        drawHeapTree();
        updateStats(heap.length, 0);
        showNotification(`👑 Extracted minimum element: ${minVal}! Sorted Heap Property maintained.`);
        STATE.isSimulating = false;
      };
    };

    drawHeapTree();
  }
};

// 12. Sudoku Solver (Backtracking) 🎯
GAME_MODULES["sudoku-solver"] = {
  init(container) {
    const size = 4;
    // Simple solvable 4x4 Sudoku puzzle
    const puzzle = [
      [1, 0, 3, 0],
      [0, 0, 2, 1],
      [0, 1, 0, 2],
      [2, 4, 0, 0]
    ];
    let grid = puzzle.map(r => [...r]);

    const renderSudoku = (checkR = -1, checkC = -1, status = "") => {
      container.innerHTML = "";
      
      const wrap = document.createElement("div");
      wrap.style.display = "flex";
      wrap.style.flexDirection = "column";
      wrap.style.alignItems = "center";
      wrap.style.gap = "15px";

      const board = document.createElement("div");
      board.className = "sudoku-grid";

      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          const cell = document.createElement("div");
          cell.className = "sudoku-cell";
          if (puzzle[r][c] !== 0) {
            cell.classList.add("fixed");
          }
          cell.textContent = grid[r][c] !== 0 ? grid[r][c] : "";

          if (r === checkR && c === checkC) {
            cell.classList.add(status === "fail" ? "fail" : status === "success" ? "success" : "checking");
          }

          board.appendChild(cell);
        }
      }

      wrap.appendChild(board);

      const controls = document.createElement("div");
      controls.className = "arena-controls";
      controls.innerHTML = `
        <button class="btn btn-primary" id="btn-sudoku-reset">Reset Puzzle 🔄</button>
        <button class="btn btn-green" id="btn-sudoku-solve">Solve Backtrack 🎯</button>
      `;
      wrap.appendChild(controls);
      container.appendChild(wrap);

      document.getElementById("btn-sudoku-reset").onclick = () => {
        stopSimulation();
        grid = puzzle.map(r => [...r]);
        renderSudoku();
        updateStats(0, 0);
      };

      document.getElementById("btn-sudoku-solve").onclick = async () => {
        if (STATE.isSimulating) return;
        STATE.isSimulating = true;
        grid = puzzle.map(r => [...r]);

        let steps = 0;
        let backtracks = 0;

        const isSafe = (r, c, val) => {
          // Check row & col
          for (let i = 0; i < size; i++) {
            if (grid[r][i] === val || grid[i][c] === val) return false;
          }
          // Check 2x2 box
          const boxRow = Math.floor(r / 2) * 2;
          const boxCol = Math.floor(c / 2) * 2;
          for (let i = 0; i < 2; i++) {
            for (let j = 0; j < 2; j++) {
              if (grid[boxRow + i][boxCol + j] === val) return false;
            }
          }
          return true;
        };

        const solve = async () => {
          let emptyR = -1;
          let emptyC = -1;
          for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
              if (grid[r][c] === 0) {
                emptyR = r;
                emptyC = c;
                break;
              }
            }
            if (emptyR !== -1) break;
          }

          if (emptyR === -1) return true; // Solved!

          for (let val = 1; val <= 4; val++) {
            if (!STATE.isSimulating) return false;
            steps++;
            grid[emptyR][emptyC] = val;
            
            if (isSafe(emptyR, emptyC, val)) {
              renderSudoku(emptyR, emptyC, "success");
              updateStats(steps, backtracks);
              await sleep(STATE.simulationSpeed);

              if (await solve()) return true;
            } else {
              renderSudoku(emptyR, emptyC, "fail");
              updateStats(steps, backtracks);
              await sleep(STATE.simulationSpeed);
            }

            // Undo (Backtrack)
            grid[emptyR][emptyC] = 0;
            backtracks++;
          }
          return false;
        };

        if (await solve()) {
          renderSudoku();
          awardStar("sudoku-solver");
          showNotification(`🎉 Solved in ${steps} steps with ${backtracks} backtracks!`);
        } else {
          showNotification("😢 Failed to find a valid solution!");
        }

        STATE.isSimulating = false;
      };
    };

    renderSudoku();
  }
};

// 13. N-Queens Puzzle 👑
GAME_MODULES["nqueens-puzzle"] = {
  init(container) {
    let boardSize = 4;
    let queens = []; // array of [r, c] locations

    const renderBoard = (conflicts = []) => {
      container.innerHTML = "";
      
      const wrap = document.createElement("div");
      wrap.style.display = "flex";
      wrap.style.flexDirection = "column";
      wrap.style.alignItems = "center";
      wrap.style.gap = "15px";

      const board = document.createElement("div");
      board.className = "nqueens-board";

      for (let r = 0; r < boardSize; r++) {
        for (let c = 0; c < boardSize; c++) {
          const cell = document.createElement("div");
          cell.className = "nqueens-cell";
          if ((r + c) % 2 === 1) cell.classList.add("dark");

          const queenIdx = queens.findIndex(q => q[0] === r && q[1] === c);
          if (queenIdx !== -1) {
            cell.classList.add("queen");
            cell.textContent = "👑";
          }

          if (conflicts.some(conflict => conflict[0] === r && conflict[1] === c)) {
            cell.classList.add("conflict");
          }

          // Click to place/remove manually
          cell.onclick = () => {
            if (STATE.isSimulating) return;

            if (queenIdx !== -1) {
              queens.splice(queenIdx, 1);
            } else {
              if (queens.length >= boardSize) {
                showNotification(`⚠️ Maximum ${boardSize} queens allowed!`);
                return;
              }
              queens.push([r, c]);
            }
            
            // Check conflicts
            const badPositions = getConflicts();
            renderBoard(badPositions);
            updateStats(queens.length, badPositions.length);

            if (queens.length === boardSize && badPositions.length === 0) {
              awardStar("nqueens-puzzle");
              showNotification("🎉 Beautiful! You placed 4 queens with absolutely zero conflicts!");
            }
          };

          board.appendChild(cell);
        }
      }

      wrap.appendChild(board);

      const controls = document.createElement("div");
      controls.className = "arena-controls";
      controls.innerHTML = `
        <button class="btn btn-primary btn-sm" id="btn-queens-reset">Clear Board 🧹</button>
        <button class="btn btn-green btn-sm" id="btn-queens-solve">Auto Solver 🤖</button>
      `;
      wrap.appendChild(controls);
      container.appendChild(wrap);

      document.getElementById("btn-queens-reset").onclick = () => {
        stopSimulation();
        queens = [];
        renderBoard();
        updateStats(0, 0);
      };

      document.getElementById("btn-queens-solve").onclick = async () => {
        if (STATE.isSimulating) return;
        STATE.isSimulating = true;
        queens = [];

        let steps = 0;
        let recursiveBacktracks = 0;

        const canPlace = (row, col) => {
          for (let q of queens) {
            let [qr, qc] = q;
            // row/col conflict or diagonal conflict
            if (qr === row || qc === col || Math.abs(qr - row) === Math.abs(qc - col)) {
              return false;
            }
          }
          return true;
        };

        const solveQueens = async (col) => {
          if (col >= boardSize) return true;

          for (let r = 0; r < boardSize; r++) {
            if (!STATE.isSimulating) return false;
            steps++;

            if (canPlace(r, col)) {
              queens.push([r, col]);
              renderBoard();
              updateStats(steps, recursiveBacktracks);
              await sleep(STATE.simulationSpeed);

              if (await solveQueens(col + 1)) return true;

              // Backtrack
              queens.pop();
              recursiveBacktracks++;
              renderBoard();
              updateStats(steps, recursiveBacktracks);
              await sleep(STATE.simulationSpeed);
            } else {
              // Show temporary placement conflict
              queens.push([r, col]);
              renderBoard(getConflicts());
              updateStats(steps, recursiveBacktracks);
              await sleep(STATE.simulationSpeed / 2);
              queens.pop();
            }
          }
          return false;
        };

        if (await solveQueens(0)) {
          renderBoard();
          awardStar("nqueens-puzzle");
          showNotification(`👑 Backtracking Solver placed all 4 Queens safely!`);
        }

        STATE.isSimulating = false;
      };
    };

    const getConflicts = () => {
      const conflictSet = new Set();
      for (let i = 0; i < queens.length; i++) {
        for (let j = i + 1; j < queens.length; j++) {
          let [r1, c1] = queens[i];
          let [r2, c2] = queens[j];
          if (r1 === r2 || c1 === c2 || Math.abs(r1 - r2) === Math.abs(c1 - c2)) {
            conflictSet.add(`${r1},${c1}`);
            conflictSet.add(`${r2},${c2}`);
          }
        }
      }
      return Array.from(conflictSet).map(s => s.split(",").map(Number));
    };

    renderBoard();
  }
};

// 14. Pattern Builder 🎨
GAME_MODULES["pattern-builder"] = {
  init(container) {
    let depth = 3;
    let patternType = "tree"; // "tree" or "sierpinski" or "circles"

    container.innerHTML = "";
    
    const wrap = document.createElement("div");
    wrap.style.display = "flex";
    wrap.style.flexDirection = "column";
    wrap.style.alignItems = "center";
    wrap.style.gap = "15px";
    wrap.style.width = "100%";

    const canvas = document.createElement("canvas");
    canvas.className = "pattern-canvas";
    canvas.width = 320;
    canvas.height = 250;
    wrap.appendChild(canvas);

    const ctx = canvas.getContext("2d");

    const renderPattern = async () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let shapesDrawn = 0;

      const drawBranch = async (x, y, len, angle, d) => {
        if (d === 0 || !STATE.isSimulating) return;

        shapesDrawn++;
        updateStats(d, shapesDrawn);

        const xEnd = x + len * Math.cos(angle * Math.PI / 180);
        const yEnd = y - len * Math.sin(angle * Math.PI / 180);

        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(xEnd, yEnd);
        ctx.strokeStyle = `hsl(${(d * 40) % 360}, 70%, 50%)`;
        ctx.lineWidth = d * 1.5;
        ctx.lineCap = "round";
        ctx.stroke();

        await sleep(STATE.simulationSpeed / 4);

        // recurse
        await drawBranch(xEnd, yEnd, len * 0.75, angle - 25, d - 1);
        await drawBranch(xEnd, yEnd, len * 0.75, angle + 25, d - 1);
      };

      const drawTriangle = async (x1, y1, x2, y2, x3, y3, d) => {
        if (d === 0 || !STATE.isSimulating) return;

        shapesDrawn++;
        updateStats(d, shapesDrawn);

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x3, y3);
        ctx.closePath();
        ctx.strokeStyle = `hsl(${(d * 60) % 360}, 80%, 50%)`;
        ctx.lineWidth = 2;
        ctx.stroke();

        await sleep(STATE.simulationSpeed / 4);

        // Midpoints
        const mx1 = (x1 + x2) / 2;
        const my1 = (y1 + y2) / 2;
        const mx2 = (x2 + x3) / 2;
        const my2 = (y2 + y3) / 2;
        const mx3 = (x3 + x1) / 2;
        const my3 = (y3 + y1) / 2;

        await drawTriangle(x1, y1, mx1, my1, mx3, my3, d - 1);
        await drawTriangle(mx1, my1, x2, y2, mx2, my2, d - 1);
        await drawTriangle(mx3, my3, mx2, y2, x3, y3, d - 1);
      };

      const drawNestedCircles = async (x, y, r, d) => {
        if (d === 0 || !STATE.isSimulating) return;

        shapesDrawn++;
        updateStats(d, shapesDrawn);

        ctx.beginPath();
        ctx.arc(x, y, r, 0, 2 * Math.PI);
        ctx.strokeStyle = `hsl(${(d * 50) % 360}, 85%, 50%)`;
        ctx.lineWidth = 2;
        ctx.stroke();

        await sleep(STATE.simulationSpeed / 3);

        // draw smaller nested circles symmetrically
        await drawNestedCircles(x - r / 2, y, r / 2, d - 1);
        await drawNestedCircles(x + r / 2, y, r / 2, d - 1);
      };

      STATE.isSimulating = true;
      if (patternType === "tree") {
        await drawBranch(160, 240, 60, 90, depth);
      } else if (patternType === "sierpinski") {
        await drawTriangle(160, 20, 40, 230, 280, 230, depth);
      } else {
        await drawNestedCircles(160, 125, 100, depth);
      }

      awardStar("pattern-builder");
      STATE.isSimulating = false;
    };

    // Controls
    const controls = document.createElement("div");
    controls.className = "arena-controls";
    controls.innerHTML = `
      <select id="pattern-type-select" class="filter-btn" style="padding:4px 8px;">
        <option value="tree">Fractal Tree 🌳</option>
        <option value="sierpinski">Sierpinski Gasket 🔺</option>
        <option value="circles">Nested Circles 🔵</option>
      </select>
      <span style="font-weight:600;">Depth:</span>
      <select id="pattern-depth" class="filter-btn" style="padding:4px 8px;">
        <option value="1">Depth 1</option>
        <option value="2">Depth 2</option>
        <option value="3" selected>Depth 3</option>
        <option value="4">Depth 4</option>
        <option value="5">Depth 5</option>
      </select>
      <button class="btn btn-green btn-sm" id="btn-draw-pattern">Animate Recursion 🖌️</button>
    `;
    wrap.appendChild(controls);
    container.appendChild(wrap);

    // Initial message
    ctx.font = "14px Fredoka";
    ctx.fillStyle = "var(--text-muted)";
    ctx.textAlign = "center";
    ctx.fillText("Select fractal pattern and click draw!", 160, 125);

    document.getElementById("btn-draw-pattern").onclick = () => {
      stopSimulation();
      depth = parseInt(document.getElementById("pattern-depth").value);
      patternType = document.getElementById("pattern-type-select").value;
      renderPattern();
    };
  }
};

// 15. Number Guess Game 🎲
GAME_MODULES["number-guess"] = {
  init(container) {
    let low = 1;
    let high = 100;
    let guess = 50;
    let guessesCount = 0;

    const renderGuesses = () => {
      container.innerHTML = "";
      
      const wrap = document.createElement("div");
      wrap.style.display = "flex";
      wrap.style.flexDirection = "column";
      wrap.style.alignItems = "center";
      wrap.style.gap = "20px";
      wrap.style.width = "100%";

      const instructions = document.createElement("div");
      instructions.style.textAlign = "center";
      instructions.style.fontWeight = "600";
      instructions.innerHTML = `<p>Think of a secret number between 1 and 100!</p><p>The Computer will guess it using <strong>Binary Search Range elimination</strong>!</p>`;
      wrap.appendChild(instructions);

      // Guess Bubble display
      const bubble = document.createElement("div");
      bubble.className = "guess-bubble";
      bubble.innerHTML = `🤖 Computer Guesses:<br/><span style="font-size:3rem; color:var(--pastel-purple);">${guess}</span>`;
      wrap.appendChild(bubble);

      // Range bar
      const bar = document.createElement("div");
      bar.className = "guess-range-bar";

      const activeRange = document.createElement("div");
      activeRange.className = "guess-range-active";
      activeRange.style.left = `${low}%`;
      activeRange.style.width = `${high - low}%`;
      bar.appendChild(activeRange);

      const midLine = document.createElement("div");
      midLine.className = "guess-range-mid";
      midLine.style.left = `${guess}%`;
      bar.appendChild(midLine);

      wrap.appendChild(bar);

      const stats = document.createElement("div");
      stats.style.fontWeight = "600";
      stats.textContent = `Search Range: [${low} to ${high}] | Range Size: ${high - low + 1}`;
      wrap.appendChild(stats);

      // Feedbacks
      const feedback = document.createElement("div");
      feedback.className = "arena-controls";
      feedback.innerHTML = `
        <button class="btn btn-primary" id="btn-guess-low" ${low === high ? "disabled" : ""}>Too Low 📈</button>
        <button class="btn btn-red" id="btn-guess-high" ${low === high ? "disabled" : ""}>Too High 📉</button>
        <button class="btn btn-green" id="btn-guess-correct">Correct! 🎉</button>
      `;
      wrap.appendChild(feedback);
      container.appendChild(wrap);

      document.getElementById("btn-guess-low").onclick = () => {
        guessesCount++;
        low = guess + 1;
        guess = Math.floor((low + high) / 2);
        renderGuesses();
        updateStats(guessesCount, high - low + 1);
      };

      document.getElementById("btn-guess-high").onclick = () => {
        guessesCount++;
        high = guess - 1;
        guess = Math.floor((low + high) / 2);
        renderGuesses();
        updateStats(guessesCount, high - low + 1);
      };

      document.getElementById("btn-guess-correct").onclick = () => {
        guessesCount++;
        awardStar("number-guess");
        showNotification(`🎉 Fantastic! Computer discovered the number ${guess} in ${guessesCount} search steps!`);
        
        // Reset
        low = 1;
        high = 100;
        guess = 50;
        guessesCount = 0;
        renderGuesses();
        updateStats(0, 0);
      };
    };

    renderGuesses();
  }
};


// --- HELPERS: EXPLANATIONS (Kids & Teachers Viva) ---
function getExplanationHTML(gameId) {
  switch (gameId) {
    case "bubble-sort":
      return `
        <p><strong>🫧 Bubble Sort Explained:</strong></p>
        <p>Imagine bubbles in water! Heavy things sink down, and light bubbly things rise to the top! Bubble Sort compares two adjacent numbers next to each other. If the left one is bigger, they swap positions!</p>
        <p>This repeats until the array is sorted. It is easy to build but slow (O(n²)) because we have to scan many times!</p>
      `;
    case "selection-sort":
      return `
        <p><strong>👑 Selection Sort Explained:</strong></p>
        <p>Imagine finding the smallest toy in a pile. You scan all toys, choose the absolute smallest, and place it at the first spot. Then you do it again for the remaining pile!</p>
        <p>Selection sort scans the unsorted array, picks the minimum, and swaps it to its correct index. Total swaps is smaller than bubble sort, but time is still O(n²) because scanning takes work!</p>
      `;
    case "binary-search":
      return `
        <p><strong>🔍 Binary Search Explained:</strong></p>
        <p>Imagine guessing a page in a dictionary! You don't read page 1, then page 2. You open right to the middle! If your target is larger, you throw away the entire left half! Wow!</p>
        <p>This is Binary Search. It requires the items to be <strong>sorted</strong> first. By cutting the search area in half each time, it is super fast (O(log n))!</p>
      `;
    case "linear-search":
      return `
        <p><strong>🧭 Linear Search Explained:</strong></p>
        <p>Linear search is like checking every single drawer in your room one-by-one until you find your keys. You start at the beginning and walk linearly to the end.</p>
        <p>It works on any list (sorted or unsorted), but it can take up to O(n) steps if your item is at the very last drawer!</p>
      `;
    case "maze-bfs":
      return `
        <p><strong>🧩 BFS Maze Escape Explained:</strong></p>
        <p>BFS (Breadth-First Search) is like water spilling on a floor. It spreads outwards in a circular ripple wave, visiting all nearby neighbors before going further!</p>
        <p>In a maze grid, BFS checks all squares 1 step away, then 2 steps away, etc. It is guaranteed to find the absolute <strong>shortest path</strong> to the cheese! It uses a <strong>Queue</strong> structure.</p>
      `;
    case "tower-hanoi":
      return `
        <p><strong>🗼 Tower of Hanoi Explained:</strong></p>
        <p>This is a legendary puzzle! You must move all disks from Peg A to Peg C using Peg B as backup. But you can only move 1 disk at a time, and a larger disk can NEVER sit on a smaller disk!</p>
        <p>This teaches <strong>recursion</strong>: to move 3 disks, you recursively move 2 disks to Peg B, move the big disk to C, then move the 2 disks from B to C!</p>
      `;
    case "memory-match":
      return `
        <p><strong>🃏 Memory Match Explained:</strong></p>
        <p>Cards are laid out in a grid. This is a visual representation of <strong>Arrays</strong>! To find pairs, our brains track locations of cards we saw, which is similar to a <strong>Hash Map</strong> or index lookup!</p>
      `;
    case "word-finder":
      return `
        <p><strong>📚 Trie (Prefix Tree) Explained:</strong></p>
        <p>How does Google autocomplete what you type so fast? They use a <strong>Trie</strong>! A Trie is a tree where each node is a letter. Words sharing prefixes (like CAT and CAR) share the exact same starting path!</p>
        <p>This allows lookup of prefix autocomplete suggestions instantly in O(L) time where L is word length!</p>
      `;
    case "queue-playground":
      return `
        <p><strong>🚍 Queue (FIFO) Explained:</strong></p>
        <p>A Queue is like standing in line for a bus or ice-cream! First-In-First-Out (FIFO). The first child to join the queue line is the first one who gets to hop on the bus!</p>
        <p>Operations are: <code>Enqueue</code> (adding to back) and <code>Dequeue</code> (removing from front).</p>
      `;
    case "stack-builder":
      return `
        <p><strong>📦 Stack (LIFO) Explained:</strong></p>
        <p>A Stack is like a stack of pancakes or cargo boxes! Last-In-First-Out (LIFO). The last box you push on top of the stack is the very first one you must pop off!</p>
        <p>Operations are: <code>Push</code> (add on top), <code>Pop</code> (take off top), and <code>Peek</code> (check what is on top).</p>
      `;
    case "min-heap":
      return `
        <p><strong>🌳 Min Heap Explained:</strong></p>
        <p>A Heap is a special binary tree. In a Min-Heap, the parent node is always smaller than its children! Therefore, the absolute smallest number is always at the root (top) of the tree!</p>
        <p>When you insert a number, it bubbles up to maintain this property. Extracting the minimum replaces the root and sifts down!</p>
      `;
    case "sudoku-solver":
      return `
        <p><strong>🎯 Sudoku Backtracking Explained:</strong></p>
        <p>How does a computer solve Sudoku puzzles? It guesses a number! If the number doesn't cause conflicts, it goes to the next cell. If it gets stuck later, it <strong>backtracks</strong> (erases the guess and tries something else)!</p>
        <p>This is recursive trial-and-error backtracking, a very common algorithmic concept!</p>
      `;
    case "nqueens-puzzle":
      return `
        <p><strong>👑 N-Queens Explained:</strong></p>
        <p>Can you place 4 Chess Queens on a 4x4 board so they don't attack each other? Queens can move any distance horizontally, vertically, or diagonally.</p>
        <p>The backtracking algorithm places a queen in column 1, then tries column 2. If conflicts arise, it rewinds column 1 and tries another row!</p>
      `;
    case "pattern-builder":
      return `
        <p><strong>🎨 Recursion Explained:</strong></p>
        <p>Recursion is when a function calls itself to solve smaller sub-problems! It is like mirrors reflecting mirrors!</p>
        <p>Fractals (like trees branching or triangles nesting) are beautifully drawn recursively: draw a trunk, then call the function to draw two smaller branch trunks on top!</p>
      `;
    case "number-guess":
      return `
        <p><strong>🎲 Guess Strategy Explained:</strong></p>
        <p>If you think of a number, and the computer guesses 50 (the middle), and you say "Too High", the computer instantly throws away numbers 50 to 100! The search range shrinks by 50%!</p>
        <p>This is the magic of binary search! It guarantees to guess your number in at most 7 steps (since 2⁷ = 128)!</p>
      `;
    default:
      return `<p>Enjoy playing the game and understanding the core DSA structures!</p>`;
  }
}

// --- INITIALIZATION ---
function initApp() {
  try {
    loadProgress();
    setupNav();
    setupFilters();
    renderGamesGrid();
    setupSystemControls();
    showSection("home");
    updateDashboardStats();
  } catch (error) {
    console.error("Critical error during application initialization:", error);
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}
