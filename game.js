const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Connect to server
const socket = io();

// Game state
let myId = null;
let myPlayer = null;
let players = {};
let resources = [];
let keys = {};

// Shop state
let shopOpen = false;
const shopElement = document.getElementById('shop');
const overlayElement = document.getElementById('overlay');

// Initialize game
socket.on('init', (data) => {
  myId = data.id;
  myPlayer = data.player;
  players = data.players;
  resources = data.resources;
  updateStats();
  updatePlayerCount();
});

// Handle new player joining
socket.on('playerJoined', (player) => {
  players[player.id] = player;
  updatePlayerCount();
});

// Handle player movement
socket.on('playerMoved', (data) => {
  if (players[data.id]) {
    players[data.id].x = data.x;
    players[data.id].y = data.y;
  }
});

// Handle player leaving
socket.on('playerLeft', (playerId) => {
  delete players[playerId];
  updatePlayerCount();
});

// Handle resource collection
socket.on('resourceCollected', (data) => {
  resources = resources.filter(r => r.id !== data.resourceId);
  
  if (data.playerId === myId) {
    myPlayer.health = data.playerStats.health;
    myPlayer.hunger = data.playerStats.hunger;
    myPlayer.thirst = data.playerStats.thirst;
    myPlayer.credits = data.playerStats.credits;
    updateStats();
  }
});

// Handle resource spawning
socket.on('resourceSpawned', (resource) => {
  resources.push(resource);
});

// Handle stats update
socket.on('statsUpdate', (updatedPlayers) => {
  if (updatedPlayers[myId]) {
    myPlayer.health = updatedPlayers[myId].health;
    myPlayer.hunger = updatedPlayers[myId].hunger;
    myPlayer.thirst = updatedPlayers[myId].thirst;
    myPlayer.credits = updatedPlayers[myId].credits;
    updateStats();
  }
  
  // Update other players
  Object.keys(updatedPlayers).forEach(id => {
    if (players[id]) {
      players[id].health = updatedPlayers[id].health;
      players[id].hunger = updatedPlayers[id].hunger;
      players[id].thirst = updatedPlayers[id].thirst;
      players[id].credits = updatedPlayers[id].credits;
    }
  });
});

// Handle shop purchases
socket.on('purchaseSuccess', (data) => {
  myPlayer.health = data.playerStats.health;
  myPlayer.hunger = data.playerStats.hunger;
  myPlayer.thirst = data.playerStats.thirst;
  myPlayer.credits = data.playerStats.credits;
  updateStats();
});

socket.on('purchaseFailed', (data) => {
  alert(data.reason);
});

// Keyboard controls
document.addEventListener('keydown', (e) => {
  keys[e.key.toLowerCase()] = true;
  
  // Open shop with E key
  if (e.key.toLowerCase() === 'e') {
    toggleShop();
  }
});

document.addEventListener('keyup', (e) => {
  keys[e.key.toLowerCase()] = false;
});

// Shop controls
document.getElementById('closeShop').addEventListener('click', toggleShop);
overlayElement.addEventListener('click', toggleShop);

document.querySelectorAll('.shop-item').forEach(item => {
  item.addEventListener('click', () => {
    const itemType = item.getAttribute('data-item');
    socket.emit('buyItem', itemType);
  });
});

function toggleShop() {
  shopOpen = !shopOpen;
  shopElement.classList.toggle('active');
  overlayElement.classList.toggle('active');
}

// Update player position
function updatePosition() {
  if (!myPlayer) return;
  
  const speed = 3;
  let moved = false;
  
  if (keys['w'] || keys['arrowup']) {
    myPlayer.y = Math.max(15, myPlayer.y - speed);
    moved = true;
  }
  if (keys['s'] || keys['arrowdown']) {
    myPlayer.y = Math.min(canvas.height - 15, myPlayer.y + speed);
    moved = true;
  }
  if (keys['a'] || keys['arrowleft']) {
    myPlayer.x = Math.max(15, myPlayer.x - speed);
    moved = true;
  }
  if (keys['d'] || keys['arrowright']) {
    myPlayer.x = Math.min(canvas.width - 15, myPlayer.x + speed);
    moved = true;
  }
  
  if (moved) {
    socket.emit('move', { x: myPlayer.x, y: myPlayer.y });
    checkResourceCollision();
  }
}

// Check collision with resources
function checkResourceCollision() {
  if (!myPlayer) return;
  
  resources.forEach(resource => {
    const dx = myPlayer.x - resource.x;
    const dy = myPlayer.y - resource.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance < 25) {
      socket.emit('collectResource', resource.id);
    }
  });
}

// Update stats display
function updateStats() {
  if (!myPlayer) return;
  
  document.getElementById('healthValue').textContent = Math.round(myPlayer.health);
  document.getElementById('healthBar').style.width = myPlayer.health + '%';
  
  document.getElementById('hungerValue').textContent = Math.round(myPlayer.hunger);
  document.getElementById('hungerBar').style.width = myPlayer.hunger + '%';
  
  document.getElementById('thirstValue').textContent = Math.round(myPlayer.thirst);
  document.getElementById('thirstBar').style.width = myPlayer.thirst + '%';
  
  document.getElementById('creditsValue').textContent = Math.round(myPlayer.credits);
}

// Update player count
function updatePlayerCount() {
  const count = Object.keys(players).length;
  document.getElementById('playerCount').textContent = `Players Online: ${count}`;
}

// Render game
function render() {
  // Clear canvas
  ctx.fillStyle = '#f0f4f8';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  // Draw grid
  ctx.strokeStyle = '#e0e7ef';
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 50) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += 50) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }
  
  // Draw resources
  resources.forEach(resource => {
    ctx.fillStyle = resource.color;
    ctx.beginPath();
    ctx.arc(resource.x, resource.y, 10, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw resource icon
    ctx.fillStyle = 'white';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    let icon = '';
    switch(resource.type) {
      case 'food': icon = '🍖'; break;
      case 'water': icon = '💧'; break;
      case 'medkit': icon = '🏥'; break;
      case 'coin': icon = '💰'; break;
    }
    ctx.fillText(icon, resource.x, resource.y);
  });
  
  // Draw players
  Object.values(players).forEach(player => {
    const isMe = player.id === myId;
    
    // Draw player circle
    ctx.fillStyle = player.color;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 15, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw player border
    if (isMe) {
      ctx.strokeStyle = '#FFD93D';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    
    // Draw player name
    ctx.fillStyle = '#333';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(player.name, player.x, player.y - 25);
    
    // Draw health bar
    const barWidth = 30;
    const barHeight = 4;
    const barX = player.x - barWidth / 2;
    const barY = player.y + 20;
    
    // Background
    ctx.fillStyle = '#ddd';
    ctx.fillRect(barX, barY, barWidth, barHeight);
    
    // Health
    ctx.fillStyle = player.health > 50 ? '#4CAF50' : player.health > 25 ? '#FFC107' : '#F44336';
    ctx.fillRect(barX, barY, (barWidth * player.health) / 100, barHeight);
  });
  
  // Draw death message if player is dead
  if (myPlayer && myPlayer.health <= 0) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = 'white';
    ctx.font = 'bold 48px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('YOU DIED', canvas.width / 2, canvas.height / 2 - 20);
    
    ctx.font = '24px Arial';
    ctx.fillText('Refresh to respawn', canvas.width / 2, canvas.height / 2 + 30);
  }
}

// Game loop
function gameLoop() {
  updatePosition();
  render();
  requestAnimationFrame(gameLoop);
}

// Start game loop
gameLoop();
