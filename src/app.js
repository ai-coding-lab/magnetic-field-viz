// Magnetic Field Visualization
// Using magnetic dipole model for field calculation

const canvas = document.getElementById('magneticField');
const ctx = canvas.getContext('2d');

// State
const state = {
    magnets: [],
    particles: [],
    showFieldLines: true,
    showColorMap: false,
    showParticles: false,
    deleteMode: false,
    draggingMagnet: null,
    dragOffset: { x: 0, y: 0 }
};

// Constants
const MAGNET_LENGTH = 60;
const MAGNET_WIDTH = 20;
const POLE_STRENGTH = 5000;
const FIELD_LINE_STEP = 3;
const FIELD_LINE_MAX_STEPS = 500;
const PARTICLE_COUNT = 800;

// Initialize canvas size
function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = rect.height * window.devicePixelRatio;
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    if (state.showParticles) {
        initParticles();
    }
}

// Magnet class
class Magnet {
    constructor(x, y, angle = 0) {
        this.x = x;
        this.y = y;
        this.angle = angle;
        this.strength = POLE_STRENGTH;
    }

    getNPole() {
        const halfLen = MAGNET_LENGTH / 2;
        return {
            x: this.x + Math.cos(this.angle) * halfLen,
            y: this.y + Math.sin(this.angle) * halfLen
        };
    }

    getSPole() {
        const halfLen = MAGNET_LENGTH / 2;
        return {
            x: this.x - Math.cos(this.angle) * halfLen,
            y: this.y - Math.sin(this.angle) * halfLen
        };
    }

    containsPoint(px, py) {
        // Transform point to magnet's local coordinate system
        const dx = px - this.x;
        const dy = py - this.y;
        const cos = Math.cos(-this.angle);
        const sin = Math.sin(-this.angle);
        const localX = dx * cos - dy * sin;
        const localY = dx * sin + dy * cos;

        return Math.abs(localX) <= MAGNET_LENGTH / 2 + 5 &&
               Math.abs(localY) <= MAGNET_WIDTH / 2 + 5;
    }
}

// Calculate magnetic field at a point
function calculateField(x, y) {
    let bx = 0;
    let by = 0;

    for (const magnet of state.magnets) {
        const nPole = magnet.getNPole();
        const sPole = magnet.getSPole();

        // Field from N pole (source)
        let dx = x - nPole.x;
        let dy = y - nPole.y;
        let r2 = dx * dx + dy * dy;
        let r = Math.sqrt(r2);
        if (r > 1) {
            const factor = magnet.strength / (r2 * r);
            bx += dx * factor;
            by += dy * factor;
        }

        // Field from S pole (sink)
        dx = x - sPole.x;
        dy = y - sPole.y;
        r2 = dx * dx + dy * dy;
        r = Math.sqrt(r2);
        if (r > 1) {
            const factor = -magnet.strength / (r2 * r);
            bx += dx * factor;
            by += dy * factor;
        }
    }

    return { x: bx, y: by };
}

// Calculate field magnitude
function getFieldMagnitude(x, y) {
    const field = calculateField(x, y);
    return Math.sqrt(field.x * field.x + field.y * field.y);
}

// Draw magnetic field lines
function drawFieldLines() {
    if (state.magnets.length === 0) return;

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = 1.5;

    for (const magnet of state.magnets) {
        const nPole = magnet.getNPole();
        const numLines = 12;

        for (let i = 0; i < numLines; i++) {
            const angle = (i / numLines) * Math.PI * 2;
            const startX = nPole.x + Math.cos(angle) * 8;
            const startY = nPole.y + Math.sin(angle) * 8;

            drawFieldLine(startX, startY, 1);
        }
    }
}

