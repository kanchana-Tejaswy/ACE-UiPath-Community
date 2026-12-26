import React, { useState, useEffect, useCallback } from 'react';
import {
  Award,
  Plus,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Upload,
  RefreshCw,
  AlertTriangle,
  Calendar,
  Save,
  X
} from 'lucide-react';
import {
  CommunityAchievement,
  ACHIEVEMENT_CATEGORIES,
  fetchAchievementsFromSupabase,
  saveAchievementToSupabase,
  deleteAchievementFromSupabase,
  reorderAchievementsInSupabase,
  uploadAchievementImage
} from '../lib/supabase/achievementsService';

interface Props {
  showToast: (msg: string) => void;
  canDelete?: boolean;
}

export const AchievementsManagementSection: React.FC<Props> = ({ showToast, canDelete = true }) => {
  const [items, setItems] = useState<CommunityAchievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [schemaMissing, setSchemaMissing] = useState(false);

  // Modal / Form state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CommunityAchievement | null>(null);
  const [title, setTitle] = useState('');
  const [awardingOrganization, setAwardingOrganization] = useState('');
  const [category, setCategory] = useState<string>(ACHIEVEMENT_CATEGORIES[0]);
  const [recipientLabel, setRecipientLabel] = useState('ACE Engineering College');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [achievementDate, setAchievementDate] = useState('');
  const [displayOrder, setDisplayOrder] = useState<number>(1);
  const [isPublished, setIsPublished] = useState<boolean>(true);

  const loadAchievements = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAchievementsFromSupabase(true);
      setItems(res.items);
      setSchemaMissing(res.schemaMissing);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAchievements();
  }, [loadAchievements]);

  const openModal = (item?: CommunityAchievement) => {
    if (item) {
      setEditingItem(item);
      setTitle(item.title);
      setAwardingOrganization(item.awardingOrganization);
      setCategory(item.category || ACHIEVEMENT_CATEGORIES[0]);
      setRecipientLabel(item.recipientLabel || 'ACE Engineering College');
      setDescription(item.description);
      setImageUrl(item.imageUrl);
      setAchievementDate(item.achievementDate || '');
      setDisplayOrder(item.displayOrder);
      setIsPublished(item.isPublished);
    } else {
      setEditingItem(null);
      setTitle('');
      setAwardingOrganization('');
      setCategory(ACHIEVEMENT_CATEGORIES[0]);
      setRecipientLabel('ACE Engineering College');
      setDescription('');
      setImageUrl('');
      setAchievementDate('');
      setDisplayOrder(items.length + 1);
      setIsPublished(true);
    }
    setIsModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const res = await uploadAchievementImage(file);
      if (res.error || !res.url) {
        showToast(res.error || 'Image upload failed.');
        return;
      }
      setImageUrl(res.url);
      showToast('Achievement image uploaded.');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !imageUrl.trim()) {
      showToast('Title and image are required.');
      return;
    }
    setSaving(true);
    try {
      const id = editingItem?.id || `ach_${Date.now()}`;
      const res = await saveAchievementToSupabase(
        {
          id,
          title: title.trim(),
          awardingOrganization: awardingOrganization.trim(),
          category,
          recipientLabel: recipientLabel.trim() || 'ACE Engineering College',
          description: description.trim(),
          imageUrl: imageUrl.trim(),
          originalImageUrl: editingItem?.originalImageUrl || imageUrl.trim(),
          achievementDate: achievementDate.trim() || undefined,
          displayOrder: Number.isFinite(displayOrder) ? displayOrder : items.length + 1,
          isPublished,
          createdAt: editingItem?.createdAt
        },
        editingItem?.imageUrl
      );

      if (!res.success) {
        showToast(res.error || 'Failed to save achievement.');
        return;
      }

      setIsModalOpen(false);
      await loadAchievements();
      showToast(editingItem ? 'Achievement updated.' : 'Achievement added.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (item: CommunityAchievement) => {
    setSaving(true);
    try {
      const res = await saveAchievementToSupabase({
        ...item,
        isPublished: !item.isPublished
      });
      if (!res.success) {
        showToast(res.error || 'Failed to update publication status.');
        return;
      }
      await loadAchievements();
      showToast(item.isPublished ? 'Achievement unpublished (hidden from homepage).' : 'Achievement published to homepage.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: CommunityAchievement) => {
    if (!window.confirm(`Delete achievement "${item.title}"?`)) return;
    setSaving(true);
    try {
      const res = await deleteAchievementFromSupabase(item.id, item.imageUrl);
      if (!res.success) {
        showToast(res.error || 'Failed to delete achievement.');
        return;
      }
      await loadAchievements();
      showToast('Achievement deleted.');
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    const reindexed = next.map((it, idx) => ({ ...it, displayOrder: idx + 1 }));
    setItems(reindexed);

    setSaving(true);
    try {
      const res = await reorderAchievementsInSupabase(reindexed);
      if (!res.success) {
        showToast(res.error || 'Failed to save order.');
        await loadAchievements();
        return;
      }
      showToast('Achievement order updated.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          borderBottom: '1px solid var(--border-subtle)',
          paddingBottom: '1rem'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
            <Award size={18} style={{ color: 'var(--uipath-orange)' }} />
            <h2 style={{ fontSize: '1.4rem', fontWeight: 700, margin: 0 }}>Achievements &amp; Recognitions</h2>
          </div>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>
            Manage institutional awards, certificates, and community recognitions displayed on the public homepage.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="button" onClick={loadAchievements} className="btn btn-secondary btn-sm" disabled={loading || saving}>
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
          <button type="button" onClick={() => openModal()} className="btn btn-primary btn-sm" disabled={schemaMissing || saving}>
            <Plus size={14} /> Add Achievement
          </button>
        </div>
      </div>

      {/* Schema migration notice */}
      {schemaMissing && (
        <div
          style={{
            padding: '1rem 1.25rem',
            borderRadius: 'var(--radius-md)',
            background: 'rgba(245, 158, 11, 0.1)',
            border: '1px solid rgba(245, 158, 11, 0.3)',
            color: '#FDE68A',
            fontSize: '0.85rem',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.65rem'
          }}
        >
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <strong>Database migration required:</strong> Run{' '}
            <code>supabase/migrations/20261226_community_achievements.sql</code> in Supabase SQL Editor to enable live editing, uploading, publishing, and reordering. Currently showing the 5 verified fallback recognitions.
          </div>
        </div>
      )}

      {/* Achievements List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        {items.map((item, idx) => (
          <div
            key={item.id}
            style={{
              background: 'var(--bg-primary)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)',
              padding: '1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
              flexWrap: 'wrap',
              opacity: item.isPublished ? 1 : 0.7
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: '1 1 320px', minWidth: 0 }}>
              <img
                src={item.imageUrl}
                alt={item.title}
                style={{
                  width: '72px',
                  height: '72px',
                  objectFit: 'contain',
                  background: '#09090B',
                  borderRadius: '8px',
                  border: '1px solid var(--border-subtle)',
                  padding: '4px',
                  flexShrink: 0
                }}
              />
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.4rem', marginBottom: '0.3rem' }}>
                  <span className="badge badge-neutral" style={{ fontSize: '0.68rem' }}>
                    #{idx + 1} • {item.category}
                  </span>
                  {item.achievementDate && (
                    <span className="badge badge-neutral" style={{ fontSize: '0.68rem' }}>
                      <Calendar size={10} /> {item.achievementDate}
                    </span>
                  )}
                  <span
                    className={`badge ${item.isPublished ? 'badge-orange' : 'badge-slate'}`}
                    style={{ fontSize: '0.68rem' }}
                  >
                    {item.isPublished ? 'Published' : 'Draft / Hidden'}
                  </span>
                </div>
                <div style={{ fontWeight: 700, color: '#FFF', fontSize: '0.98rem', marginBottom: '0.2rem' }}>
                  {item.title}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--uipath-orange)', fontWeight: 600 }}>
                  {item.awardingOrganization}
                </div>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0', lineHeight: 1.45 }}>
                  {item.description}
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => handleMove(idx, -1)}
                disabled={idx === 0 || saving || schemaMissing}
                className="btn btn-secondary btn-sm"
                title="Move up"
              >
                <ArrowUp size={14} />
              </button>
              <button
                type="button"
                onClick={() => handleMove(idx, 1)}
                disabled={idx === items.length - 1 || saving || schemaMissing}
                className="btn btn-secondary btn-sm"
                title="Move down"
              >
                <ArrowDown size={14} />
              </button>
              <button
                type="button"
                onClick={() => handleTogglePublish(item)}
                disabled={saving || schemaMissing}
                className="btn btn-secondary btn-sm"
                title={item.isPublished ? 'Unpublish' : 'Publish'}
              >
                {item.isPublished ? <EyeOff size={14} /> : <Eye size={14} />}
                {item.isPublished ? 'Unpublish' : 'Publish'}
              </button>
              <button
                type="button"
                onClick={() => openModal(item)}
                disabled={saving || schemaMissing}
                className="btn btn-secondary btn-sm"
              >
                <Edit3 size={14} /> Edit
              </button>
              {canDelete && (
                <button
                  type="button"
                  onClick={() => handleDelete(item)}
                  disabled={saving || schemaMissing}
                  className="btn btn-secondary btn-sm"
                  style={{ color: '#EF4444' }}
                  title="Delete"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 120,
            background: 'rgba(0,0,0,0.82)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem'
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '580px',
              maxHeight: '90vh',
              overflowY: 'auto',
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-medium)',
              borderRadius: 'var(--radius-md)',
              padding: '1.75rem'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#FFF', margin: 0 }}>
                {editingItem ? 'Edit Achievement' : 'Add Achievement'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                  TITLE *
                </label>
                <input
                  type="text"
                  required
                  className="input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., UiPath Academic Alliance Recognition"
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                    AWARDING ORGANIZATION
                  </label>
                  <input
                    type="text"
                    className="input"
                    value={awardingOrganization}
                    onChange={(e) => setAwardingOrganization(e.target.value)}
                    placeholder="e.g., UiPath Community / ICT Academy"
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                    CATEGORY
                  </label>
                  <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
                    {ACHIEVEMENT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 110px', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                    RECIPIENT
                  </label>
                  <input
                    type="text"
                    className="input"
                    value={recipientLabel}
                    onChange={(e) => setRecipientLabel(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                    ACHIEVEMENT DATE
                  </label>
                  <input
                    type="text"
                    className="input"
                    value={achievementDate}
                    onChange={(e) => setAchievementDate(e.target.value)}
                    placeholder="e.g., May 2024 or 2026-12-26"
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                    ORDER
                  </label>
                  <input
                    type="number"
                    min={1}
                    className="input"
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(Number(e.target.value) || 1)}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                  DESCRIPTION
                </label>
                <textarea
                  rows={3}
                  className="input"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Verified details of the award or recognition"
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                  IMAGE UPLOAD OR URL *
                </label>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    required
                    className="input"
                    style={{ flex: 1, minWidth: '220px' }}
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://... or upload image"
                  />
                  <label className="btn btn-secondary btn-sm" style={{ cursor: uploadingImage ? 'wait' : 'pointer' }}>
                    <Upload size={14} /> {uploadingImage ? 'Uploading...' : 'Upload Image'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleImageUpload}
                      style={{ display: 'none' }}
                      disabled={uploadingImage}
                    />
                  </label>
                  {imageUrl && (
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      className="btn btn-secondary btn-sm"
                      style={{ color: '#EF4444' }}
                      disabled={uploadingImage}
                    >
                      <X size={14} /> Remove Image
                    </button>
                  )}
                </div>
                {imageUrl && (
                  <div style={{ marginTop: '0.5rem', background: '#09090B', padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-subtle)', textAlign: 'center' }}>
                    <img src={imageUrl} alt="Preview" style={{ maxHeight: '120px', maxWidth: '100%', objectFit: 'contain' }} />
                  </div>
                )}
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.85rem', color: '#FFF' }}>
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                />
                Published (visible on public homepage)
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '0.5rem' }}>
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary btn-sm">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={saving || uploadingImage}>
                  <Save size={14} /> {saving ? 'Saving...' : 'Save Achievement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
