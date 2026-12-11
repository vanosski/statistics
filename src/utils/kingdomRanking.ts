import type { KingdomSummary, Player } from '../types/stats';

export interface KingdomRankingConfig {
  redSkills: number;
  tierBadge: string;
  badgeClass: string;
  customBuff?: number;
  isCivilWar?: boolean;
}

/** Rosters kept in player DB but hidden from Kingdom Cards / KD charts (e.g. single-player imports). */
export const KINGDOMS_HIDDEN_FROM_KD_UI = new Set(['K336', 'K451']);

export function isKingdomShownOnKdPage(server: string): boolean {
  return !KINGDOMS_HIDDEN_FROM_KD_UI.has(server);
}

export const KINGDOM_CONFIGS: Record<string, KingdomRankingConfig> = {
  'K197': { redSkills: 5, tierBadge: 'TIER S+', badgeClass: 'bg-gold' },
  'K60': { redSkills: 1, tierBadge: 'TIER S+', badgeClass: 'bg-gold' },
  'K176': { redSkills: 5, tierBadge: 'TIER S', badgeClass: 'bg-emerald' },
  'K116': { redSkills: 4, tierBadge: 'TIER S', badgeClass: 'bg-emerald' },
  'K91': { redSkills: 3, tierBadge: 'TIER A', badgeClass: 'bg-blue', isCivilWar: true },
  'K159': { redSkills: 1, tierBadge: 'TIER B', badgeClass: 'bg-purple', isCivilWar: true },
  'K282': { redSkills: 1, tierBadge: 'TIER B', badgeClass: 'bg-purple' },
  'K170': { redSkills: 1, tierBadge: 'TIER S', badgeClass: 'bg-emerald' },
  'K57': { redSkills: 3, tierBadge: 'TIER A', badgeClass: 'bg-blue' },
  'K138': { redSkills: 1, tierBadge: 'TIER A', badgeClass: 'bg-blue' },
  'K43': { redSkills: 1, tierBadge: 'TIER A', badgeClass: 'bg-blue', isCivilWar: true },
  'K48': { redSkills: 5, tierBadge: 'TIER A', badgeClass: 'bg-blue' },
  'K88': { redSkills: 6, tierBadge: 'TIER S', badgeClass: 'bg-emerald' },
  'K27': { redSkills: 1, tierBadge: 'TIER A', badgeClass: 'bg-blue', isCivilWar: true },
  'K162': { redSkills: 5, tierBadge: 'TIER S', badgeClass: 'bg-emerald', isCivilWar: false },
  'K191': { redSkills: 0, tierBadge: 'TIER B', badgeClass: 'bg-purple', isCivilWar: true },
  'K292': { redSkills: 3, tierBadge: 'TIER A', badgeClass: 'bg-blue' },
  'K294': { redSkills: 1, tierBadge: 'TIER B', badgeClass: 'bg-purple', isCivilWar: true },
  'K166': { redSkills: 3, tierBadge: 'TIER S++', badgeClass: 'bg-crimson' },
  'K212': { redSkills: 5, tierBadge: 'TIER S++', badgeClass: 'bg-crimson' },
  'K83': { redSkills: 5, tierBadge: 'TIER S++', badgeClass: 'bg-crimson' },
  'K51': { redSkills: 2, tierBadge: 'TIER S++', badgeClass: 'bg-crimson' },
  'K59': { redSkills: 1, tierBadge: 'TIER B', badgeClass: 'bg-purple' },
  'K267': { redSkills: 1, tierBadge: 'TIER B', badgeClass: 'bg-purple' },
  'K296': { redSkills: 2, tierBadge: 'TIER A', badgeClass: 'bg-blue' }
};

export function getDynamicTier(power: number, topPower: number): { tierBadge: string; badgeClass: string } {
  const ratio = topPower > 0 ? power / topPower : 0;
  if (ratio >= 0.95) return { tierBadge: 'TIER S++', badgeClass: 'bg-crimson' };
  if (ratio >= 0.90) return { tierBadge: 'TIER S+', badgeClass: 'bg-gold' };
  if (ratio >= 0.82) return { tierBadge: 'TIER S', badgeClass: 'bg-emerald' };
  if (ratio >= 0.75) return { tierBadge: 'TIER A', badgeClass: 'bg-blue' };
  if (ratio >= 0.68) return { tierBadge: 'TIER B', badgeClass: 'bg-purple' };
  if (ratio >= 0.60) return { tierBadge: 'TIER C', badgeClass: 'bg-purple' };
  return { tierBadge: 'TIER D', badgeClass: 'bg-purple' };
}

export function getRedSkillMultiplier(skills: number, _customBuff?: number): number {
  if (skills <= 0) return 0.0;
  if (skills === 1) return 0.10;
  if (skills === 2) return 0.13;
  if (skills === 3) return 0.15;
  return 0.15 + (skills - 3) * 0.01;
}

export interface RankedKingdom extends KingdomSummary {
  rank: number;
  config: KingdomRankingConfig;
  activeRedSkills: number;
  wocLeader: Player | null;
  guardPower: number;
  redBonus: number;
  finalKingdomPower: number;
}

export function getRankedKingdoms(kingdoms: KingdomSummary[], players: Player[]): RankedKingdom[] {
  const calculated = kingdoms.filter((kd) => isKingdomShownOnKdPage(kd.server)).map((kd) => {
    const config = KINGDOM_CONFIGS[kd.server] || {
      redSkills: 1,
      tierBadge: 'TIER C',
      badgeClass: 'bg-purple',
      customBuff: undefined
    };
    const wocLeader = players.find((p) => p.server === kd.server && p.is_woc_leader) || null;
    const guardPower = wocLeader ? wocLeader.dgp : 0;

    let activeRedSkills = config.redSkills;
    if (kd.server === 'K27' && wocLeader) {
      if (wocLeader.name.includes('X-')) {
        activeRedSkills = 4;
      } else if (wocLeader.name.toLowerCase().includes('avenok')) {
        activeRedSkills = 1;
      }
    }

    const redBonus = getRedSkillMultiplier(activeRedSkills, config.customBuff);
    const finalKingdomPower = Math.round((kd.avg_total + (guardPower * 0.85)) * (1 + redBonus));

    return {
      ...kd,
      rank: 0,
      config: {
        ...config,
        redSkills: activeRedSkills
      },
      activeRedSkills,
      wocLeader,
      guardPower,
      redBonus,
      finalKingdomPower
    };
  });

  calculated.sort((a, b) => b.finalKingdomPower - a.finalKingdomPower);

  const topPower = calculated.length > 0 ? calculated[0].finalKingdomPower : 0;

  return calculated.map((item, idx) => {
    const rank = idx + 1;
    const dynamicTier = getDynamicTier(item.finalKingdomPower, topPower);
    return {
      ...item,
      rank,
      config: {
        ...item.config,
        ...dynamicTier
      }
    };
  });
}