// Draw a single field line using Euler method
function drawFieldLine(startX, startY, direction) {
    const rect = canvas.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;

    ctx.beginPath();
    ctx.moveTo(startX, startY);

    let x = startX;
    let y = startY;
    let prevMagnitude = 0;

    for (let step = 0; step < FIELD_LINE_MAX_STEPS; step++) {
        const field = calculateField(x, y);
        const magnitude = Math.sqrt(field.x * field.x + field.y * field.y);

        if (magnitude < 0.1) break;

        // Normalize and step
        const nx = field.x / magnitude * direction;
        const ny = field.y / magnitude * direction;

        x += nx * FIELD_LINE_STEP;
        y += ny * FIELD_LINE_STEP;

        // Check if reached S pole
        let reachedSPole = false;
        for (const magnet of state.magnets) {
            const sPole = magnet.getSPole();
            const dist = Math.hypot(x - sPole.x, y - sPole.y);
            if (dist < 10) {
                reachedSPole = true;
                break;
            }
        }

        ctx.lineTo(x, y);

        if (reachedSPole) break;
        if (x < -50 || x > width + 50 || y < -50 || y > height + 50) break;

        prevMagnitude = magnitude;
    }

    ctx.stroke();

    // Draw arrow heads along the line
    drawArrowOnLine(startX, startY);
}

// Draw arrow indicator on field line
function drawArrowOnLine(x, y) {
    const field = calculateField(x, y);
    const magnitude = Math.sqrt(field.x * field.x + field.y * field.y);
    if (magnitude < 0.1) return;

    const angle = Math.atan2(field.y, field.x);

    ctx.save();
    ctx.translate(x + field.x / magnitude * 20, y + field.y / magnitude * 20);
    ctx.rotate(angle);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.beginPath();
    ctx.moveTo(5, 0);
    ctx.lineTo(-3, -3);
    ctx.lineTo(-3, 3);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
}

// Draw color map of field magnitude
function drawColorMap() {
    const rect = canvas.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    const resolution = 8;

    const imageData = ctx.createImageData(
        Math.ceil(width / resolution),
        Math.ceil(height / resolution)
    );

    for (let py = 0; py < imageData.height; py++) {
        for (let px = 0; px < imageData.width; px++) {
            const x = px * resolution + resolution / 2;
            const y = py * resolution + resolution / 2;

            const magnitude = getFieldMagnitude(x, y);
            const normalized = Math.min(1, magnitude / 50);

            const color = magnitudeToColor(normalized);
            const idx = (py * imageData.width + px) * 4;

            imageData.data[idx] = color.r;
            imageData.data[idx + 1] = color.g;
            imageData.data[idx + 2] = color.b;
            imageData.data[idx + 3] = Math.floor(normalized * 180);
        }
    }

    // Scale up the image
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = imageData.width;
    tempCanvas.height = imageData.height;
    const tempCtx = tempCanvas.getContext('2d');
    tempCtx.putImageData(imageData, 0, 0);

    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(tempCanvas, 0, 0, width, height);
}

// Convert magnitude to color (blue -> green -> yellow -> red)
function magnitudeToColor(t) {
    t = Math.max(0, Math.min(1, t));

    let r, g, b;
    if (t < 0.25) {
        const s = t / 0.25;
        r = 0;
        g = Math.floor(s * 100);
        b = Math.floor(100 + s * 155);
    } else if (t < 0.5) {
        const s = (t - 0.25) / 0.25;
        r = 0;
        g = Math.floor(100 + s * 155);
        b = Math.floor(255 - s * 155);
    } else if (t < 0.75) {
        const s = (t - 0.5) / 0.25;
        r = Math.floor(s * 255);
        g = 255;
        b = 0;
    } else {
        const s = (t - 0.75) / 0.25;
        r = 255;
        g = Math.floor(255 - s * 155);
        b = 0;
    }

    return { r, g, b };
}

// Iron filing particles
function initParticles() {
    const rect = canvas.getBoundingClientRect();
    state.particles = [];

    for (let i = 0; i < PARTICLE_COUNT; i++) {
        state.particles.push({
            x: Math.random() * rect.width,
            y: Math.random() * rect.height,
            angle: Math.random() * Math.PI * 2,
            length: 3 + Math.random() * 4
        });
    }
}

