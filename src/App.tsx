import React, { useState, useEffect, Suspense, lazy } from 'react';
import { useCommunityStore } from './data/store';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { AnnouncementBar } from './components/AnnouncementBar';
import { useAuth } from './lib/auth/AuthContext';
import { normalizeRole, hasPermission } from './lib/security';
import { UserRole } from './types';
import { FEATURE_FLAGS } from './config/featureFlags';

import { CommunityAssistant } from './components/CommunityAssistant';

// Eager Home Page for instant initial render
import { HomePage } from './pages/HomePage';

// Lazy-loaded Route Pages
const ActivitiesPage = lazy(() => import('./pages/ActivitiesPage').then((m) => ({ default: m.ActivitiesPage })));
const ActivityDetailPage = lazy(() => import('./pages/ActivityDetailPage').then((m) => ({ default: m.ActivityDetailPage })));
const LearnPage = lazy(() => import('./pages/LearnPage').then((m) => ({ default: m.LearnPage })));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage').then((m) => ({ default: m.ProjectsPage })));
const ChallengesPage = lazy(() => import('./pages/ChallengesPage').then((m) => ({ default: m.ChallengesPage })));
const ResourcesPage = lazy(() => import('./pages/ResourcesPage').then((m) => ({ default: m.ResourcesPage })));
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const JoinPage = lazy(() => import('./pages/JoinPage').then((m) => ({ default: m.JoinPage })));
const AdminPage = lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })));
const CoreTeamPage = lazy(() => import('./pages/CoreTeamPage').then((m) => ({ default: m.CoreTeamPage })));
const BlogsPage = lazy(() => import('./pages/BlogsPage').then((m) => ({ default: m.BlogsPage })));
const BlogDetailPage = lazy(() => import('./pages/BlogDetailPage').then((m) => ({ default: m.BlogDetailPage })));
const ArticleEditorPage = lazy(() => import('./pages/ArticleEditorPage').then((m) => ({ default: m.ArticleEditorPage })));

// Lazy-loaded On-Demand Modals
const RoleSwitcherModal = lazy(() => import('./components/RoleSwitcherModal').then((m) => ({ default: m.RoleSwitcherModal })));
const CommandSearchModal = lazy(() => import('./components/CommandSearchModal').then((m) => ({ default: m.CommandSearchModal })));
const AuthModal = lazy(() => import('./components/AuthModal').then((m) => ({ default: m.AuthModal })));
const CommunityAccessModal = lazy(() => import('./components/CommunityAccessModal').then((m) => ({ default: m.CommunityAccessModal })));

