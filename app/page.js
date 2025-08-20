"use client"
import { useEffect, useMemo, useState, useCallback } from "react"
import axios from "axios"
import { requiredScoreToBeatPTT, playRating } from "../lib/rating"

// Tier to farm points mapping based on the sheet
const getTierInfo = (tierNum) => {
  if (!tierNum) return { grade: 'NO', farmPoints: 0 };
  
  const tier = parseFloat(tierNum);
  if (tier <= 1.0) return { grade: 'X+', farmPoints: 10 };
  if (tier <= 2.0) return { grade: 'X', farmPoints: 8 };
  if (tier <= 3.0) return { grade: 'S+', farmPoints: 7 };
  if (tier <= 4.0) return { grade: 'S', farmPoints: 6 };
  if (tier <= 5.0) return { grade: 'A+', farmPoints: 5 };
  if (tier <= 6.0) return { grade: 'A', farmPoints: 4 };
  if (tier <= 6.5) return { grade: 'B+', farmPoints: 3.5 };
  if (tier <= 7.0) return { grade: 'B', farmPoints: 3 };
  if (tier <= 7.5) return { grade: 'C+', farmPoints: 2.5 };
  if (tier <= 8.0) return { grade: 'C', farmPoints: 2 };
  if (tier <= 8.5) return { grade: 'D+', farmPoints: 1.5 };
  if (tier <= 9.0) return { grade: 'D', farmPoints: 1 };
  return { grade: 'NO', farmPoints: 0 };
};