function updateParticles() {
    for (const particle of state.particles) {
        const field = calculateField(particle.x, particle.y);
        const magnitude = Math.sqrt(field.x * field.x + field.y * field.y);

        if (magnitude > 0.1) {
            const targetAngle = Math.atan2(field.y, field.x);
            // Smoothly rotate towards field direction
            let diff = targetAngle - particle.angle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            particle.angle += diff * 0.15;
        }
    }
}

function drawParticles() {
    ctx.strokeStyle = 'rgba(200, 200, 220, 0.7)';
    ctx.lineWidth = 1.5;

    for (const particle of state.particles) {
        const dx = Math.cos(particle.angle) * particle.length;
        const dy = Math.sin(particle.angle) * particle.length;

        ctx.beginPath();
        ctx.moveTo(particle.x - dx, particle.y - dy);
        ctx.lineTo(particle.x + dx, particle.y + dy);
        ctx.stroke();
    }
}

// Draw magnet
function drawMagnet(magnet, isSelected = false) {
    ctx.save();
    ctx.translate(magnet.x, magnet.y);
    ctx.rotate(magnet.angle);

    // Shadow
    if (isSelected) {
        ctx.shadowColor = 'rgba(100, 100, 255, 0.5)';
        ctx.shadowBlur = 15;
    }

    // Magnet body - N pole (red)
    ctx.fillStyle = '#e53935';
    ctx.beginPath();
    ctx.rect(0, -MAGNET_WIDTH / 2, MAGNET_LENGTH / 2, MAGNET_WIDTH);
    ctx.fill();

    // Magnet body - S pole (blue)
    ctx.fillStyle = '#1e88e5';
    ctx.beginPath();
    ctx.rect(-MAGNET_LENGTH / 2, -MAGNET_WIDTH / 2, MAGNET_LENGTH / 2, MAGNET_WIDTH);
    ctx.fill();

    // Border
    ctx.strokeStyle = isSelected ? '#ffffff' : '#555';
    ctx.lineWidth = isSelected ? 2 : 1;
    ctx.strokeRect(-MAGNET_LENGTH / 2, -MAGNET_WIDTH / 2, MAGNET_LENGTH, MAGNET_WIDTH);

    // Labels
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'transparent';
    ctx.fillText('N', MAGNET_LENGTH / 4, 0);
    ctx.fillText('S', -MAGNET_LENGTH / 4, 0);

    ctx.restore();
}

// Main render loop
function render() {
    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);

    // Background gradient
    const gradient = ctx.createRadialGradient(
        rect.width / 2, rect.height / 2, 0,
        rect.width / 2, rect.height / 2, Math.max(rect.width, rect.height)
    );
    gradient.addColorStop(0, '#15152a');
    gradient.addColorStop(1, '#0a0a15');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, rect.width, rect.height);

    // Draw layers
    if (state.showColorMap && state.magnets.length > 0) {
        drawColorMap();
    }

    if (state.showFieldLines) {
        drawFieldLines();
    }

    if (state.showParticles) {
        updateParticles();
        drawParticles();
    }

    // Draw magnets
    for (const magnet of state.magnets) {
        drawMagnet(magnet, magnet === state.draggingMagnet);
    }

    requestAnimationFrame(render);
}

// Event handlers
function getMousePos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
    };
}

function getTouchPos(e) {
    const rect = canvas.getBoundingClientRect();
    const touch = e.touches[0];
    return {
        x: touch.clientX - rect.left,
        y: touch.clientY - rect.top
    };
}

function findMagnetAt(x, y) {
    for (let i = state.magnets.length - 1; i >= 0; i--) {
        if (state.magnets[i].containsPoint(x, y)) {
            return state.magnets[i];
        }
    }
    return null;
}

function onPointerDown(x, y) {
    const magnet = findMagnetAt(x, y);

    if (state.deleteMode && magnet) {
        const idx = state.magnets.indexOf(magnet);
        if (idx !== -1) {
            state.magnets.splice(idx, 1);
        }
        return;
    }

    if (magnet) {
        state.draggingMagnet = magnet;
        state.dragOffset = {
            x: x - magnet.x,
            y: y - magnet.y
        };
        canvas.style.cursor = 'grabbing';
    }
}

