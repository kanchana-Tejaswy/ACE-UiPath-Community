import React, { useState, useEffect, useCallback } from 'react';
import { Award, Building2, Users, Maximize2, X, Calendar } from 'lucide-react';
import {
  CommunityAchievement,
  fetchAchievementsFromSupabase,
  getSeedAchievements
} from '../lib/supabase/achievementsService';

interface Props {
  compact?: boolean;
}

export const AchievementsGallery: React.FC<Props> = ({ compact = false }) => {
  const [items, setItems] = useState<CommunityAchievement[]>(() => getSeedAchievements());
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<CommunityAchievement | null>(null);

  const loadPublishedAchievements = useCallback(async () => {
    try {
      const res = await fetchAchievementsFromSupabase(false);
      if (res.error && !res.schemaMissing) {
        setLoadError(res.error);
      } else {
        setLoadError(null);
      }
      if (!res.schemaMissing && !res.error) {
        setItems(res.items);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPublishedAchievements();
    const handleRefresh = () => loadPublishedAchievements();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        loadPublishedAchievements();
      }
    };
    window.addEventListener('ace_uipath_db_update', handleRefresh);
    window.addEventListener('focus', handleRefresh);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('ace_uipath_db_update', handleRefresh);
      window.removeEventListener('focus', handleRefresh);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [loadPublishedAchievements]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && selectedItem) {
        setSelectedItem(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedItem]);

  return (
    <div style={{ marginBottom: compact ? '0' : '4rem' }}>
      {/* Section Header */}
      <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
        <span className="badge badge-orange" style={{ marginBottom: '0.6rem' }}>
          <Award size={12} /> Verified Institutional &amp; Community Honors
        </span>
        <h2 className="section-title" style={{ marginBottom: '0.65rem' }}>
          Achievements &amp; Recognitions
        </h2>
        <p
          className="section-subtitle"
          style={{ margin: '0 auto', maxWidth: '680px', fontSize: '1rem' }}
        >
          Milestones and recognitions celebrating the ACE Engineering College community and its journey in automation and technology.
        </p>
      </div>

      {/* Loading / Error / Empty / Cards Grid */}
      {loading && items.length === 0 ? (
        <div className="glass-card" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
          Loading achievements &amp; recognitions...
        </div>
      ) : loadError && items.length === 0 ? (
        <div className="glass-card" style={{ padding: '2rem', textAlign: 'center', color: '#FCA5A5' }}>
          Unable to load achievements right now. Please try refreshing the page.
        </div>
      ) : items.length === 0 ? (
        <div className="glass-card" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
          No published achievements to display yet.
        </div>
      ) : (
      <div className="grid-responsive-3" style={{ alignItems: 'stretch' }}>
        {items.map((item) => {
          const isCommunity = item.category === 'Community Contribution';
          return (
            <article
              key={item.id}
              className="glass-card interactive-card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                borderRadius: 'var(--radius-lg)'
              }}
            >
              {/* Cropped Original Photograph (Click to Enlarge) */}
              <button
                type="button"
                onClick={() => setSelectedItem(item)}
                aria-label={`Enlarge photograph for ${item.title}`}
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '240px',
                  background: '#0E0E11',
                  border: 'none',
                  borderBottom: '1px solid var(--border-subtle)',
                  padding: '0.75rem',
                  cursor: 'zoom-in',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden'
                }}
              >
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  loading="lazy"
                  style={{
                    maxWidth: '100%',
                    maxHeight: '100%',
                    width: 'auto',
                    height: 'auto',
                    objectFit: 'contain',
                    borderRadius: '6px'
                  }}
                />
                <span
                  style={{
                    position: 'absolute',
                    bottom: '0.65rem',
                    right: '0.65rem',
                    background: 'rgba(11, 11, 14, 0.82)',
                    border: '1px solid rgba(255, 255, 255, 0.16)',
                    color: '#E5E7EB',
                    borderRadius: 'var(--radius-full)',
                    padding: '0.28rem 0.6rem',
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    backdropFilter: 'blur(6px)'
                  }}
                >
                  <Maximize2 size={11} /> View
                </span>
              </button>

              {/* Card Body */}
              <div
                style={{
                  padding: '1.35rem',
                  display: 'flex',
                  flexDirection: 'column',
                  flex: 1,
                  justifyContent: 'space-between',
                  gap: '0.9rem'
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: '0.45rem',
                      marginBottom: '0.7rem'
                    }}
                  >
                    <span
                      className={`badge ${isCommunity ? 'badge-orange' : 'badge-neutral'}`}
                      style={{ fontSize: '0.7rem' }}
                    >
                      {isCommunity ? <Users size={11} /> : <Building2 size={11} />}
                      {item.category}
                    </span>
                    {item.achievementDate && (
                      <span className="badge badge-neutral" style={{ fontSize: '0.7rem' }}>
                        <Calendar size={11} /> {item.achievementDate}
                      </span>
                    )}
                  </div>

                  <h3
                    style={{
                      fontSize: '1.08rem',
                      fontWeight: 700,
                      lineHeight: 1.35,
                      color: 'var(--text-primary)',
                      marginBottom: '0.45rem'
                    }}
                  >
                    {item.title}
                  </h3>

                  <div
                    style={{
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      color: 'var(--uipath-orange)',
                      marginBottom: '0.65rem'
                    }}
                  >
                    {item.awardingOrganization}
                  </div>

                  <p
                    style={{
                      fontSize: '0.86rem',
                      color: 'var(--text-secondary)',
                      lineHeight: 1.55,
                      margin: 0
                    }}
                  >
                    {item.description}
                  </p>
                </div>

                <div
                  style={{
                    paddingTop: '0.75rem',
                    borderTop: '1px solid var(--border-subtle)',
                    fontSize: '0.76rem',
                    color: 'var(--text-muted)'
                  }}
                >
                  Recipient: <strong style={{ color: 'var(--text-secondary)' }}>{item.recipientLabel}</strong>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      )}

      {/* Lightbox Modal */}
      {selectedItem && (
        <div
          className="modal-overlay"
          onClick={() => setSelectedItem(null)}
          role="dialog"
          aria-modal="true"
          aria-label={selectedItem.title}
        >
          <div
            className="modal-dialog"
            style={{ maxWidth: '52rem', padding: '1.5rem' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: '1rem',
                marginBottom: '1rem'
              }}
            >
              <div>
                <span
                  className={`badge ${selectedItem.category === 'Community Contribution' ? 'badge-orange' : 'badge-neutral'}`}
                  style={{ marginBottom: '0.45rem' }}
                >
                  {selectedItem.category}
                </span>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#FFFFFF', margin: 0 }}>
                  {selectedItem.title}
                </h3>
                <div style={{ fontSize: '0.84rem', color: 'var(--uipath-orange)', fontWeight: 600, marginTop: '0.25rem' }}>
                  {selectedItem.awardingOrganization}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="btn btn-secondary btn-icon"
                aria-label="Close enlarged view"
              >
                <X size={18} />
              </button>
            </div>

            <div
              style={{
                background: '#09090B',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-md)',
                padding: '0.75rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                maxHeight: '65vh',
                overflow: 'hidden'
              }}
            >
              <img
                src={selectedItem.imageUrl}
                alt={selectedItem.title}
                style={{
                  maxWidth: '100%',
                  maxHeight: '60vh',
                  width: 'auto',
                  height: 'auto',
                  objectFit: 'contain',
                  borderRadius: '6px'
                }}
              />
            </div>

            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6, marginTop: '1rem', marginBottom: 0 }}>
              {selectedItem.description}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
