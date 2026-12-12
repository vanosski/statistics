import React, { useState, useMemo } from 'react';
import { BarChart2, ArrowDownUp } from 'lucide-react';
import type { KingdomSummary, UnitPowType, Player } from '../types/stats';
import { isKingdomShownOnKdPage } from '../utils/kingdomRanking';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  PointElement,
  LineElement,
  RadialLinearScale
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  RadialLinearScale,
  Title,
  Tooltip,
  Legend
);

interface KdChartsSectionProps {
  kingdoms: KingdomSummary[];
  players: Player[];
}

export const KdChartsSection: React.FC<KdChartsSectionProps> = ({ kingdoms: rawKingdoms, players }) => {
  const kingdoms = useMemo(
    () => rawKingdoms.filter((k) => isKingdomShownOnKdPage(k.server)),
    [rawKingdoms]
  );
  const [activeUnit, setActiveUnit] = useState<UnitPowType>('total_pow');
  const [activeStrengthView, setActiveStrengthView] = useState<'All' | 'Total' | 'Archer' | 'Cav' | 'Siege'>('All');
  const [sortStrongestToWeakest, setSortStrongestToWeakest] = useState<boolean>(true);
  const [activeTop10View, setActiveTop10View] = useState<'All' | 'Total' | 'Archer' | 'Cav' | 'Siege'>('All');
  const [sortTop10Strongest, setSortTop10Strongest] = useState<boolean>(true);
  const [dropoffKd, setDropoffKd] = useState<string>('');

  const tierColors: Record<string, string> = {
    'S++': '#ef4444',
    'S+': '#f59e0b',
    'S': '#10b981',
    'A': '#06b6d4',
    'B': '#8b5cf6',
    'C': '#64748b',
    'D': '#334155'
  };

  const tierLabels = ['S++', 'S+', 'S', 'A', 'B', 'C', 'D'];

  // Calculate Top 10 averages per kingdom
  const top10Stats = useMemo(() => {
    return kingdoms.map(k => {
      const kdPlayers = players
        .filter(p => p.server === k.server)
        .sort((a, b) => b.total_pow - a.total_pow)
        .slice(0, 10);

      const count = kdPlayers.length;
      if (count === 0) {
        return {
          server: k.server,
          count: 0,
          avg_total: 0,
          avg_unit_total: 0,
          avg_archer: 0,
          avg_cav: 0,
          avg_siege: 0
        };
      }

      const avg_total = Math.round(kdPlayers.reduce((sum, p) => sum + (p.total_pow || 0), 0) / count);
      const avg_unit_total = Math.round(avg_total / 3);
      const avg_archer = Math.round(kdPlayers.reduce((sum, p) => sum + (p.archer_pow || 0), 0) / count);
      const avg_cav = Math.round(kdPlayers.reduce((sum, p) => sum + (p.cav_pow || 0), 0) / count);
      const avg_siege = Math.round(kdPlayers.reduce((sum, p) => sum + (p.siege_pow || 0), 0) / count);

      return {
        server: k.server,
        count,
        avg_total,
        avg_unit_total,
        avg_archer,
        avg_cav,
        avg_siege
      };
    });
  }, [kingdoms, players]);

  // Sorted kingdoms for Top 25 Unit Strength chart
  const sortedKingdomsForStrength = useMemo(() => {
    const list = [...kingdoms];
    if (sortStrongestToWeakest) {
      list.sort((a, b) => {
        if (activeStrengthView === 'Archer') return b.avg_archer - a.avg_archer;
        if (activeStrengthView === 'Cav') return b.avg_cav - a.avg_cav;
        if (activeStrengthView === 'Siege') return b.avg_siege - a.avg_siege;
        return Math.round(b.avg_total / 3) - Math.round(a.avg_total / 3);
      });
    }
    return list;
  }, [kingdoms, sortStrongestToWeakest, activeStrengthView]);

  const strengthServers = sortedKingdomsForStrength.map(k => k.server);

  const allStrengthDatasets = [
    {
      id: 'Total',
      label: 'Unit Atk Avg (Total/3)',
      data: sortedKingdomsForStrength.map((k) => Math.round(k.avg_total / 3)),
      backgroundColor: '#818cf8',
      borderRadius: 4
    },
    {
      id: 'Archer',
      label: 'Archer Avg',
      data: sortedKingdomsForStrength.map((k) => k.avg_archer),
      backgroundColor: '#10b981',
      borderRadius: 4
    },
    {
      id: 'Cav',
      label: 'Cav Avg',
      data: sortedKingdomsForStrength.map((k) => k.avg_cav),
      backgroundColor: '#06b6d4',
      borderRadius: 4
    },
    {
      id: 'Siege',
      label: 'Siege Avg',
      data: sortedKingdomsForStrength.map((k) => k.avg_siege),
      backgroundColor: '#f43f5e',
      borderRadius: 4
    }
  ];

  const strengthDatasets = activeStrengthView === 'All'
    ? allStrengthDatasets
    : allStrengthDatasets.filter(d => d.id === activeStrengthView);

  const strengthChartData = {
    labels: strengthServers,
    datasets: strengthDatasets
  };

  // Sorted kingdoms for Top 10 Unit Strength chart
  const sortedTop10Stats = useMemo(() => {
    const list = [...top10Stats];
    if (sortTop10Strongest) {
      list.sort((a, b) => {
        if (activeTop10View === 'Archer') return b.avg_archer - a.avg_archer;
        if (activeTop10View === 'Cav') return b.avg_cav - a.avg_cav;
        if (activeTop10View === 'Siege') return b.avg_siege - a.avg_siege;
        return b.avg_unit_total - a.avg_unit_total;
      });
    }
    return list;
  }, [top10Stats, sortTop10Strongest, activeTop10View]);

  const top10Servers = sortedTop10Stats.map(k => k.server);

  const allTop10Datasets = [
    {
      id: 'Total',
      label: 'Top 10 Unit Avg (Total/3)',
      data: sortedTop10Stats.map((k) => k.avg_unit_total),
      backgroundColor: '#818cf8',
      borderRadius: 4
    },
    {
      id: 'Archer',
      label: 'Top 10 Archer Avg',
      data: sortedTop10Stats.map((k) => k.avg_archer),
      backgroundColor: '#10b981',
      borderRadius: 4
    },
    {
      id: 'Cav',
      label: 'Top 10 Cav Avg',
      data: sortedTop10Stats.map((k) => k.avg_cav),
      backgroundColor: '#06b6d4',
      borderRadius: 4
    },
    {
      id: 'Siege',
      label: 'Top 10 Siege Avg',
      data: sortedTop10Stats.map((k) => k.avg_siege),
      backgroundColor: '#f43f5e',
      borderRadius: 4
    }
  ];

  const top10Datasets = activeTop10View === 'All'
    ? allTop10Datasets
    : allTop10Datasets.filter(d => d.id === activeTop10View);

  const top10ChartData = {
    labels: top10Servers,
    datasets: top10Datasets
  };

  const defaultServers = kingdoms.map((k) => k.server);

  // Stacked bar chart data for tiers (Percentage of Total Power)
  const tierDatasets = tierLabels.map((tier) => {
    return {
      label: tier,
      data: defaultServers.map((server) => {
        const kdPlayers = players.filter((p) => p.server === server);
        const totalUnitPower = kdPlayers.reduce((sum, p) => sum + ((p[activeUnit] as number) || 0), 0);

        if (totalUnitPower === 0) return 0;

        const tierField = `${activeUnit}_tier` as keyof Player;
        const tierPlayers = kdPlayers.filter((p) => p[tierField] === tier);
        const tierPower = tierPlayers.reduce((sum, p) => sum + ((p[activeUnit] as number) || 0), 0);

        const selectedDropoffKd = dropoffKd || kingdoms[0]?.server || '';

        const dropoffStats = useMemo(() => {
          const kdPlayers = players
            .filter((p) => p.server === selectedDropoffKd && p.total_pow > 0)
            .sort((a, b) => b.total_pow - a.total_pow);
          if (kdPlayers.length === 0) return null;
          const top = Math.round(kdPlayers[0].total_pow);
          const bot = Math.round(kdPlayers[kdPlayers.length - 1].total_pow);
          const mid = Math.round(kdPlayers[Math.floor(kdPlayers.length / 2)].total_pow);
          const dropPct = top > 0 ? Math.round(((top - bot) / top) * 100) : 0;
          return { top, mid, bot, dropPct, count: kdPlayers.length };
        }, [players, selectedDropoffKd]);

        const dropoffChartData = useMemo(() => {
          const kdPlayers = players
            .filter((p) => p.server === selectedDropoffKd && p.total_pow > 0)
            .sort((a, b) => b.total_pow - a.total_pow);

          return {
            labels: kdPlayers.map((_, idx) => `#${idx + 1}`),
            datasets: [
              {
                label: `${selectedDropoffKd} Total Power`,
                data: kdPlayers.map((p) => Math.round(p.total_pow)),
                borderColor: '#38bdf8',
                borderWidth: 2.5,
                backgroundColor: (ctx: any) => {
                  const chart = ctx.chart;
                  const { ctx: c, chartArea } = chart;
                  if (!chartArea) return 'rgba(56, 189, 248, 0.15)';
                  const grad = c.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
                  grad.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
                  grad.addColorStop(1, 'rgba(56, 189, 248, 0.0)');
                  return grad;
                },
                tension: 0.3,
                pointRadius: 3.5,
                pointBackgroundColor: '#0f172a',
                pointBorderColor: '#38bdf8',
                pointBorderWidth: 2,
                pointHoverRadius: 6,
                fill: true,
              },
            ],
            playerNames: kdPlayers.map((p) => p.name),
          };
        }, [players, selectedDropoffKd]);

        const dropoffOptions: any = {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: 'rgba(15, 23, 42, 0.95)',
              borderColor: 'rgba(56, 189, 248, 0.4)',
              borderWidth: 1,
              padding: 10,
              callbacks: {
                title: (items: any[]) => {
                  if (!items.length) return '';
                  const idx = items[0].dataIndex;
                  const name = (dropoffChartData as any).playerNames?.[idx] || '';
                  return `${items[0].label} — ${name}`;
                },
                label: (ctx: any) => `Total Power: ${ctx.parsed.y.toLocaleString()}`,
              },
            },
          },
          scales: {
            x: { title: { display: true, text: 'Player Rank (Top to Bottom)', color: '#94a3b8' }, ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.04)' } },
            y: { beginAtZero: true, ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.07)' } },
          },
        };

        return (tierPower / totalUnitPower) * 100;
      }),
      backgroundColor: tierColors[tier]
    };
  });

  const tierChartData = {
    labels: defaultServers,
    datasets: tierDatasets
  };

  // Whale Concentration (Top 3 vs Rest)
  const whaleData = defaultServers.map(server => {
    const kdPlayers = players.filter(p => p.server === server).sort((a, b) => b.total_pow - a.total_pow);
    const totalPower = kdPlayers.reduce((sum, p) => sum + p.total_pow, 0);
    const top3Power = kdPlayers.slice(0, 3).reduce((sum, p) => sum + p.total_pow, 0);

    if (totalPower === 0) return { top3: 0, rest: 0 };
    return {
      top3: (top3Power / totalPower) * 100,
      rest: ((totalPower - top3Power) / totalPower) * 100
    };
  });

  const whaleChartData = {
    labels: defaultServers,
    datasets: [
      {
        label: 'Top 3 Players (%)',
        data: whaleData.map(d => d.top3),
        backgroundColor: '#fbbf24',
        borderRadius: { topLeft: 0, topRight: 0, bottomLeft: 4, bottomRight: 4 }
      },
      {
        label: 'Rest of Roster (%)',
        data: whaleData.map(d => d.rest),
        backgroundColor: '#334155',
        borderRadius: { topLeft: 4, topRight: 4, bottomLeft: 0, bottomRight: 0 }
      }
    ]
  };

  const baseOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom' as const,
        labels: { color: '#94a3b8', boxWidth: 12, font: { size: 11, family: 'Space Grotesk' } }
      },
      tooltip: {
        backgroundColor: '#0a0f1d',
        borderColor: '#6366f1',
        borderWidth: 1,
        titleColor: '#fff',
        bodyColor: '#e2e8f0',
        padding: 10
      }
    }
  };

  const chartOptionsStacked = {
    ...baseOptions,
    plugins: {
      ...baseOptions.plugins,
      tooltip: {
        ...baseOptions.plugins.tooltip,
        callbacks: {
          label: (context: any) => `${context.dataset.label}: ${context.raw.toFixed(1)}%`
        }
      }
    },
    scales: {
      x: { stacked: true, grid: { display: false }, ticks: { color: '#e2e8f0', font: { weight: 'bold' as const, family: 'Space Grotesk' } } },
      y: { stacked: true, max: 100, grid: { color: 'rgba(255, 255, 255, 0.04)' }, ticks: { color: '#64748b', font: { family: 'Space Grotesk' }, callback: (value: any) => `${value}%` } }
    }
  };

  const strengthOptions = {
    ...baseOptions,
    plugins: {
      ...baseOptions.plugins,
      tooltip: { ...baseOptions.plugins.tooltip, borderColor: '#06b6d4' }
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#e2e8f0', font: { weight: 'bold' as const, family: 'Space Grotesk' } } },
      y: { grid: { color: 'rgba(255, 255, 255, 0.04)' }, ticks: { color: '#64748b', font: { family: 'Space Grotesk' } } }
    }
  };

  const top10Options = {
    ...baseOptions,
    plugins: {
      ...baseOptions.plugins,
      tooltip: { ...baseOptions.plugins.tooltip, borderColor: '#a855f7' }
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#e2e8f0', font: { weight: 'bold' as const, family: 'Space Grotesk' } } },
      y: { grid: { color: 'rgba(255, 255, 255, 0.04)' }, ticks: { color: '#64748b', font: { family: 'Space Grotesk' } } }
    }
  };

  const whaleOptions = {
    ...baseOptions,
    plugins: {
      ...baseOptions.plugins,
      tooltip: {
        ...baseOptions.plugins.tooltip,
        borderColor: '#fbbf24',
        callbacks: {
          label: (context: any) => `${context.dataset.label}: ${context.raw.toFixed(1)}%`
        }
      }
    },
    scales: {
      x: { stacked: true, grid: { display: false }, ticks: { color: '#e2e8f0', font: { weight: 'bold' as const, family: 'Space Grotesk' } } },
      y: { stacked: true, max: 100, grid: { color: 'rgba(255, 255, 255, 0.04)' }, ticks: { color: '#64748b', font: { family: 'Space Grotesk' }, callback: (value: any) => `${value}%` } }
    }
  };

  const specializationChartData = useMemo(() => {
    const labels = kingdoms.map((k) => k.server);
    const pct = (part: number, total: number) => (total > 0 ? Number(((part / total) * 100).toFixed(1)) : 0);
    return {
      labels,
      datasets: [
        {
          label: 'Infantry (WoC) %',
          data: kingdoms.map((k) => pct(Math.max(0, k.avg_total - k.avg_archer - k.avg_cav - k.avg_siege), k.avg_total)),
          backgroundColor: 'rgba(129, 140, 248, 0.85)',
        },
        {
          label: 'Archer %',
          data: kingdoms.map((k) => pct(k.avg_archer, k.avg_total)),
          backgroundColor: 'rgba(52, 211, 153, 0.85)',
        },
        {
          label: 'Cavalry %',
          data: kingdoms.map((k) => pct(k.avg_cav, k.avg_total)),
          backgroundColor: 'rgba(251, 191, 36, 0.85)',
        },
        {
          label: 'Siege %',
          data: kingdoms.map((k) => pct(k.avg_siege, k.avg_total)),
          backgroundColor: 'rgba(248, 113, 113, 0.85)',
        },
      ],
    };
  }, [kingdoms]);

  const specializationOptions: any = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { labels: { color: '#cbd5e1', font: { size: 11 } } },
      tooltip: {
        callbacks: {
          label: (ctx: any) => `${ctx.dataset.label}: ${ctx.parsed.y}%`,
        },
      },
    },
    scales: {
      x: { stacked: true, ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.05)' } },
      y: { stacked: true, max: 100, ticks: { color: '#94a3b8', callback: (v: any) => `${v}%` }, grid: { color: 'rgba(255,255,255,0.08)' } },
    },
  };

  const selectedDropoffKd = dropoffKd || kingdoms[0]?.server || '';

  const dropoffChartData = useMemo(() => {
    const kdPlayers = players
      .filter((p) => p.server === selectedDropoffKd && p.total_pow > 0)
      .sort((a, b) => b.total_pow - a.total_pow);

    return {
      labels: kdPlayers.map((_, idx) => `#${idx + 1}`),
      datasets: [
        {
          label: `${selectedDropoffKd} Total Power`,
          data: kdPlayers.map((p) => Math.round(p.total_pow)),
          borderColor: '#38bdf8',
          borderWidth: 2.5,
          backgroundColor: (ctx: any) => {
            const chart = ctx.chart;
            const { ctx: c, chartArea } = chart;
            if (!chartArea) return 'rgba(56, 189, 248, 0.15)';
            const grad = c.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
            grad.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
            grad.addColorStop(1, 'rgba(56, 189, 248, 0.0)');
            return grad;
          },
          tension: 0.3,
          pointRadius: 3.5,
          pointBackgroundColor: '#0f172a',
          pointBorderColor: '#38bdf8',
          pointBorderWidth: 2,
          pointHoverRadius: 6,
          fill: true,
        },
      ],
      playerNames: kdPlayers.map((p) => p.name),
    };
  }, [players, selectedDropoffKd]);

  const dropoffOptions: any = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        borderColor: 'rgba(56, 189, 248, 0.4)',
        borderWidth: 1,
        padding: 10,
        callbacks: {
          title: (items: any[]) => {
            if (!items.length) return '';
            const idx = items[0].dataIndex;
            const name = (dropoffChartData as any).playerNames?.[idx] || '';
            return `${items[0].label} — ${name}`;
          },
          label: (ctx: any) => `Total Power: ${ctx.parsed.y.toLocaleString()}`,
        },
      },
    },
    scales: {
      x: { title: { display: true, text: 'Player Rank (Top to Bottom)', color: '#94a3b8' }, ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.04)' } },
      y: { beginAtZero: true, ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.07)' } },
    },
  };

  return (
    <div style={{ width: '100%', maxWidth: '1400px', marginBottom: '32px' }} className="animate-fade-in">
      <div className="section-title">
        <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <BarChart2 size={24} color="#818cf8" /> KD Benchmarks & Graphs
        </span>
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '20px'
        }}
      >
        {/* ROW 1 */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>

          {/* Chart 1 */}
          <div className="cyber-panel" style={{ padding: '20px', boxShadow: '0 16px 40px -12px rgba(0, 0, 0, 0.8), 0 0 20px rgba(99, 102, 241, 0.15)' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ color: '#ec4899' }}>◈</span> Tier Composition
                </h3>
                <span style={{ fontSize: '0.72rem', color: '#94a3b8', fontFamily: 'Space Grotesk' }}>
                  Power Contribution (%)
                </span>
              </div>
              <div className="btn-group">
                {(['total_pow', 'archer_pow', 'cav_pow', 'siege_pow'] as UnitPowType[]).map((unit) => (
                  <button key={unit} className={`btn-toggle ${activeUnit === unit ? 'active' : ''}`} onClick={() => setActiveUnit(unit)}>
                    {unit === 'total_pow' ? 'Total Atk' : unit === 'archer_pow' ? 'Archer' : unit === 'cav_pow' ? 'Cav' : 'Siege'}
                  </button>
                ))}
              </div>
            </div>
            <div className="custom-scrollbar" style={{ overflowX: 'auto', overflowY: 'hidden', paddingBottom: '8px' }}>
              <div style={{ height: '300px', minWidth: `${Math.max(kingdoms.length * 45, 400)}px`, position: 'relative' }}>
                <Bar data={tierChartData} options={chartOptionsStacked} />
              </div>
            </div>
          </div>

          {/* Chart 2: Whale Concentration */}
          <div className="cyber-panel" style={{ padding: '20px', boxShadow: '0 16px 40px -12px rgba(0, 0, 0, 0.8), 0 0 20px rgba(251, 191, 36, 0.15)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ color: '#fbbf24' }}>◈</span> Whale Concentration
              </h3>
              <span style={{ fontSize: '0.72rem', color: '#94a3b8', fontFamily: 'Space Grotesk' }}>
                Top 3 vs Rest (%)
              </span>
            </div>
            <div className="custom-scrollbar" style={{ overflowX: 'auto', overflowY: 'hidden', paddingBottom: '8px' }}>
              <div style={{ height: '300px', minWidth: `${Math.max(kingdoms.length * 45, 400)}px`, position: 'relative' }}>
                <Bar data={whaleChartData} options={whaleOptions} />
              </div>
            </div>
          </div>

        </div>

        {/* ROW 2: Top 25 Unit Strength Averages */}
        <div className="cyber-panel" style={{ padding: '20px', boxShadow: '0 16px 40px -12px rgba(0, 0, 0, 0.8), 0 0 20px rgba(6, 182, 212, 0.15)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ color: '#06b6d4' }}>◈</span> Top 25 Unit Strength Averages
              </h3>
              <span style={{ fontSize: '0.72rem', color: '#94a3b8', fontFamily: 'Space Grotesk' }}>
                {sortStrongestToWeakest ? 'Ranked from Strongest to Weakest' : 'Standard Kingdom Order'}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              <button
                className={`btn-toggle ${sortStrongestToWeakest ? 'active' : ''}`}
                onClick={() => setSortStrongestToWeakest(!sortStrongestToWeakest)}
                title="Toggle sorting from strongest to weakest"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  flex: 'none',
                  padding: '6px 12px',
                  border: '1px solid rgba(99, 102, 241, 0.3)',
                  background: sortStrongestToWeakest ? 'linear-gradient(135deg, #6366f1, #4f46e5)' : 'rgba(10, 15, 28, 0.85)',
                  color: sortStrongestToWeakest ? '#fff' : 'var(--text-muted)',
                  boxShadow: sortStrongestToWeakest ? '0 0 12px rgba(99, 102, 241, 0.4)' : 'none'
                }}
              >
                <ArrowDownUp size={13} />
                {sortStrongestToWeakest ? 'Sorted: Strongest' : 'Sort: Default'}
              </button>

              <div className="btn-group" style={{ width: 'auto', flex: 'none', margin: 0 }}>
                {(['All', 'Total', 'Archer', 'Cav', 'Siege'] as const).map((view) => (
                  <button
                    key={view}
                    className={`btn-toggle ${activeStrengthView === view ? 'active' : ''}`}
                    onClick={() => setActiveStrengthView(view)}
                  >
                    {view}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="custom-scrollbar" style={{ overflowX: 'auto', overflowY: 'hidden', paddingBottom: '8px' }}>
            <div style={{ height: '320px', minWidth: `${Math.max(kingdoms.length * (activeStrengthView === 'All' ? 80 : 45), 500)}px`, position: 'relative' }}>
              <Bar data={strengthChartData} options={strengthOptions} />
            </div>
          </div>
        </div>

        {/* ROW 3: Top 10 Unit Strength Averages */}
        <div className="cyber-panel" style={{ padding: '20px', boxShadow: '0 16px 40px -12px rgba(0, 0, 0, 0.8), 0 0 20px rgba(168, 85, 247, 0.15)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ color: '#a855f7' }}>◈</span> Top 10 Unit Strength Averages
              </h3>
              <span style={{ fontSize: '0.72rem', color: '#94a3b8', fontFamily: 'Space Grotesk' }}>
                Apex comparison of the Top 10 players of each kingdom
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              <button
                className={`btn-toggle ${sortTop10Strongest ? 'active' : ''}`}
                onClick={() => setSortTop10Strongest(!sortTop10Strongest)}
                title="Toggle sorting from strongest to weakest"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  flex: 'none',
                  padding: '6px 12px',
                  border: '1px solid rgba(168, 85, 247, 0.4)',
                  background: sortTop10Strongest ? 'linear-gradient(135deg, #a855f7, #7c3aed)' : 'rgba(10, 15, 28, 0.85)',
                  color: sortTop10Strongest ? '#fff' : 'var(--text-muted)',
                  boxShadow: sortTop10Strongest ? '0 0 12px rgba(168, 85, 247, 0.4)' : 'none'
                }}
              >
                <ArrowDownUp size={13} />
                {sortTop10Strongest ? 'Sorted: Strongest' : 'Sort: Default'}
              </button>

              <div className="btn-group" style={{ width: 'auto', flex: 'none', margin: 0 }}>
                {(['All', 'Total', 'Archer', 'Cav', 'Siege'] as const).map((view) => (
                  <button
                    key={view}
                    className={`btn-toggle ${activeTop10View === view ? 'active' : ''}`}
                    onClick={() => setActiveTop10View(view)}
                  >
                    {view}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="custom-scrollbar" style={{ overflowX: 'auto', overflowY: 'hidden', paddingBottom: '8px' }}>
            <div style={{ height: '320px', minWidth: `${Math.max(kingdoms.length * (activeTop10View === 'All' ? 80 : 45), 500)}px`, position: 'relative' }}>
              <Bar data={top10ChartData} options={top10Options} />
            </div>
          </div>
        </div>

        {/* Chart 5: Troop Specialization Breakdown */}
        <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gridColumn: '1 / -1' }}>
          <div style={{ marginBottom: '16px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', gap: '6px' }}>
              Troop Specialization Breakdown (100% Stacked)
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>
              Share of each Kingdom&apos;s average power from Infantry (WoC), Archer, Cavalry, and Siege.
            </p>
          </div>
          <div className="custom-scrollbar" style={{ overflowX: 'auto', overflowY: 'hidden', paddingBottom: '8px' }}>
            <div style={{ height: '300px', minWidth: `${Math.max(kingdoms.length * 45, 500)}px`, position: 'relative' }}>
              <Bar data={specializationChartData} options={specializationOptions} />
            </div>
          </div>
        </div>

      </div>

      {/* Chart 6: KD Power Drop-off Curve */}
      <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gridColumn: '1 / -1' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '12px' }}>
          <div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', gap: '6px' }}>
              Attack Power Drop-off (Top to Bottom)
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>
              Shows how sharply a Kingdom&apos;s Attack Power drops from #1 down to the bottom of the roster.
            </p>
          </div>
          <select
            value={selectedDropoffKd}
            onChange={(e) => setDropoffKd(e.target.value)}
            style={{ background: '#0f172a', color: '#f8fafc', border: '1px solid #334155', borderRadius: '6px', padding: '6px 10px', fontSize: '0.85rem' }}
          >
            {[...kingdoms]
              .sort((a, b) => (parseInt(a.server.replace(/\D/g, ''), 10) || 0) - (parseInt(b.server.replace(/\D/g, ''), 10) || 0))
              .map((k) => (
                <option key={k.server} value={k.server}>{k.server}</option>
              ))}
          </select>
        </div>
        <div style={{ height: '300px', position: 'relative' }}>
          <Line data={dropoffChartData} options={dropoffOptions} />
        </div>
      </div>

    </div>
  );
};
