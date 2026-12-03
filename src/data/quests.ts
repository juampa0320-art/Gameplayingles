import type { QuestPreview } from '../types/game';

/** Sample daily scenarios. Playable dialogue arrives in Phase 2. */
export const SAMPLE_QUESTS: readonly QuestPreview[] = [
  {
    id: 'corner-store',
    title: 'The Corner Store',
    location: 'Neighbourhood shop',
    icon: '🏪',
    tier: 'B1',
    premise: 'Buy a few things, ask where the oat milk is and survive some friendly small talk.',
    npc: 'Sam, the cashier',
    openingLine: "Hey there! Did you find everything you were looking for?",
    skills: ['Small talk', 'Asking for things'],
    reward: { coins: 40, xp: 60 },
  },
  {
    id: 'airport-immigration',
    title: 'Airport Immigration',
    location: 'Arrivals hall',
    icon: '🛂',
    tier: 'B1+/B2',
    premise: 'Explain the purpose of your trip and answer follow-up questions clearly and calmly.',
    npc: 'Officer Reed',
    openingLine: 'Good afternoon. What brings you here, and how long are you planning to stay?',
    skills: ['Formal register', 'Listening'],
    reward: { coins: 70, xp: 110 },
  },
  {
    id: 'landlord-call',
    title: 'Calling the Landlord',
    location: 'Phone call',
    icon: '📞',
    tier: 'B2+',
    premise: 'The heating is broken. Describe the problem, push for a repair date and stay polite.',
    npc: 'Mrs. Patel, your landlord',
    openingLine: "Hello? Oh, it's you. Is everything alright with the flat?",
    skills: ['Problem solving', 'Polite insistence'],
    reward: { coins: 110, xp: 170 },
  },
];
