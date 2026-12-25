import { useCallback, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import type {
  AuthScreen,
  Consultation,
  CustomerTab,
  Designer,
  DesignerTab,
  Lookboard,
  UserRole,
} from './types/models';
import { LauncherScreen } from './components/auth/LauncherScreen';
import { SplashScreen } from './components/auth/SplashScreen';
import { WelcomeScreen } from './components/auth/WelcomeScreen';
import { RoleSelectionScreen } from './components/auth/RoleSelectionScreen';
import { LoginScreen, RegisterScreen } from './components/auth/AuthForms';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { MobileNavShell } from './components/ui/MobileNavShell';
import { Toast } from './components/ui/primitives';
import { CustomerHome } from './components/customer/CustomerHome';
import { ExploreDesigners } from './components/customer/ExploreDesigners';
import { DesignerProfile } from './components/customer/DesignerProfile';
import { CustomerBookings } from './components/customer/CustomerBookings';
import { CustomerProfile } from './components/customer/CustomerProfile';
import { DesignerDashboard } from './components/designer/DesignerDashboard';
import { DesignerRequests } from './components/designer/DesignerRequests';
import { DesignerPortfolio } from './components/designer/DesignerPortfolio';
import { DesignerProfileSettings } from './components/designer/DesignerProfileSettings';
import { MessagesView } from './components/shared/MessagesView';
import { CompleteLookStudio } from './components/shared/CompleteLookStudio';
import { BookingSheet } from './components/shared/BookingSheet';

function StyleConnectApp() {
  const {
    state,
    toastMessage,
    showToast,
    login,
    register,
    demoLogin,
    switchRole,
    bookConsultation,
    startOrGetThread,
    shareLookboard,
    refreshWorkspace,
  } = useApp();

  const [authScreen, setAuthScreen] = useState<AuthScreen>('launcher');
  const [selectedRole, setSelectedRole] = useState<UserRole>('customer');

  const [customerTab, setCustomerTab] = useState<CustomerTab>('home');
  const [designerTab, setDesignerTab] = useState<DesignerTab>('dashboard');

  const [viewedDesignerId, setViewedDesignerId] = useState<string | null>(null);
  const [studioOpen, setStudioOpen] = useState(false);
  const [studioLookboardId, setStudioLookboardId] = useState<string | null>(null);
  const [studioConsultation, setStudioConsultation] = useState<Consultation | null>(null);
  const [bookingDesigner, setBookingDesigner] = useState<Designer | null>(null);
  const [pendingThreadId, setPendingThreadId] = useState<string | null>(null);

  const handleOpenStudio = useCallback((lookboardId?: string, consultation?: Consultation) => {
    setStudioLookboardId(lookboardId ?? null);
    setStudioConsultation(consultation ?? null);
    setStudioOpen(true);
  }, []);

  const handleOpenDesigner = useCallback((designer: Designer) => {
    setViewedDesignerId(designer.id);
  }, []);

  const handleMessageDesigner = useCallback(
    async (designer: Designer) => {
      const threadId = await startOrGetThread(designer);
      setViewedDesignerId(null);
      setStudioOpen(false);
      setPendingThreadId(threadId);
      setCustomerTab('messages');
    },
    [startOrGetThread]
  );

  const handleShareLookboardInChat = useCallback(
    async (lookboard: Lookboard) => {
      const threadId = await shareLookboard(lookboard.id);
      setStudioOpen(false);
      setStudioConsultation(null);
      setPendingThreadId(threadId);
      setDesignerTab('messages');
    },
    [shareLookboard]
  );

  const handleQuickDemo = useCallback(
    async (role: UserRole) => {
      await demoLogin(role);
      if (role === 'designer') {
        setDesignerTab('dashboard');
      } else {
        setCustomerTab('home');
      }
    },
    [demoLogin]
  );

  // Unauthenticated onboarding flow
  if (!state.currentUser) {
    return (
      <>
        {authScreen === 'launcher' && (
          <LauncherScreen onLaunch={() => setAuthScreen('splash')} />
        )}
        {authScreen === 'splash' && (
          <SplashScreen onContinue={() => setAuthScreen('welcome')} />
        )}
        {authScreen === 'welcome' && (
          <WelcomeScreen
            onGetStarted={() => setAuthScreen('role')}
            onLogin={() => setAuthScreen('login')}
            onQuickDemo={handleQuickDemo}
            onReplayLaunch={() => setAuthScreen('launcher')}
            onOpenAdmin={() => setAuthScreen('admin')}
          />
        )}
        {authScreen === 'admin' && (
          <AdminDashboard
            onBack={() => setAuthScreen('welcome')}
            onNotify={showToast}
          />
        )}
        {authScreen === 'role' && (
          <RoleSelectionScreen
            selectedRole={selectedRole}
            onSelectRole={setSelectedRole}
            onContinue={() => setAuthScreen('register')}
            onBack={() => setAuthScreen('welcome')}
          />
        )}
        {authScreen === 'login' && (
          <LoginScreen
            defaultRole={selectedRole}
            onSubmit={async (input) => {
              await login(input);
              if (input.role === 'designer') setDesignerTab('dashboard');
              else setCustomerTab('home');
            }}
            onGoRegister={() => setAuthScreen('role')}
            onBack={() => setAuthScreen('welcome')}
          />
        )}
        {authScreen === 'register' && (
          <RegisterScreen
            defaultRole={selectedRole}
            onSubmit={async (input) => {
              await register(input);
              if (input.role === 'designer') setDesignerTab('dashboard');
              else setCustomerTab('home');
            }}
            onGoLogin={() => setAuthScreen('login')}
            onBack={() => setAuthScreen('role')}
          />
        )}
        <Toast message={toastMessage} />
      </>
    );
  }

  const role = state.currentUser.role;
  const unreadCount = state.threads.reduce((sum, t) => sum + t.unreadCount, 0);
  const pendingRequestCount = state.consultations.filter((c) => c.status === 'pending').length;

  // Full-screen stack overlay: Complete Look Studio
  if (studioOpen) {
    return (
      <>
        <CompleteLookStudio
          initialLookboardId={studioLookboardId}
          targetConsultation={studioConsultation}
          onClose={() => {
            setStudioOpen(false);
            setStudioConsultation(null);
          }}
          onShareLookboard={role === 'designer' ? handleShareLookboardInChat : undefined}
        />
        <Toast message={toastMessage} />
      </>
    );
  }

  // Full-screen stack overlay: Designer Profile & Portfolio
  const viewedDesigner = viewedDesignerId
    ? state.designers.find((d) => d.id === viewedDesignerId)
    : null;

  if (viewedDesigner) {
    return (
      <>
        <DesignerProfile
          designer={viewedDesigner}
          onBack={() => setViewedDesignerId(null)}
          onBook={(designer) => setBookingDesigner(designer)}
          onMessage={handleMessageDesigner}
        />
        <BookingSheet
          key={bookingDesigner?.id ?? 'none'}
          open={Boolean(bookingDesigner)}
          designer={bookingDesigner}
          onClose={() => setBookingDesigner(null)}
          onConfirm={(designer, type, brief) => {
            bookConsultation(designer, type, brief);
            setViewedDesignerId(null);
            setCustomerTab('bookings');
          }}
        />
        <Toast message={toastMessage} />
      </>
    );
  }

  return (
    <>
      <MobileNavShell
        role={role}
        activeTab={role === 'customer' ? customerTab : designerTab}
        onSelectTab={(tab) => {
          if (role === 'customer') setCustomerTab(tab as CustomerTab);
          else setDesignerTab(tab as DesignerTab);
          void refreshWorkspace();
        }}
        unreadCount={unreadCount}
        pendingRequestCount={pendingRequestCount}
        onOpenStudio={() => handleOpenStudio()}
        onSwitchRole={() => switchRole(role === 'customer' ? 'designer' : 'customer')}
      >
        {role === 'customer' ? (
          <>
            {customerTab === 'home' && (
              <CustomerHome
                onSelectDesigner={handleOpenDesigner}
                onExplore={() => setCustomerTab('explore')}
                onOpenLookboard={handleOpenStudio}
                onOpenBookings={() => setCustomerTab('bookings')}
              />
            )}
            {customerTab === 'explore' && (
              <ExploreDesigners onSelectDesigner={handleOpenDesigner} />
            )}
            {customerTab === 'messages' && (
              <MessagesView
                initialThreadId={pendingThreadId}
                onClearInitialThread={() => setPendingThreadId(null)}
                onOpenLookboard={handleOpenStudio}
              />
            )}
            {customerTab === 'bookings' && (
              <CustomerBookings
                onExplore={() => setCustomerTab('explore')}
                onOpenLookboard={handleOpenStudio}
              />
            )}
            {customerTab === 'profile' && (
              <CustomerProfile
                onSelectDesigner={handleOpenDesigner}
                onOpenLookboard={() => handleOpenStudio()}
              />
            )}
          </>
        ) : (
          <>
            {designerTab === 'dashboard' && (
              <DesignerDashboard
                onOpenRequests={() => setDesignerTab('requests')}
                onOpenPortfolio={() => setDesignerTab('portfolio')}
                onOpenStudio={handleOpenStudio}
              />
            )}
            {designerTab === 'requests' && (
              <DesignerRequests onOpenStudio={handleOpenStudio} />
            )}
            {designerTab === 'messages' && (
              <MessagesView
                initialThreadId={pendingThreadId}
                onClearInitialThread={() => setPendingThreadId(null)}
                onOpenLookboard={handleOpenStudio}
              />
            )}
            {designerTab === 'portfolio' && <DesignerPortfolio />}
            {designerTab === 'profile' && <DesignerProfileSettings />}
          </>
        )}
      </MobileNavShell>

      <BookingSheet
        open={Boolean(bookingDesigner)}
        designer={bookingDesigner}
        onClose={() => setBookingDesigner(null)}
        onConfirm={(designer, type, brief) => {
          bookConsultation(designer, type, brief);
          setCustomerTab('bookings');
        }}
      />

      <Toast message={toastMessage} />
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <StyleConnectApp />
    </AppProvider>
  );
}
