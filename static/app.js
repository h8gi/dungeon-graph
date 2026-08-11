document.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('dungeonCanvas');
  const ctx = canvas.getContext('2d');
  const floorCountInput = document.getElementById('floorCount');
  const floorCountVal = document.getElementById('floorCountVal');
  const roomsPerFloorInput = document.getElementById('roomsPerFloor');
  const roomsPerFloorVal = document.getElementById('roomsPerFloorVal');
  const loopRateInput = document.getElementById('loopRate');
  const loopRateVal = document.getElementById('loopRateVal');
  const layoutMethodInput = document.getElementById('layoutMethod');
  const generateBtn = document.getElementById('generateBtn');
  const exportGraphMLBtn = document.getElementById('exportGraphMLBtn');
  const exportTiledBtn = document.getElementById('exportTiledBtn');
  const showMainPathToggle = document.getElementById('showMainPath');
  const floorTabsContainer = document.getElementById('floorTabs');
  const tooltip = document.getElementById('tooltip');

  const statRooms = document.getElementById('statRooms');
  const statEdges = document.getElementById('statEdges');
  const statPathLen = document.getElementById('statPathLen');
  const statFlow = document.getElementById('statFlow');
  const roomDetails = document.getElementById('roomDetails');
  const detailsContent = document.getElementById('detailsContent');


  let currentDungeon = null;
  let currentFloor = 1;
  let hoveredRoom = null;
  let selectedRoom = null;

  // Slider Listeners
  floorCountInput.addEventListener('input', (e) => {
    floorCountVal.textContent = e.target.value;
  });

  roomsPerFloorInput.addEventListener('input', (e) => {
    roomsPerFloorVal.textContent = e.target.value;
  });

  loopRateInput.addEventListener('input', (e) => {
    loopRateVal.textContent = Math.round(e.target.value * 100) + '%';
  });

  const communityColors = [
    '#38bdf8', // スカイブルー
    '#22c55e', // エメラルドグリーン
    '#a855f7', // パープル
    '#f97316', // オレンジ
    '#ec4899', // ピンク
    '#eab308', // イエロー
    '#14b8a6', // ティール
    '#6366f1', // インディゴ
  ];

  generateBtn.addEventListener('click', generateDungeon);
  exportGraphMLBtn.addEventListener('click', () => downloadExport('/api/export/graphml', 'dungeon.graphml'));
  exportTiledBtn.addEventListener('click', () => downloadExport('/api/export/tiled', 'dungeon.tmx.json'));

  showMainPathToggle.addEventListener('change', () => {
    if (currentDungeon) drawDungeon();
  });

  document.querySelectorAll('input[name="colorMode"]').forEach(radio => {
    radio.addEventListener('change', () => {
      if (currentDungeon) drawDungeon();
    });
  });

  async function downloadExport(url, filename) {
    try {
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          floor_count: parseInt(floorCountInput.value),
          rooms_per_floor: parseInt(roomsPerFloorInput.value),
          loop_rate: parseFloat(loopRateInput.value),
          layout_method: layoutMethodInput ? layoutMethodInput.value : 'fruchterman_reingold'
        })
      });
      if (!resp.ok) throw new Error('Export failed');
      const blob = await resp.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      a.click();
    } catch (err) {
      console.error('Failed to download export:', err);
    }
  }

  // Canvas Click listener (Stair transition & room selection)
  canvas.addEventListener('click', (e) => {
    if (!currentDungeon) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const floorRooms = currentDungeon.rooms.filter(r => r.floor === currentFloor);
    for (const room of floorRooms) {
      const dist = Math.hypot(room.x - mouseX, room.y - mouseY);
      if (dist <= 18) {
        selectedRoom = room;

        if (room.type === 'stairs_up' && currentFloor < currentDungeon.floor_count) {
          switchFloor(currentFloor + 1);
        } else if (room.type === 'stairs_down' && currentFloor > 1) {
          switchFloor(currentFloor - 1);
        }
        break;
      }
    }
    drawDungeon();
  });

  // Mouse hover listener on canvas
  canvas.addEventListener('mousemove', (e) => {
    if (!currentDungeon) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const floorRooms = currentDungeon.rooms.filter(r => r.floor === currentFloor);
    let found = null;

    for (const room of floorRooms) {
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

      let stairActionMsg = '';
      if (found.type === 'stairs_up') stairActionMsg = '<br><span style="color:#38bdf8;">👉 クリックで上の階へ移動</span>';
      if (found.type === 'stairs_down') stairActionMsg = '<br><span style="color:#f97316;">👉 クリックで下の階へ移動</span>';

      const artMsg = found.is_articulation ? '<br><span style="color:#f43f5e; font-weight:600;">⚠️ 切断点 (Articulation Point)</span>' : '';
      const biomeMsg = found.biome ? `<br><span style="color:#38bdf8;">🏞️ バイオーム: ${found.biome} (#${found.community_id})</span>` : '';

      tooltip.innerHTML = `
        <strong>部屋 #${found.id}</strong> (${found.floor}F)<br>
        タイプ: ${getRoomTypeName(found.type)}<br>
        1Fスタートからの距離: ${found.distance} 通路<br>
        Betweenness: ${found.betweenness.toFixed(3)}<br>
        Closeness: ${found.closeness ? found.closeness.toFixed(4) : '-'}<br>
        PageRank: ${found.pagerank ? found.pagerank.toFixed(4) : '-'}
        ${biomeMsg}
        ${artMsg}
        ${stairActionMsg}
      `;

      roomDetails.classList.remove('hidden');
      detailsContent.innerHTML = `
        <strong>ID:</strong> #${found.id}<br>
        <strong>階層:</strong> ${found.floor}F<br>
        <strong>タイプ:</strong> ${getRoomTypeName(found.type)}<br>
        <strong>バイオーム:</strong> ${found.biome || '未設定'} (コミュニティ #${found.community_id})<br>
        <strong>1Fスタートからの距離:</strong> ${found.distance} 通路<br>
        <strong>Betweenness:</strong> ${found.betweenness.toFixed(4)}<br>
        <strong>Closeness:</strong> ${found.closeness ? found.closeness.toFixed(4) : '-'}<br>
        <strong>PageRank:</strong> ${found.pagerank ? found.pagerank.toFixed(4) : '-'}<br>
        <strong>切断点 (要衝):</strong> ${found.is_articulation ? 'YES ⚠️ (ボトルネック頂点)' : 'NO'}
        ${stairActionMsg}
      `;
    } else {
      tooltip.classList.add('hidden');
    }



    drawDungeon();
  });

  async function generateDungeon() {
    generateBtn.disabled = true;
    generateBtn.innerHTML = '⚡ 階層生成中...';

    try {
      const resp = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          floor_count: parseInt(floorCountInput.value),
          rooms_per_floor: parseInt(roomsPerFloorInput.value),
          loop_rate: parseFloat(loopRateInput.value),
          layout_method: layoutMethodInput ? layoutMethodInput.value : 'fruchterman_reingold'
        })
      });

      if (!resp.ok) throw new Error('API Error');

      currentDungeon = await resp.json();
      currentFloor = 1;
      selectedRoom = null;
      renderFloorTabs();
      updateStats();
      drawDungeon();
    } catch (err) {
      console.error('Failed to generate dungeon:', err);
    } finally {
      generateBtn.disabled = false;
      generateBtn.innerHTML = '<span class="btn-icon">⚡</span> 新しいダンジョンを生成';
    }
  }

  function switchFloor(targetFloor) {
    currentFloor = targetFloor;
    document.querySelectorAll('.floor-tab').forEach(b => {
      b.classList.toggle('active', parseInt(b.dataset.floor) === currentFloor);
    });
    hoveredRoom = null;
    drawDungeon();
  }

  function renderFloorTabs() {
    if (!currentDungeon) return;
    floorTabsContainer.innerHTML = '';

    for (let f = 1; f <= currentDungeon.floor_count; f++) {
      const btn = document.createElement('button');
      btn.className = `floor-tab ${f === currentFloor ? 'active' : ''}`;
      btn.dataset.floor = f;

      const roomsOnFloor = currentDungeon.rooms.filter(r => r.floor === f);
      let badgeHtml = '';
      if (roomsOnFloor.some(r => r.type === 'start')) badgeHtml += ' 🟢';
      if (roomsOnFloor.some(r => r.type === 'boss')) badgeHtml += ' 🔴';
      if (roomsOnFloor.some(r => r.type === 'mid_boss')) badgeHtml += ' ⚔️';
      if (roomsOnFloor.some(r => r.type === 'gate')) badgeHtml += ' 🚪';
      if (roomsOnFloor.some(r => r.type === 'guard_post')) badgeHtml += ' 🛡️';
      if (roomsOnFloor.some(r => r.type === 'key')) badgeHtml += ' 🔑';

      btn.innerHTML = `${f}F${badgeHtml}`;
      btn.addEventListener('click', () => {
        switchFloor(f);
      });
      floorTabsContainer.appendChild(btn);
    }
  }

  function updateStats() {

    if (!currentDungeon) return;
    statRooms.textContent = currentDungeon.total_rooms;
    statEdges.textContent = currentDungeon.hallways.length;
    statPathLen.textContent = currentDungeon.main_path ? currentDungeon.main_path.length - 1 : '-';
    if (statFlow) {
      if (currentDungeon.is_reachable) {
        statFlow.innerHTML = `<span style="color:#22c55e; font-weight:600;">✅ PASS (MaxFlow: ${currentDungeon.max_flow_value})</span>`;
      } else {
        statFlow.innerHTML = `<span style="color:#ef4444; font-weight:600;">❌ UNREACHABLE</span>`;
      }
    }
  }

  function drawArrowHead(ctx, fromX, fromY, toX, toY, color) {
    const headLen = 10;
    const dx = toX - fromX;
    const dy = toY - fromY;
    const angle = Math.atan2(dy, dx);
    const midX = (fromX + toX) / 2;
    const midY = (fromY + toY) / 2;

    ctx.beginPath();
    ctx.moveTo(midX, midY);
    ctx.lineTo(midX - headLen * Math.cos(angle - Math.PI / 6), midY - headLen * Math.sin(angle - Math.PI / 6));
    ctx.moveTo(midX, midY);
    ctx.lineTo(midX - headLen * Math.cos(angle + Math.PI / 6), midY - headLen * Math.sin(angle + Math.PI / 6));
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  function getRoomTypeName(type) {
    switch (type) {
      case 'start': return '🟢 スタート (1F)';
      case 'boss': return '🔴 最上階ボス部屋';
      case 'mid_boss': return '⚔️ 中ボス部屋 (要衝)';
      case 'gate': return '🚪 関門・扉 (切断点)';
      case 'shop': return '🛍️ ショップ (高Closeness)';
      case 'rest': return '☕ 休憩所 (第2Closeness)';
      case 'guard_post': return '🛡️ 警備室 (高PageRank)';
      case 'key': return '🔑 鍵部屋';
      case 'stairs_up': return '🪜 上り階段 ▲';
      case 'stairs_down': return '🪜 下り階段 ▼';
      case 'treasure': return '🎁 宝箱部屋';
      default: return '⚪ 通常部屋';
    }
  }

  function getRoomColor(type) {
    switch (type) {
      case 'start': return '#22c55e';
      case 'boss': return '#ef4444';
      case 'mid_boss': return '#f43f5e';
      case 'gate': return '#f59e0b';
      case 'shop': return '#06b6d4';
      case 'rest': return '#10b981';
      case 'guard_post': return '#8b5cf6';
      case 'key': return '#eab308';
      case 'stairs_up': return '#3b82f6';
      case 'stairs_down': return '#f97316';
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

    // 1. Draw Intra-floor Hallways
    currentDungeon.hallways.forEach(h => {
      const r1 = roomMap.get(h.from);
      const r2 = roomMap.get(h.to);
      if (!r1 || !r2) return;

      const isMainPathEdge = showMainPath && h.is_main;

      if (r1.floor === currentFloor && r2.floor === currentFloor) {
        ctx.beginPath();
        ctx.moveTo(r1.x, r1.y);
        ctx.lineTo(r2.x, r2.y);

        if (isMainPathEdge) {
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 4;
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 10;
        } else if (h.is_one_way) {
          ctx.strokeStyle = '#ec4899';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([5, 5]);
        } else {
          ctx.strokeStyle = '#273549';
          ctx.lineWidth = 2;
          ctx.shadowBlur = 0;
        }

        ctx.stroke();
        ctx.setLineDash([]);
        ctx.shadowBlur = 0;

        if (h.is_one_way) {
          drawArrowHead(ctx, r1.x, r1.y, r2.x, r2.y, '#ec4899');
        }
      }
    });


    const colorMode = document.querySelector('input[name="colorMode"]:checked')?.value || 'role';


    // 2. Draw Rooms on Current Floor
    const floorRooms = currentDungeon.rooms.filter(r => r.floor === currentFloor);
    floorRooms.forEach(r => {
      const isHovered = hoveredRoom && hoveredRoom.id === r.id;
      const isSelected = selectedRoom && selectedRoom.id === r.id;
      const isStairs = r.type === 'stairs_up' || r.type === 'stairs_down';
      const radius = isHovered || isSelected ? 16 : (r.type === 'start' || r.type === 'boss' || r.type === 'mid_boss' || isStairs ? 14 : 11);

      // Highlight Articulation Point Ring
      if (r.is_articulation) {
        ctx.beginPath();
        ctx.arc(r.x, r.y, radius + 4, 0, Math.PI * 2);
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 2;
        ctx.setLineDash([3, 3]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.beginPath();
      ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
      if (colorMode === 'community') {
        ctx.fillStyle = communityColors[r.community_id % communityColors.length];
      } else {
        ctx.fillStyle = getRoomColor(r.type);
      }
      ctx.fill();


      ctx.lineWidth = isHovered || isSelected ? 3 : 2;
      ctx.strokeStyle = isHovered || isSelected ? '#ffffff' : '#0f172a';
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      if (isStairs) {
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(r.type === 'stairs_up' ? '▲' : '▼', r.x, r.y);
      } else {
        ctx.font = '600 10px "Fira Code", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(r.id, r.x, r.y);
      }
    });
  }


  generateDungeon();
});
