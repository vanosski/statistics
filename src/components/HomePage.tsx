import React, { useEffect, useMemo, useState } from 'react';
import type { KingdomSummary, Player, TierGrade, ViewMode } from '../types/stats';
import {
  Swords,
  Crown,
  Shield,
  BarChart2,
  Table,
  Flame,
  Award,
  ChevronRight,
  Crosshair,
  Users,
  Lock,
  LayoutGrid
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend
} from 'chart.js';
import type { ChartOptions, ScriptableContext } from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { getRankedKingdoms } from '../utils/kingdomRanking';
import { useAuth } from '../contexts/AuthContext';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

type AttackMetric = 'total_pow' | 'archer_pow' | 'cav_pow' | 'siege_pow';

const DIST_METRIC_LABELS: Record<AttackMetric, string> = {
  total_pow: 'Total Attack Power',
  archer_pow: 'Archer Power',
  cav_pow: 'Cavalry Power',
  siege_pow: 'Siege Power'
};

function rankMedalColor(idx: number): string {
  if (idx === 0) return '#fbbf24';
  if (idx === 1) return '#cbd5e1';
  if (idx === 2) return '#b45309';
  return '#64748b';
}

const TIER_ORDER: TierGrade[] = ['S++', 'S+', 'S', 'A', 'B', 'C', 'D'];

const TIER_BAR_COLORS: Record<TierGrade, string> = {
  'S++': 'rgba(239, 68, 68, 0.82)',
  'S+': 'rgba(245, 158, 11, 0.82)',
  S: 'rgba(16, 185, 129, 0.82)',
  A: 'rgba(59, 130, 246, 0.82)',
  B: 'rgba(139, 92, 246, 0.82)',
  C: 'rgba(100, 116, 139, 0.78)',
  D: 'rgba(71, 85, 105, 0.78)'
};

const TIER_BORDER_COLORS: Record<TierGrade, string> = {
  'S++': '#f87171',
  'S+': '#fbbf24',
  S: '#34d399',
  A: '#60a5fa',
  B: '#a78bfa',
  C: '#94a3b8',
  D: '#64748b'
};

function playerTierForMetric(player: Player, metric: AttackMetric): TierGrade {
  if (metric === 'archer_pow') return player.archer_pow_tier;
  if (metric === 'cav_pow') return player.cav_pow_tier;
  if (metric === 'siege_pow') return player.siege_pow_tier;
  return player.total_pow_tier;
}

function buildTierDistribution(players: Player[], metric: AttackMetric) {
  const counts: Record<TierGrade, number> = { 'S++': 0, 'S+': 0, S: 0, A: 0, B: 0, C: 0, D: 0 };
  players.forEach((p) => {
    counts[playerTierForMetric(p, metric)]++;
  });
  return {
    labels: [...TIER_ORDER],
    counts: TIER_ORDER.map((t) => counts[t])
  };
}

interface TopFiveWidgetProps {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  accent: string;
  rows: Player[];
  value: (p: Player) => number;
  tierLabel?: (p: Player) => { text: string; color: string } | null;
  showWoc?: boolean;
  onOpenPlayer: (name: string) => void;
}

