import type { Upgrade, UpgradeCategory, UpgradeId, UpgradeTier } from '../types/game';

export const CATEGORIES: readonly {
  id: UpgradeCategory;
  label: string;
  short: string;
  icon: string;
}[] = [
  { id: 'style', label: 'Character Style', short: 'Style', icon: '👕' },
  { id: 'space', label: 'Living Space', short: 'Home', icon: '🛋️' },
  { id: 'lifestyle', label: 'Lifestyle & Mobility', short: 'Lifestyle', icon: '🚲' },
];

export const TIER_LABELS: Record<UpgradeTier, string> = {
  1: 'Basic',
  2: 'Comfort',
  3: 'Premium',
};

/**
 * Every upgrade maps to a visible layer in the scene
 * (see components/scene). QoL values add up to 90, so a
 * fully upgraded life reaches 100 with the base score of 10.
 */
export const UPGRADES: readonly Upgrade[] = [
  // ── Character Style ──
  {
    id: 'sneakers',
    category: 'style',
    tier: 1,
    name: 'Fresh Sneakers',
    description: 'Retire the worn-out pair. Clean, white, ready to walk anywhere.',
    icon: '👟',
    price: 60,
    qol: 4,
  },
  {
    id: 'headphones',
    category: 'style',
    tier: 1,
    name: 'Wireless Headphones',
    description: 'Podcasts and audiobooks in English on every commute.',
    icon: '🎧',
    price: 90,
    qol: 5,
  },
  {
    id: 'smartCasual',
    category: 'style',
    tier: 2,
    name: 'Smart Casual Outfit',
    description: 'Swap the old hoodie for a crisp shirt and chinos.',
    icon: '👔',
    price: 160,
    qol: 7,
  },
  {
    id: 'blazer',
    category: 'style',
    tier: 3,
    name: 'Tailored Blazer',
    description: 'Interview-ready. You look like you belong in any meeting.',
    icon: '🧥',
    price: 380,
    qol: 10,
    requires: 'smartCasual',
  },

  // ── Living Space ──
  {
    id: 'plants',
    category: 'space',
    tier: 1,
    name: 'Indoor Plants',
    description: 'A monstera, a hanging pothos and a little green on the sill.',
    icon: '🪴',
    price: 70,
    qol: 5,
  },
  {
    id: 'bookshelf',
    category: 'space',
    tier: 1,
    name: 'English Bookshelf',
    description: 'Novels, a good dictionary and a shelf to show them off.',
    icon: '📚',
    price: 130,
    qol: 7,
  },
  {
    id: 'espresso',
    category: 'space',
    tier: 2,
    name: 'Espresso Corner',
    description: 'Goodbye instant coffee. Hello proper flat whites.',
    icon: '☕',
    price: 150,
    qol: 6,
  },
  {
    id: 'cozyBed',
    category: 'space',
    tier: 2,
    name: 'Cozy Bed & Rug',
    description: 'A real bed frame, soft duvet and a warm rug underfoot.',
    icon: '🛏️',
    price: 200,
    qol: 9,
  },
  {
    id: 'balcony',
    category: 'space',
    tier: 3,
    name: 'Balcony with City View',
    description: 'Glass doors open onto a balcony and a skyline at sunset.',
    icon: '🌇',
    price: 500,
    qol: 13,
  },

  // ── Lifestyle & Mobility ──
  {
    id: 'bike',
    category: 'lifestyle',
    tier: 1,
    name: 'City Bike',
    description: 'Explore the neighbourhood and skip the crowded bus.',
    icon: '🚲',
    price: 120,
    qol: 6,
  },
  {
    id: 'workstation',
    category: 'lifestyle',
    tier: 2,
    name: 'Laptop Workstation',
    description: 'A proper desk, lamp and laptop for online classes and remote work.',
    icon: '💻',
    price: 240,
    qol: 8,
  },
  {
    id: 'travelKit',
    category: 'lifestyle',
    tier: 3,
    name: 'Travel Kit',
    description: 'A sticker-covered suitcase, passport and a world map of plans.',
    icon: '🧳',
    price: 320,
    qol: 10,
  },
];

export const UPGRADES_BY_ID = Object.fromEntries(UPGRADES.map((u) => [u.id, u])) as Record<
  UpgradeId,
  Upgrade
>;

export const isUpgradeId = (value: unknown): value is UpgradeId =>
  typeof value === 'string' && value in UPGRADES_BY_ID;
