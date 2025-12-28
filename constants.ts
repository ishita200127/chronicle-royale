
import { Era, WeaponType, Weapon } from './types';

export const MAP_SIZE = 3000;
export const INITIAL_ZONE_RADIUS = 1500;
export const ERA_DURATION = 30; // seconds
export const ZONE_SHRINK_RATE = 5; // units per second
export const PLAYER_RADIUS = 20;
export const PLAYER_SPEED = 4;
export const BOT_COUNT = 15;

export const ERAS_ORDER: Era[] = [
  Era.PREHISTORIC,
  Era.MEDIEVAL,
  Era.MODERN,
  Era.FUTURE
];

export const WEAPONS: Record<Era, Weapon[]> = {
  [Era.PREHISTORIC]: [
    {
      id: 'stone_spear',
      name: 'Stone Spear',
      era: Era.PREHISTORIC,
      type: WeaponType.PROJECTILE,
      damage: 25,
      cooldown: 400,
      projectileSpeed: 10,
      color: '#8B4513'
    },
    {
      id: 'bone_shard',
      name: 'Bone Shard',
      era: Era.PREHISTORIC,
      type: WeaponType.PROJECTILE,
      damage: 12,
      cooldown: 150,
      projectileSpeed: 12,
      color: '#E3DAC9'
    },
    {
      id: 'obsidian_dagger',
      name: 'Obsidian Dagger',
      era: Era.PREHISTORIC,
      type: WeaponType.PROJECTILE,
      damage: 45,
      cooldown: 650,
      projectileSpeed: 8,
      color: '#2F2F2F'
    },
    {
      id: 'sling_stone',
      name: 'Sling Stone',
      era: Era.PREHISTORIC,
      type: WeaponType.PROJECTILE,
      damage: 8,
      cooldown: 100,
      projectileSpeed: 15,
      color: '#708090'
    }
  ],
  [Era.MEDIEVAL]: [
    {
      id: 'longbow',
      name: 'Recurve Bow',
      era: Era.MEDIEVAL,
      type: WeaponType.PROJECTILE,
      damage: 35,
      cooldown: 500,
      projectileSpeed: 16,
      color: '#D2691E'
    },
    {
      id: 'crossbow',
      name: 'Heavy Crossbow',
      era: Era.MEDIEVAL,
      type: WeaponType.PROJECTILE,
      damage: 60,
      cooldown: 900,
      projectileSpeed: 20,
      color: '#A52A2A'
    },
    {
      id: 'throwing_axe',
      name: 'Throwing Axe',
      era: Era.MEDIEVAL,
      type: WeaponType.PROJECTILE,
      damage: 48,
      cooldown: 750,
      projectileSpeed: 13,
      color: '#71797E'
    },
    {
      id: 'javelin',
      name: 'War Javelin',
      era: Era.MEDIEVAL,
      type: WeaponType.PROJECTILE,
      damage: 55,
      cooldown: 850,
      projectileSpeed: 19,
      color: '#B87333'
    }
  ],
  [Era.MODERN]: [
    {
      id: 'assault_rifle',
      name: 'Assault Rifle',
      era: Era.MODERN,
      type: WeaponType.RAPID,
      damage: 15,
      cooldown: 80,
      projectileSpeed: 25,
      color: '#4B5320'
    },
    {
      id: 'magnum',
      name: '.44 Magnum',
      era: Era.MODERN,
      type: WeaponType.PROJECTILE,
      damage: 45,
      cooldown: 450,
      projectileSpeed: 28,
      color: '#C0C0C0'
    },
    {
      id: 'tactical_shotgun',
      name: 'Pump Shotgun',
      era: Era.MODERN,
      type: WeaponType.PROJECTILE,
      damage: 85,
      cooldown: 850,
      projectileSpeed: 22,
      color: '#1A1A1A'
    },
    {
      id: 'precision_sniper',
      name: 'Sniper Rifle',
      era: Era.MODERN,
      type: WeaponType.PROJECTILE,
      damage: 120,
      cooldown: 1800,
      projectileSpeed: 45,
      color: '#355E3B'
    }
  ],
  [Era.FUTURE]: [
    {
      id: 'pulse_cannon',
      name: 'Pulse Cannon',
      era: Era.FUTURE,
      type: WeaponType.PROJECTILE,
      damage: 50,
      cooldown: 600,
      projectileSpeed: 35,
      color: '#00FFFF'
    },
    {
      id: 'plasma_rifle',
      name: 'Plasma Repeater',
      era: Era.FUTURE,
      type: WeaponType.RAPID,
      damage: 12,
      cooldown: 50,
      projectileSpeed: 40,
      color: '#FF00FF'
    },
    {
      id: 'ion_blaster',
      name: 'Ion Blaster',
      era: Era.FUTURE,
      type: WeaponType.PROJECTILE,
      damage: 28,
      cooldown: 220,
      projectileSpeed: 38,
      color: '#7DF9FF'
    },
    {
      id: 'singularity_cannon',
      name: 'Void Launcher',
      era: Era.FUTURE,
      type: WeaponType.PROJECTILE,
      damage: 220,
      cooldown: 3500,
      projectileSpeed: 20,
      color: '#4B0082'
    }
  ]
};

export interface EraStyle {
  bg: string;
  accent: string;
  secondary: string;
  grid: string;
  description: string;
  particleColor: string;
}

export const ERA_STYLES: Record<Era, EraStyle> = {
  [Era.PREHISTORIC]: {
    bg: '#1c1917',
    accent: '#a8a29e',
    secondary: '#57534e',
    grid: 'rgba(255, 255, 255, 0.05)',
    description: 'The Stone Age: Barren rock and dust.',
    particleColor: 'rgba(168, 162, 158, 0.4)'
  },
  [Era.MEDIEVAL]: {
    bg: '#262626',
    accent: '#fbbf24',
    secondary: '#78350f',
    grid: 'rgba(251, 191, 36, 0.05)',
    description: 'The Age of Iron: Steel clashing and arrows flying.',
    particleColor: 'rgba(251, 191, 36, 0.2)'
  },
  [Era.MODERN]: {
    bg: '#0f172a',
    accent: '#ef4444',
    secondary: '#334155',
    grid: 'rgba(255, 255, 255, 0.1)',
    description: 'The Urban Conflict: Lead and gunpowder.',
    particleColor: 'rgba(255, 255, 255, 0.1)'
  },
  [Era.FUTURE]: {
    bg: '#020617',
    accent: '#22d3ee',
    secondary: '#701a75',
    grid: 'rgba(34, 211, 238, 0.15)',
    description: 'The Neon Zenith: Light and energy.',
    particleColor: 'rgba(34, 211, 238, 0.4)'
  }
};
