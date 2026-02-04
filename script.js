// Clock Teaching App - Overtake Counter
// 長針が短針を追いこす回数を学習するアプリ

// State
let canvas, ctx;
let currentMinuteAngle = 0;  // 分針の角度（度）- 12時を0度とする
let overtakeCount = 0;
let overtakeLog = [];  // 追い越し時刻のログ
let isForwardPressed = false;
let isBackwardPressed = false;
let animationId = null;
let lastTimestamp = 0;

// 回転速度（度/秒）- 1秒で1分進む = 6度/秒
const ROTATION_SPEED = 360;  // 1秒で60分 = 360度

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    canvas = document.getElementById('clockCanvas');
    ctx = canvas.getContext('2d');

    setupEventListeners();
    drawClock();
    updateTimeDisplay();
});

// Setup event listeners
function setupEventListeners() {
    const leftBtn = document.getElementById('leftBtn');
    const rightBtn = document.getElementById('rightBtn');
    const jumpBtn = document.getElementById('jumpBtn');
    const resetBtn = document.getElementById('resetBtn');
    const clearLogBtn = document.getElementById('clearLogBtn');

    // Mouse events for buttons
    rightBtn.addEventListener('mousedown', () => startForward());
    rightBtn.addEventListener('mouseup', () => stopForward());
    rightBtn.addEventListener('mouseleave', () => stopForward());

    leftBtn.addEventListener('mousedown', () => startBackward());
    leftBtn.addEventListener('mouseup', () => stopBackward());
    leftBtn.addEventListener('mouseleave', () => stopBackward());

    // Touch events for mobile
    rightBtn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        startForward();
    });
    rightBtn.addEventListener('touchend', (e) => {
        e.preventDefault();
        stopForward();
    });

    leftBtn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        startBackward();
    });
    leftBtn.addEventListener('touchend', (e) => {
        e.preventDefault();
        stopBackward();
    });

    // Jump button
    jumpBtn.addEventListener('click', jumpToTime);

    // Reset button
    resetBtn.addEventListener('click', resetClock);

    // Clear log button
    clearLogBtn.addEventListener('click', clearOvertakeLog);

    // Keyboard support
    document.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' && !isForwardPressed) {
            startForward();
        } else if (e.key === 'ArrowLeft' && !isBackwardPressed) {
            startBackward();
        }
    });

    document.addEventListener('keyup', (e) => {
        if (e.key === 'ArrowRight') {
            stopForward();
        } else if (e.key === 'ArrowLeft') {
            stopBackward();
        }
    });
}

// Start forward animation
function startForward() {
    isForwardPressed = true;
    document.getElementById('rightBtn').classList.add('pressed');
    if (!animationId) {
        lastTimestamp = performance.now();
        animationId = requestAnimationFrame(animate);
    }
}

// Stop forward animation
function stopForward() {
    isForwardPressed = false;
    document.getElementById('rightBtn').classList.remove('pressed');
    if (!isForwardPressed && !isBackwardPressed) {
        if (animationId) {
            cancelAnimationFrame(animationId);
            animationId = null;
        }
    }
}

// Start backward animation
function startBackward() {
    isBackwardPressed = true;
    document.getElementById('leftBtn').classList.add('pressed');
    if (!animationId) {
        lastTimestamp = performance.now();
        animationId = requestAnimationFrame(animate);
    }
}

// Stop backward animation
function stopBackward() {
    isBackwardPressed = false;
    document.getElementById('leftBtn').classList.remove('pressed');
    if (!isForwardPressed && !isBackwardPressed) {
        if (animationId) {
            cancelAnimationFrame(animationId);
            animationId = null;
        }
    }
}

// Animation loop
function animate(timestamp) {
    const deltaTime = (timestamp - lastTimestamp) / 1000;  // 秒に変換
    lastTimestamp = timestamp;

    const previousMinuteAngle = currentMinuteAngle;

    if (isForwardPressed) {
        currentMinuteAngle += ROTATION_SPEED * deltaTime;
    }
    if (isBackwardPressed) {
        currentMinuteAngle -= ROTATION_SPEED * deltaTime;
    }

    // 追いこしの検出
    detectOvertake(previousMinuteAngle, currentMinuteAngle);

    drawClock();
    updateTimeDisplay();

    if (isForwardPressed || isBackwardPressed) {
        animationId = requestAnimationFrame(animate);
    } else {
        animationId = null;
    }
}

