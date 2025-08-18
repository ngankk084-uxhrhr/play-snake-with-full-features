
// --- DOM Elements ---
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreElement = document.getElementById("score");
const autopilotElement = document.getElementById("autopilot");
const godModeElement = document.getElementById("godMode");
const speedInput = document.getElementById("speedInput");
const setSpeedBtn = document.getElementById("setSpeedBtn");
const currentSpeedElement = document.getElementById("currentSpeed");
const autopilotBtn = document.getElementById("autopilotBtn");
const godModeBtn = document.getElementById("godModeBtn");
const restartBtn = document.getElementById("restartBtn");
const pauseBtn = document.getElementById("pauseBtn");
const easyBtn = document.getElementById("easyBtn");
const mediumBtn = document.getElementById("mediumBtn");
const hardBtn = document.getElementById("hardBtn");
const insaneBtn = document.getElementById("insaneBtn");


// --- Game Constants ---
const GRID_SIZE = 20;
const CANVAS_WIDTH = 400;
const CANVAS_HEIGHT = 400;
const CELL_SIZE = CANVAS_WIDTH / GRID_SIZE;

// --- State Management ---
const createInitialState = () => ({
    snake: [{ x: 10, y: 10 }],
    direction: { x: 1, y: 0 },
    nextDir: { x: 1, y: 0 },
    food: { x: 15, y: 15 },
    score: 0,
    gameSpeed: 60000 / 360,
    gameRunning: true,
    autopilot: false,
    godMode: false,
    isPaused: false,
    inputQueue: [],
});

let currentState = createInitialState();

// --- Pure Functions & Game Logic ---

const spawnFood = (snake) => {
    const newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
    };
    const isOnSnake = snake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
    return isOnSnake ? spawnFood(snake) : newFood;
};

const isCollision = (point, snake) => {
    return snake.slice(1).some(segment => segment.x === point.x && segment.y === point.y);
}

const updateGame = (state) => {
    if (!state.gameRunning) return state;

    // Deep copy for immutability
    const newState = JSON.parse(JSON.stringify(state));

    if (newState.inputQueue.length > 0) {
        newState.nextDir = newState.inputQueue.shift();
    }

    const newDirection = newState.autopilot ? getAutopilotDirection(newState) : newState.nextDir;

    // Prevent snake from reversing
    if (!(newDirection.x === -newState.direction.x && newDirection.y === -newState.direction.y)) {
        newState.direction = newDirection;
    }

    let head = {
        x: (newState.snake[0].x + newState.direction.x + GRID_SIZE) % GRID_SIZE,
        y: (newState.snake[0].y + newState.direction.y + GRID_SIZE) % GRID_SIZE
    };

    if (!newState.godMode && isCollision(head, newState.snake)) {
        newState.gameRunning = false;
        return newState;
    }

    newState.snake.unshift(head);

    if (head.x === newState.food.x && head.y === newState.food.y) {
        newState.score++;
        if (newState.score === 820) {
            newState.gameRunning = false;
            alert("🎉 Bạn đã đạt 820 điểm! Kết thúc game.");
        }
        newState.food = spawnFood(newState.snake);
    } else {
        newState.snake.pop();
    }

    return newState;
};

// --- A* Pathfinding (Functional Approach) ---
const getAutopilotDirection = (state) => {
    const start = state.snake[0];
    const target = state.food;

    // Recursive solver for the path
    const findPath = (openSet, closedSet) => {
        // Base case: No path found
        if (openSet.length === 0) {
            return null;
        }

        // Find the best next step
        const current = openSet.reduce((a, b) => a.f < b.f ? a : b);

        // Base case: Found the path
        if (current.x === target.x && current.y === target.y) {
            let path = [];
            let temp = current;
            while (temp.parent) {
                path.push({ x: temp.x, y: temp.y });
                temp = temp.parent;
            }
            return path.reverse();
        }

        // Move current from open to closed (immutably)
        const nextOpenSet = openSet.filter(node => node !== current);
        const nextClosedSet = [...closedSet, current];

        const neighbors = [
            { x: (current.x + 1 + GRID_SIZE) % GRID_SIZE, y: current.y },
            { x: (current.x - 1 + GRID_SIZE) % GRID_SIZE, y: current.y },
            { x: current.x, y: (current.y + 1 + GRID_SIZE) % GRID_SIZE },
            { x: current.x, y: (current.y - 1 + GRID_SIZE) % GRID_SIZE }
        ];

        // Process neighbors and update open set for the next recursion
        const finalOpenSet = neighbors.reduce((accOpenSet, neighbor) => {
            if (nextClosedSet.find(s => s.x === neighbor.x && s.y === neighbor.y) || isCollision(neighbor, state.snake)) {
                return accOpenSet; // Skip this neighbor
            }

            const g = current.g + 1;
            const h = Math.abs(neighbor.x - target.x) + Math.abs(neighbor.y - target.y);
            const f = g + h;

            const existingIndex = accOpenSet.findIndex(s => s.x === neighbor.x && s.y === neighbor.y);

            if (existingIndex === -1) {
                // Add new node
                return [...accOpenSet, { ...neighbor, g, h, f, parent: current }];
            } 
            
            const existing = accOpenSet[existingIndex];
            if (g < existing.g) {
                // Replace with better path
                const updatedAcc = [...accOpenSet];
                updatedAcc[existingIndex] = { ...neighbor, g, h, f, parent: current };
                return updatedAcc;
            }

            // No change, return accumulator
            return accOpenSet;
        }, nextOpenSet);

        return findPath(finalOpenSet, nextClosedSet);
    };

    // --- Initial Call to the recursive solver ---
    const initialOpenSet = [{ x: start.x, y: start.y, g: 0, h: 0, f: 0, parent: null }];
    const finalPath = findPath(initialOpenSet, []);

    if (finalPath && finalPath.length > 0) {
        return { x: finalPath[0].x - start.x, y: finalPath[0].y - start.y };
    }

    return state.direction; // Fallback
};


