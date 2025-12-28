
import React, { useEffect, useRef, useState } from 'react';
import { 
  MAP_SIZE, 
  PLAYER_RADIUS, 
  PLAYER_SPEED, 
  WEAPONS, 
  ERA_STYLES, 
  BOT_COUNT, 
  INITIAL_ZONE_RADIUS, 
  ZONE_SHRINK_RATE,
  ERAS_ORDER,
  ERA_DURATION
} from '../constants';
import { Era, Player, Projectile, Position, Weapon } from '../types';

interface Particle {
  pos: Position;
  vel: Position;
  life: number;
  size: number;
  color: string;
}

interface Shard {
  pos: Position;
  vel: Position;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface DamageIndicator {
  angle: number;
  life: number; // 1 to 0
}

interface GameCanvasProps {
  onGameOver: (winnerName: string) => void;
  onEraChange: (newEra: Era) => void;
  onKill: (kills: number) => void;
}

// Deterministic random for map generation consistency
const pseudoRandom = (x: number, y: number) => {
  return Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
};

const GameCanvas: React.FC<GameCanvasProps> = ({ onGameOver, onEraChange, onKill }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const countdownTextRef = useRef<HTMLSpanElement>(null);
  const countdownBoxRef = useRef<HTMLDivElement>(null);
  
  // Game State Refs
  const playersRef = useRef<Player[]>([]);
  const projectilesRef = useRef<Projectile[]>([]);
  const eraRef = useRef<Era>(Era.PREHISTORIC);
  const zoneRadiusRef = useRef<number>(INITIAL_ZONE_RADIUS);
  const keysPressed = useRef<Record<string, boolean>>({});
  const mousePos = useRef<Position>({ x: 0, y: 0 });
  const lastShotTime = useRef<number>(0);
  const eraStartTime = useRef<number>(Date.now());
  const killsRef = useRef<number>(0);
  const lastFrameTimeRef = useRef<number>(Date.now());

  // Visual Effects Refs
  const transitionTimerRef = useRef<number>(0);
  const shardsRef = useRef<Shard[]>([]);
  const ambientParticlesRef = useRef<Particle[]>([]);
  const rippleRadiusRef = useRef<number>(0);
  const isMeteorShowerRef = useRef<boolean>(false);
  
  // Damage Feedback Refs
  const shakeIntensityRef = useRef<number>(0);
  const playerHitTimerRef = useRef<number>(0);
  const damageIndicatorsRef = useRef<DamageIndicator[]>([]);
  const hitTimestampsRef = useRef<Record<string, number>>({});

  const [localEra, setLocalEra] = useState<Era>(Era.PREHISTORIC);
  const [health, setHealth] = useState(100);
  const [equippedIdx, setEquippedIdx] = useState(0);

  const TRANSITION_DURATION = 1500;

  useEffect(() => {
    const initialEra = Era.PREHISTORIC;
    const initialEraIndex = ERAS_ORDER.indexOf(initialEra);
    const initialWeaponCount = initialEraIndex + 1;

    const mainPlayer: Player = {
      id: 'player_1',
      name: 'Chronos-1',
      pos: { x: MAP_SIZE / 2, y: MAP_SIZE / 2 },
      radius: PLAYER_RADIUS,
      health: 100,
      maxHealth: 100,
      color: '#00FF00',
      inventory: WEAPONS[initialEra].slice(0, initialWeaponCount),
      equippedIndex: 0,
      score: 0,
      isBot: false,
      angle: 0
    };

    const bots: Player[] = Array.from({ length: BOT_COUNT }).map((_, i) => ({
      id: `bot_${i}`,
      name: `Agent ${i + 1}`,
      pos: { 
        x: Math.random() * (MAP_SIZE - 200) + 100, 
        y: Math.random() * (MAP_SIZE - 200) + 100 
      },
      radius: PLAYER_RADIUS,
      health: 100,
      maxHealth: 100,
      color: '#FF4444',
      inventory: WEAPONS[initialEra].slice(0, initialWeaponCount),
      equippedIndex: 0,
      score: 0,
      isBot: true,
      angle: Math.random() * Math.PI * 2
    }));

    playersRef.current = [mainPlayer, ...bots];
    lastFrameTimeRef.current = Date.now();

    // Initialize ambient particles
    for (let i = 0; i < 100; i++) {
      spawnAmbientParticle();
    }
    
    const handleKeyDown = (e: KeyboardEvent) => {
      keysPressed.current[e.key.toLowerCase()] = true;
      const num = parseInt(e.key);
      if (!isNaN(num) && num > 0) {
        const player = playersRef.current.find(p => !p.isBot);
        if (player && player.inventory[num - 1]) {
          player.equippedIndex = num - 1;
          setEquippedIdx(num - 1);
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => keysPressed.current[e.key.toLowerCase()] = false;
    const handleMouseMove = (e: MouseEvent) => {
      if (!canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      mousePos.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const handleWheel = (e: WheelEvent) => {
      const player = playersRef.current.find(p => !p.isBot);
      if (player) {
        const direction = e.deltaY > 0 ? 1 : -1;
        let nextIdx = player.equippedIndex + direction;
        if (nextIdx < 0) nextIdx = player.inventory.length - 1;
        if (nextIdx >= player.inventory.length) nextIdx = 0;
        player.equippedIndex = nextIdx;
        setEquippedIdx(nextIdx);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mousemove', handleMouseMove);
    containerRef.current?.addEventListener('wheel', handleWheel, { passive: true });

    let animationFrameId: number;
    const loop = () => {
      update();
      draw();
      animationFrameId = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousemove', handleMouseMove);
      containerRef.current?.removeEventListener('wheel', handleWheel);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  const spawnAmbientParticle = () => {
    ambientParticlesRef.current.push({
      pos: { x: Math.random() * MAP_SIZE, y: Math.random() * MAP_SIZE },
      vel: { x: (Math.random() - 0.5) * 0.5, y: (Math.random() - 0.5) * 0.5 },
      life: Math.random(),
      size: 1 + Math.random() * 2,
      color: ERA_STYLES[eraRef.current].particleColor
    });
  };

  const spawnMeteor = () => {
    const angle = Math.random() * Math.PI * 2;
    // Spawn somewhat near the player to ensure visibility/danger
    const mainPlayer = playersRef.current.find(p => !p.isBot);
    const targetX = mainPlayer ? mainPlayer.pos.x + (Math.random() - 0.5) * 1000 : Math.random() * MAP_SIZE;
    const targetY = mainPlayer ? mainPlayer.pos.y + (Math.random() - 0.5) * 1000 : Math.random() * MAP_SIZE;
    
    // Spawn from top/sky
    const startX = targetX + (Math.random() - 0.5) * 500;
    const startY = targetY - 1000; 

    const dx = targetX - startX;
    const dy = targetY - startY;
    const dist = Math.sqrt(dx*dx + dy*dy);
    const speed = 25; // Fast

    projectilesRef.current.push({
        id: Math.random().toString(),
        pos: { x: startX, y: startY },
        velocity: { x: (dx/dist)*speed, y: (dy/dist)*speed },
        damage: 999,
        ownerId: 'environment',
        color: '#ff4500', // Orange Red
        era: Era.FUTURE,
        weaponId: 'meteor'
    });
  };

  const triggerTransition = () => {
    transitionTimerRef.current = TRANSITION_DURATION;
    rippleRadiusRef.current = 0;
    for (let i = 0; i < 50; i++) {
      shardsRef.current.push({
        pos: { x: Math.random() * MAP_SIZE, y: Math.random() * MAP_SIZE },
        vel: { x: (Math.random() - 0.5) * 20, y: (Math.random() - 0.5) * 20 },
        life: 1,
        maxLife: 0.5 + Math.random(),
        size: 2 + Math.random() * 4,
        color: i % 2 === 0 ? '#00FFFF' : '#FF00FF'
      });
    }
  };

  const update = () => {
    const players = playersRef.current;
    const mainPlayer = players.find(p => !p.isBot);
    if (!mainPlayer) return;

    const now = Date.now();
    const dt = (now - lastFrameTimeRef.current) / 1000;
    lastFrameTimeRef.current = now;

    const elapsed = (now - eraStartTime.current) / 1000;
    
    // Meteor Shower Logic
    if (isMeteorShowerRef.current) {
        if (countdownTextRef.current) {
            countdownTextRef.current.innerText = "CRITICAL";
            countdownTextRef.current.style.color = '#ef4444';
        }
        if (Math.random() < 0.1) { // 10% chance per frame (approx 6 per sec)
            spawnMeteor();
        }
        shakeIntensityRef.current = Math.max(shakeIntensityRef.current, 5); // Constant rumble
    } else {
        const timeLeft = Math.max(0, ERA_DURATION - elapsed);
        // Update Countdown HUD
        if (countdownTextRef.current) {
            countdownTextRef.current.innerText = timeLeft.toFixed(1);
            if (timeLeft <= 10) {
                countdownTextRef.current.style.color = '#ef4444';
                if (countdownBoxRef.current) {
                    const shake = Math.sin(now / 50) * 2;
                    countdownBoxRef.current.style.transform = `translateX(-50%) translate(${shake}px, ${shake}px)`;
                }
            } else {
                countdownTextRef.current.style.color = ERA_STYLES[eraRef.current].accent;
                if (countdownBoxRef.current) {
                    countdownBoxRef.current.style.transform = `translateX(-50%)`;
                }
            }
        }

        if (elapsed >= ERA_DURATION) {
            if (eraRef.current === Era.FUTURE) {
                // End of timeline - trigger Meteor Shower
                isMeteorShowerRef.current = true;
                // Don't reset time, let it indicate game end phase
            } else {
                const nextIndex = (ERAS_ORDER.indexOf(eraRef.current) + 1) % ERAS_ORDER.length;
                const nextEra = ERAS_ORDER[nextIndex];
                const nextWeaponCount = nextIndex + 1;

                eraRef.current = nextEra;
                setLocalEra(nextEra);
                onEraChange(nextEra);
                eraStartTime.current = now;
                triggerTransition();
                
                players.forEach(p => {
                    p.inventory = WEAPONS[nextEra].slice(0, nextWeaponCount);
                    if (p.equippedIndex >= p.inventory.length) {
                        p.equippedIndex = 0;
                        if (!p.isBot) setEquippedIdx(0);
                    }
                });
            }
        }
    }

    // Update Feedback Effects
    if (shakeIntensityRef.current > 0) shakeIntensityRef.current *= 0.9;
    if (playerHitTimerRef.current > 0) playerHitTimerRef.current -= 16.67;
    damageIndicatorsRef.current = damageIndicatorsRef.current.filter(di => {
      di.life -= 0.02;
      return di.life > 0;
    });

    if (transitionTimerRef.current > 0) {
      transitionTimerRef.current -= 16.67;
      rippleRadiusRef.current += 30;
    }

    // Update Ambient Particles
    ambientParticlesRef.current.forEach(p => {
      p.pos.x += p.vel.x;
      p.pos.y += p.vel.y;
      p.life -= 0.001;
      if (p.life <= 0) {
        p.pos = { x: Math.random() * MAP_SIZE, y: Math.random() * MAP_SIZE };
        p.life = 1;
        p.color = ERA_STYLES[eraRef.current].particleColor;
      }
    });

    shardsRef.current = shardsRef.current.filter(s => {
      s.pos.x += s.vel.x;
      s.pos.y += s.vel.y;
      s.life -= 0.02;
      return s.life > 0;
    });

    zoneRadiusRef.current = Math.max(100, zoneRadiusRef.current - (ZONE_SHRINK_RATE / 60));

    let dx = 0, dy = 0;
    if (keysPressed.current['w'] || keysPressed.current['arrowup']) dy -= 1;
    if (keysPressed.current['s'] || keysPressed.current['arrowdown']) dy += 1;
    if (keysPressed.current['a'] || keysPressed.current['arrowleft']) dx -= 1;
    if (keysPressed.current['d'] || keysPressed.current['arrowright']) dx += 1;

    if (dx !== 0 || dy !== 0) {
      const length = Math.sqrt(dx * dx + dy * dy);
      const speed = transitionTimerRef.current > 0 ? PLAYER_SPEED * 0.3 : PLAYER_SPEED;
      mainPlayer.pos.x += (dx / length) * speed;
      mainPlayer.pos.y += (dy / length) * speed;
    }

    mainPlayer.pos.x = Math.max(PLAYER_RADIUS, Math.min(MAP_SIZE - PLAYER_RADIUS, mainPlayer.pos.x));
    mainPlayer.pos.y = Math.max(PLAYER_RADIUS, Math.min(MAP_SIZE - PLAYER_RADIUS, mainPlayer.pos.y));

    if (canvasRef.current) {
      const centerX = canvasRef.current.width / 2;
      const centerY = canvasRef.current.height / 2;
      mainPlayer.angle = Math.atan2(mousePos.current.y - centerY, mousePos.current.x - centerX);
    }

    const weapon = mainPlayer.inventory[mainPlayer.equippedIndex];
    if (keysPressed.current[' '] || keysPressed.current['click']) {
      if (now - lastShotTime.current > weapon.cooldown) {
        shoot(mainPlayer, weapon);
        lastShotTime.current = now;
      }
    }

    players.forEach(p => {
      if (!p.isBot) return;
      const centerDist = Math.sqrt(Math.pow(p.pos.x - MAP_SIZE/2, 2) + Math.pow(p.pos.y - MAP_SIZE/2, 2));
      const speedMult = transitionTimerRef.current > 0 ? 0.1 : 1;
      if (centerDist > zoneRadiusRef.current * 0.8) {
        const toCenterX = (MAP_SIZE/2 - p.pos.x) / centerDist;
        const toCenterY = (MAP_SIZE/2 - p.pos.y) / centerDist;
        p.pos.x += toCenterX * (PLAYER_SPEED * 0.5 * speedMult);
        p.pos.y += toCenterY * (PLAYER_SPEED * 0.5 * speedMult);
      } else {
        p.pos.x += Math.cos(p.angle) * (PLAYER_SPEED * 0.3 * speedMult);
        p.pos.y += Math.sin(p.angle) * (PLAYER_SPEED * 0.3 * speedMult);
      }
      const distToPlayer = Math.sqrt(Math.pow(p.pos.x - mainPlayer.pos.x, 2) + Math.pow(p.pos.y - mainPlayer.pos.y, 2));
      if (distToPlayer < 400) {
        p.angle = Math.atan2(mainPlayer.pos.y - p.pos.y, mainPlayer.pos.x - p.pos.x);
        if (Math.random() < 0.02 && transitionTimerRef.current <= 0) shoot(p, p.inventory[p.equippedIndex]);
      } else if (Math.random() < 0.01) p.angle += (Math.random() - 0.5) * 0.5;
    });

    projectilesRef.current.forEach((proj, idx) => {
      proj.pos.x += proj.velocity.x;
      proj.pos.y += proj.velocity.y;
      players.forEach(p => {
        if (p.id === proj.ownerId) return;
        const dist = Math.sqrt(Math.pow(p.pos.x - proj.pos.x, 2) + Math.pow(p.pos.y - proj.pos.y, 2));
        if (dist < p.radius + 5) { // Hitbox
          hitTimestampsRef.current[p.id] = now;
          
          if (p.id === 'player_1') {
            const damageToTake = proj.weaponId === 'meteor' ? proj.damage : 3;
            p.health -= damageToTake;

            shakeIntensityRef.current = 15;
            playerHitTimerRef.current = 200;
            const hitAngle = Math.atan2(proj.pos.y - p.pos.y, proj.pos.x - p.pos.x);
            damageIndicatorsRef.current.push({ angle: hitAngle, life: 1.0 });
          } else {
            p.health -= proj.damage;
          }

          projectilesRef.current.splice(idx, 1);
          if (p.health <= 0 && proj.ownerId === 'player_1') {
            killsRef.current++;
            onKill(killsRef.current);
          }
        }
      });
      if (proj.pos.x < 0 || proj.pos.x > MAP_SIZE || proj.pos.y < 0 || proj.pos.y > MAP_SIZE) projectilesRef.current.splice(idx, 1);
    });

    playersRef.current = players.filter(p => {
      const distFromCenter = Math.sqrt(Math.pow(p.pos.x - MAP_SIZE/2, 2) + Math.pow(p.pos.y - MAP_SIZE/2, 2));
      if (distFromCenter > zoneRadiusRef.current) {
        if (p.id !== 'player_1') {
          p.health -= 0.5; // High damage for bots outside zone
          if (Math.random() < 0.1) hitTimestampsRef.current[p.id] = now;
        } else {
          // 1% per second damage for player (1 HP/sec)
          // We calculated dt (seconds elapsed since last frame) earlier
          p.health -= 1 * dt; 
          
          // Visual feedback for zone damage (subtle pulse if not already hit recently)
          if (playerHitTimerRef.current <= 0) {
            playerHitTimerRef.current = 50; 
          }
        }
      }
      return p.health > 0;
    });

    const stillAlive = playersRef.current.find(p => p.id === 'player_1');
    if (!stillAlive) {
        if (isMeteorShowerRef.current) onGameOver("The Timeline Collapsed.");
        else onGameOver("You were lost in time.");
    } else if (playersRef.current.length === 1 && !isMeteorShowerRef.current) {
        // If bots are dead BEFORE meteor shower, normal win.
        onGameOver("Temporal Champion!");
    }
    // Note: If meteor shower is active, we let the player try to survive until they die (Timeline Collapsed)
    // or we could add a timer to win 'Survival Mode'. For now, let's make it a 'End of Game' event where you eventually lose 
    // or we could trigger win if they survive 30s of meteors.
    // Let's implement: If player survives 30s of meteor shower, they win "Survivor of the End".
    
    if (isMeteorShowerRef.current && elapsed > ERA_DURATION + 30) {
         if (stillAlive) onGameOver("Survivor of the End");
    }

    setHealth(Math.ceil(mainPlayer.health));
  };

  const shoot = (p: Player, w: Weapon) => {
    if (!w.projectileSpeed) return;
    const proj: Projectile = {
      id: Math.random().toString(),
      pos: { ...p.pos },
      velocity: { x: Math.cos(p.angle) * w.projectileSpeed, y: Math.sin(p.angle) * w.projectileSpeed },
      damage: w.damage,
      ownerId: p.id,
      color: w.color,
      era: eraRef.current,
      weaponId: w.id // Store weapon ID to render correct visual
    };
    projectilesRef.current.push(proj);
  };

  const drawProjectileVisuals = (ctx: CanvasRenderingContext2D, proj: Projectile) => {
    // METEOR VISUALS
    if (proj.weaponId === 'meteor') {
        ctx.fillStyle = '#ff4500';
        ctx.shadowBlur = 20;
        ctx.shadowColor = '#ff4500';
        ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI*2); ctx.fill();
        ctx.shadowBlur = 0;
        
        // Trail
        ctx.fillStyle = 'rgba(255, 69, 0, 0.4)';
        ctx.beginPath();
        ctx.moveTo(0, 5);
        ctx.lineTo(-40, 0);
        ctx.lineTo(0, -5);
        ctx.fill();
        return;
    }

    ctx.fillStyle = proj.color;
    ctx.strokeStyle = proj.color;
    ctx.lineWidth = 2;

    switch(proj.weaponId) {
        // --- PREHISTORIC ---
        case 'stone_spear':
        case 'javelin': // Similar logic for Medieval javelin
            ctx.beginPath();
            ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.stroke(); // Shaft
            ctx.beginPath();
            ctx.moveTo(10, -3); ctx.lineTo(18, 0); ctx.lineTo(10, 3); ctx.fill(); // Tip
            break;
        case 'bone_shard':
            // Rotating irregular shape (using position sum as seed for pseudo-rotation effect)
            ctx.rotate(Date.now() / 100); 
            ctx.beginPath();
            ctx.moveTo(5, 0); ctx.lineTo(-3, 4); ctx.lineTo(-5, -2); ctx.lineTo(2, -4);
            ctx.closePath(); ctx.fill();
            break;
        case 'obsidian_dagger':
            ctx.beginPath();
            ctx.moveTo(10, 0); ctx.lineTo(-5, 4); ctx.lineTo(-5, -4);
            ctx.closePath(); ctx.fill();
            break;
        case 'sling_stone':
            ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI*2); ctx.fill();
            break;

        // --- MEDIEVAL ---
        case 'longbow':
        case 'crossbow':
            const len = proj.weaponId === 'longbow' ? 15 : 10;
            ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(len, 0); ctx.stroke(); // Shaft
            ctx.beginPath(); ctx.moveTo(len, -2); ctx.lineTo(len+4, 0); ctx.lineTo(len, 2); ctx.fill(); // Tip
            // Fletching
            ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(-len-3, -3); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(-len-3, 3); ctx.stroke();
            break;
        case 'throwing_axe':
             // Spinning axe
             ctx.rotate(Date.now() / 50); 
             ctx.fillStyle = '#9ca3af'; // Blade color
             ctx.beginPath(); ctx.arc(0, -5, 8, 0, Math.PI, false); ctx.lineTo(0, 5); ctx.arc(0, 5, 8, Math.PI, 0, false); ctx.fill();
             ctx.fillStyle = '#4b2c20'; // Handle
             ctx.fillRect(-2, -6, 4, 12);
             break;

        // --- MODERN ---
        case 'assault_rifle':
        case 'precision_sniper':
        case 'magnum':
            // Bullet shape
            const bLen = proj.weaponId === 'precision_sniper' ? 12 : (proj.weaponId === 'magnum' ? 8 : 6);
            const bWid = proj.weaponId === 'magnum' ? 4 : 2;
            ctx.fillStyle = '#fcd34d'; // Brass
            ctx.fillRect(-bLen, -bWid/2, bLen*2, bWid);
            break;
        case 'tactical_shotgun':
            // Buckshot cluster
            ctx.fillStyle = '#fca5a5';
            ctx.beginPath(); ctx.arc(4, 0, 2, 0, Math.PI*2); ctx.fill();
            ctx.beginPath(); ctx.arc(-2, -3, 2, 0, Math.PI*2); ctx.fill();
            ctx.beginPath(); ctx.arc(-2, 3, 2, 0, Math.PI*2); ctx.fill();
            break;

        // --- FUTURE ---
        case 'pulse_cannon':
            ctx.shadowBlur = 10; ctx.shadowColor = proj.color;
            ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI*2); ctx.fill();
            ctx.shadowBlur = 0;
            break;
        case 'plasma_rifle':
            ctx.shadowBlur = 5; ctx.shadowColor = proj.color;
            ctx.beginPath(); ctx.roundRect(-8, -3, 16, 6, 3); ctx.fill();
            ctx.shadowBlur = 0;
            break;
        case 'ion_blaster':
            ctx.shadowBlur = 8; ctx.shadowColor = proj.color;
            ctx.strokeStyle = proj.color;
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI*2); ctx.stroke();
            ctx.shadowBlur = 0;
            break;
        case 'singularity_cannon':
            ctx.fillStyle = '#000';
            ctx.strokeStyle = '#8b5cf6';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI*2); ctx.fill(); ctx.stroke();
            // Implosion particles
            ctx.fillStyle = '#8b5cf6';
            for(let i=0; i<3; i++) {
                const a = (Date.now()/100 + i*2) % (Math.PI*2);
                ctx.beginPath(); ctx.arc(Math.cos(a)*12, Math.sin(a)*12, 2, 0, Math.PI*2); ctx.fill();
            }
            break;
        
        default:
            ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
            break;
    }
  };

  const drawEnvironment = (ctx: CanvasRenderingContext2D, style: any, currentEra: Era, camX: number, camY: number, width: number, height: number) => {
    // Fill background
    ctx.fillStyle = style.bg;
    ctx.fillRect(0, 0, MAP_SIZE, MAP_SIZE);

    const viewLeft = Math.max(0, camX - 100);
    const viewTop = Math.max(0, camY - 100);
    const viewRight = Math.min(MAP_SIZE, camX + width + 100);
    const viewBottom = Math.min(MAP_SIZE, camY + height + 100);

    ctx.save();
    
    switch (currentEra) {
      case Era.PREHISTORIC: {
        // Subtle Stone Texture Layer
        const textureGrid = 100;
        const texStartX = Math.floor(viewLeft / textureGrid) * textureGrid;
        const texStartY = Math.floor(viewTop / textureGrid) * textureGrid;

        for (let x = texStartX; x < viewRight; x += textureGrid) {
          for (let y = texStartY; y < viewBottom; y += textureGrid) {
            const seed = pseudoRandom(x, y);
            // Subtle rocky texture
            if (seed > 0.4) {
              ctx.fillStyle = `rgba(255, 255, 255, ${0.02 + (seed - 0.4) * 0.05})`;
              ctx.beginPath();
              ctx.moveTo(x + seed * 20, y + seed * 10);
              ctx.lineTo(x + textureGrid - seed * 10, y + textureGrid * 0.2);
              ctx.lineTo(x + textureGrid * 0.6, y + textureGrid * 0.8);
              ctx.fill();
            }
            // Pebbles
            if (seed < 0.3) {
              ctx.fillStyle = 'rgba(150, 150, 150, 0.2)';
              ctx.beginPath();
              ctx.arc(x + textureGrid * seed, y + textureGrid * (1-seed), 2 + seed * 3, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        const cellSize = 150;
        const startX = Math.floor(viewLeft / cellSize) * cellSize;
        const startY = Math.floor(viewTop / cellSize) * cellSize;
        
        // Organic terrain
        for (let x = startX; x < viewRight; x += cellSize) {
            for (let y = startY; y < viewBottom; y += cellSize) {
                const seed = pseudoRandom(x, y);
                if (seed < 0.3) { // Boulders/Rocks (Previously Trees)
                    ctx.fillStyle = '#44403c'; // Stone Grey
                    const size = 30 + seed * 50;
                    ctx.beginPath();
                    // More irregular rock shape
                    ctx.ellipse(x + cellSize/2, y + cellSize/2, size, size * 0.8, seed * Math.PI, 0, Math.PI*2);
                    ctx.fill();
                    
                    ctx.fillStyle = '#57534e'; // Stone Highlight
                    ctx.beginPath();
                    ctx.arc(x + cellSize/2 - 10, y + cellSize/2 - 10, size * 0.4, 0, Math.PI * 2);
                    ctx.fill();
                } else if (seed > 0.85) { // Small Rock clusters
                     ctx.fillStyle = '#292524';
                     ctx.beginPath();
                     ctx.ellipse(x + cellSize/2, y + cellSize/2, 30, 20, seed * Math.PI, 0, Math.PI*2);
                     ctx.fill();
                } else if (seed > 0.4 && seed < 0.45) { // Tar Pits / Dark Pools
                     ctx.fillStyle = '#0c0a09';
                     ctx.beginPath();
                     ctx.ellipse(x + cellSize/2, y + cellSize/2, 50, 30, seed * Math.PI, 0, Math.PI*2);
                     ctx.fill();
                }
            }
        }
        // Canyon/River trace
        ctx.strokeStyle = '#292524';
        ctx.lineWidth = 80;
        ctx.lineCap = 'round';
        ctx.beginPath();
        const riverFreq = 0.002;
        for (let i = Math.max(0, viewLeft); i < viewRight; i+=50) {
             const riverY = (MAP_SIZE/2) + Math.sin(i * riverFreq) * 600 + Math.cos(i * riverFreq * 2.3) * 200;
             if (i === Math.max(0, viewLeft)) ctx.moveTo(i, riverY);
             else ctx.lineTo(i, riverY);
        }
        ctx.stroke();
        break;
      }
      
      case Era.MEDIEVAL: {
        const blockSize = 200;
        const startX = Math.floor(viewLeft / blockSize) * blockSize;
        const startY = Math.floor(viewTop / blockSize) * blockSize;

        // --- ROADS & GROUND ---
        
        // 1. Secondary Road Network (Grid)
        ctx.fillStyle = '#4a3c2f'; // Darker dirt for secondary roads
        const roadWidth = 40;
        
        // Vertical secondary roads
        for (let x = startX; x < viewRight; x += blockSize) {
            if (Math.abs(x - MAP_SIZE/2) > 100) { // Avoid main road
                 ctx.fillRect(x - roadWidth/2, viewTop, roadWidth, height + 200); 
            }
        }
        // Horizontal secondary roads
        for (let y = startY; y < viewBottom; y += blockSize) {
            if (Math.abs(y - MAP_SIZE/2) > 100) {
                ctx.fillRect(viewLeft, y - roadWidth/2, width + 200, roadWidth);
            }
        }

        // 2. Main Crossroads (Cobblestone/Paved look)
        ctx.fillStyle = '#5c4d3c'; // Main road dirt base
        ctx.fillRect(0, MAP_SIZE/2 - 70, MAP_SIZE, 140);
        ctx.fillRect(MAP_SIZE/2 - 70, 0, 140, MAP_SIZE);
        
        // Add Cobblestone detail to main road
        ctx.fillStyle = 'rgba(0,0,0,0.15)';
        const stoneSize = 30;
        // Optimization: Only draw stones in view
        const stoneStartX = Math.floor(viewLeft / stoneSize) * stoneSize;
        const stoneStartY = Math.floor(viewTop / stoneSize) * stoneSize;
        
        // Horizontal Main Road Stones
        if (Math.abs(viewTop + height/2 - MAP_SIZE/2) < height/2 + 70) {
             const roadTop = MAP_SIZE/2 - 70;
             const roadBottom = MAP_SIZE/2 + 70;
             for (let x = stoneStartX; x < viewRight; x += stoneSize) {
                 for (let y = Math.max(stoneStartY, roadTop); y < Math.min(viewBottom, roadBottom); y += stoneSize) {
                     if (pseudoRandom(x, y) > 0.3) ctx.fillRect(x+2, y+2, stoneSize-4, stoneSize-4);
                 }
             }
        }
        // Vertical Main Road Stones
        if (Math.abs(viewLeft + width/2 - MAP_SIZE/2) < width/2 + 70) {
             const roadLeft = MAP_SIZE/2 - 70;
             const roadRight = MAP_SIZE/2 + 70;
             for (let x = Math.max(stoneStartX, roadLeft); x < Math.min(viewRight, roadRight); x += stoneSize) {
                 for (let y = stoneStartY; y < viewBottom; y += stoneSize) {
                     if (pseudoRandom(x, y) > 0.3) ctx.fillRect(x+2, y+2, stoneSize-4, stoneSize-4);
                 }
             }
        }

        // --- STRUCTURES & BLOCK CONTENT ---
        for (let x = startX; x < viewRight; x += blockSize) {
          for (let y = startY; y < viewBottom; y += blockSize) {
            const seed = pseudoRandom(x, y);
            const centerX = x + blockSize/2;
            const centerY = y + blockSize/2;
            
            // Avoid drawing on main roads
            if (Math.abs(centerX - MAP_SIZE/2) < 160 || Math.abs(centerY - MAP_SIZE/2) < 160) continue;

            // Draw connecting path from structure center to grid road
            ctx.fillStyle = '#6d5a45'; // Path leading to house/structure
            
            if (seed < 0.25) { // Wooden House
                // Path to road (connect to bottom edge of cell)
                ctx.fillRect(centerX - 10, centerY, 20, blockSize/2); 

                // House Base Shadow
                ctx.fillStyle = 'rgba(0,0,0,0.3)';
                ctx.fillRect(x + 25, y + 25, blockSize - 50, blockSize - 50);

                // House Body
                ctx.fillStyle = '#4e342e'; // Dark Wood
                ctx.fillRect(x + 30, y + 30, blockSize - 60, blockSize - 60);

                // Thatched Roof
                ctx.fillStyle = '#d4a373'; // Light Straw
                ctx.beginPath();
                ctx.moveTo(x + 20, y + 30);
                ctx.lineTo(centerX, y + 10);
                ctx.lineTo(x + blockSize - 20, y + 30);
                ctx.fill();
                
                // Roof Slopes
                ctx.fillStyle = '#c59260'; // Darker Straw
                ctx.fillRect(x + 25, y + 30, (blockSize - 50)/2, blockSize - 60);
                ctx.fillStyle = '#e6b88a'; // Lit Straw
                ctx.fillRect(centerX, y + 30, (blockSize - 50)/2, blockSize - 60);
                
                // Ridge
                ctx.fillStyle = '#8d6e63';
                ctx.fillRect(centerX - 3, y + 10, 6, blockSize - 40);

            } else if (seed >= 0.25 && seed < 0.45) { // Stone Turret
                // Path surrounding it
                ctx.fillStyle = '#78716c';
                ctx.beginPath(); ctx.arc(centerX, centerY, 60, 0, Math.PI*2); ctx.fill();

                // Base shadow
                ctx.fillStyle = 'rgba(0,0,0,0.4)';
                ctx.beginPath(); ctx.arc(centerX + 5, centerY + 5, 45, 0, Math.PI*2); ctx.fill();

                // Tower Base
                ctx.fillStyle = '#57534e'; // Stone Grey
                ctx.beginPath(); ctx.arc(centerX, centerY, 40, 0, Math.PI*2); ctx.fill();
                
                // Inner floor
                ctx.fillStyle = '#44403c';
                ctx.beginPath(); ctx.arc(centerX, centerY, 30, 0, Math.PI*2); ctx.fill();

                // Crenellations
                ctx.fillStyle = '#a8a29e'; // Lighter stone top
                const numCrenels = 8;
                for(let i=0; i<numCrenels; i++) {
                    const angle = (i / numCrenels) * Math.PI * 2;
                    ctx.save();
                    ctx.translate(centerX, centerY);
                    ctx.rotate(angle);
                    ctx.fillRect(28, -6, 12, 12);
                    ctx.restore();
                }

            } else if (seed >= 0.45 && seed < 0.6) { // Market Stall
                // Dirt patch
                ctx.fillStyle = '#5c4d3c';
                ctx.fillRect(x + 20, y + 20, blockSize - 40, blockSize - 40);

                // Table
                ctx.fillStyle = '#5d4037';
                ctx.fillRect(x + 40, y + 60, blockSize - 80, blockSize - 100);

                // Awning
                const stripeWidth = 15;
                const colors = seed < 0.52 ? ['#b91c1c', '#fecaca'] : ['#1e3a8a', '#bfdbfe']; // Red or Blue
                
                for(let i=0; i < blockSize - 60; i += stripeWidth) {
                   ctx.fillStyle = (i/stripeWidth) % 2 === 0 ? colors[0] : colors[1];
                   ctx.fillRect(x + 30 + i, y + 40, stripeWidth, blockSize - 80);
                }
                
                // Wooden poles
                ctx.fillStyle = '#3e2723';
                ctx.fillRect(x + 30, y + 40, 5, blockSize - 80);
                ctx.fillRect(x + blockSize - 35, y + 40, 5, blockSize - 80);

            } else if (seed >= 0.6 && seed < 0.8) { // Farming Patch
                // Fence around
                ctx.strokeStyle = '#5d4037';
                ctx.lineWidth = 3;
                ctx.strokeRect(x + 15, y + 15, blockSize - 30, blockSize - 30);
                
                ctx.fillStyle = '#3f2e05'; // Dark earth
                ctx.fillRect(x + 15, y + 15, blockSize - 30, blockSize - 30);
                
                // Crops
                ctx.fillStyle = seed < 0.7 ? '#eab308' : '#166534'; // Wheat or Green
                ctx.lineWidth = 4;
                ctx.strokeStyle = ctx.fillStyle;
                ctx.beginPath();
                for(let row=25; row<blockSize-25; row+=12) {
                    ctx.moveTo(x + 20, y + row);
                    ctx.lineTo(x + blockSize - 20, y + row);
                }
                ctx.stroke();

            } else { // Well / Plaza
                // Plaza ground - Cobblestone
                ctx.fillStyle = '#57534e';
                ctx.fillRect(x + 10, y + 10, blockSize - 20, blockSize - 20);
                
                // Stones
                ctx.fillStyle = 'rgba(0,0,0,0.2)';
                for(let cx = x+15; cx < x + blockSize - 25; cx += 20) {
                     for(let cy = y+15; cy < y + blockSize - 25; cy += 20) {
                         if(pseudoRandom(cx, cy) > 0.4) ctx.fillRect(cx, cy, 10, 10);
                     }
                }

                // Well in center
                ctx.fillStyle = '#0ea5e9'; // Water
                ctx.beginPath(); ctx.arc(centerX, centerY, 15, 0, Math.PI*2); ctx.fill();
                
                // Well wall
                ctx.strokeStyle = '#a8a29e';
                ctx.lineWidth = 8;
                ctx.beginPath(); ctx.arc(centerX, centerY, 15, 0, Math.PI*2); ctx.stroke();
                
                // Wooden structure
                ctx.fillStyle = '#3e2723';
                ctx.fillRect(centerX - 20, centerY - 25, 5, 50);
                ctx.fillRect(centerX + 15, centerY - 25, 5, 50);
                ctx.fillRect(centerX - 20, centerY - 25, 40, 5); // top beam
                
                // Roof of well
                ctx.fillStyle = '#8d6e63';
                ctx.beginPath();
                ctx.moveTo(centerX - 25, centerY - 25);
                ctx.lineTo(centerX, centerY - 40);
                ctx.lineTo(centerX + 25, centerY - 25);
                ctx.fill();
            }
          }
        }
        break;
      }

      case Era.MODERN: {
        const cityBlock = 300;
        const roadWidth = 60;
        const startX = Math.floor(viewLeft / cityBlock) * cityBlock;
        const startY = Math.floor(viewTop / cityBlock) * cityBlock;

        // Roads are the gaps between blocks, which are the background color
        
        for (let x = startX; x < viewRight; x += cityBlock) {
          for (let y = startY; y < viewBottom; y += cityBlock) {
             const seed = pseudoRandom(x, y);
             const blockX = x + roadWidth/2;
             const blockY = y + roadWidth/2;
             const blockW = cityBlock - roadWidth;
             const blockH = cityBlock - roadWidth;
             
             // Sidewalk
             ctx.fillStyle = '#525252';
             ctx.fillRect(blockX, blockY, blockW, blockH);
             
             // Inner content
             const innerX = blockX + 10;
             const innerY = blockY + 10;
             const innerW = blockW - 20;
             const innerH = blockH - 20;
             
             if (seed < 0.2) { // Park
                 ctx.fillStyle = '#2e7d32';
                 ctx.fillRect(innerX, innerY, innerW, innerH);
                 ctx.fillStyle = '#81c784';
                 ctx.beginPath(); ctx.arc(innerX + innerW/2, innerY + innerH/2, 20, 0, Math.PI*2); ctx.fill();
             } else if (seed < 0.6) { // Building
                 ctx.fillStyle = '#37474f';
                 ctx.fillRect(innerX, innerY, innerW, innerH);
                 ctx.fillStyle = '#263238'; // Roof detail
                 ctx.fillRect(innerX + 20, innerY + 20, innerW - 40, innerH - 40);
                 // AC units
                 ctx.fillStyle = '#90a4ae';
                 if (seed < 0.4) ctx.fillRect(innerX + 30, innerY + 30, 20, 20);
             } else { // Parking Lot
                 ctx.fillStyle = '#424242';
                 ctx.fillRect(innerX, innerY, innerW, innerH);
                 ctx.fillStyle = '#e0e0e0';
                 for(let k=10; k<innerH-10; k+=25) ctx.fillRect(innerX + 10, innerY + k, 15, 2);
                 for(let k=10; k<innerH-10; k+=25) ctx.fillRect(innerX + innerW - 25, innerY + k, 15, 2);
             }
          }
        }
        
        // Road Markings
        ctx.strokeStyle = '#9ca3af';
        ctx.setLineDash([20, 30]);
        ctx.lineWidth = 2;
        for (let x = startX; x < viewRight; x += cityBlock) {
             const centerX = x;
             ctx.beginPath(); ctx.moveTo(centerX, viewTop); ctx.lineTo(centerX, viewBottom); ctx.stroke();
        }
        for (let y = startY; y < viewBottom; y += cityBlock) {
             const centerY = y;
             ctx.beginPath(); ctx.moveTo(viewLeft, centerY); ctx.lineTo(viewRight, centerY); ctx.stroke();
        }
        ctx.setLineDash([]);
        break;
      }

      case Era.FUTURE: {
         const gridSize = 80;
         const startX = Math.floor(viewLeft / gridSize) * gridSize;
         const startY = Math.floor(viewTop / gridSize) * gridSize;

         // Grid Lines
         ctx.strokeStyle = 'rgba(34, 211, 238, 0.15)'; // Cyan faint
         ctx.lineWidth = 2;
         
         ctx.beginPath();
         for (let x = startX; x < viewRight; x += gridSize) {
            ctx.moveTo(x, viewTop); ctx.lineTo(x, viewBottom);
         }
         for (let y = startY; y < viewBottom; y += gridSize) {
            ctx.moveTo(viewLeft, y); ctx.lineTo(viewRight, y);
         }
         ctx.stroke();

         // Major Grid Lines
         ctx.strokeStyle = style.accent; // Cyan strong
         ctx.lineWidth = 1;
         ctx.shadowBlur = 10;
         ctx.shadowColor = style.accent;
         ctx.globalAlpha = 0.5;
         
         ctx.beginPath();
         for (let x = startX; x < viewRight; x += gridSize) {
            if (x % (gridSize * 4) === 0) { ctx.moveTo(x, viewTop); ctx.lineTo(x, viewBottom); }
         }
         for (let y = startY; y < viewBottom; y += gridSize) {
            if (y % (gridSize * 4) === 0) { ctx.moveTo(viewLeft, y); ctx.lineTo(viewRight, y); }
         }
         ctx.stroke();
         ctx.globalAlpha = 1;

         // Circuit Nodes
         ctx.fillStyle = style.accent;
         for (let x = startX; x < viewRight; x += gridSize) {
             for (let y = startY; y < viewBottom; y += gridSize) {
                 const seed = pseudoRandom(x, y);
                 if (seed > 0.9) {
                     ctx.fillRect(x - 3, y - 3, 6, 6);
                 }
                 if (seed < 0.05) {
                     // Data tower base
                     ctx.fillStyle = style.secondary;
                     ctx.globalAlpha = 0.3;
                     ctx.beginPath(); ctx.arc(x + gridSize/2, y + gridSize/2, 20, 0, Math.PI*2); ctx.fill();
                     ctx.globalAlpha = 1;
                     ctx.fillStyle = style.accent;
                 }
             }
         }
         ctx.shadowBlur = 0;
         break;
      }
    }
    
    ctx.restore();

    // Ambient Particles
    ambientParticlesRef.current.forEach(p => {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.life * 0.5;
      ctx.beginPath();
      ctx.arc(p.pos.x, p.pos.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  };

  const drawPlayerAvatar = (ctx: CanvasRenderingContext2D, p: Player, currentEra: Era) => {
    const r = p.radius;
    const weapon = p.inventory[p.equippedIndex];
    const isRecentlyHit = (Date.now() - (hitTimestampsRef.current[p.id] || 0)) < 150;

    // Determine primary color (Friend/Foe)
    const baseColor = p.isBot ? '#ef4444' : '#10b981'; // Red vs Emerald Green
    const teamColor = isRecentlyHit ? '#ffffff' : baseColor;

    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    ctx.rotate(p.angle);

    if (isRecentlyHit) {
      ctx.scale(1.1, 1.1);
      ctx.shadowBlur = 15;
      ctx.shadowColor = 'white';
    }

    // --- Draw Weapon (Under Body) ---
    ctx.save();
    // Weapon is held on the right side usually or centered
    ctx.translate(r * 0.6, 10); 
    
    switch (currentEra) {
        case Era.PREHISTORIC:
            // Wooden Club / Spear Shaft
            ctx.fillStyle = '#8B4513';
            ctx.fillRect(0, -4, 40, 8);
            // Stone Tip
            ctx.fillStyle = '#78716c';
            ctx.beginPath(); ctx.moveTo(40, -6); ctx.lineTo(55, 0); ctx.lineTo(40, 6); ctx.fill();
            break;
        case Era.MEDIEVAL:
            // Sword / Crossbow
            ctx.fillStyle = '#525252'; // Steel
            ctx.fillRect(0, -3, 45, 6);
            ctx.fillStyle = '#b45309'; // Hilt/Crossguard
            ctx.fillRect(5, -10, 5, 20);
            break;
        case Era.MODERN:
             // Gun Black
            ctx.fillStyle = '#171717';
            ctx.fillRect(0, -4, 40, 8); // Main body
            ctx.fillStyle = '#404040';
            ctx.fillRect(-5, -4, 15, 8); // Stock
            ctx.fillStyle = '#000';
            ctx.fillRect(40, -2, 5, 4); // Barrel
            break;
        case Era.FUTURE:
            // Laser Gun
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(0, -5, 35, 10);
            // Neon Strip
            ctx.fillStyle = teamColor;
            ctx.shadowBlur = 5; ctx.shadowColor = teamColor;
            ctx.fillRect(5, -1, 25, 2);
            ctx.shadowBlur = 0;
            break;
    }
    ctx.restore();


    // --- Draw Hands ---
    const drawHand = (x: number, y: number) => {
        ctx.fillStyle = currentEra === Era.PREHISTORIC ? '#d6d3d1' : (currentEra === Era.FUTURE ? '#333' : '#1f2937'); 
        ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI*2); ctx.fill();
    };
    drawHand(r * 0.5, 12); // Right hand on weapon
    if (weapon.type !== 'MELEE') drawHand(r * 0.5, -5); // Left hand supporting (if not melee)


    // --- Draw Body/Head ---
    
    switch (currentEra) {
      case Era.PREHISTORIC:
        // Wild Hair / Fur
        ctx.fillStyle = p.isBot ? '#573008' : '#365314'; // Dark fur color
        // Jagged circle
        ctx.beginPath();
        const spikes = 12;
        for(let i=0; i<spikes*2; i++){
            const rad = (i % 2 === 0 ? r : r * 0.8);
            const a = (i / (spikes*2)) * Math.PI * 2;
            ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
        
        // Head/Face center
        ctx.fillStyle = '#e7e5e4'; // Skin
        ctx.beginPath(); ctx.arc(0, 0, r * 0.6, 0, Math.PI*2); ctx.fill();
        
        // War paint
        ctx.fillStyle = teamColor;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.4, 0, Math.PI*2); ctx.fill();
        break;

      case Era.MEDIEVAL:
        // Shoulders (Armor)
        ctx.fillStyle = '#525252';
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI*2); ctx.fill();
        
        // Helmet
        ctx.fillStyle = '#a3a3a3';
        ctx.beginPath(); ctx.arc(0, 0, r * 0.85, 0, Math.PI*2); ctx.fill();
        
        // Plume (Identifier)
        ctx.fillStyle = teamColor;
        ctx.beginPath();
        ctx.moveTo(-5, -5); ctx.lineTo(-15, 0); ctx.lineTo(-5, 5);
        ctx.fill();
        
        // Visor
        ctx.strokeStyle = '#171717';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(12, 0); ctx.lineTo(0, 8); ctx.stroke();
        break;

      case Era.MODERN:
        // Vest/Shoulders
        ctx.fillStyle = p.isBot ? '#450a0a' : '#064e3b'; // Dark team color camo
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI*2); ctx.fill();
        
        // Helmet
        ctx.fillStyle = '#262626';
        ctx.beginPath(); ctx.arc(2, 0, r * 0.75, 0, Math.PI*2); ctx.fill();
        
        // Team Band on Helmet
        ctx.strokeStyle = teamColor;
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(2, 0, r * 0.75, -1, 1); ctx.stroke();
        break;

      case Era.FUTURE:
        // Tech Body
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        // Hexagon
        for (let i = 0; i < 6; i++) {
          ctx.lineTo(r * Math.cos(i * Math.PI / 3), r * Math.sin(i * Math.PI / 3));
        }
        ctx.fill();
        
        // Glowing Circuitry
        ctx.strokeStyle = teamColor;
        ctx.lineWidth = 2;
        ctx.shadowBlur = 10;
        ctx.shadowColor = teamColor;
        ctx.beginPath();
        ctx.moveTo(-10, 0); ctx.lineTo(10, 0);
        ctx.moveTo(0, -10); ctx.lineTo(0, 10);
        ctx.stroke();
        ctx.shadowBlur = 0;
        
        // Eye/Sensor
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(8, 0, 4, 0, Math.PI*2); ctx.fill();
        break;
    }

    ctx.restore();
  };

  const drawScene = (ctx: CanvasRenderingContext2D, camX: number, camY: number, colorOffset: Position = { x: 0, y: 0 }) => {
    ctx.save();
    
    // Apply Screen Shake
    const shakeX = (Math.random() - 0.5) * shakeIntensityRef.current;
    const shakeY = (Math.random() - 0.5) * shakeIntensityRef.current;
    ctx.translate(-camX + colorOffset.x + shakeX, -camY + colorOffset.y + shakeY);

    const style = ERA_STYLES[eraRef.current];
    const width = ctx.canvas.width;
    const height = ctx.canvas.height;
    drawEnvironment(ctx, style, eraRef.current, camX, camY, width, height);

    // Zone Wall
    ctx.beginPath();
    ctx.arc(MAP_SIZE / 2, MAP_SIZE / 2, zoneRadiusRef.current, 0, Math.PI * 2);
    ctx.strokeStyle = style.accent;
    ctx.lineWidth = 10;
    if (eraRef.current === Era.FUTURE) {
      ctx.setLineDash([5, 5]);
      ctx.shadowBlur = 20;
      ctx.shadowColor = style.accent;
    } else if (eraRef.current === Era.MEDIEVAL) {
      ctx.setLineDash([20, 10]);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;

    // Transition Shards
    shardsRef.current.forEach(s => {
      ctx.fillStyle = s.color;
      ctx.globalAlpha = s.life;
      ctx.beginPath();
      ctx.moveTo(s.pos.x, s.pos.y);
      ctx.lineTo(s.pos.x + s.size, s.pos.y + s.size/2);
      ctx.lineTo(s.pos.x, s.pos.y + s.size);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    projectilesRef.current.forEach(proj => {
      ctx.save();
      ctx.translate(proj.pos.x, proj.pos.y);
      ctx.rotate(Math.atan2(proj.velocity.y, proj.velocity.x));
      drawProjectileVisuals(ctx, proj);
      ctx.restore();
    });

    playersRef.current.forEach(p => {
      drawPlayerAvatar(ctx, p, eraRef.current);
      const isRecentlyHit = (Date.now() - (hitTimestampsRef.current[p.id] || 0)) < 150;
      
      const barWidth = 40;
      ctx.fillStyle = isRecentlyHit ? '#FFF' : '#333';
      ctx.fillRect(p.pos.x - barWidth/2, p.pos.y - p.radius - 15, barWidth, 6);
      
      if (p.isBot) {
        ctx.fillStyle = '#ef4444';
      } else {
        ctx.fillStyle = p.health > 50 ? '#00FF00' : (p.health > 20 ? '#FFFF00' : '#FF0000');
      }
      ctx.fillRect(p.pos.x - barWidth/2, p.pos.y - p.radius - 15, barWidth * (p.health / p.maxHealth), 6);
    });

    if (transitionTimerRef.current > 0) {
      ctx.beginPath();
      ctx.arc(MAP_SIZE / 2, MAP_SIZE / 2, rippleRadiusRef.current, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 50;
      ctx.stroke();
    }

    ctx.restore();
  };

  const drawIndicators = (ctx: CanvasRenderingContext2D, canvasWidth: number, canvasHeight: number) => {
    ctx.save();
    ctx.translate(canvasWidth / 2, canvasHeight / 2);
    damageIndicatorsRef.current.forEach(di => {
      ctx.save();
      ctx.rotate(di.angle);
      ctx.beginPath();
      ctx.moveTo(80, -10);
      ctx.lineTo(100, 0);
      ctx.lineTo(80, 10);
      ctx.closePath();
      ctx.fillStyle = `rgba(239, 68, 68, ${di.life})`;
      ctx.fill();
      ctx.restore();
    });
    ctx.restore();
  };

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const mainPlayer = playersRef.current.find(p => !p.isBot);
    if (!mainPlayer) return;

    canvas.width = containerRef.current?.clientWidth || 800;
    canvas.height = containerRef.current?.clientHeight || 600;
    const camX = mainPlayer.pos.x - canvas.width / 2;
    const camY = mainPlayer.pos.y - canvas.height / 2;

    if (transitionTimerRef.current > 0) {
      const glitchAmt = Math.sin(Date.now() / 20) * (transitionTimerRef.current / 100);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      drawScene(ctx, camX, camY, { x: glitchAmt, y: 0 });
      ctx.restore();
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      drawScene(ctx, camX, camY, { x: -glitchAmt, y: 0 });
      ctx.restore();
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawScene(ctx, camX, camY);
    }

    drawIndicators(ctx, canvas.width, canvas.height);
    drawMiniMap(ctx, canvas.width, canvas.height, ERA_STYLES[eraRef.current]);
  };

  const drawMiniMap = (ctx: CanvasRenderingContext2D, canvasWidth: number, canvasHeight: number, style: any) => {
    const size = 160, padding = 24, x = canvasWidth - size - padding, y = padding;
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)'; ctx.fillRect(x, y, size, size);
    ctx.strokeStyle = style.accent; ctx.lineWidth = 2; ctx.strokeRect(x, y, size, size);
    const scale = size / MAP_SIZE;
    ctx.beginPath(); ctx.arc(x + (MAP_SIZE / 2) * scale, y + (MAP_SIZE / 2) * scale, zoneRadiusRef.current * scale, 0, Math.PI * 2);
    ctx.strokeStyle = style.accent; ctx.setLineDash([2, 2]); ctx.stroke(); ctx.setLineDash([]);
    playersRef.current.forEach(p => {
      ctx.fillStyle = p.isBot ? '#FF4444' : '#00FF00';
      ctx.beginPath(); ctx.arc(x + p.pos.x * scale, y + p.pos.y * scale, p.isBot ? 2 : 4, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  };

  const currentTheme = ERA_STYLES[localEra];
  const eraIndex = ERAS_ORDER.indexOf(localEra);
  const currentWeaponCount = eraIndex + 1;
  const currentWeapons = WEAPONS[localEra].slice(0, currentWeaponCount);

  return (
    <div ref={containerRef} className="w-full h-full relative overflow-hidden bg-black">
      <canvas 
        ref={canvasRef} 
        className="w-full h-full cursor-crosshair"
        onMouseDown={() => keysPressed.current['click'] = true}
        onMouseUp={() => keysPressed.current['click'] = false}
      />
      
      {/* Hit Flash / Damage Vignette */}
      <div 
        className="absolute inset-0 pointer-events-none transition-opacity duration-300"
        style={{ 
          opacity: playerHitTimerRef.current > 0 ? 0.4 : 0,
          background: 'radial-gradient(circle, transparent 40%, rgba(239, 68, 68, 0.6) 100%)'
        }}
      />

      {/* Global Countdown Timer */}
      <div 
        ref={countdownBoxRef}
        className="absolute top-6 left-1/2 -translate-x-1/2 bg-black/60 px-8 py-3 rounded-2xl backdrop-blur-xl border border-white/10 flex flex-col items-center transition-all duration-300"
        style={{ boxShadow: `0 0 30px ${currentTheme.accent}33` }}
      >
        <span className="text-[10px] text-white/40 uppercase tracking-[0.3em] font-black mb-1">Temporal Shift In</span>
        <span ref={countdownTextRef} className="text-4xl font-black italic tracking-tighter tabular-nums" style={{ color: currentTheme.accent }}>
          30.0
        </span>
      </div>

      {/* HUD overlays with dynamic theme colors */}
      <div 
        className="absolute bottom-6 left-6 text-white bg-black/60 p-4 rounded-xl backdrop-blur-md border transition-colors duration-500 w-fit min-w-[200px]"
        style={{ borderColor: `${currentTheme.accent}44`, boxShadow: `0 0 20px ${currentTheme.accent}22` }}
      >
        <div className="flex justify-between items-center mb-2">
          <span className="text-xs uppercase tracking-widest opacity-60 font-bold">Health</span>
          <span className="font-mono">{Math.max(0, health)}%</span>
        </div>
        <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden mb-4">
          <div 
            className="h-full transition-all duration-300" 
            style={{ width: `${Math.max(0, health)}%`, backgroundColor: currentTheme.accent }} 
          />
        </div>
        
        <div className="space-y-2">
          <div className="text-[10px] uppercase tracking-widest opacity-60 font-bold text-center mb-2">Inventory</div>
          <div className="flex gap-4 justify-center">
            {currentWeapons.map((w, i) => (
              <div key={w.id} className="flex flex-col items-center gap-1 group">
                <div 
                  className="w-12 h-12 rounded-full border-2 flex items-center justify-center transition-all duration-300 relative"
                  style={{ 
                    backgroundColor: equippedIdx === i ? `${currentTheme.accent}22` : 'rgba(255,255,255,0.05)',
                    borderColor: equippedIdx === i ? currentTheme.accent : 'rgba(255,255,255,0.1)',
                    transform: equippedIdx === i ? 'scale(1.1)' : 'scale(1)',
                    boxShadow: equippedIdx === i ? `0 0 15px ${currentTheme.accent}44` : 'none'
                  }}
                >
                  <span className="font-bold font-mono text-sm opacity-60">{i + 1}</span>
                </div>
                <div 
                  className="text-[9px] font-bold max-w-[60px] text-center leading-tight transition-colors duration-300"
                  style={{ color: equippedIdx === i ? currentTheme.accent : 'rgba(255,255,255,0.4)' }}
                >
                  {w.name}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="absolute bottom-6 right-6 text-right">
        <div className="text-[10px] text-gray-500 uppercase tracking-widest font-bold mb-1">Scroll or Numbers to Switch</div>
      </div>

      {transitionTimerRef.current > 0 && (
        <div className="absolute inset-0 pointer-events-none bg-cyan-500/10 mix-blend-overlay animate-pulse" />
      )}
    </div>
  );
};

export default GameCanvas;
