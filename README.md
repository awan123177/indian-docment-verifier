# 🎮 Multiplayer Survival Game

A real-time multiplayer survival game built with Node.js, Express, Socket.IO, and HTML5 Canvas.

## Features

### 🎯 Survival Mechanics
- **Health**: Decreases when hunger or thirst is low
- **Hunger**: Decreases over time, restore with food
- **Thirst**: Decreases faster than hunger, restore with water
- **Auto-regeneration**: Health slowly regenerates when well-fed and hydrated

### 💰 Credit System
- Earn credits by collecting resources
- Different resources have different values:
  - 🍖 Food: 10 credits (+20 hunger)
  - 💧 Water: 8 credits (+25 thirst)
  - 🏥 Medkit: 15 credits (+30 health)
  - 💰 Coin: 20 credits (pure currency)

### 🛒 Shop System
Press **E** to open the shop and purchase items:
- 🍖 Food: 15 credits (+30 hunger)
- 💧 Water: 12 credits (+35 thirst)
- 🏥 Medkit: 25 credits (+40 health)
- ✨ Full Restore: 50 credits (restores all stats to 100)

### 👥 Multiplayer
- Real-time multiplayer with Socket.IO
- See other players moving in real-time
- Player count display
- Unique colors for each player
- Your player has a golden border

### 🎮 Controls
- **WASD** or **Arrow Keys**: Move your character
- **E**: Open/close shop
- Collect resources by walking over them

## Installation

```bash
npm install
```

## Running the Game

```bash
node server.js
```

Then open your browser and navigate to:
```
http://localhost:3000/game.html
```

## Testing Multiplayer

Open multiple browser tabs or windows with the same URL to test multiplayer functionality. Each tab will represent a different player.

## Game Mechanics

### Survival Stats Degradation
- **Hunger**: Decreases by 0.05 per tick (~3 per minute)
- **Thirst**: Decreases by 0.08 per tick (~4.8 per minute)
- **Health**: Decreases by 0.1 per tick when hunger or thirst < 20

### Resource Spawning
- Maximum 15 resources on the map at once
- New resources spawn periodically
- Resources respawn 2 seconds after collection

### Death
When your health reaches 0, you die and must refresh the page to respawn.

## Technical Details

- **Backend**: Node.js + Express + Socket.IO
- **Frontend**: HTML5 Canvas + Vanilla JavaScript
- **Real-time Communication**: WebSocket via Socket.IO
- **Game Loop**: 100ms tick rate (10 updates per second)
- **Rendering**: 60 FPS using requestAnimationFrame

## Project Structure

```
/vercel/sandbox/
├── server.js          # Game server with Socket.IO
├── game.html          # Game interface
├── game.js            # Client-side game logic
├── package.json       # Dependencies
└── README.md          # This file
```

## Future Enhancements

- Player chat system
- Leaderboard
- Different game modes
- Power-ups and special abilities
- Larger world with camera following
- Inventory system
- Player vs Player combat
- Teams and alliances

Enjoy the game! 🎮