// Detect when minute hand overtakes hour hand
function detectOvertake(prevMinuteAngle, currMinuteAngle) {
    // 長針の角度から短針の角度を計算（長針12回転で短針1回転）
    const prevHourAngle = prevMinuteAngle / 12;
    const currHourAngle = currMinuteAngle / 12;

    // 長針と短針の角度差（正規化して0-360度に）
    const prevDiff = normalizeAngle(prevMinuteAngle - prevHourAngle);
    const currDiff = normalizeAngle(currMinuteAngle - currHourAngle);

    // 追いこしの検出：角度差が360度を超えた（または下回った）とき
    // より正確な検出：前回と今回の差が大きく変化したとき（360度近く変化）
    const diffChange = currDiff - prevDiff;

    // 順方向での追いこし：角度差が大きく減少（例：359度→1度）
    if (diffChange < -300) {
        overtakeCount++;
        addOvertakeLog();
        updateOvertakeDisplay();
    }
    // 逆方向での追いこし：角度差が大きく増加（例：1度→359度）
    else if (diffChange > 300) {
        overtakeCount--;
        // 逆方向の場合は最後のログを削除
        if (overtakeLog.length > 0) {
            overtakeLog.pop();
            updateOvertakeLogDisplay();
        }
        updateOvertakeDisplay();
    }
}

// Normalize angle to 0-360 range
function normalizeAngle(angle) {
    angle = angle % 360;
    if (angle < 0) angle += 360;
    return angle;
}

// Jump to specified time
function jumpToTime() {
    const hourInput = document.getElementById('hourInput');
    const minuteInput = document.getElementById('minuteInput');

    let hours = parseInt(hourInput.value) || 0;
    let minutes = parseInt(minuteInput.value) || 0;

    // Validate input (0-23時)
    hours = Math.max(0, Math.min(23, hours));
    minutes = Math.max(0, Math.min(59, minutes));

    // Update inputs with validated values
    hourInput.value = hours;
    minuteInput.value = minutes;

    // Calculate minute angle from time (24時制)
    // 総分数から角度を計算
    const totalMinutes = hours * 60 + minutes;
    currentMinuteAngle = totalMinutes * 6;  // 1分 = 6度

    // カウンターはリセット
    overtakeCount = 0;
    overtakeLog = [];
    updateOvertakeDisplay();
    updateOvertakeLogDisplay();

    drawClock();
    updateTimeDisplay();
}

// Reset clock
function resetClock() {
    currentMinuteAngle = 0;
    overtakeCount = 0;
    overtakeLog = [];

    document.getElementById('hourInput').value = 0;
    document.getElementById('minuteInput').value = 0;

    updateOvertakeDisplay();
    updateOvertakeLogDisplay();
    drawClock();
    updateTimeDisplay();
}

// Update time display
function updateTimeDisplay() {
    // 分針の角度から時刻を計算
    const totalMinutes = Math.floor(currentMinuteAngle / 6);
    const normalizedMinutes = ((totalMinutes % 1440) + 1440) % 1440;  // 24時間 = 1440分

    const hours = Math.floor(normalizedMinutes / 60);  // 0-23時
    const minutes = normalizedMinutes % 60;

    const displayText = `${hours}:${minutes.toString().padStart(2, '0')}`;

    document.getElementById('timeDisplay').textContent = displayText;
}

// Update overtake counter display
function updateOvertakeDisplay() {
    document.getElementById('overtakeCount').textContent = overtakeCount;
}

// Add overtake time to log
function addOvertakeLog() {
    const timeText = document.getElementById('timeDisplay').textContent;
    overtakeLog.push({
        count: overtakeCount,
        time: timeText
    });
    updateOvertakeLogDisplay();
}

