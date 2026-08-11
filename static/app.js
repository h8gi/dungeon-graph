document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('dungeonCanvas');
  const ctx = canvas.getContext('2d');
  const roomCountInput = document.getElementById('roomCount');
  const roomCountVal = document.getElementById('roomCountVal');
  const loopRateInput = document.getElementById('loopRate');
  const loopRateVal = document.getElementById('loopRateVal');
  const generateBtn = document.getElementById('generateBtn');
  const showMainPathToggle = document.getElementById('showMainPath');
  const tooltip = document.getElementById('tooltip');

  const statRooms = document.getElementById('statRooms');
  const statEdges = document.getElementById('statEdges');
  const statPathLen = document.getElementById('statPathLen');
  const roomDetails = document.getElementById('roomDetails');
  const detailsContent = document.getElementById('detailsContent');

  let currentDungeon = null;
  let hoveredRoom = null;
  let animTime = 0;

  // Slider value listeners
  roomCountInput.addEventListener('input', (e) => {
    roomCountVal.textContent = e.target.value;
  });

  loopRateInput.addEventListener('input', (e) => {
    loopRateVal.textContent = Math.round(e.target.value * 100) + '%';
  });

  generateBtn.addEventListener('click', generateDungeon);
  showMainPathToggle.addEventListener('change', () => {
    if (currentDungeon) drawDungeon();
  });

  // Mouse hover listener on canvas
  canvas.addEventListener('mousemove', (e) => {
    if (!currentDungeon) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    let found = null;
    for (const room of currentDungeon.rooms) {
      const dist = Math.hypot(room.x - mouseX, room.y - mouseY);
      if (dist <= 18) {
        found = room;
        break;
      }
    }

    hoveredRoom = found;
    if (found) {
      tooltip.classList.remove('hidden');
      tooltip.style.left = `${mouseX + 15}px`;
      tooltip.style.top = `${mouseY + 15}px`;
      tooltip.innerHTML = `
        <strong>部屋 #${found.id}</strong> (${getRoomTypeName(found.type)})<br>
        距離: ${found.distance}<br>
        媒介中心性: ${found.betweenness.toFixed(3)}
      `;

      roomDetails.classList.remove('hidden');
      detailsContent.innerHTML = `
        <strong>ID:</strong> #${found.id}<br>
        <strong>タイプ:</strong> ${getRoomTypeName(found.type)}<br>
        <strong>スタートからの距離:</strong> ${found.distance} 通路<br>
        <strong>Betweenness:</strong> ${found.betweenness.toFixed(4)}
      `;
    } else {
      tooltip.classList.add('hidden');
    }

    drawDungeon();
  });

  async function generateDungeon() {
    generateBtn.disabled = true;
    generateBtn.innerHTML = '⚡ 生成中...';

    try {
      const resp = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          room_count: parseInt(roomCountInput.value),
          loop_rate: parseFloat(loopRateInput.value)
        })
      });

      if (!resp.ok) throw new Error('API Error');

      currentDungeon = await resp.json();
      updateStats();
      drawDungeon();
    } catch (err) {
      console.error('Failed to generate dungeon:', err);
    } finally {
      generateBtn.disabled = false;
      generateBtn.innerHTML = '<span class="btn-icon">⚡</span> 新しいダンジョンを生成';
    }
  }

  function updateStats() {
    if (!currentDungeon) return;
    statRooms.textContent = currentDungeon.rooms.length;
    statEdges.textContent = currentDungeon.hallways.length;
    statPathLen.textContent = currentDungeon.main_path ? currentDungeon.main_path.length - 1 : '-';
  }

  function getRoomTypeName(type) {
    switch (type) {
      case 'start': return '🟢 スタート';
      case 'boss': return '🔴 ボス部屋';
      case 'key': return '🔑 鍵部屋';
      case 'treasure': return '🎁 宝箱部屋';
      default: return '⚪ 通常部屋';
    }
  }

  function getRoomColor(type) {
    switch (type) {
      case 'start': return '#22c55e';
      case 'boss': return '#ef4444';
      case 'key': return '#eab308';
      case 'treasure': return '#a855f7';
      default: return '#64748b';
    }
  }

  function drawDungeon() {
    if (!currentDungeon) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const showMainPath = showMainPathToggle.checked;
    const roomMap = new Map();
    currentDungeon.rooms.forEach(r => roomMap.set(r.id, r));

    // 1. Draw Hallways (Edges)
    currentDungeon.hallways.forEach(h => {
      const r1 = roomMap.get(h.from);
      const r2 = roomMap.get(h.to);
      if (!r1 || !r2) return;

      const isMainPathEdge = showMainPath && h.is_main;

      ctx.beginPath();
      ctx.moveTo(r1.x, r1.y);
      ctx.lineTo(r2.x, r2.y);

      if (isMainPathEdge) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 10;
      } else {
        ctx.strokeStyle = '#273549';
        ctx.lineWidth = 2;
        ctx.shadowBlur = 0;
      }

      ctx.stroke();
      ctx.shadowBlur = 0; // reset
    });

    // 2. Draw Rooms (Nodes)
    currentDungeon.rooms.forEach(r => {
      const isHovered = hoveredRoom && hoveredRoom.id === r.id;
      const radius = isHovered ? 16 : (r.type === 'start' || r.type === 'boss' ? 14 : 11);

      ctx.beginPath();
      ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = getRoomColor(r.type);
      ctx.fill();

      ctx.lineWidth = isHovered ? 3 : 2;
      ctx.strokeStyle = isHovered ? '#ffffff' : '#0f172a';
      ctx.stroke();

      // Room ID label inside
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 10px "Fira Code", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(r.id, r.x, r.y);
    });
  }

  // Animation Loop for subtle glow or pulse effect
  function loop() {
    animTime += 0.05;
    if (currentDungeon && showMainPathToggle.checked) {
      drawDungeon();
    }
    requestAnimationFrame(loop);
  }

  // Initial Generation
  generateDungeon();
  requestAnimationFrame(loop);
});