function onPointerMove(x, y) {
    if (state.draggingMagnet) {
        state.draggingMagnet.x = x - state.dragOffset.x;
        state.draggingMagnet.y = y - state.dragOffset.y;
    } else {
        const magnet = findMagnetAt(x, y);
        canvas.style.cursor = magnet ? 'grab' : 'crosshair';
    }
}

function onPointerUp() {
    state.draggingMagnet = null;
    canvas.style.cursor = 'crosshair';
}

// Mouse events
canvas.addEventListener('mousedown', (e) => {
    const pos = getMousePos(e);
    onPointerDown(pos.x, pos.y);
});

canvas.addEventListener('mousemove', (e) => {
    const pos = getMousePos(e);
    onPointerMove(pos.x, pos.y);
});

canvas.addEventListener('mouseup', onPointerUp);
canvas.addEventListener('mouseleave', onPointerUp);

// Touch events
canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const pos = getTouchPos(e);
    onPointerDown(pos.x, pos.y);
});

canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    const pos = getTouchPos(e);
    onPointerMove(pos.x, pos.y);
});

canvas.addEventListener('touchend', onPointerUp);

// Double click to rotate
canvas.addEventListener('dblclick', (e) => {
    const pos = getMousePos(e);
    const magnet = findMagnetAt(pos.x, pos.y);
    if (magnet) {
        magnet.angle += Math.PI / 4;
    }
});

// Right click to delete
canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const pos = getMousePos(e);
    const magnet = findMagnetAt(pos.x, pos.y);
    if (magnet) {
        const idx = state.magnets.indexOf(magnet);
        if (idx !== -1) {
            state.magnets.splice(idx, 1);
        }
    }
});

// Toolbar buttons
document.getElementById('addMagnet').addEventListener('click', () => {
    const rect = canvas.getBoundingClientRect();
    const x = rect.width / 2 + (Math.random() - 0.5) * 100;
    const y = rect.height / 2 + (Math.random() - 0.5) * 100;
    state.magnets.push(new Magnet(x, y, Math.random() * Math.PI * 2));
});

document.getElementById('deleteMagnet').addEventListener('click', () => {
    const btn = document.getElementById('deleteMagnet');
    state.deleteMode = !state.deleteMode;
    btn.classList.toggle('active', state.deleteMode);
    canvas.style.cursor = state.deleteMode ? 'not-allowed' : 'crosshair';
});

document.getElementById('toggleFieldLines').addEventListener('click', () => {
    state.showFieldLines = !state.showFieldLines;
    document.getElementById('toggleFieldLines').classList.toggle('active', state.showFieldLines);
});

document.getElementById('toggleColorMap').addEventListener('click', () => {
    state.showColorMap = !state.showColorMap;
    document.getElementById('toggleColorMap').classList.toggle('active', state.showColorMap);
});

document.getElementById('toggleParticles').addEventListener('click', () => {
    state.showParticles = !state.showParticles;
    document.getElementById('toggleParticles').classList.toggle('active', state.showParticles);
    if (state.showParticles) {
        initParticles();
    }
});

document.getElementById('resetView').addEventListener('click', () => {
    state.magnets = [];
    state.particles = [];
    state.showFieldLines = true;
    state.showColorMap = false;
    state.showParticles = false;
    state.deleteMode = false;

    document.getElementById('toggleFieldLines').classList.add('active');
    document.getElementById('toggleColorMap').classList.remove('active');
    document.getElementById('toggleParticles').classList.remove('active');
    document.getElementById('deleteMagnet').classList.remove('active');
    canvas.style.cursor = 'crosshair';
});

// Initialize
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Add initial magnets
const rect = canvas.getBoundingClientRect();
state.magnets.push(new Magnet(rect.width / 2 - 80, rect.height / 2, 0));
state.magnets.push(new Magnet(rect.width / 2 + 80, rect.height / 2, Math.PI));

// Start render loop
render();