const TopFiveWidget: React.FC<TopFiveWidgetProps> = ({
  title,
  subtitle,
  icon,
  accent,
  rows,
  value,
  tierLabel,
  showWoc,
  onOpenPlayer
}) => (
  <div className="cyber-panel" style={{ padding: '16px', minHeight: '100%' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px', gap: '8px' }}>
      <h3 style={{ fontSize: '0.95rem', fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
        {icon} {title}
      </h3>
      <span style={{ fontSize: '0.68rem', color: accent, fontWeight: 700, whiteSpace: 'nowrap' }}>{subtitle}</span>
    </div>
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      {rows.map((p, idx) => {
        const tier = tierLabel?.(p);
        const maxVal = rows.length > 0 ? Math.max(...rows.map(value), 1) : 1;
        const barPct = Math.min(100, Math.round((value(p) / maxVal) * 100));
        const isFirst = idx === 0;
        return (
          <div
            key={`${p.server}-${p.name}`}
            onClick={() => onOpenPlayer(p.name)}
            className="home-top5-row"
            style={{
              background: isFirst ? 'linear-gradient(90deg, rgba(250, 204, 21, 0.12), rgba(15, 23, 42, 0.8))' : 'rgba(15, 23, 42, 0.7)',
              border: isFirst ? '1px solid rgba(250, 204, 21, 0.45)' : '1px solid rgba(255, 255, 255, 0.05)',
              borderRadius: '8px',
              padding: '8px 10px',
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = `${accent}22`;
              e.currentTarget.style.borderColor = `${accent}88`;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = isFirst ? 'linear-gradient(90deg, rgba(250, 204, 21, 0.12), rgba(15, 23, 42, 0.8))' : 'rgba(15, 23, 42, 0.7)';
              e.currentTarget.style.borderColor = isFirst ? '1px solid rgba(250, 204, 21, 0.45)' : 'rgba(255, 255, 255, 0.05)';
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
              <span style={{ fontFamily: 'Space Grotesk', fontWeight: 800, fontSize: '0.8rem', color: rankMedalColor(idx), width: '20px', flexShrink: 0 }}>
                #{idx + 1}
              </span>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontWeight: 700, color: '#fff', fontSize: '0.82rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {p.name}
                  {showWoc && p.is_woc_leader && (
                    <Shield size={11} color="#10b981" style={{ display: 'inline', marginLeft: '4px', verticalAlign: 'middle' }} />
                  )}
                </div>
                <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginBottom: '4px' }}>{p.server}</div>
                <div style={{ height: '4px', width: '100%', background: 'rgba(255, 255, 255, 0.08)', borderRadius: '999px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${barPct}%`, background: `linear-gradient(90deg, ${accent}, ${accent}aa)`, borderRadius: '999px' }} />
                </div>
              </div>
            </div>
            <div className="home-top5-row-stats" style={{ textAlign: 'right', flexShrink: 0 }}>
              <div style={{ fontSize: '0.9rem', fontWeight: 800, color: accent, fontFamily: 'Space Grotesk' }}>{value(p).toLocaleString()}</div>
              {tier && (
                <span className="tier-pill" style={{ background: tier.color, fontSize: '0.58rem' }}>
                  Tier {tier.text}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  </div>
);

interface HomePageProps {
  kingdoms: KingdomSummary[];
  players: Player[];
  onNavigate: (view: ViewMode) => void;
  onOpenPlayer: (name: string) => void;
  onOpenKingdom: (server: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  kingdoms,
  players,
  onNavigate,
  onOpenPlayer,
  onOpenKingdom
}) => {
  const { hasFullAccess } = useAuth();

  const topTotal = useMemo(() => [...players].sort((a, b) => b.total_pow - a.total_pow).slice(0, 5), [players]);
  const topArcher = useMemo(() => [...players].sort((a, b) => b.archer_pow - a.archer_pow).slice(0, 5), [players]);
  const topCav = useMemo(() => [...players].sort((a, b) => b.cav_pow - a.cav_pow).slice(0, 5), [players]);
  const topSiege = useMemo(() => [...players].sort((a, b) => b.siege_pow - a.siege_pow).slice(0, 5), [players]);
  const topGuards = useMemo(() => [...players].sort((a, b) => b.dgp - a.dgp).slice(0, 5), [players]);

  const [distMetric, setDistMetric] = useState<AttackMetric>('total_pow');
  const [chartCompact, setChartCompact] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 640px)').matches
  );
  const [chartMotion, setChartMotion] = useState(
    () => typeof window === 'undefined' || !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 640px)');
    const onChange = () => setChartCompact(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setChartMotion(!mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const tierDistribution = useMemo(() => buildTierDistribution(players, distMetric), [players, distMetric]);
  const distChartData = useMemo(
    () => ({
      labels: tierDistribution.labels,
      datasets: [
        {
          label: 'Players',
          data: tierDistribution.counts,
          borderRadius: 6,
          borderSkipped: false,
          borderWidth: 1.5,
          backgroundColor: TIER_ORDER.map((t) => TIER_BAR_COLORS[t]),
          borderColor: TIER_ORDER.map((t) => TIER_BORDER_COLORS[t]),
          hoverBackgroundColor: TIER_ORDER.map((t) => TIER_BORDER_COLORS[t]),
          hoverBorderWidth: 2
        }
      ]
    }),
    [tierDistribution]
  );

  const distChartOptions = useMemo<ChartOptions<'bar'>>(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: chartMotion
        ? {
            duration: 750,
            easing: 'easeOutQuart'
          }
        : false,
      animations: chartMotion
        ? {
            y: {
              type: 'number',
              easing: 'easeOutCubic',
              duration: 900,
              from: (ctx: ScriptableContext<'bar'>) => {
                if (ctx.type !== 'data') return;
                return ctx.chart.scales.y.getPixelForValue(0);
              },
              delay: (ctx: ScriptableContext<'bar'>) => (ctx.type === 'data' ? ctx.dataIndex * 40 : 0)
            }
          }
        : {},
      transitions: {
        active: {
          animation: {
            duration: chartMotion ? 280 : 0
          }
        }
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (items: { label?: string }[]) => {
              const tier = items[0]?.label ?? '';
              return `${DIST_METRIC_LABELS[distMetric]} · Tier ${tier}`;
            },
            label: (item) => `${item.parsed.y ?? 0} players`
          }
        }
      },
      scales: {
        x: {
          ticks: {
            color: '#94a3b8',
            maxRotation: 0,
            minRotation: 0,
            font: { size: 11, weight: 'bold' as const }
          },
          grid: { display: false }
        },
        y: {
          beginAtZero: true,
          ticks: { color: '#64748b', precision: 0 },
          grid: { color: 'rgba(255,255,255,0.06)' },
          title: {
            display: !chartCompact,
            text: 'Player count',
            color: '#94a3b8',
            font: { size: 11 }
          }
        }
      }
    }),
    [chartCompact, chartMotion, distMetric]
  );

  const rankedKingdoms = getRankedKingdoms(kingdoms, players);

  const totalPlayers = players.length;
  const totalKingdoms = rankedKingdoms.length;
  const sPlusPlusCount = players.filter((p) => p.total_pow_tier === 'S++').length;
  const sPlusCount = players.filter((p) => p.total_pow_tier === 'S+').length;

  return (
    <div className="animate-fade-in home-page-root">
      <section className="cyber-panel home-hero-panel home-hero-electric">
        <div className="home-hero-stats">
          <div className="home-stat-tile home-stat-violet">
            <LayoutGrid size={22} strokeWidth={2.25} />
            <span className="home-stat-num glitch" data-text={totalKingdoms}>{totalKingdoms}</span>
            <span className="home-stat-lbl">Kingdoms</span>
          </div>
          <div className="home-stat-tile home-stat-indigo">
            <Users size={22} strokeWidth={2.25} />
            <span className="home-stat-num glitch" data-text={totalPlayers}>{totalPlayers}</span>
            <span className="home-stat-lbl">Players</span>
          </div>
          <div className="home-stat-tile home-stat-red">
            <Flame size={22} strokeWidth={2.25} />
            <span className="home-stat-num glitch" data-text={sPlusPlusCount}>{sPlusPlusCount}</span>
            <span className="home-stat-lbl">S++ tier</span>
          </div>
          <div className="home-stat-tile home-stat-gold">
            <Award size={22} strokeWidth={2.25} />
            <span className="home-stat-num glitch" data-text={sPlusCount}>{sPlusCount}</span>
            <span className="home-stat-lbl">S+ tier</span>
          </div>
          <div
            className="home-stat-tile home-stat-green"
            onClick={() => onNavigate('kingdoms')}
            style={{ cursor: 'pointer' }}
            title="View Kingdoms"
          >
            <Crown size={22} strokeWidth={2.25} />
            <span className="home-stat-num home-stat-kd glitch" data-text={rankedKingdoms[0]?.server || 'N/A'}>{rankedKingdoms[0]?.server || 'N/A'}</span>
            <span className="home-stat-lbl">Rank #1 KD</span>
          </div>
        </div>

        <div className="home-hero-actions">
          <button type="button" onClick={() => onNavigate('compare')} className="home-hero-btn home-hero-btn-primary">
            <Swords size={17} /> Compare
          </button>
          <button type="button" onClick={() => onNavigate('kingdoms')} className="home-hero-btn">
            <Crown size={17} /> Kingdoms
          </button>
          <button type="button" onClick={() => onNavigate('table')} className="home-hero-btn">
            <Table size={17} /> Table
            {!hasFullAccess && <Lock size={12} style={{ color: '#fbbf24', marginLeft: '2px' }} />}
          </button>
        </div>
      </section>

      {/* 2. Attack power top 5 widgets */}
      <div style={{ marginBottom: '20px' }}>
        <div className="section-title">
          <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Flame size={18} color="#f43f5e" /> Top 5 Attack Power
          </span>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 'normal' }}>Click a row for profile</span>
        </div>
        <div className="home-attack-grid">
          <TopFiveWidget
            title="Total Attack"
            subtitle="Overall"
            icon={<Flame size={16} color="#f87171" />}
            accent="#a5b4fc"
            rows={topTotal}
            value={(p) => p.total_pow}
            tierLabel={(p) => ({ text: p.total_pow_tier, color: p.total_pow_color })}
            onOpenPlayer={onOpenPlayer}
          />
          <TopFiveWidget
            title="Archer"
            subtitle="Archer pow"
            icon={<Crosshair size={16} color="#22d3ee" />}
            accent="#22d3ee"
            rows={topArcher}
            value={(p) => p.archer_pow}
            tierLabel={(p) => ({ text: p.archer_pow_tier, color: p.archer_pow_color })}
            onOpenPlayer={onOpenPlayer}
          />
          <TopFiveWidget
            title="Cavalry"
            subtitle="Cav pow"
            icon={<Swords size={16} color="#a78bfa" />}
            accent="#a78bfa"
            rows={topCav}
            value={(p) => p.cav_pow}
            tierLabel={(p) => ({ text: p.cav_pow_tier, color: p.cav_pow_color })}
            onOpenPlayer={onOpenPlayer}
          />
          <TopFiveWidget
            title="Siege"
            subtitle="Siege pow"
            icon={<BarChart2 size={16} color="#fbbf24" />}
            accent="#fbbf24"
            rows={topSiege}
            value={(p) => p.siege_pow}
            tierLabel={(p) => ({ text: p.siege_pow_tier, color: p.siege_pow_color })}
            onOpenPlayer={onOpenPlayer}
          />
        </div>
      </div>

      {/* 3. Fortress guards */}
      <div style={{ marginBottom: '20px' }}>
        <div className="section-title">
          <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Shield size={18} color="#10b981" /> Top 5 WOC Guards
          </span>
        </div>
        <div className="home-guards-grid">
          <TopFiveWidget
            title="Fortress Guard (DGP)"
            subtitle="Defense pool"
            icon={<Shield size={16} color="#34d399" />}
            accent="#34d399"
            rows={topGuards}
            value={(p) => p.dgp}
            showWoc
            onOpenPlayer={onOpenPlayer}
          />
        </div>
      </div>

      <div className="cyber-panel home-dist-panel" style={{ padding: '18px', marginBottom: '24px' }}>
          <div className="home-dist-header">
            <div>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <BarChart2 size={18} color="#818cf8" /> Tier distribution
              </h3>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Players per tier for the selected unit type</span>
            </div>
            <div className="home-dist-tabs">
              {(['total_pow', 'archer_pow', 'cav_pow', 'siege_pow'] as AttackMetric[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`home-dist-tab${distMetric === m ? ' active' : ''}`}
                  onClick={() => setDistMetric(m)}
                >
                  {DIST_METRIC_LABELS[m].replace(' Power', '').replace(' Attack', '')}
                </button>
              ))}
            </div>
          </div>
          <div className="home-dist-chart-wrap">
            <Bar key={distMetric} data={distChartData} options={distChartOptions} />
          </div>
        </div>

      {/* 4. Kingdom Power Rankings Snapshot */}
      <div className="cyber-panel" style={{ padding: '22px', marginBottom: '28px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#fff', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Crown size={20} color="#f59e0b" /> Overall Kingdom Power Ranking
            </h3>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              (Avg Total Attack Power + Top WOC Guard) × Red Skill Scaling
            </span>
          </div>

          <button
            onClick={() => onNavigate('kingdoms')}
            className="btn-toggle active"
            style={{ padding: '6px 16px', borderRadius: '8px', fontSize: '0.8rem' }}
          >
            All Kingdom Cards ➔
          </button>
        </div>

        <div className="home-kingdom-grid">
          {rankedKingdoms.map((kd) => {
            const cfg = kd.config;
            const finalKdPwr = kd.finalKingdomPower;

            return (
              <div
                key={kd.server}
                onClick={() => onOpenKingdom(kd.server)}
                style={{
                  background: 'rgba(15, 23, 42, 0.8)',
                  border: '1px solid rgba(99, 102, 241, 0.25)',
                  borderRadius: '12px',
                  padding: '14px',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.borderColor = '#818cf8';
                  e.currentTarget.style.boxShadow = '0 8px 20px -6px rgba(99, 102, 241, 0.4)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.borderColor = 'rgba(99, 102, 241, 0.25)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontWeight: 800, fontSize: '0.85rem', color: '#818cf8', fontFamily: 'Space Grotesk, sans-serif' }}>
                      #{kd.rank}
                    </span>
                    <span style={{ fontWeight: 800, fontSize: '1.1rem', color: '#fff', fontFamily: 'Space Grotesk, sans-serif' }}>
                      {kd.server}
                    </span>
                    {cfg.redSkills > 0 && (
                      <span style={{ display: 'flex', alignItems: 'center', fontSize: '0.65rem', color: '#ef4444', background: 'rgba(239, 68, 68, 0.15)', padding: '2px 6px', borderRadius: '4px' }}>
                        <Flame size={12} color="#ef4444" style={{ marginRight: '4px', filter: 'drop-shadow(0 0 4px rgba(239,68,68,0.8))' }} /> {cfg.redSkills} Red
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                    {kd.count} Active Players
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#fbbf24', fontFamily: 'Space Grotesk, sans-serif' }}>
                    {finalKdPwr.toLocaleString()}
                  </div>
                  <div style={{ fontSize: '0.68rem', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '2px' }}>
                    Drilldown <ChevronRight size={12} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. Direct Navigation Portals */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
        <div
          className="cyber-panel"
          onClick={() => onNavigate('graphs')}
          style={{
            padding: '20px',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            border: '1px solid rgba(6, 182, 212, 0.35)'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = '#06b6d4';
            e.currentTarget.style.transform = 'translateY(-2px)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = 'rgba(6, 182, 212, 0.35)';
            e.currentTarget.style.transform = 'translateY(0)';
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
            <BarChart2 size={22} color="#06b6d4" />
            <h4 style={{ color: '#fff', fontSize: '1.05rem', fontWeight: 800 }}>KD Benchmarks & Charts</h4>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', lineHeight: 1.45 }}>
            Interactive stacked tier distributions and average strength comparative graphs across all kingdoms.
          </p>
        </div>

        <div
          className="cyber-panel"
          onClick={() => onNavigate('compare')}
          style={{
            padding: '20px',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            border: '1px solid rgba(236, 72, 153, 0.35)'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = '#ec4899';
            e.currentTarget.style.transform = 'translateY(-2px)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = 'rgba(236, 72, 153, 0.35)';
            e.currentTarget.style.transform = 'translateY(0)';
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
            <Swords size={22} color="#ec4899" />
            <h4 style={{ color: '#fff', fontSize: '1.05rem', fontWeight: 800 }}>Multi-Player Comparison</h4>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', lineHeight: 1.45 }}>
            5-axis normalized Radar polygon, Head-to-Head bar charts, and <Crown size={14} color="#fbbf24" style={{ display: 'inline', marginBottom: '-2px', filter: 'drop-shadow(0 0 4px rgba(251,191,36,0.6))' }} /> highlighted 35+ stat matrix.
          </p>
        </div>

        <div
          className="cyber-panel"
          onClick={() => onNavigate('table')}
          style={{
            padding: '20px',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            border: '1px solid rgba(139, 92, 246, 0.35)'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = '#8b5cf6';
            e.currentTarget.style.transform = 'translateY(-2px)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = 'rgba(139, 92, 246, 0.35)';
            e.currentTarget.style.transform = 'translateY(0)';
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
            <Table size={22} color="#8b5cf6" />
            <h4 style={{ color: '#fff', fontSize: '1.05rem', fontWeight: 800 }}>Master Player Database</h4>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', lineHeight: 1.45 }}>
            Sortable 35+ column table with instantaneous player search, server filters, and profile modals.
          </p>
        </div>
      </div>
    </div>
  );
};
