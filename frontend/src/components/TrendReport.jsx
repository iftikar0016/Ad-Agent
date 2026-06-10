import React, { useState, useEffect } from 'react';
import { fetchTrends, fetchMonitoredCreators } from '../utils/api';
import { Eye, Flame, RotateCw, Video, UserPlus } from 'lucide-react';

export default function TrendReport({ onSelectVideo }) {
  const [trends, setTrends] = useState({ videos: [], spikes: [], total_monitored: 0 });
  const [creators, setCreators] = useState([]);
  const [selectedCreator, setSelectedCreator] = useState('');
  const [loading, setLoading] = useState(false);
  const [customHandle, setCustomHandle] = useState('');

  const handleCustomHandleSearch = () => {
    if (customHandle.trim()) {
      const handle = customHandle.trim().startsWith('@') ? customHandle.trim() : `@${customHandle.trim()}`;
      setSelectedCreator(handle);
      loadData(handle);
    }
  };

  const loadData = async (handle = null) => {
    setLoading(true);
    try {
      const trendData = await fetchTrends(handle);
      setTrends(trendData);
      
      const creatorList = await fetchMonitoredCreators();
      setCreators(creatorList);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreatorChange = (e) => {
    const handle = e.target.value;
    setSelectedCreator(handle);
    loadData(handle || null);
  };

  return (
    <div className="animate-fade-in" style={styles.container}>
      <header style={styles.header}>
        <div>
          <h1 style={styles.title}>Creator Trend Report</h1>
          <p style={styles.subtitle}>Scan top financial creators for breakout viral content spikes</p>
        </div>
        <div style={styles.actions}>
          <div className="form-group" style={{ minWidth: '180px' }}>
            <select 
              value={selectedCreator}
              onChange={handleCreatorChange}
              className="form-input"
              style={styles.select}
            >
              <option value="">All Monitored Channels</option>
              {creators.map((c) => (
                <option key={c.handle} value={c.handle}>{c.name}</option>
              ))}
            </select>
          </div>
          
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <input
              type="text"
              placeholder="Custom channel handle (e.g. @MrBeast)"
              value={customHandle}
              onChange={(e) => setCustomHandle(e.target.value)}
              className="form-input"
              style={{ width: '250px', height: '42px' }}
              onKeyDown={(e) => e.key === 'Enter' && handleCustomHandleSearch()}
            />
            <button onClick={handleCustomHandleSearch} className="btn btn-secondary" style={{ height: '42px' }}>
              Track
            </button>
          </div>

          <button onClick={() => { setCustomHandle(''); loadData(selectedCreator || null); }} className="btn btn-secondary" style={styles.refreshBtn}>
            <RotateCw size={16} className={loading ? 'spin-anim' : ''} />
            Refresh
          </button>
        </div>
      </header>

      {loading ? (
        <div style={styles.loadingContainer}>
          <div style={styles.spinner}></div>
          <p>Analyzing channels and view dynamics...</p>
        </div>
      ) : (
        <div style={styles.contentGrid}>
          {/* Spikes Section */}
          <section style={styles.section}>
            <div style={styles.sectionHeader}>
              <Flame size={20} color="hsl(var(--accent))" />
              <h2 style={styles.sectionTitle}>Engagement Spikes Detected</h2>
            </div>
            {trends.spikes.length === 0 ? (
              <div className="glass-panel" style={styles.emptyCard}>
                No anomalous spikes detected at this moment. Try scanning a broader list.
              </div>
            ) : (
              <div style={styles.spikesGrid}>
                {trends.spikes.map((video) => (
                  <div key={video.video_id} className="glass-panel hover-glow-card" style={styles.spikeCard}>
                    <div style={styles.thumbnailPlaceholder}>
                      <Video size={28} color="rgba(255,255,255,0.4)" />
                      <div style={styles.viewBadge}>
                        <Eye size={12} />
                        {(video.views / 1000).toFixed(0)}k views
                      </div>
                      <div style={styles.spikeScoreBadge}>
                        {video.spike_factor}x Spike
                      </div>
                    </div>
                    <div style={styles.cardInfo}>
                      <span style={styles.channelLabel}>{video.channel_title}</span>
                      <h3 style={styles.cardTitle}>{video.title}</h3>
                      <div style={styles.cardFooter}>
                        <div style={styles.medianStat}>
                          Channel Median: {(video.median_channel_views / 1000).toFixed(0)}k views
                        </div>
                        <button 
                          onClick={() => onSelectVideo(video)}
                          className="btn btn-primary"
                          style={styles.adaptBtn}
                        >
                          Adapt Concept
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* All Videos Feed */}
          <section style={styles.section}>
            <h2 style={styles.sectionTitle}>Recent Uploads Monitor</h2>
            <div className="glass-panel" style={styles.tableCard}>
              <table className="trend-table-container">
                <thead>
                  <tr style={styles.tr}>
                    <th style={styles.th}>Creator</th>
                    <th style={styles.th}>Video Title</th>
                    <th style={styles.th}>Views</th>
                    <th style={styles.th}>Status</th>
                    <th style={styles.th}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {trends.videos.map((video) => {
                    const isSpike = trends.spikes.some(s => s.video_id === video.video_id);
                    return (
                      <tr key={video.video_id} className="trend-table-row">
                        <td style={styles.tdChannel}>{video.channel_title}</td>
                        <td style={styles.tdTitle}>{video.title}</td>
                        <td style={styles.tdViews}>{(video.views).toLocaleString()}</td>
                        <td style={styles.tdStatus}>
                          <span className={isSpike ? 'badge badge-spike' : 'badge badge-normal'}>
                            {isSpike ? 'Breakout' : 'Average'}
                          </span>
                        </td>
                        <td style={styles.tdAction}>
                          <button 
                            onClick={() => onSelectVideo(video)}
                            className="btn btn-secondary"
                            style={styles.tableBtn}
                          >
                            Use Brief
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2.5rem',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '1.5rem',
  },
  title: {
    fontSize: '2rem',
    color: 'hsl(var(--text-main))',
    marginBottom: '0.25rem',
  },
  subtitle: {
    color: 'hsl(var(--text-muted))',
    fontSize: '0.95rem',
  },
  actions: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
  select: {
    padding: '0.55rem',
  },
  refreshBtn: {
    height: '42px',
  },
  loadingContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '1.5rem',
    minHeight: '300px',
  },
  spinner: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    border: '3px solid rgba(255,255,255,0.05)',
    borderTopColor: 'hsl(var(--primary))',
    animation: 'spin 1s linear infinite',
  },
  contentGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '3rem',
  },
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem',
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  sectionTitle: {
    fontSize: '1.35rem',
    color: 'hsl(var(--text-main))',
  },
  spikesGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))',
    gap: '1.5rem',
  },
  spikeCard: {
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    height: '100%',
  },
  thumbnailPlaceholder: {
    height: '180px',
    background: 'linear-gradient(225deg, rgba(40,24,60,0.6) 0%, rgba(12,16,35,0.8) 100%)',
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewBadge: {
    position: 'absolute',
    bottom: '12px',
    left: '12px',
    background: 'rgba(0,0,0,0.6)',
    padding: '3px 8px',
    borderRadius: '4px',
    fontSize: '0.75rem',
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    color: '#fff',
  },
  spikeScoreBadge: {
    position: 'absolute',
    top: '12px',
    right: '12px',
    background: 'hsl(var(--accent))',
    color: '#0b0f19',
    fontWeight: '700',
    padding: '4px 8px',
    borderRadius: '6px',
    fontSize: '0.8rem',
  },
  cardInfo: {
    padding: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
    flexGrow: 1,
  },
  channelLabel: {
    fontSize: '0.8rem',
    color: 'hsl(var(--primary))',
    fontWeight: '600',
  },
  cardTitle: {
    fontSize: '1.05rem',
    lineHeight: '1.4',
    color: '#fff',
    flexGrow: 1,
  },
  cardFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTop: '1px solid rgba(255,255,255,0.05)',
    paddingTop: '1rem',
    marginTop: '0.5rem',
  },
  medianStat: {
    fontSize: '0.8rem',
    color: 'hsl(var(--text-dim))',
  },
  adaptBtn: {
    padding: '0.5rem 1rem',
    fontSize: '0.8rem',
  },
  emptyCard: {
    padding: '3rem',
    textAlign: 'center',
    color: 'hsl(var(--text-muted))',
  },
  tableCard: {
    overflow: 'hidden',
  },
  tr: {
    borderBottom: '1px solid hsl(var(--border-color))',
    background: 'rgba(255,255,255,0.01)',
  },
  th: {
    padding: '1rem 1.25rem',
    fontWeight: '600',
    color: 'hsl(var(--text-muted))',
    fontSize: '0.8rem',
    textTransform: 'uppercase',
    textAlign: 'left',
  },
  tdChannel: {
    padding: '1rem 1.25rem',
    fontWeight: '600',
    color: 'hsl(var(--text-main))',
  },
  tdTitle: {
    padding: '1rem 1.25rem',
    color: 'hsl(var(--text-muted))',
    maxWidth: '400px',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  tdViews: {
    padding: '1rem 1.25rem',
    color: 'hsl(var(--text-dim))',
  },
  tdStatus: {
    padding: '1rem 1.25rem',
  },
  tdAction: {
    padding: '1.25rem',
  },
  tableBtn: {
    padding: '0.4rem 0.8rem',
    fontSize: '0.8rem',
  },
};
