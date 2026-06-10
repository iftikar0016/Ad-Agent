import React, { useState, useEffect } from 'react';
import { fetchSwipeFile } from '../utils/api';
import { Copy, Check, Filter, Search, Award } from 'lucide-react';

export default function SwipeFile() {
  const [hooks, setHooks] = useState([]);
  const [activeCategory, setActiveCategory] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  const categories = [
    { label: 'All Patterns', value: '' },
    { label: 'Curiosity', value: 'Curiosity' },
    { label: 'Fear/Loss', value: 'Fear' },
    { label: 'Gain/Benefit', value: 'Gain' },
    { label: 'Counter-Intuitive', value: 'Counter-Intuitive' }
  ];

  const loadHooks = async (category = null) => {
    setLoading(true);
    try {
      const data = await fetchSwipeFile(category || null);
      setHooks(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHooks(activeCategory);
  }, [activeCategory]);

  const handleCopy = (text, hookId) => {
    navigator.clipboard.writeText(text);
    setCopiedId(hookId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredHooks = hooks.filter(hook => {
    const hookText = hook.metadata.hook_text || '';
    const title = hook.metadata.title || '';
    const channel = hook.metadata.channel_title || '';
    const query = searchQuery.toLowerCase();
    
    return hookText.toLowerCase().includes(query) || 
           title.toLowerCase().includes(query) || 
           channel.toLowerCase().includes(query);
  });

  return (
    <div className="animate-fade-in" style={styles.container}>
      <header style={styles.header}>
        <div>
          <h1 style={styles.title}>The Viral Swipe File</h1>
          <p style={styles.subtitle}>Curated repository of top-performing creator hooks, semantic patterns, and psychological drivers</p>
        </div>
      </header>

      {/* Filter and Search Bar */}
      <div className="glass-panel" style={styles.filterBar}>
        <div style={styles.tabs}>
          {categories.map((cat) => (
            <button
              key={cat.value}
              onClick={() => setActiveCategory(cat.value)}
              style={{
                ...styles.tab,
                ...(activeCategory === cat.value ? styles.tabActive : {}),
              }}
            >
              {cat.label}
            </button>
          ))}
        </div>
        <div style={styles.searchContainer}>
          <Search size={18} style={styles.searchIcon} />
          <input
            type="text"
            placeholder="Search hooks, creators..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="form-input"
            style={styles.searchInput}
          />
        </div>
      </div>

      {loading ? (
        <div style={styles.loadingContainer}>
          <div style={styles.spinner}></div>
          <p>Querying Pinecone vector indices...</p>
        </div>
      ) : (
        <div style={styles.grid}>
          {filteredHooks.length === 0 ? (
            <div className="glass-panel" style={styles.emptyCard}>
              No hooks found matching your criteria. Try adjusting filters or search terms.
            </div>
          ) : (
            filteredHooks.map((hook) => {
              const meta = hook.metadata;
              return (
                <div key={hook.id} className="glass-panel" style={styles.hookCard}>
                  <div style={styles.cardHeader}>
                    <span style={styles.channel}>{meta.channel_title}</span>
                    <div style={styles.badgeContainer}>
                      <span className="badge badge-normal">{meta.category}</span>
                      <span style={styles.scoreBadge}>Match: {Math.round(hook.score * 100)}%</span>
                    </div>
                  </div>

                  <h3 style={styles.videoTitle}>{meta.title}</h3>
                  
                  <blockquote style={styles.quote}>
                    "{meta.hook_text}"
                  </blockquote>

                  {meta.emotional_trigger && (
                    <div style={styles.metaStat}>
                      <Award size={14} color="hsl(var(--primary))" />
                      <span>Psychological Driver: <strong>{meta.emotional_trigger}</strong></span>
                    </div>
                  )}

                  <div style={styles.cardFooter}>
                    <div style={styles.metrics}>
                      <span>{(meta.views / 1000).toFixed(0)}k views</span>
                      <span>•</span>
                      <span style={{ color: 'hsl(var(--accent))' }}>{meta.spike_factor}x spike</span>
                    </div>
                    <button
                      onClick={() => handleCopy(meta.hook_text, hook.id)}
                      className="btn btn-secondary"
                      style={styles.copyBtn}
                    >
                      {copiedId === hook.id ? (
                        <>
                          <Check size={14} color="#10b981" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy size={14} />
                          Copy Hook
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2rem',
  },
  header: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
  },
  title: {
    fontSize: '2rem',
    color: 'hsl(var(--text-main))',
  },
  subtitle: {
    color: 'hsl(var(--text-muted))',
    fontSize: '0.95rem',
  },
  filterBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0.75rem 1.25rem',
    gap: '1.5rem',
    flexWrap: 'wrap',
  },
  tabs: {
    display: 'flex',
    gap: '0.5rem',
  },
  tab: {
    background: 'transparent',
    border: 'none',
    color: 'hsl(var(--text-muted))',
    padding: '0.5rem 1rem',
    borderRadius: '6px',
    cursor: 'pointer',
    fontFamily: 'var(--font-sans)',
    fontWeight: '500',
    fontSize: '0.85rem',
    transition: 'all 0.2s ease',
  },
  tabActive: {
    background: 'rgba(255, 255, 255, 0.06)',
    color: 'hsl(var(--primary))',
  },
  searchContainer: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    minWidth: '280px',
  },
  searchIcon: {
    position: 'absolute',
    left: '12px',
    color: 'hsl(var(--text-dim))',
  },
  searchInput: {
    paddingLeft: '2.5rem',
    width: '100%',
    height: '38px',
  },
  loadingContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '1.5rem',
    minHeight: '250px',
  },
  spinner: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    border: '3px solid rgba(255,255,255,0.05)',
    borderTopColor: 'hsl(var(--primary))',
    animation: 'spin 1s linear infinite',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
    gap: '1.5rem',
  },
  emptyCard: {
    gridColumn: '1 / -1',
    padding: '3rem',
    textAlign: 'center',
    color: 'hsl(var(--text-muted))',
  },
  hookCard: {
    padding: '1.5rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
    justifyContent: 'space-between',
    minHeight: '260px',
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '0.5rem',
  },
  channel: {
    fontSize: '0.8rem',
    fontWeight: '600',
    color: 'hsl(var(--primary))',
  },
  badgeContainer: {
    display: 'flex',
    gap: '0.5rem',
    alignItems: 'center',
  },
  scoreBadge: {
    fontSize: '0.75rem',
    color: 'hsl(var(--text-dim))',
  },
  videoTitle: {
    fontSize: '1rem',
    color: '#fff',
  },
  quote: {
    fontStyle: 'italic',
    color: 'hsl(var(--text-muted))',
    fontSize: '0.9rem',
    borderLeft: '2px solid hsl(var(--border-color))',
    paddingLeft: '0.75rem',
    lineHeight: '1.5',
  },
  metaStat: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '0.8rem',
    color: 'hsl(var(--text-muted))',
  },
  cardFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTop: '1px solid rgba(255, 255, 255, 0.04)',
    paddingTop: '0.85rem',
    marginTop: '0.5rem',
  },
  metrics: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '0.8rem',
    color: 'hsl(var(--text-dim))',
  },
  copyBtn: {
    padding: '0.4rem 0.8rem',
    fontSize: '0.8rem',
    height: '32px',
  },
};
