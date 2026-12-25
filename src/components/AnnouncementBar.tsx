import React, { useState, useEffect } from 'react';
import { Megaphone, ArrowRight, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { Activity, SiteSettings } from '../types';
import { getActiveAnnouncements } from '../utils/announcementsSync';

interface Props {
  settings: SiteSettings;
  activities?: Activity[];
  onNavigate: (view: string, detailId?: string) => void;
}

export const AnnouncementBar: React.FC<Props> = ({ settings, activities = [], onNavigate }) => {
  const [isDismissed, setIsDismissed] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const activeList = getActiveAnnouncements(activities, settings.announcements || [], nowMs);
  const safeIndex = activeList.length > 0 ? activeIndex % activeList.length : 0;
  const activeAnnouncement = activeList[safeIndex] || null;

  const message = activeAnnouncement ? activeAnnouncement.message : settings.announcementTicker;
  const targetLink = activeAnnouncement?.link || 'activities';
  const targetDetailId = activeAnnouncement?.detailId;

  if (!settings.isAnnouncementActive || !message || isDismissed) return null;

  return (
    <div style={{
      background: '#0D0D0D',
      borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
      padding: '0.45rem 2.5rem',
      fontSize: '0.8rem',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
      zIndex: 40,
      minHeight: '2rem'
    }}>
      {/* Centered Content Container */}
      <div style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0.65rem',
        textAlign: 'center',
        maxWidth: '100%',
        overflow: 'hidden'
      }}>
        {/* Signature UiPath Orange BULLETIN badge */}
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.3rem',
          background: activeAnnouncement?.statusLabel === 'ONGOING' ? 'rgba(16, 185, 129, 0.16)' : 'rgba(250, 70, 22, 0.15)',
          border: activeAnnouncement?.statusLabel === 'ONGOING' ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid rgba(250, 70, 22, 0.35)',
          color: activeAnnouncement?.statusLabel === 'ONGOING' ? '#34D399' : '#FA4616',
          borderRadius: '9999px',
          padding: '0.12rem 0.5rem',
          fontSize: '0.675rem',
          fontWeight: 700,
          letterSpacing: '0.04em',
          textTransform: 'uppercase',
          flexShrink: 0
        }}>
          <Megaphone size={11} /> {activeAnnouncement?.statusLabel || 'BULLETIN'}
        </span>

        {/* Crisp Neutral / Off-White Body Text */}
        <span style={{
          color: '#E5E7EB',
          fontWeight: 450,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          fontSize: '0.8rem'
        }}>
          {message}
        </span>

        {/* Signature UiPath Orange Link */}
        <button 
          onClick={() => onNavigate(targetLink, targetDetailId)}
          style={{
            background: 'none',
            border: 'none',
            color: '#FA4616',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.2rem',
            fontSize: '0.785rem',
            fontWeight: 600,
            cursor: 'pointer',
            padding: '0.1rem 0.3rem',
            whiteSpace: 'nowrap',
            flexShrink: 0,
            transition: 'opacity 0.15s ease'
          }}
          onMouseEnter={(e) => { e.currentTarget.style.opacity = '0.8'; }}
          onMouseLeave={(e) => { e.currentTarget.style.opacity = '1'; }}
        >
          View Details <ArrowRight size={11} />
        </button>

        {activeList.length > 1 && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', flexShrink: 0, color: '#9CA3AF', fontSize: '0.72rem' }}>
            <button
              type="button"
              onClick={() => setActiveIndex((prev) => (prev - 1 + activeList.length) % activeList.length)}
              aria-label="Previous announcement"
              style={{ background: 'none', border: 'none', color: '#9CA3AF', cursor: 'pointer', padding: '0.1rem', display: 'flex' }}
            >
              <ChevronLeft size={13} />
            </button>
            <span>{safeIndex + 1}/{activeList.length}</span>
            <button
              type="button"
              onClick={() => setActiveIndex((prev) => (prev + 1) % activeList.length)}
              aria-label="Next announcement"
              style={{ background: 'none', border: 'none', color: '#9CA3AF', cursor: 'pointer', padding: '0.1rem', display: 'flex' }}
            >
              <ChevronRight size={13} />
            </button>
          </span>
        )}
      </div>

      {/* Far Right Subtle Dismiss Icon with Clean Hover Fade */}
      <button
        onClick={() => setIsDismissed(true)}
        aria-label="Dismiss announcement"
        style={{
          position: 'absolute',
          right: '1rem',
          top: '50%',
          transform: 'translateY(-50%)',
          background: 'none',
          border: 'none',
          color: '#9CA3AF',
          cursor: 'pointer',
          padding: '0.35rem',
          borderRadius: '4px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'color 0.15s ease, background 0.15s ease',
          opacity: 0.8
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.color = '#FFFFFF';
          e.currentTarget.style.opacity = '1';
          e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.color = '#9CA3AF';
          e.currentTarget.style.opacity = '0.8';
          e.currentTarget.style.background = 'transparent';
        }}
      >
        <X size={14} />
      </button>
    </div>
  );
};
