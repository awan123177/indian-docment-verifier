const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.use(express.static(path.join(__dirname)));

// Game state
const players = {};
const resources = [];
const WORLD_WIDTH = 800;
const WORLD_HEIGHT = 600;
const MAX_RESOURCES = 15;

// Resource types
const RESOURCE_TYPES = [
  { type: 'food', color: '#FF6B6B', value: 10, healthBonus: 0, hungerBonus: 20 },
  { type: 'water', color: '#4ECDC4', value: 8, healthBonus: 0, thirstBonus: 25 },
  { type: 'medkit', color: '#95E1D3', value: 15, healthBonus: 30, hungerBonus: 0 },
  { type: 'coin', color: '#FFD93D', value: 20, healthBonus: 0, hungerBonus: 0 }
];

// Initialize resources
function spawnResource() {
  if (resources.length < MAX_RESOURCES) {
    const resourceType = RESOURCE_TYPES[Math.floor(Math.random() * RESOURCE_TYPES.length)];
    resources.push({
      id: Date.now() + Math.random(),
      x: Math.random() * (WORLD_WIDTH - 40) + 20,
      y: Math.random() * (WORLD_HEIGHT - 40) + 20,
      type: resourceType.type,
      color: resourceType.color,
      value: resourceType.value,
      healthBonus: resourceType.healthBonus || 0,
      hungerBonus: resourceType.hungerBonus || 0,
      thirstBonus: resourceType.thirstBonus || 0
    });
  }
}

// Initial resource spawn
for (let i = 0; i < MAX_RESOURCES; i++) {
  spawnResource();
}

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('New player connected:', socket.id);

  // Initialize new player
  players[socket.id] = {
    id: socket.id,
    x: Math.random() * (WORLD_WIDTH - 100) + 50,
    y: Math.random() * (WORLD_HEIGHT - 100) + 50,
    color: '#' + Math.floor(Math.random() * 16777215).toString(16),
    health: 100,
    hunger: 100,
    thirst: 100,
    credits: 50,
    name: `Player${Math.floor(Math.random() * 1000)}`
  };

  // Send current player their data
  socket.emit('init', {
    id: socket.id,
    player: players[socket.id],
    players: players,
    resources: resources
  });

  // Broadcast new player to others
  socket.broadcast.emit('playerJoined', players[socket.id]);

  // Handle player movement
  socket.on('move', (data) => {
    if (players[socket.id]) {
      players[socket.id].x = data.x;
      players[socket.id].y = data.y;
      io.emit('playerMoved', {
        id: socket.id,
        x: data.x,
        y: data.y
      });
    }
  });

  // Handle resource collection
  socket.on('collectResource', (resourceId) => {
    const resourceIndex = resources.findIndex(r => r.id === resourceId);
    if (resourceIndex !== -1 && players[socket.id]) {
      const resource = resources[resourceIndex];
      
      // Add credits
      players[socket.id].credits += resource.value;
      
      // Add bonuses
      if (resource.healthBonus) {
        players[socket.id].health = Math.min(100, players[socket.id].health + resource.healthBonus);
      }
      if (resource.hungerBonus) {
        players[socket.id].hunger = Math.min(100, players[socket.id].hunger + resource.hungerBonus);
      }
      if (resource.thirstBonus) {
        players[socket.id].thirst = Math.min(100, players[socket.id].thirst + resource.thirstBonus);
      }
      
      // Remove resource
      resources.splice(resourceIndex, 1);
      
      // Notify all clients
      io.emit('resourceCollected', {
        resourceId: resourceId,
        playerId: socket.id,
        playerStats: {
          health: players[socket.id].health,
          hunger: players[socket.id].hunger,
          thirst: players[socket.id].thirst,
          credits: players[socket.id].credits
        }
      });
      
      // Spawn new resource after a delay
      setTimeout(spawnResource, 2000);
    }
  });

  // Handle shop purchases
  socket.on('buyItem', (itemType) => {
    if (!players[socket.id]) return;

    const player = players[socket.id];
    let cost = 0;
    let applied = false;

    switch(itemType) {
      case 'food':
        cost = 15;
        if (player.credits >= cost) {
          player.hunger = Math.min(100, player.hunger + 30);
          applied = true;
        }
        break;
      case 'water':
        cost = 12;
        if (player.credits >= cost) {
          player.thirst = Math.min(100, player.thirst + 35);
          applied = true;
        }
        break;
      case 'medkit':
        cost = 25;
        if (player.credits >= cost) {
          player.health = Math.min(100, player.health + 40);
          applied = true;
        }
        break;
      case 'fullRestore':
        cost = 50;
        if (player.credits >= cost) {
          player.health = 100;
          player.hunger = 100;
          player.thirst = 100;
          applied = true;
        }
        break;
    }

    if (applied) {
      player.credits -= cost;
      socket.emit('purchaseSuccess', {
        itemType: itemType,
        playerStats: {
          health: player.health,
          hunger: player.hunger,
          thirst: player.thirst,
          credits: player.credits
        }
      });
    } else {
      socket.emit('purchaseFailed', { reason: 'Not enough credits' });
    }
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log('Player disconnected:', socket.id);
    delete players[socket.id];
    io.emit('playerLeft', socket.id);
  });
});

// Game loop - Update survival stats
setInterval(() => {
  Object.keys(players).forEach(playerId => {
    const player = players[playerId];
    
    // Decrease survival stats
    player.hunger = Math.max(0, player.hunger - 0.05);
    player.thirst = Math.max(0, player.thirst - 0.08);
    
    // Health decreases if hunger or thirst is low
    if (player.hunger < 20 || player.thirst < 20) {
      player.health = Math.max(0, player.health - 0.1);
    }
    
    // Regenerate health slowly if well-fed and hydrated
    if (player.hunger > 50 && player.thirst > 50 && player.health < 100) {
      player.health = Math.min(100, player.health + 0.02);
    }
  });
  
  // Broadcast updated stats
  io.emit('statsUpdate', players);
  
  // Spawn resources periodically
  if (Math.random() < 0.05) {
    spawnResource();
    io.emit('resourceSpawned', resources[resources.length - 1]);
  }
}, 100);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Survival multiplayer game server running on http://localhost:${PORT}`);
});
