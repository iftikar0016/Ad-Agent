import React, { useState } from 'react';
import { generateAdConcept, fetchVideoDetails } from '../utils/api';
import { Zap, AlertTriangle, CheckCircle, RefreshCw, Send, ArrowRight, ShieldAlert, Copy, Check } from 'lucide-react';

export default function AdConceptBriefs({ selectedVideo, onClearVideo, onSelectVideo }) {
  const [productBrief, setProductBrief] = useState({
    product_name: 'ApexSave',
    description: 'An automated smart budgeting app that directs idle funds into a high-yield vault.',
    features: [
      'Automatic spare-change transaction round-ups',
      'Earn 5.2% variable APY with zero fees',
      'Smart sub-vaults for vacation, rent, and emergency goals'
    ],
    target_audience: 'Gen-Z and Millennials who struggle with building savings habits.',
    brand_voice: 'Conversational, direct, using peer-to-peer humor instead of institutional jargon.'
  });

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [featureInput, setFeatureInput] = useState('');
  const [copiedScriptIndex, setCopiedScriptIndex] = useState(null);
  const [customUrl, setCustomUrl] = useState('');
  const [urlError, setUrlError] = useState('');

  const handleCustomVideoLoad = async () => {
    if (!customUrl.trim()) return;
    setUrlError('');
    try {
      const details = await fetchVideoDetails(customUrl.trim());
      onSelectVideo(details);
      setCustomUrl('');
    } catch (e) {
      setUrlError(e.message || 'Failed to load video details.');
    }
  };

  const handleCopyScript = (scriptText, index) => {
    navigator.clipboard.writeText(scriptText);
    setCopiedScriptIndex(index);
    setTimeout(() => setCopiedScriptIndex(null), 2000);
  };

  const handleFeatureAdd = () => {
    if (featureInput.trim()) {
      setProductBrief({
        ...productBrief,
        features: [...productBrief.features, featureInput.trim()]
      });
      setFeatureInput('');
    }
  };

  const handleFeatureRemove = (index) => {
    setProductBrief({
      ...productBrief,
      features: productBrief.features.filter((_, i) => i !== index)
    });
  };

  const handleGenerate = async () => {
    if (!selectedVideo) {
      setError({ message: 'Please select a video trend from the Trend Report first.' });
      return;
    }
    
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await generateAdConcept(selectedVideo, productBrief);
      setResult(data);
    } catch (e) {
      console.error(e);
      setError({
        code: e.code,
        status: e.status,
        message: e.message || 'An error occurred while running the agent.',
        details: e.details,
      });
    } finally {
      setLoading(false);
    }
  };

  const isTranscriptUnavailable = error?.code === 'TRANSCRIPT_UNAVAILABLE';

  return (
    <div className="animate-fade-in" style={styles.container}>
      <header style={styles.header}>
        <div>
          <h1 style={styles.title}>AI Ad Generator</h1>
          <p style={styles.subtitle}>Adapt viral structures into compliance-guarded social media scripts</p>
        </div>
      </header>

      <div style={styles.workspaceGrid}>
        {/* Left Side: Brief Config & Source Video */}
        <div style={styles.leftPanel}>
          {/* Selected Video Card */}
          <div className="glass-panel" style={styles.card}>
            <h3 style={styles.cardTitle}>Source Inspiration</h3>
            {selectedVideo ? (
              <div style={styles.selectedVideoInfo}>
                <div style={styles.videoMetaHeader}>
                  <span style={styles.videoChannel}>{selectedVideo.channel_title}</span>
                  <span className="badge badge-spike">{selectedVideo.spike_factor}x Spike</span>
                </div>
                <h4 style={styles.videoTitle}>{selectedVideo.title}</h4>
                <div style={styles.videoStats}>
                  <span>Views: {selectedVideo.views.toLocaleString()}</span>
                </div>
                <button onClick={onClearVideo} className="btn btn-secondary" style={styles.changeBtn}>
                  Change Video
                </button>
              </div>
            ) : (
              <div style={styles.emptyVideoPrompt}>
                <AlertTriangle size={24} color="hsl(var(--accent))" style={{ marginBottom: '0.5rem' }} />
                <p style={{ marginBottom: '1rem' }}>No video selected. Go to the <strong>Trend Report</strong> tab to select one, OR paste a specific YouTube Video URL or ID below:</p>
                <div style={{ display: 'flex', gap: '0.5rem', width: '100%' }}>
                  <input
                    type="text"
                    placeholder="https://www.youtube.com/watch?v=..."
                    value={customUrl}
                    onChange={(e) => setCustomUrl(e.target.value)}
                    className="form-input"
                    style={{ flexGrow: 1, height: '36px', fontSize: '0.82rem', padding: '0 0.5rem' }}
                    onKeyDown={(e) => e.key === 'Enter' && handleCustomVideoLoad()}
                  />
                  <button onClick={handleCustomVideoLoad} className="btn btn-secondary" style={{ height: '36px', fontSize: '0.8rem', padding: '0 0.75rem' }}>
                    Load
                  </button>
                </div>
                {urlError && <p style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: '0.5rem', width: '100%', textAlign: 'left' }}>{urlError}</p>}
              </div>
            )}
          </div>

          {/* Product Brief Settings Form */}
          <div className="glass-panel" style={styles.card}>
            <h3 style={styles.cardTitle}>Fintech Product Brief</h3>
            <div style={styles.form}>
              <div className="form-group">
                <label>Product Name</label>
                <input
                  type="text"
                  value={productBrief.product_name}
                  onChange={(e) => setProductBrief({ ...productBrief, product_name: e.target.value })}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label>Product Description</label>
                <textarea
                  rows={2}
                  value={productBrief.description}
                  onChange={(e) => setProductBrief({ ...productBrief, description: e.target.value })}
                  className="form-textarea"
                />
              </div>

              <div className="form-group">
                <label>Key Features & Offers</label>
                <div style={styles.featureList}>
                  {productBrief.features.map((feature, index) => (
                    <div key={index} style={styles.featureItem}>
                      <span>{feature}</span>
                      <button onClick={() => handleFeatureRemove(index)} style={styles.removeFeatureBtn}>x</button>
                    </div>
                  ))}
                </div>
                <div style={styles.featureInputRow}>
                  <input
                    type="text"
                    placeholder="Add features (e.g. 5% variable APY)"
                    value={featureInput}
                    onChange={(e) => setFeatureInput(e.target.value)}
                    className="form-input"
                    style={{ flexGrow: 1 }}
                    onKeyDown={(e) => e.key === 'Enter' && handleFeatureAdd()}
                  />
                  <button onClick={handleFeatureAdd} className="btn btn-secondary" style={styles.addBtn}>Add</button>
                </div>
              </div>

              <div className="form-group">
                <label>Target Audience</label>
                <input
                  type="text"
                  value={productBrief.target_audience}
                  onChange={(e) => setProductBrief({ ...productBrief, target_audience: e.target.value })}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label>Brand Voice</label>
                <input
                  type="text"
                  value={productBrief.brand_voice}
                  onChange={(e) => setProductBrief({ ...productBrief, brand_voice: e.target.value })}
                  className="form-input"
                />
              </div>

              <button
                onClick={handleGenerate}
                disabled={loading || !selectedVideo}
                className="btn btn-primary"
                style={styles.generateBtn}
              >
                <Zap size={16} />
                {loading ? 'Orchestrating Graph...' : 'Generate Ad Scripts'}
              </button>
              {error && !isTranscriptUnavailable && <p style={styles.errorText}>{error.message}</p>}
            </div>
          </div>
        </div>

        {/* Right Side: Agent Generation Outputs */}
        <div style={styles.rightPanel}>
          {loading ? (
            <div className="glass-panel" style={styles.loadingCard}>
              <div style={styles.spinner}></div>
              <h3 style={styles.loadingTitle}>LangGraph Agent is Running</h3>
              
              <div style={styles.agentSteps}>
                <div style={styles.stepItemActive}>
                  <CheckCircle size={16} color="hsl(var(--primary))" />
                  <span>1. Extracting viral patterns from transcript (Kimi k-2.6)</span>
                </div>
                <div style={styles.stepItemActive}>
                  <CheckCircle size={16} color="hsl(var(--primary))" />
                  <span>2. Vectorizing and saving to Pinecone DB</span>
                </div>
                <div style={styles.stepItemProgress}>
                  <RefreshCw size={16} className="spin-anim" />
                  <span>3. Adapting hooks into ad scripts & running compliance check loops</span>
                </div>
              </div>
            </div>
          ) : isTranscriptUnavailable ? (
            <div className="glass-panel" style={styles.transcriptErrorCard}>
              <div style={styles.transcriptErrorIcon}>
                <AlertTriangle size={24} color="#f59e0b" />
              </div>
              <h3 style={styles.transcriptErrorTitle}>Transcript unavailable</h3>
              <p style={styles.transcriptErrorText}>
                This video cannot be used for pattern extraction because captions were not available from YouTube.
              </p>
              {error.details?.reasons?.length > 0 && (
                <div style={styles.transcriptReasons}>
                  {error.details.reasons.map((reason, idx) => (
                    <div key={idx} style={styles.transcriptReasonItem}>
                      <span style={styles.reasonDot}></span>
                      <span>{reason}</span>
                    </div>
                  ))}
                </div>
              )}
              <div style={styles.transcriptActions}>
                <button onClick={onClearVideo} className="btn btn-secondary">
                  Choose Another Video
                </button>
                <button onClick={() => setError(null)} className="btn btn-secondary">
                  Edit Brief
                </button>
              </div>
            </div>
          ) : result ? (
            <div style={styles.resultsContainer}>
              {/* Compliance Report Banner */}
              <div className="glass-panel" style={{
                ...styles.complianceCard,
                borderColor: result.compliance_report.passed ? '#10b981' : '#ef4444'
              }}>
                <div style={styles.complianceHeader}>
                  {result.compliance_report.passed ? (
                    <>
                      <CheckCircle color="#10b981" size={20} />
                      <h3 style={{ color: '#10b981' }}>Compliance Shield: Approved</h3>
                    </>
                  ) : (
                    <>
                      <ShieldAlert color="#ef4444" size={20} />
                      <h3 style={{ color: '#ef4444' }}>Compliance Warning (Max Retries Reached)</h3>
                    </>
                  )}
                  <span style={styles.iterationCount}>Iterations: {result.iteration_count}</span>
                </div>
                {result.compliance_report.flags.length > 0 && (
                  <div style={styles.flagsList}>
                    {result.compliance_report.flags.map((flag, idx) => (
                      <div key={idx} style={styles.flagItem}>
                        <AlertTriangle size={14} color="#ef4444" style={{ flexShrink: 0 }} />
                        <span>{flag}</span>
                      </div>
                    ))}
                    {result.compliance_report.recommendations && (
                      <div style={styles.recommendations}>
                        <strong>Fix Applied:</strong> {result.compliance_report.recommendations}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Scripts List */}
              <div style={styles.scriptsGrid}>
                {result.ad_scripts.map((script, idx) => (
                  <div key={idx} className="glass-panel hover-glow-card" style={styles.scriptCard}>
                    <div style={styles.scriptHeader}>
                      <span className={`platform-badge platform-badge-${script.platform.toLowerCase().replace(/\s+/g, '')}`}>
                        {script.platform}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <span style={styles.hookLabel}>Style: {script.hook_style}</span>
                        <button
                          onClick={() => handleCopyScript(`Platform: ${script.platform}\nVoiceover: ${script.voiceover}\nVisuals: ${script.visual_cues}\nCTA: ${script.cta}`, idx)}
                          className="btn btn-secondary"
                          style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem', height: '28px' }}
                        >
                          {copiedScriptIndex === idx ? (
                            <>
                              <Check size={12} color="#10b981" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy size={12} />
                              Copy Script
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <div style={styles.scriptLayout}>
                      <div style={styles.scriptColumn}>
                        <div style={styles.colTitle}>Audio / Voiceover</div>
                        <p style={styles.voiceover}>{script.voiceover}</p>
                      </div>
                      <div style={styles.scriptColumn}>
                        <div style={styles.colTitle}>Visual Cue & B-Roll</div>
                        <p style={styles.visuals}>{script.visual_cues}</p>
                        <div style={styles.ctaBox}>
                          <strong>CTA Overlay:</strong> {script.cta}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="glass-panel" style={styles.emptyOutputCard}>
              <Send size={40} color="hsl(var(--text-dim))" />
              <h3>Awaiting Generation</h3>
              <p>Configure your product details and click "Generate Ad Scripts" to kick off the autonomous workflow.</p>
            </div>
          )}
        </div>
      </div>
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
  workspaceGrid: {
    display: 'grid',
    gridTemplateColumns: '400px 1fr',
    gap: '2rem',
    alignItems: 'start',
  },
  leftPanel: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem',
  },
  rightPanel: {
    position: 'sticky',
    top: '2rem',
  },
  card: {
    padding: '1.5rem',
  },
  cardTitle: {
    fontSize: '1.15rem',
    color: 'hsl(var(--text-main))',
    marginBottom: '1.25rem',
    borderBottom: '1px solid rgba(255,255,255,0.05)',
    paddingBottom: '0.5rem',
  },
  selectedVideoInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  videoMetaHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  videoChannel: {
    fontSize: '0.85rem',
    fontWeight: '600',
    color: 'hsl(var(--primary))',
  },
  videoTitle: {
    fontSize: '0.95rem',
    color: '#fff',
    lineHeight: '1.4',
  },
  videoStats: {
    fontSize: '0.8rem',
    color: 'hsl(var(--text-dim))',
  },
  changeBtn: {
    alignSelf: 'flex-start',
    padding: '0.4rem 0.8rem',
    fontSize: '0.75rem',
    marginTop: '0.5rem',
  },
  emptyVideoPrompt: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    padding: '1rem',
    gap: '0.75rem',
    color: 'hsl(var(--text-muted))',
    fontSize: '0.85rem',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem',
  },
  featureList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    marginBottom: '0.25rem',
  },
  featureItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    background: 'rgba(255,255,255,0.02)',
    padding: '0.4rem 0.75rem',
    borderRadius: '6px',
    fontSize: '0.8rem',
    border: '1px solid rgba(255,255,255,0.03)',
  },
  removeFeatureBtn: {
    background: 'transparent',
    border: 'none',
    color: '#ef4444',
    fontSize: '1rem',
    cursor: 'pointer',
    padding: '0 0.25rem',
  },
  featureInputRow: {
    display: 'flex',
    gap: '0.5rem',
  },
  addBtn: {
    padding: '0 1rem',
  },
  generateBtn: {
    width: '100%',
    height: '42px',
    marginTop: '0.5rem',
  },
  errorText: {
    color: '#ef4444',
    fontSize: '0.8rem',
    textAlign: 'center',
  },
  transcriptErrorCard: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
    padding: '3.5rem 3rem',
    gap: '1rem',
    minHeight: '400px',
    borderColor: 'rgba(245, 158, 11, 0.25)',
  },
  transcriptErrorIcon: {
    width: '52px',
    height: '52px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'rgba(245, 158, 11, 0.08)',
    border: '1px solid rgba(245, 158, 11, 0.18)',
  },
  transcriptErrorTitle: {
    color: '#f8fafc',
    fontSize: '1.3rem',
  },
  transcriptErrorText: {
    color: 'hsl(var(--text-muted))',
    fontSize: '0.92rem',
    lineHeight: '1.6',
    maxWidth: '520px',
  },
  transcriptReasons: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.65rem',
    width: '100%',
    maxWidth: '520px',
    padding: '1rem',
    borderRadius: '8px',
    background: 'rgba(0,0,0,0.16)',
    border: '1px solid rgba(255,255,255,0.05)',
    textAlign: 'left',
  },
  transcriptReasonItem: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '0.65rem',
    color: 'hsl(var(--text-muted))',
    fontSize: '0.85rem',
    lineHeight: '1.45',
  },
  reasonDot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    background: '#f59e0b',
    flexShrink: 0,
    marginTop: '0.45rem',
  },
  transcriptActions: {
    display: 'flex',
    gap: '0.75rem',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  emptyOutputCard: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
    padding: '5rem 3rem',
    gap: '1rem',
    minHeight: '400px',
  },
  loadingCard: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '4rem 2rem',
    gap: '2rem',
    minHeight: '400px',
  },
  loadingTitle: {
    fontSize: '1.25rem',
    color: '#fff',
  },
  agentSteps: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
    width: '100%',
    maxWidth: '450px',
  },
  stepItemActive: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    fontSize: '0.9rem',
    color: 'hsl(var(--text-muted))',
  },
  stepItemProgress: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    fontSize: '0.9rem',
    color: 'hsl(var(--primary))',
    fontWeight: '500',
  },
  spinner: {
    width: '50px',
    height: '50px',
    borderRadius: '50%',
    border: '3px solid rgba(255,255,255,0.05)',
    borderTopColor: 'hsl(var(--primary))',
    animation: 'spin 1s linear infinite',
  },
  resultsContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem',
  },
  complianceCard: {
    padding: '1.25rem',
    borderLeftWidth: '4px',
  },
  complianceHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    marginBottom: '0.75rem',
  },
  iterationCount: {
    marginLeft: 'auto',
    fontSize: '0.75rem',
    color: 'hsl(var(--text-dim))',
  },
  flagsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    background: 'rgba(0,0,0,0.15)',
    padding: '0.75rem',
    borderRadius: '6px',
  },
  flagItem: {
    display: 'flex',
    gap: '0.5rem',
    fontSize: '0.8rem',
    color: 'hsl(var(--text-muted))',
    lineHeight: '1.4',
  },
  recommendations: {
    fontSize: '0.8rem',
    color: 'hsl(var(--primary))',
    borderTop: '1px solid rgba(255,255,255,0.05)',
    paddingTop: '0.5rem',
    marginTop: '0.25rem',
  },
  scriptsGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem',
  },
  scriptCard: {
    padding: '1.5rem',
  },
  scriptHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1.25rem',
    borderBottom: '1px solid rgba(255,255,255,0.04)',
    paddingBottom: '0.75rem',
  },
  platformBadge: {
    background: 'rgba(255,255,255,0.05)',
    color: 'hsl(var(--primary))',
    fontWeight: '700',
    padding: '3px 8px',
    borderRadius: '4px',
    fontSize: '0.8rem',
    border: '1px solid rgba(255,255,255,0.08)',
  },
  hookLabel: {
    fontSize: '0.8rem',
    color: 'hsl(var(--text-muted))',
  },
  scriptLayout: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '1.5rem',
  },
  scriptColumn: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  colTitle: {
    fontSize: '0.8rem',
    fontWeight: '600',
    color: 'hsl(var(--text-dim))',
    textTransform: 'uppercase',
  },
  voiceover: {
    fontSize: '0.9rem',
    lineHeight: '1.6',
    color: 'hsl(var(--text-main))',
    background: 'rgba(0,0,0,0.1)',
    padding: '0.75rem',
    borderRadius: '6px',
    border: '1px solid rgba(255,255,255,0.02)',
  },
  visuals: {
    fontSize: '0.85rem',
    lineHeight: '1.5',
    color: 'hsl(var(--text-muted))',
  },
  ctaBox: {
    background: 'rgba(16, 185, 129, 0.03)',
    border: '1px dashed rgba(16, 185, 129, 0.2)',
    padding: '0.5rem 0.75rem',
    borderRadius: '6px',
    fontSize: '0.8rem',
    marginTop: '0.5rem',
    color: 'hsl(var(--text-main))',
  },
};
