# ⌛ Chronicle Royale: The Changing of Time

**Chronicle Royale** is a high-octane, top-down Battle Royale game where the world's era shifts dynamically. Survival isn't just about outshooting your opponents—it's about adapting to the flow of time itself.

## 🌟 Core Concept: "The Changing of Time"

The battlefield is unstable. Every 30 seconds, a temporal shift occurs, transforming the environment, your equipment, and the nature of combat.

1.  **PREHISTORIC**: Fight with crude stone spears and bone shards in a barren, rocky landscape.
2.  **MEDIEVAL**: Siege your foes with heavy crossbows and throwing axes among stone turrets and thatched cottages.
3.  **MODERN**: Engage in urban warfare using assault rifles and sniper optics in a concrete jungle.
4.  **FUTURE**: Wield neon-pulse cannons and singularity launchers on a digitized circuit-board grid.
5.  **THE COLLAPSE**: If the timeline reaches its limit, a meteor shower triggers a final survival phase.

## 🎮 How to Play

### Controls
- **WASD / Arrow Keys**: Move your character.
- **Mouse Movement**: Aim your weapon.
- **Space / Left Click**: Fire your equipped weapon.
- **1, 2, 3, 4 Keys / Mouse Wheel**: Switch between weapons in your current era's inventory.

### Objectives
- **Stay in the Zone**: The temporal rift is shrinking. Stay inside the circle to avoid taking continuous damage.
- **Eliminate Rivals**: Defeat agents from other timelines to increase your score.
- **Adapt to Eras**: Each era transition resets your inventory. Learn the fire rates and projectile speeds of new weapons instantly.

## 🤖 AI Features

Chronicle Royale leverages the **Google Gemini API** to create a living, reactive world:

- **The Time Oracle**: Dynamic, cinematic narrations accompany every era shift, describing the transition in real-time.
- **Cynical AI Commentator**: Get one-line sarcastic survival tips based on your current health, kills, and era.
- **Temporal Proceduralism**: Environment textures and obstacles are influenced by deterministic logic to ensure every "time" feels unique yet consistent.

## 🛠️ Technical Implementation

- **Frontend**: React with TypeScript.
- **Rendering**: High-performance HTML5 Canvas API for smooth 60FPS gameplay and complex particle systems.
- **Styling**: Tailwind CSS for a sleek, futuristic UI.
- **AI Integration**: `@google/genai` using the `gemini-3-flash-preview` model for low-latency text generation.

## 🚀 Setup

1.  Ensure you have an API key from [Google AI Studio](https://aistudio.google.com/).
2.  Set the key in your environment as `API_KEY`.
3.  The application uses ESM modules and imports directly from `esm.sh` for zero-install browser compatibility.

---
*Made with AI*