// Level Accordion Component
function LevelAccordion({ level, levelItems, tierOrder, isExpanded, onToggle }) {
  return (
    <div style={{
      marginBottom: '24px',
      border: '1px solid var(--border)',
      borderRadius: '16px',
      overflow: 'hidden',
      boxShadow: 'var(--shadow-md)'
    }}>
      {/* Level Header - Clickable Accordion */}
      <div 
        onClick={() => onToggle(level)}
        style={{
          background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.15), rgba(0, 212, 255, 0.15))',
          padding: '20px',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: isExpanded ? '1px solid var(--border)' : 'none',
          transition: 'all 0.3s ease'
        }}
        onMouseEnter={(e) => e.target.style.background = 'linear-gradient(135deg, rgba(139, 92, 246, 0.2), rgba(0, 212, 255, 0.2))'}
        onMouseLeave={(e) => e.target.style.background = 'linear-gradient(135deg, rgba(139, 92, 246, 0.15), rgba(0, 212, 255, 0.15))'}
      >
        <h3 style={{
          fontSize: '20px',
          fontWeight: '700',
          color: 'var(--arcaea-secondary)',
          margin: 0
        }}>
          {level} Level
        </h3>
        <div style={{
          fontSize: '24px',
          transition: 'transform 0.3s ease',
          transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)'
        }}>
          ▼
        </div>
      </div>

      {/* Level Content - Accordion */}
      {isExpanded && (
        <div style={{
          background: 'var(--surface)',
          padding: '24px'
        }}>
          {/* Farm Tier Summary */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
            gap: '12px',
            marginBottom: '24px',
            padding: '16px',
            background: 'rgba(139, 92, 246, 0.05)',
            borderRadius: '12px',
            border: '1px solid rgba(139, 92, 246, 0.1)'
          }}>
            {tierOrder.map(tier => {
              const tierCharts = levelItems[tier] || [];
              if (tierCharts.length === 0) return null;
              
              return (
                <div key={tier} style={{
                  textAlign: 'center',
                  padding: '12px',
                  background: 'var(--surface-light)',
                  borderRadius: '8px',
                  border: '1px solid var(--border)'
                }}>
                  <div style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-muted)', marginBottom: '4px' }}>
                    {tier}
                  </div>
                  <div style={{ fontSize: '18px', fontWeight: '700', color: 'var(--arcaea-secondary)' }}>
                    {tierCharts.length}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    charts
                  </div>
                </div>
              );
            })}
          </div>

          {/* Charts Table for this Level */}
          <div style={{ overflowX: 'auto' }}>
            <table style={{
              width: '100%',
              borderCollapse: 'collapse',
              minWidth: '800px'
            }}>
              <thead>
                <tr style={{
                  background: 'var(--surface-light)',
                  borderBottom: '1px solid var(--border)'
                }}>
                  <th style={{
                    textAlign: 'left',
                    padding: '12px',
                    fontSize: '13px',
                    fontWeight: '600',
                    color: 'var(--text-muted)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>Song</th>
                  <th style={{
                    textAlign: 'left',
                    padding: '12px',
                    fontSize: '13px',
                    fontWeight: '600',
                    color: 'var(--text-muted)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>CC</th>
                  <th style={{
                    textAlign: 'left',
                    padding: '12px',
                    fontSize: '13px',
                    fontWeight: '600',
                    color: 'var(--text-muted)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>Tier #</th>
                  <th style={{
                    textAlign: 'left',
                    padding: '12px',
                    fontSize: '13px',
                    fontWeight: '600',
                    color: 'var(--text-muted)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>Farm Tier</th>
                  <th style={{
                    textAlign: 'left',
                    padding: '12px',
                    fontSize: '13px',
                    fontWeight: '600',
                    color: 'var(--text-muted)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>Farm Points</th>
                  <th style={{
                    textAlign: 'left',
                    padding: '12px',
                    fontSize: '13px',
                    fontWeight: '600',
                    color: 'var(--text-muted)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>Pack</th>
                  <th style={{
                    textAlign: 'left',
                    padding: '12px',
                    fontSize: '13px',
                    fontWeight: '600',
                    color: 'var(--text-muted)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>Required Score</th>
                  <th style={{
                    textAlign: 'left',
                    padding: '12px',
                    fontSize: '13px',
                    fontWeight: '600',
                    color: 'var(--text-muted)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>Recommendation</th>
                </tr>
              </thead>
              <tbody>
                {tierOrder.map(tier => {
                  const tierCharts = levelItems[tier] || [];
                  if (tierCharts.length === 0) return null;
                  
                  return tierCharts.map((item, index) => (
                    <tr key={`${level}-${tier}-${index}`} style={{
                      borderBottom: '1px solid var(--border)',
                      transition: 'background-color 0.2s ease'
                    }}
                    onMouseEnter={(e) => e.target.closest('tr').style.backgroundColor = 'var(--surface-light)'}
                    onMouseLeave={(e) => e.target.closest('tr').style.backgroundColor = 'transparent'}>
                      <td style={{ padding: '12px', fontWeight: '500' }}>{item.song}</td>
                      <td style={{ padding: '12px', fontFamily: 'monospace', fontWeight: '600' }}>
                        {item.cc.toFixed(1)}
                      </td>
                      <td style={{ padding: '12px', fontFamily: 'monospace', fontWeight: '600', color: 'var(--text-muted)' }}>
                        {item.tier_num || '?'}
                      </td>
                      <td style={{ padding: '12px' }}>
                        <FarmTierBadge tier={item.grade} />
                      </td>
                      <td style={{ padding: '12px', fontFamily: 'monospace', fontWeight: '600' }}>
                        {item.farm || '0'}
                      </td>
                      <td style={{ padding: '12px', fontSize: '12px', color: 'var(--text-muted)' }}>
                        {item.packs[0] || 'Unknown'}
                      </td>
                      <td style={{ padding: '12px', fontFamily: 'monospace', fontWeight: '600', color: 'var(--arcaea-primary)' }}>
                        {item.required.toLocaleString()}
                      </td>
                      <td style={{ padding: '12px', fontFamily: 'monospace', fontWeight: '600', color: 'var(--arcaea-secondary)' }}>
                        {item.recScore.toFixed(2)}
                      </td>
                    </tr>
                  ));
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// Farm tier component with Arcaea colors
function FarmTierBadge({ tier, farmPoints }) {
  const getTierColor = (tier) => {
    switch (tier) {
      case 'X+': return { bg: '#ff6b6b', text: '#fff', border: '#ff5252' }
      case 'X': return { bg: '#ff8e53', text: '#fff', border: '#ff7043' }
      case 'S+': return { bg: '#ffb74d', text: '#fff', border: '#ffa726' }
      case 'S': return { bg: '#ffd54f', text: '#000', border: '#ffc107' }
      case 'A+': return { bg: '#81c784', text: '#fff', border: '#66bb6a' }
      case 'A': return { bg: '#4db6ac', text: '#fff', border: '#26a69a' }
      case 'B+': return { bg: '#64b5f6', text: '#fff', border: '#42a5f5' }
      case 'B': return { bg: '#7986cb', text: '#fff', border: '#5c6bc0' }
      case 'C+': return { bg: '#ba68c8', text: '#fff', border: '#ab47bc' }
      case 'C': return { bg: '#f06292', text: '#fff', border: '#ec407a' }
      case 'D+': return { bg: '#a1887f', text: '#fff', border: '#8d6e63' }
      case 'D': return { bg: '#90a4ae', text: '#fff', border: '#78909c' }
      case 'NO': return { bg: '#e0e0e0', text: '#000', border: '#bdbdbd' }
      default: return { bg: '#424242', text: '#fff', border: '#212121' }
    }
  }

  const colors = getTierColor(tier)
  
  return (
    <div style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '6px',
      padding: '4px 8px',
      borderRadius: '20px',
      fontSize: '11px',
      fontWeight: '600',
      textTransform: 'uppercase',
      letterSpacing: '0.5px',
      backgroundColor: colors.bg,
      color: colors.text,
      border: `1px solid ${colors.border}`,
      boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
    }}>
      <span>{tier || '?'}</span>
      {farmPoints && (
        <span style={{
          backgroundColor: 'rgba(255,255,255,0.2)',
          padding: '2px 6px',
          borderRadius: '10px',
          fontSize: '10px'
        }}>
          {farmPoints} pts
        </span>
      )}
    </div>
  )
}

// Song level indicator component
function LevelIndicator({ level, cc }) {
  const getLevelColor = (level) => {
    if (level.includes('Future')) return { bg: '#00d4ff', text: '#000' }
    if (level.includes('Present')) return { bg: '#8b5cf6', text: '#fff' }
    if (level.includes('Past')) return { bg: '#10b981', text: '#fff' }
    return { bg: '#6b7280', text: '#fff' }
  }

  const colors = getLevelColor(level)
  
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '8px'
    }}>
      <div style={{
        backgroundColor: colors.bg,
        color: colors.text,
        padding: '4px 8px',
        borderRadius: '6px',
        fontSize: '11px',
        fontWeight: '600',
        textTransform: 'uppercase',
        letterSpacing: '0.5px'
      }}>
        {level}
      </div>
      <div style={{
        backgroundColor: 'rgba(255,255,255,0.1)',
        color: 'var(--text-muted)',
        padding: '4px 8px',
        borderRadius: '6px',
        fontSize: '11px',
        fontWeight: '600',
        fontFamily: 'monospace'
      }}>
        CC {cc.toFixed(1)}
      </div>
    </div>
  )
}

// Chart card component
function ChartCard({ chart, index }) {
  return (
    <div className="fade-in" style={{
      animationDelay: `${index * 0.1}s`,
      background: 'var(--surface)',
      borderRadius: '16px',
      padding: '16px',
      border: '1px solid var(--border)',
      boxShadow: 'var(--shadow-lg)',
      transition: 'all 0.3s ease',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Gradient overlay */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: '4px',
        background: 'var(--gradient-primary)'
      }} />
      
      {/* Cover image */}
      {chart.cover_url ? (
        <div style={{
          position: 'relative',
          marginBottom: '16px',
          borderRadius: '12px',
          overflow: 'hidden',
          boxShadow: 'var(--shadow-md)'
        }}>
          <img 
            src={chart.cover_url} 
            alt={`${chart.song} cover`} 
            style={{
              width: '100%',
              aspectRatio: '1/1',
              objectFit: 'cover',
              transition: 'transform 0.3s ease'
            }}
            onMouseEnter={(e) => e.target.style.transform = 'scale(1.05)'}
            onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
            onError={(e) => {
              console.log('Failed to load image:', chart.cover_url);
              e.target.style.display = 'none';
              e.target.nextSibling.style.display = 'flex';
            }}
          />
          <div style={{
            position: 'absolute',
            top: '8px',
            right: '8px',
            background: 'rgba(0,0,0,0.8)',
            color: 'white',
            padding: '4px 8px',
            borderRadius: '20px',
            fontSize: '10px',
            fontWeight: '600'
          }}>
            #{index + 1}
          </div>
        </div>
      ) : (
        <div style={{
          width: '100%',
          aspectRatio: '1/1',
          background: 'var(--gradient-surface)',
          borderRadius: '12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '16px',
          border: '1px solid var(--border)'
        }}>
          <span style={{ color: 'var(--text-muted)', fontSize: '14px' }}>No Cover</span>
        </div>
      )}

      {/* Song info */}
      <div style={{ marginBottom: '12px' }}>
        <h3 style={{
          fontSize: '16px',
          fontWeight: '700',
          color: 'var(--foreground)',
          marginBottom: '8px',
          lineHeight: '1.3'
        }}>
          {chart.song}
        </h3>
        <LevelIndicator level={chart.level} cc={chart.cc} />
      </div>

      {/* Farm tier and points */}
      <div style={{ marginBottom: '12px' }}>
        <FarmTierBadge tier={chart.grade} farmPoints={chart.farm} />
      </div>

      {/* Required score and PTT gain potential */}
      <div style={{
        background: 'rgba(0, 212, 255, 0.1)',
        border: '1px solid rgba(0, 212, 255, 0.2)',
        borderRadius: '8px',
        padding: '12px',
        marginBottom: '12px'
      }}>
        <div style={{
          fontSize: '12px',
          color: 'var(--text-muted)',
          marginBottom: '4px'
        }}>
          Required to increase potential
        </div>
        <div style={{
          fontSize: '18px',
          fontWeight: '700',
          color: 'var(--arcaea-primary)',
          fontFamily: 'monospace',
          marginBottom: '8px'
        }}>
          {chart.required.toLocaleString()}
        </div>
        <div style={{
          fontSize: '12px',
          color: 'var(--arcaea-success)',
          fontWeight: '600'
        }}>
          Farm Tier: {chart.grade || 'NO'}
        </div>
      </div>

      {/* Play rating info */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '8px',
        fontSize: '11px'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ color: 'var(--text-muted)', marginBottom: '2px' }}>9.90</div>
          <div style={{ fontWeight: '600', color: 'var(--arcaea-success)' }}>{chart.pr990}</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ color: 'var(--text-muted)', marginBottom: '2px' }}>9.95</div>
          <div style={{ fontWeight: '600', color: 'var(--arcaea-warning)' }}>{chart.pr995}</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ color: 'var(--text-muted)', marginBottom: '2px' }}>10.00</div>
          <div style={{ fontWeight: '600', color: 'var(--arcaea-danger)' }}>{chart.pr1000}</div>
        </div>
      </div>

      {/* Packs */}
      {chart.packs.length > 0 && (
        <div style={{
          marginTop: '12px',
          padding: '8px 12px',
          background: 'rgba(139, 92, 246, 0.1)',
          border: '1px solid rgba(139, 92, 246, 0.2)',
          borderRadius: '8px',
          fontSize: '11px',
          color: 'var(--text-muted)'
        }}>
          <div style={{ fontWeight: '600' }}>
            {chart.packs}
          </div>
        </div>
      )}
    </div>
  )
}

export default function Page() {
  const [ptt, setPtt] = useState(11.00)
  const [data, setData] = useState([])
  const [q, setQ] = useState("")
  const [grade, setGrade] = useState("")
  const [expandedLevels, setExpandedLevels] = useState(() => new Set())

  useEffect(() => {
    axios.get("./data/charts.json").then(res => setData(res.data.items || []))
  }, [])

  // Handle hydration mismatch by setting expandedLevels after mount
  useEffect(() => {
    setExpandedLevels(new Set())
  }, [])

  const toggleLevel = useCallback((level) => {
    setExpandedLevels(prev => {
      const newSet = new Set(prev)
      if (newSet.has(level)) {
        newSet.delete(level)
      } else {
        newSet.add(level)
      }
      return newSet
    })
  }, [])

  const items = useMemo(() => {
    const filtered = data.filter(x => {
      if (q && !(`${x.song}`.toLowerCase().includes(q.toLowerCase()))) return false
      if (grade && x.grade !== grade) return false
      return requiredScoreToBeatPTT(x.cc, ptt) !== Infinity
    })
    return filtered.map(x => {
      const required = requiredScoreToBeatPTT(x.cc, ptt)
      // Get tier info from tier_num
      const tierInfo = getTierInfo(x.tier_num);
      const farmPoints = tierInfo.farmPoints;
      const recScore = farmPoints * 0.7 + (10000000 - required) * 0.0000003
      
      return {
        ...x,
        required,
        grade: tierInfo.grade,
        farm: farmPoints,
        recScore: Number(recScore.toFixed(3)),
        pr990: Number(playRating(x.cc, 9900000).toFixed(2)),
        pr995: Number(playRating(x.cc, 9950000).toFixed(2)),
        pr1000: Number(playRating(x.cc, 10000000).toFixed(2))
      }
    }).sort((a,b) => b.recScore - a.recScore || a.required - b.required)
  }, [data, ptt, q, grade])

  return (
    <main style={{
      minHeight: '100vh',
      background: 'var(--background)',
      padding: '24px',
      maxWidth: '1400px',
      margin: '0 auto'
    }}>
      {/* Header */}
      <header style={{
        textAlign: 'center',
        padding: '32px 0'
      }}>
        <h1 style={{
          fontSize: '48px',
          fontWeight: '800',
          marginBottom: '16px',
          background: 'var(--gradient-primary)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text'
        }}>
          Arcaea Farm Planner
        </h1>
        <p style={{
          fontSize: '18px',
          color: 'var(--text-muted)',
        
        }}>
          Optimize your chart progression and maximize your Potential (PTT) gains
        </p>
      </header>

      {/* Guide Section */}
      <section style={{
        background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.1), rgba(0, 212, 255, 0.1))',
        borderRadius: '20px',
        padding: '28px',
        marginBottom: '28px',
        border: '2px solid rgba(139, 92, 246, 0.3)',
        boxShadow: '0 8px 32px rgba(139, 92, 246, 0.15), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Glitch effect overlay */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'linear-gradient(45deg, transparent 30%, rgba(139, 92, 246, 0.05) 50%, transparent 70%)',
          animation: 'glitch 3s infinite linear',
          pointerEvents: 'none'
        }} />
        <h2 style={{
          fontSize: '24px',
          fontWeight: '800',
          marginBottom: '20px',
          color: 'var(--foreground)',
          textShadow: '0 2px 4px rgba(139, 92, 246, 0.3)'
        }}>
          Farm Tier System
        </h2> 
        <div style={{ display: 'grid', gap: '8px', fontSize: '14px' }}>
              <div><strong>X+:</strong> very likely to appear among your top plays. This rating got assigned in very rare instances.</div>
              <div><strong>X:</strong> should be in every b30</div>
              <div><strong>S+:</strong> should be in most b30&apos;s</div>
              <div><strong>S:</strong> amazing pick</div>
              <div><strong>A+:</strong> solid pick</div>
              <div><strong>A:</strong> solid pick</div>
              <div><strong>B+:</strong> good pick but often determined by skillset</div>
              <div><strong>B:</strong> good pick but often determined by skillset</div>
              <div><strong>C+:</strong> mid pick, encouraged to play only if you like it</div>
              <div><strong>C:</strong> mid pick, encouraged to play only if you like it</div>
              <div><strong>D+:</strong> bad pick, not recommended</div>
              <div><strong>D:</strong> bad pick, not recommended</div>
              <div><strong>NO:</strong> you most likely will never gain potential off them, play them for fun only</div>
            </div>


      </section>

      {/* Controls */}
      <section style={{
        background: 'var(--surface)',
        borderRadius: '20px',
        padding: '24px',
        marginBottom: '32px',
        border: '1px solid var(--border)',
        boxShadow: 'var(--shadow-lg)'
      }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '20px',
          alignItems: 'end'
        }}>
          <div>
            <label style={{
              display: 'block',
              fontSize: '14px',
              color: 'var(--text-muted)',
              marginBottom: '8px',
              fontWeight: '500'
            }}>
              Current PTT
            </label>
            <input 
              type="number" 
              inputMode="decimal"
              value={ptt}
              onChange={e => {
                const value = e.target.value
                // Allow empty string and valid decimal numbers with up to 2 decimal places
                if (value === '' || /^\d*\.?\d{0,2}$/.test(value)) {
                  if (value === '') {
                    setPtt(0)
                  } else {
                    const parsed = parseFloat(value)
                    if (!isNaN(parsed) && parsed >= 0 && parsed <= 12.99) {
                      setPtt(parsed)
                    }
                  }
                }
              }}
              onBlur={() => {
                if (ptt < 0) setPtt(0)
                if (ptt > 12.99) setPtt(12.99)
              }}
              style={{
                width: '100%',
                padding: '12px 16px',
                border: '1px solid var(--border)',
                borderRadius: '12px',
                background: 'var(--surface-light)',
                color: 'var(--foreground)',
                fontSize: '16px',
                fontWeight: '600',
                transition: 'all 0.3s ease'
              }}
            />
          </div>
          
          <div>
            <label style={{
              display: 'block',
              fontSize: '14px',
              color: 'var(--text-muted)',
              marginBottom: '8px',
              fontWeight: '500'
            }}>
              Search Song
            </label>
            <input 
              value={q} 
              onChange={e => setQ(e.target.value)} 
              placeholder="Type to filter songs..."
              style={{
                width: '100%',
                padding: '12px 16px',
                border: '1px solid var(--border)',
                borderRadius: '12px',
                background: 'var(--surface-light)',
                color: 'var(--foreground)',
                fontSize: '16px',
                transition: 'all 0.3s ease'
              }}
            />
          </div>
          
          <div>
            <label style={{
              display: 'block',
              fontSize: '14px',
              color: 'var(--text-muted)',
              marginBottom: '8px',
              fontWeight: '500'
            }}>
              Farm Grade
            </label>
            <select 
              value={grade} 
              onChange={e => setGrade(e.target.value)}
              style={{
                width: '100%',
                padding: '12px 16px',
                border: '1px solid var(--border)',
                borderRadius: '12px',
                background: 'var(--surface-light)',
                color: 'var(--foreground)',
                fontSize: '16px',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
            >
              <option value="">All Grades</option>
              <option>X+</option><option>X</option><option>S+</option><option>S</option>
              <option>A+</option><option>A</option><option>B+</option><option>B</option>
              <option>C+</option><option>C</option><option>D+</option><option>D</option>
              <option>NO</option>
            </select>
          </div>
          

        </div>
      </section>



      {/* Top Charts Grid */}
      <section style={{ marginBottom: '40px' }}>
        <h2 style={{
          fontSize: '24px',
          fontWeight: '700',
          marginBottom: '20px',
          color: 'var(--foreground)'
        }}>
          Top Charts for Your PTT
        </h2>
        <div style={{
          display: 'grid',
          gap: '20px',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))'
        }}>
          {items.slice(0, 9).map((chart, i) => (
            <ChartCard key={i} chart={chart} index={i} />
          ))}
        </div>
      </section>

      {/* All Charts by Level */}
      <section>
        <h2 style={{
          fontSize: '24px',
          fontWeight: '700',
          marginBottom: '20px',
          color: 'var(--foreground)'
        }}>
          All Charts by Level
        </h2>
        
        {(() => {
          // Group items by level_label first, then by farm tier
          const grouped = {};
          items.forEach(item => {
            const level = item.level_label || item.level || 'Unknown'; // Use level_label if available, fallback to level, then 'Unknown'
            const tier = item.grade || 'NO';
            if (!grouped[level]) grouped[level] = {};
            if (!grouped[level][tier]) grouped[level][tier] = [];
            grouped[level][tier].push(item);
          });

          // Sort levels by CC from low to high (8, 8+, 9, 9+, 10, etc.)
          const sortedLevels = Object.keys(grouped).sort((a, b) => {
            // Extract CC from level (e.g., "8" from "8", "9+" from "9+")
            const aCC = parseFloat(a.replace('+', ''));
            const bCC = parseFloat(b.replace('+', ''));
            
            if (aCC !== bCC) {
              return aCC - bCC; // Lower CC first
            }
            
            // If same CC, put non-plus versions before plus versions
            if (a.includes('+') && !b.includes('+')) return 1;
            if (!a.includes('+') && b.includes('+')) return -1;
            
            return a.localeCompare(b);
          });

          const tierOrder = ['X+', 'X', 'S+', 'S', 'A+', 'A', 'B+', 'B', 'C+', 'C', 'D+', 'D', 'NO'];

          return sortedLevels.map(level => (
            <LevelAccordion 
              key={level}
              level={level}
              levelItems={grouped[level]}
              tierOrder={tierOrder}
              isExpanded={expandedLevels.has(level)}
              onToggle={toggleLevel}
            />
          ));
        })()}
      </section>
    </main>
  )
}