// --- Rendering (Side Effects) ---
const draw = (state) => {
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    if (!state.gameRunning) {
        ctx.fillStyle = "white";
        ctx.font = "30px Arial";
        ctx.textAlign = "center";
        ctx.fillText("GAME OVER", CANVAS_WIDTH / 2, 180);
        ctx.font = "16px Arial";
        ctx.fillText("Nhấn SPACE để chơi lại", CANVAS_WIDTH / 2, 220);
        ctx.fillText("Điểm: " + state.score, CANVAS_WIDTH / 2, 250);
        return;
    }

    state.snake.forEach((segment, i) => {
        ctx.fillStyle = i === 0 ? "yellow" : "lime";
        ctx.fillRect(segment.x * CELL_SIZE, segment.y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
    });
    ctx.fillStyle = "red";
    ctx.fillRect(state.food.x * CELL_SIZE, state.food.y * CELL_SIZE, CELL_SIZE, CELL_SIZE);

    if (state.isPaused) {
        ctx.fillStyle = "white";
        ctx.font = "30px Arial";
        ctx.textAlign = "center";
        ctx.fillText("PAUSED", CANVAS_WIDTH / 2, 180);
    }

    // Update UI
    scoreElement.textContent = state.score;
    autopilotElement.textContent = state.autopilot ? "BẬT" : "TẮT";
    autopilotElement.style.color = state.autopilot ? "lime" : "white";
    godModeElement.textContent = state.godMode ? "BẬT" : "TẮT";
    godModeElement.style.color = state.godMode ? "lime" : "white";
};

const restartGame = () => {
    const { gameSpeed, autopilot, godMode } = currentState;
    currentState = createInitialState();
    currentState.gameSpeed = gameSpeed;
    currentState.autopilot = autopilot;
    currentState.godMode = godMode;
    currentState.food = spawnFood(currentState.snake);
    canvas.focus();
}

// --- Event Handlers (Side Effects) ---
const handleKeyDown = (e) => {
    e.preventDefault();
    if (e.key === " " && !currentState.gameRunning) {
        restartGame();
        return;
    }
    if (!currentState.gameRunning) return;

    const keyMap = {
        "ArrowUp": { x: 0, y: -1 },
        "ArrowDown": { x: 0, y: 1 },
        "ArrowLeft": { x: -1, y: 0 },
        "ArrowRight": { x: 1, y: 0 },
    };

    if (keyMap[e.key]) {
        const newDir = keyMap[e.key];
        const lastDir = currentState.inputQueue.length > 0 ? currentState.inputQueue[currentState.inputQueue.length - 1] : currentState.direction;
        
        if (newDir.y !== -lastDir.y || newDir.x !== -lastDir.x) {
            currentState.inputQueue.push(newDir);
        }
    }

    if (e.key === "a" || e.key === "A") {
        currentState.autopilot = !currentState.autopilot;
    }
};

const setSpeed = () => {
    const movesPerMinute = parseInt(speedInput.value);
    if (movesPerMinute >= 1 && movesPerMinute <= 3600) {
        currentState.gameSpeed = 60000 / movesPerMinute;
        currentSpeedElement.textContent = `Hiện tại: ${movesPerMinute} moves/phút`;
    } else {
        alert("Tốc độ phải từ 1 đến 3600 moves/phút!");
    }
    canvas.focus();
}

const setSpeedPreset = (mpm) => {
    speedInput.value = mpm;
    setSpeed();
}

// --- Main Game Loop ---
let gameLoopTimeout;
const loop = () => {
    if (currentState.isPaused) {
        draw(currentState);
        return;
    }
    draw(currentState);
    currentState = updateGame(currentState);

    const timeout = currentState.gameSpeed;
    if (timeout === 0) {
        requestAnimationFrame(loop);
    } else {
        gameLoopTimeout = setTimeout(loop, timeout);
    }
};

// --- Initialization ---
canvas.addEventListener("keydown", handleKeyDown);
setSpeedBtn.addEventListener("click", setSpeed);
speedInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") setSpeedBtn.click();
});

autopilotBtn.addEventListener("click", () => {
    currentState.autopilot = !currentState.autopilot;
    canvas.focus();
});

godModeBtn.addEventListener("click", () => {
    currentState.godMode = !currentState.godMode;
    canvas.focus();
});

restartBtn.addEventListener("click", restartGame);

pauseBtn.addEventListener("click", () => {
    currentState.isPaused = !currentState.isPaused;
    if (!currentState.isPaused) {
        loop();
    }
    canvas.focus();
});

easyBtn.addEventListener("click", () => setSpeedPreset(60));
mediumBtn.addEventListener("click", () => setSpeedPreset(360));
hardBtn.addEventListener("click", () => setSpeedPreset(720));
insaneBtn.addEventListener("click", () => setSpeedPreset(3600));


window.onload = () => canvas.focus();

// Initial setup
currentState.food = spawnFood(currentState.snake);
currentSpeedElement.textContent = `Hiện tại: ${60000 / currentState.gameSpeed} moves/phút`;
loop();