export function App() {
  const store = useCommunityStore();
  // Parse initial view and slug from location.hash or pathname
  const parseHashLocation = () => {
    if (typeof window === 'undefined') {
      return { view: 'home', detailId: undefined };
    }

    const cleanRaw = (raw: string) => {
      try {
        return decodeURIComponent(raw).trim().replace(/\/$/, '').split('?')[0].split('#')[0];
      } catch {
        return raw.trim().replace(/\/$/, '').split('?')[0].split('#')[0];
      }
    };

    const hash = window.location.hash.replace(/^#\/?/, '');
    const pathname = window.location.pathname.replace(/^\//, '').replace(/\/$/, '');

    // 1. Check Hash first (as SPA navigation and deep linking primarily updates hash)
    if (hash) {
      if (hash.startsWith('activity/') || hash.startsWith('activities/')) {
        return { view: 'activity_detail', detailId: cleanRaw(hash.replace(/^activities?\//, '')) };
      }
      if (hash.startsWith('learning-academy/') || hash.startsWith('learn/')) {
        return { view: 'learn', detailId: cleanRaw(hash.replace(/^(learning-academy|learn)\//, '')) };
      }
      if (hash.startsWith('projects/')) {
        return FEATURE_FLAGS.STUDENT_PROJECTS
          ? { view: 'projects', detailId: cleanRaw(hash.replace(/^projects\//, '')) }
          : { view: 'home', detailId: undefined };
      }
      if (hash.startsWith('challenges/')) {
        return { view: 'challenges', detailId: cleanRaw(hash.replace(/^challenges\//, '')) };
      }
      if (hash.startsWith('resources/')) {
        return { view: 'resources', detailId: cleanRaw(hash.replace(/^resources\//, '')) };
      }
      if (hash.startsWith('blogs/') || hash.startsWith('blog/')) {
        return { view: 'blog_detail', detailId: cleanRaw(hash.replace(/^blogs?\//, '')) };
      }
      if (hash.startsWith('admin/article/')) {
        return { view: 'article_editor', detailId: cleanRaw(hash.replace(/^admin\/article\//, '')) };
      }
      if (hash.startsWith('core/draft/')) {
        return { view: 'core', detailId: cleanRaw(hash.replace(/^core\/draft\//, '')) };
      }
      if (['home', 'activities', 'learn', 'projects', 'challenges', 'resources', 'about', 'join', 'admin', 'core', 'blogs', 'article_editor'].includes(hash.toLowerCase())) {
        const target = hash.toLowerCase();
        if (target === 'projects' && !FEATURE_FLAGS.STUDENT_PROJECTS) {
          return { view: 'home', detailId: undefined };
        }
        return { view: target, detailId: undefined };
      }
    }

    // 2. Check Pathname (for direct Vercel server rewrite URL access)
    if (pathname) {
      if (pathname.startsWith('activity/') || pathname.startsWith('activities/')) {
        return { view: 'activity_detail', detailId: cleanRaw(pathname.replace(/^activities?\//, '')) };
      }
      if (pathname.startsWith('learning-academy/') || pathname.startsWith('learn/')) {
        return { view: 'learn', detailId: cleanRaw(pathname.replace(/^(learning-academy|learn)\//, '')) };
      }
      if (pathname.startsWith('projects/')) {
        return FEATURE_FLAGS.STUDENT_PROJECTS
          ? { view: 'projects', detailId: cleanRaw(pathname.replace(/^projects\//, '')) }
          : { view: 'home', detailId: undefined };
      }
      if (pathname.startsWith('challenges/')) {
        return { view: 'challenges', detailId: cleanRaw(pathname.replace(/^challenges\//, '')) };
      }
      if (pathname.startsWith('resources/')) {
        return { view: 'resources', detailId: cleanRaw(pathname.replace(/^resources\//, '')) };
      }
      if (pathname.startsWith('blogs/') || pathname.startsWith('blog/')) {
        return { view: 'blog_detail', detailId: cleanRaw(pathname.replace(/^blogs?\//, '')) };
      }
      if (pathname.startsWith('admin/article/')) {
        return { view: 'article_editor', detailId: cleanRaw(pathname.replace(/^admin\/article\//, '')) };
      }
      if (pathname.startsWith('core/draft/')) {
        return { view: 'core', detailId: cleanRaw(pathname.replace(/^core\/draft\//, '')) };
      }
      if (pathname === 'learning-academy') {
        return { view: 'learn', detailId: undefined };
      }
      if (['home', 'activities', 'learn', 'projects', 'challenges', 'resources', 'about', 'join', 'admin', 'core', 'blogs', 'article_editor'].includes(pathname.toLowerCase())) {
        const target = pathname.toLowerCase();
        if (target === 'projects' && !FEATURE_FLAGS.STUDENT_PROJECTS) {
          return { view: 'home', detailId: undefined };
        }
        return { view: target, detailId: undefined };
      }
    }

    return { view: 'home', detailId: undefined };
  };

  const auth = useAuth();
  const [currentView, setCurrentView] = useState<string>(() => parseHashLocation().view);
  const [selectedDetailId, setSelectedDetailId] = useState<string | undefined>(() => parseHashLocation().detailId);
  const [isRoleModalOpen, setIsRoleModalOpen] = useState<boolean>(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalView, setAuthModalView] = useState<'LOGIN' | 'FORGOT_PASSWORD' | 'RESET_PASSWORD'>('LOGIN');
  const [isCommunityAccessModalOpen, setIsCommunityAccessModalOpen] = useState<boolean>(false);
  const [authTargetRole, setAuthTargetRole] = useState<'CORE_TEAM' | 'ADMIN' | undefined>(undefined);

  const activeUser = auth.currentUser || store.currentUser;

  const handleAuthSuccess = (role: UserRole) => {
    const norm = normalizeRole(role);
    store.setCurrentRole(norm as UserRole);
    if (norm === 'ADMIN') {
      navigateTo('admin');
    } else if (norm === 'CORE_TEAM') {
      navigateTo('core');
    }
  };

  const handleSignOutToPublic = async () => {
    await auth.logout();
    store.setCurrentRole('STUDENT');
    navigateTo('home');
  };

  // Sync hash state with navigation & check reset password hash
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hash.includes('reset-password')) {
      setAuthModalView('RESET_PASSWORD');
      setIsAuthModalOpen(true);
    }
  }, []);

  const navigateTo = (view: string, detailId?: string) => {
    if (view === 'projects' && !FEATURE_FLAGS.STUDENT_PROJECTS) {
      setCurrentView('home');
      setSelectedDetailId(undefined);
      if (typeof window !== 'undefined' && window.location.hash !== '#home') {
        window.history.pushState(null, '', '#home');
      }
      return;
    }
    setCurrentView(view);
    setSelectedDetailId(detailId);

    // Record page view telemetry
    store.recordAnalyticsEvent({
      eventType: 'PAGE_VIEW',
      entityType: 'PageView',
      entityId: view,
      metadata: detailId ? { detailId } : undefined
    });

    if (typeof window !== 'undefined') {
      let targetHash = `#${view}`;
      if (view === 'activity_detail' && detailId) {
        targetHash = `#activities/${detailId}`;
      } else if (view === 'learn' && detailId) {
        targetHash = `#learn/${detailId}`;
      } else if (view === 'projects' && detailId) {
        targetHash = `#projects/${detailId}`;
      } else if (view === 'challenges' && detailId) {
        targetHash = `#challenges/${detailId}`;
      } else if (view === 'resources' && detailId) {
        targetHash = `#resources/${detailId}`;
      } else if (view === 'blog_detail' && detailId) {
        targetHash = `#blogs/${detailId}`;
      } else if (view === 'article_editor' && detailId) {
        targetHash = `#admin/article/${detailId}`;
      } else if (view === 'core' && detailId) {
        targetHash = `#core/draft/${detailId}`;
      }
      if (window.location.hash !== targetHash) {
        window.history.pushState(null, '', targetHash);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Listen to hashchange / popstate for browser Back/Forward navigation
  useEffect(() => {
    const handlePopState = () => {
      if (typeof window !== 'undefined' && window.location.hash.includes('reset-password')) {
        setAuthModalView('RESET_PASSWORD');
        setIsAuthModalOpen(true);
      }
      const { view, detailId } = parseHashLocation();
      setCurrentView(view);
      setSelectedDetailId(detailId);
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handlePopState);
    };
  }, []);

  // Keyboard shortcut Ctrl+K for search and Escape to close modals
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchModalOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setIsSearchModalOpen(false);
        setIsRoleModalOpen(false);
        setIsCommunityAccessModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-primary)' }}>
      {/* Top Announcement Marquee */}
      <AnnouncementBar
        settings={store.settings}
        activities={store.activities}
        onNavigate={navigateTo}
      />

      {/* Global Glassmorphic Navbar */}
      <Navbar
        currentView={currentView}
        onNavigate={navigateTo}
        currentUser={activeUser}
        onOpenCommunityAccess={() => setIsCommunityAccessModalOpen(true)}
        onOpenSearch={() => setIsSearchModalOpen(true)}
      />

      {/* Main View Router */}
      <main style={{ flex: 1 }}>
        <Suspense
          fallback={
            <div style={{ minHeight: '50vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              Loading…
            </div>
          }
        >
        {currentView === 'home' && (
          <HomePage
            activities={store.activities}
            learningPaths={store.learningPaths}
            projects={store.projects}
            challenges={store.challenges}
            settings={store.settings}
            currentUser={activeUser}
            articles={store.articles}
            onNavigate={navigateTo}
          />
        )}

        {currentView === 'activities' && (
          <ActivitiesPage
            activities={store.activities}
            currentUser={activeUser}
            featuredActivityId={store.settings.featuredActivityId}
            settings={store.settings}
            onSaveActivity={store.saveActivity}
            onDeleteActivity={store.deleteActivity}
            onUpdateSettings={store.updateSettings}
            onSetCurrentRole={store.setCurrentRole}
            onNavigate={navigateTo}
          />
        )}

        {currentView === 'activity_detail' && (
          <ActivityDetailPage
            slug={selectedDetailId || store.activities[0]?.slug}
            activities={store.activities}
            currentUser={activeUser}
            featuredActivityId={store.settings.featuredActivityId}
            onSaveActivity={store.saveActivity}
            onDeleteActivity={store.deleteActivity}
            onUpdateSettings={store.updateSettings}
            onNavigate={navigateTo}
          />
        )}

        {currentView === 'learn' && (
          <LearnPage
            learningPaths={store.learningPaths}
            selectedModuleSlug={selectedDetailId}
            onNavigate={navigateTo}
          />
        )}

        {currentView === 'projects' && FEATURE_FLAGS.STUDENT_PROJECTS && (
          <ProjectsPage
            projects={store.projects}
            selectedProjectSlug={selectedDetailId}
            currentUser={activeUser}
            onSaveProject={store.saveProject}
            onUpvoteProject={store.upvoteProject}
            onNavigate={navigateTo}
          />
        )}

        {currentView === 'challenges' && (
          <ChallengesPage
            challenges={store.challenges}
            selectedChallengeSlug={selectedDetailId}
            currentUser={activeUser}
            onSaveChallenge={store.saveChallenge}
            onNavigate={navigateTo}
          />
        )}

        {currentView === 'resources' && (
          <ResourcesPage
            resources={store.resources}
            selectedCategorySlug={selectedDetailId}
            currentUser={activeUser}
            onSaveResource={store.saveResource}
            onIncrementDownloads={store.incrementResourceDownloads}
            onNavigate={navigateTo}
          />
        )}

        {currentView === 'about' && (
          <AboutPage
            leadership={store.leadership}
            settings={store.settings}
            onNavigate={navigateTo}
          />
        )}

        {currentView === 'join' && (
          <JoinPage
            settings={store.settings}
            onNavigate={navigateTo}
          />
        )}

        {currentView === 'admin' && (
          normalizeRole(activeUser.role) === 'ADMIN' ? (
            <AdminPage
              activities={store.activities}
              learningPaths={store.learningPaths}
              projects={store.projects}
              challenges={store.challenges}
              resources={store.resources}
              leadership={store.leadership}
              activityDrafts={store.activityDrafts}
              users={store.users}
              analyticsEvents={store.analyticsEvents}
              completedModuleIds={store.completedModuleIds}
              settings={store.settings}
              currentUser={activeUser}
              articles={store.articles}
              onSaveArticle={store.saveArticle}
              onDeleteArticle={store.deleteArticle}
              onSaveActivity={store.saveActivity}
              onDeleteActivity={store.deleteActivity}
              onSaveProject={store.saveProject}
              onDeleteProject={store.deleteProject}
              onSaveChallenge={store.saveChallenge}
              onDeleteChallenge={store.deleteChallenge}
              onSaveResource={store.saveResource}
              onDeleteResource={store.deleteResource}
              onSaveLeadership={store.saveLeadership}
              onDeleteLeadership={store.deleteLeadership}
              onSaveLearningPath={store.saveLearningPath}
              onDeleteLearningPath={store.deleteLearningPath}
              onSaveStatistic={store.saveStatistic}
              onDeleteStatistic={store.deleteStatistic}
              onSaveAnnouncement={store.saveAnnouncement}
              onDeleteAnnouncement={store.deleteAnnouncement}
              onSaveTimelineMilestone={store.saveTimelineMilestone}
              onDeleteTimelineMilestone={store.deleteTimelineMilestone}
              onReviewDraft={store.reviewActivityDraft}
              onPublishDraft={store.publishActivityDraft}
              onUpdateUserRole={store.updateUserRole}
              onUpdateUserStatus={store.updateUserStatus}
              onUpdateSettings={store.updateSettings}
              onResetData={store.resetToDefaultData}
              onExportJson={store.exportDatabaseJson}
              onImportJson={store.importDatabaseJson}
              onNavigate={navigateTo}
            />
          ) : (
            <div className="container" style={{ paddingTop: '5rem', paddingBottom: '6rem', textAlign: 'center' }}>
              <div className="glass-panel" style={{ padding: '3.5rem 2rem', maxWidth: '560px', margin: '0 auto', border: '1px solid var(--border-glow)' }}>
                <div style={{ fontSize: '3rem', marginBottom: '0.75rem' }}>🛡️</div>
                <h2 style={{ fontSize: '1.6rem', marginBottom: '0.5rem', color: '#FFF' }}>Access Restricted — Administrator Only</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.5, marginBottom: '1.5rem' }}>
                  The Admin CMS workspace requires verified <strong>ADMIN</strong> credentials. Public visitors and students do not have administrative access.
                </p>
                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
                  <button 
                    onClick={() => { 
                      setAuthTargetRole('ADMIN'); 
                      setAuthModalView('LOGIN'); 
                      setIsAuthModalOpen(true); 
                    }} 
                    className="btn btn-primary btn-sm"
                  >
                    Administrator Sign In
                  </button>
                  <button onClick={() => navigateTo('home')} className="btn btn-secondary btn-sm">
                    Return to Public Home
                  </button>
                </div>
              </div>
            </div>
          )
        )}

        {currentView === 'core' && (
          hasPermission(activeUser.role, 'CORE_TEAM') ? (
            <CoreTeamPage
              activities={store.activities}
              projects={store.projects}
              activityDrafts={store.activityDrafts}
              selectedDraftId={selectedDetailId}
              currentUser={activeUser}
              onSaveActivity={store.saveActivity}
              onSaveProject={store.saveProject}
              onSaveDraft={store.saveActivityDraft}
              onDeleteDraft={store.deleteActivityDraft}
              onSubmitDraft={store.submitActivityDraft}
              onNavigate={navigateTo}
            />
          ) : (
            <div className="container" style={{ paddingTop: '5rem', paddingBottom: '6rem', textAlign: 'center' }}>
              <div className="glass-panel" style={{ padding: '3.5rem 2rem', maxWidth: '560px', margin: '0 auto', border: '1px solid var(--border-glow)' }}>
                <div style={{ fontSize: '3rem', marginBottom: '0.75rem' }}>🔒</div>
                <h2 style={{ fontSize: '1.6rem', marginBottom: '0.5rem', color: '#FFF' }}>Access Restricted — Core Member Only</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.5, marginBottom: '1.5rem' }}>
                  The Core Team Operational Workspace is reserved for active community coordinators and technical leads.
                </p>
                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
                  <button 
                    onClick={() => { 
                      setAuthTargetRole('CORE_TEAM'); 
                      setAuthModalView('LOGIN'); 
                      setIsAuthModalOpen(true); 
                    }} 
                    className="btn btn-primary btn-sm"
                  >
                    Core Member Sign In
                  </button>
                  <button onClick={() => navigateTo('home')} className="btn btn-secondary btn-sm">
                    Return to Public Home
                  </button>
                </div>
              </div>
            </div>
          )
        )}

        {currentView === 'blogs' && (
          <BlogsPage
            articles={store.articles}
            contributors={store.leadership}
            currentUser={activeUser}
            onNavigate={navigateTo}
          />
        )}

        {currentView === 'blog_detail' && selectedDetailId && (
          <BlogDetailPage
            slugOrId={selectedDetailId}
            articles={store.articles}
            contributors={store.leadership}
            currentUser={activeUser}
            onNavigate={navigateTo}
            onIncrementViews={store.incrementArticleViews}
          />
        )}

        {currentView === 'article_editor' && (
          hasPermission(activeUser.role, 'CORE_TEAM') ? (
            <ArticleEditorPage
              currentUser={activeUser}
              articleId={selectedDetailId === 'new' ? null : selectedDetailId}
              articles={store.articles}
              contributors={store.leadership}
              onSaveArticle={store.saveArticle}
              onNavigate={navigateTo}
              onUploadCover={store.uploadCoverImage}
            />
          ) : (
            <div className="container" style={{ paddingTop: '5rem', paddingBottom: '6rem', textAlign: 'center' }}>
              <div className="glass-panel" style={{ padding: '3.5rem 2rem', maxWidth: '560px', margin: '0 auto', border: '1px solid var(--border-glow)' }}>
                <div style={{ fontSize: '3rem', marginBottom: '0.75rem' }}>🔒</div>
                <h2 style={{ fontSize: '1.6rem', marginBottom: '0.5rem', color: '#FFF' }}>Access Restricted — Authorized Team Only</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.5, marginBottom: '1.5rem' }}>
                  Creating and editing technical articles is restricted to Administrators and ACE Core Team members.
                </p>
                <button onClick={() => navigateTo('blogs')} className="btn btn-secondary btn-sm">
                  Return to Blogs & Articles
                </button>
              </div>
            </div>
          )
        )}
        </Suspense>
      </main>

      {/* Global Footer */}
      <Footer
        settings={store.settings}
        onNavigate={navigateTo}
      />

      {/* Lazy-loaded On-Demand Modals */}
      <Suspense fallback={null}>
        {isRoleModalOpen && (
          <RoleSwitcherModal
            isOpen={isRoleModalOpen}
            onClose={() => setIsRoleModalOpen(false)}
            currentUser={activeUser}
            onSelectRole={(role) => store.setCurrentRole(role)}
          />
        )}

        {isCommunityAccessModalOpen && (
          <CommunityAccessModal
            isOpen={isCommunityAccessModalOpen}
            onClose={() => setIsCommunityAccessModalOpen(false)}
            currentUser={activeUser}
            onSelectCoreMember={() => {
              setIsCommunityAccessModalOpen(false);
              setAuthTargetRole('CORE_TEAM');
              setAuthModalView('LOGIN');
              setIsAuthModalOpen(true);
            }}
            onSelectAdministrator={() => {
              setIsCommunityAccessModalOpen(false);
              setAuthTargetRole('ADMIN');
              setAuthModalView('LOGIN');
              setIsAuthModalOpen(true);
            }}
            onSignOutToPublic={handleSignOutToPublic}
            onNavigate={navigateTo}
          />
        )}

        {isAuthModalOpen && (
          <AuthModal
            isOpen={isAuthModalOpen}
            onClose={() => {
              setIsAuthModalOpen(false);
              setAuthTargetRole(undefined);
            }}
            initialView={authModalView}
            targetRole={authTargetRole}
            onAuthSuccess={handleAuthSuccess}
          />
        )}

        {isSearchModalOpen && (
          <CommandSearchModal
            isOpen={isSearchModalOpen}
            onClose={() => setIsSearchModalOpen(false)}
            activities={store.activities}
            learningPaths={store.learningPaths}
            projects={store.projects}
            challenges={store.challenges}
            resources={store.resources}
            articles={store.articles}
            onNavigate={navigateTo}
            onRecordAnalytics={store.recordAnalyticsEvent}
          />
        )}
      </Suspense>

      {/* Student AI Community Assistant (Read-Only Local Knowledge Mode) */}
      <CommunityAssistant
        activities={store.activities}
        learningPaths={store.learningPaths}
        projects={store.projects}
        challenges={store.challenges}
        resources={store.resources}
        onNavigate={navigateTo}
        onRecordAnalytics={store.recordAnalyticsEvent}
      />
    </div>
  );
}
export default App;