// Update overtake log display
function updateOvertakeLogDisplay() {
    const logContainer = document.getElementById('overtakeLog');

    if (overtakeLog.length === 0) {
        logContainer.innerHTML = '<p class="log-empty">まだ記録がありません</p>';
        return;
    }

    let html = '';
    overtakeLog.forEach((entry, index) => {
        html += `
            <div class="log-item">
                <span class="log-number">${index + 1}</span>
                <span class="log-time">${entry.time}</span>
            </div>
        `;
    });

    logContainer.innerHTML = html;
    // 自動スクロールで最新を表示
    logContainer.scrollTop = logContainer.scrollHeight;
}

// Clear overtake log
function clearOvertakeLog() {
    overtakeLog = [];
    overtakeCount = 0;
    updateOvertakeDisplay();
    updateOvertakeLogDisplay();
}

// Draw the clock (based on clock-practice design)
function drawClock() {
    const centerX = 200;
    const centerY = 200;
    const radius = 190;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // LAYER 1: Clock face background
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
    ctx.fillStyle = 'white';
    ctx.fill();

    // LAYER 2: Clock border
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#3498db';
    ctx.stroke();

    // Inner white edge
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius - 5, 0, 2 * Math.PI);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'white';
    ctx.stroke();

    // LAYER 3: Tick marks
    for (let i = 0; i < 60; i++) {
        const angle = (i * 6) * Math.PI / 180;
        const isMajor = i % 5 === 0;

        if (isMajor) {
            const innerRadius = 155;
            const outerRadius = 180;

            ctx.beginPath();
            ctx.moveTo(
                centerX + innerRadius * Math.sin(angle),
                centerY - innerRadius * Math.cos(angle)
            );
            ctx.lineTo(
                centerX + outerRadius * Math.sin(angle),
                centerY - outerRadius * Math.cos(angle)
            );
            ctx.lineWidth = 4;
            ctx.strokeStyle = '#1a1a1a';
            ctx.lineCap = 'round';
            ctx.stroke();
        } else {
            const innerRadius = 168;
            const outerRadius = 180;

            ctx.beginPath();
            ctx.moveTo(
                centerX + innerRadius * Math.sin(angle),
                centerY - innerRadius * Math.cos(angle)
            );
            ctx.lineTo(
                centerX + outerRadius * Math.sin(angle),
                centerY - outerRadius * Math.cos(angle)
            );
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#666666';
            ctx.lineCap = 'round';
            ctx.stroke();
        }
    }

    // LAYER 4: Numbers
    ctx.font = '900 42px "Noto Sans JP", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 1; i <= 12; i++) {
        const angle = (i * 30 - 90) * Math.PI / 180;
        const numberRadius = 130;
        const x = centerX + numberRadius * Math.cos(angle);
        const y = centerY + numberRadius * Math.sin(angle);

        // White outline
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 4;
        ctx.strokeText(i.toString(), x, y);

        // Black fill
        ctx.fillStyle = '#1a1a1a';
        ctx.fillText(i.toString(), x, y);
    }

    // Calculate angles for hands
    const minuteAngleRad = currentMinuteAngle * Math.PI / 180;
    const hourAngleRad = (currentMinuteAngle / 12) * Math.PI / 180;

    // LAYER 5: Hour hand (short, thick, pink)
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(
        centerX + 75 * Math.sin(hourAngleRad),
        centerY - 75 * Math.cos(hourAngleRad)
    );
    ctx.lineWidth = 16;
    ctx.strokeStyle = '#f8b4d9';
    ctx.lineCap = 'round';
    ctx.stroke();

    // LAYER 6: Minute hand (long, thin, magenta)
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(
        centerX + 120 * Math.sin(minuteAngleRad),
        centerY - 120 * Math.cos(minuteAngleRad)
    );
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#e91e63';
    ctx.lineCap = 'round';
    ctx.stroke();

    // LAYER 7: Center dot
    ctx.beginPath();
    ctx.arc(centerX, centerY, 12, 0, 2 * Math.PI);
    ctx.fillStyle = 'white';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#e91e63';
    ctx.stroke();
}
