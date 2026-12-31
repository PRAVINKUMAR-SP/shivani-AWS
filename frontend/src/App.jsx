import React, { useState, useEffect, lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ToastContainer, toast, Zoom } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Header from './components/Header';
import Footer from './components/Footer';
import { PageSuspenseFallback } from './components/PageLoader';
import LandingPage from './pages/LandingPage';
import JobsPage from './pages/JobsPage';
import { AuthProvider } from './context/AuthContext';
import { PushNotifications } from '@capacitor/push-notifications';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { Download } from 'lucide-react';
import { trackPageView } from './utils/analytics';

const AuthModals = lazy(() => import('./components/AuthModals'));
const JobSeekerDashboard = lazy(() => import('./pages/JobSeekerDashboard'));
const EmployerDashboard = lazy(() => import('./pages/EmployerDashboard'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const JobDetails = lazy(() => import('./pages/JobDetails'));
const JobCategory = lazy(() => import('./pages/JobCategory'));
const CompaniesPage = lazy(() => import('./pages/CompaniesPage'));
const ServicesPage = lazy(() => import('./pages/ServicesPage'));
const FinancialPage = lazy(() => import('./pages/FinancialPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const TestPage = lazy(() => import('./pages/TestPage'));
const MobileAuth = lazy(() => import('./pages/MobileAuth'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'));
const CareerGuidesPage = lazy(() => import('./pages/CareerGuidesPage'));
const CareerGuideDetails = lazy(() => import('./pages/CareerGuideDetails'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

function ScrollAndTrack() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    trackPageView(`${pathname}${search}`);
  }, [pathname, search]);

  return null;
}

function NativeBackHandler() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const listenerPromise = CapacitorApp.addListener('backButton', ({ canGoBack }) => {
      const rootPaths = ['/', '/seeker-dashboard', '/employer-dashboard', '/admin-dashboard'];
      if (!rootPaths.includes(location.pathname) && (canGoBack || window.history.length > 1)) {
        navigate(-1);
      } else {
        CapacitorApp.exitApp();
      }
    });

    return () => {
      listenerPromise.then((listener) => listener.remove()).catch(() => {});
    };
  }, [location.pathname, navigate]);

  return null;
}

function AnimatedRoutes({ onOpenAuth }) {
  const { pathname } = useLocation();

  return (
    <div key={pathname} className="flex-1 w-full max-w-full animate-route-enter">
      <Suspense fallback={<PageSuspenseFallback />}>
        <Routes>
          <Route path="/" element={<LandingPage onLoginClick={onOpenAuth} />} />
          <Route path="/seeker-dashboard" element={<JobSeekerDashboard />} />
          <Route path="/employer-dashboard" element={<EmployerDashboard />} />
          <Route path="/admin-dashboard" element={<AdminDashboard />} />
          <Route path="/jobs" element={<JobsPage onLoginClick={onOpenAuth} />} />
          <Route path="/jobs-in-chennai" element={<JobCategory presetSlug="jobs-in-chennai" onLoginClick={onOpenAuth} />} />
          <Route path="/it-jobs-in-chennai" element={<JobCategory presetSlug="it-jobs-in-chennai" onLoginClick={onOpenAuth} />} />
          <Route path="/fresher-jobs-in-chennai" element={<JobCategory presetSlug="fresher-jobs-in-chennai" onLoginClick={onOpenAuth} />} />
          <Route path="/software-developer-jobs-in-chennai" element={<JobCategory presetSlug="software-developer-jobs-in-chennai" onLoginClick={onOpenAuth} />} />
          <Route path="/react-developer-jobs-in-chennai" element={<JobCategory presetSlug="react-developer-jobs-in-chennai" onLoginClick={onOpenAuth} />} />
          <Route path="/java-developer-jobs-in-chennai" element={<JobCategory presetSlug="java-developer-jobs-in-chennai" onLoginClick={onOpenAuth} />} />
          <Route path="/full-stack-developer-jobs-in-chennai" element={<JobCategory presetSlug="full-stack-developer-jobs-in-chennai" onLoginClick={onOpenAuth} />} />
          <Route path="/python-developer-jobs-in-chennai" element={<JobCategory presetSlug="python-developer-jobs-in-chennai" onLoginClick={onOpenAuth} />} />
          <Route path="/software-testing-jobs-in-chennai" element={<JobCategory presetSlug="software-testing-jobs-in-chennai" onLoginClick={onOpenAuth} />} />
          <Route path="/work-from-home-jobs-in-chennai" element={<JobCategory presetSlug="work-from-home-jobs-in-chennai" onLoginClick={onOpenAuth} />} />
          <Route path="/jobs-in-omr-chennai" element={<JobCategory presetSlug="jobs-in-omr-chennai" onLoginClick={onOpenAuth} />} />
          <Route path="/jobs-in-t-nagar-chennai" element={<JobCategory presetSlug="jobs-in-t-nagar-chennai" onLoginClick={onOpenAuth} />} />
          <Route path="/jobs-in-velachery-chennai" element={<JobCategory presetSlug="jobs-in-velachery-chennai" onLoginClick={onOpenAuth} />} />
          <Route path="/jobs-in-guindy-chennai" element={<JobCategory presetSlug="jobs-in-guindy-chennai" onLoginClick={onOpenAuth} />} />
          <Route path="/jobs-in-tambaram-chennai" element={<JobCategory presetSlug="jobs-in-tambaram-chennai" onLoginClick={onOpenAuth} />} />
          <Route path="/jobs-in-ambattur-villivakkam-chennai" element={<JobCategory presetSlug="jobs-in-ambattur-villivakkam-chennai" onLoginClick={onOpenAuth} />} />
          <Route path="/career-guides" element={<CareerGuidesPage />} />
          <Route path="/career-guides/:slug" element={<CareerGuideDetails />} />
          <Route path="/jobs/chennai" element={<Navigate to="/jobs-in-chennai" replace />} />
          <Route path="/jobs/it" element={<Navigate to="/it-jobs-in-chennai" replace />} />
          <Route path="/jobs/fresher" element={<Navigate to="/fresher-jobs-in-chennai" replace />} />
          <Route path="/jobs/software-developer" element={<Navigate to="/software-developer-jobs-in-chennai" replace />} />
          <Route path="/jobs/react-developer" element={<Navigate to="/react-developer-jobs-in-chennai" replace />} />
          <Route path="/jobs/java-developer" element={<Navigate to="/java-developer-jobs-in-chennai" replace />} />
          <Route path="/jobs/full-stack" element={<Navigate to="/full-stack-developer-jobs-in-chennai" replace />} />
          <Route path="/jobs/python" element={<Navigate to="/python-developer-jobs-in-chennai" replace />} />
          <Route path="/jobs/qa" element={<Navigate to="/software-testing-jobs-in-chennai" replace />} />
          <Route path="/jobs/category/remote" element={<Navigate to="/work-from-home-jobs-in-chennai" replace />} />
          <Route path="/jobs/category/:category" element={<JobCategory onLoginClick={onOpenAuth} />} />
          <Route path="/jobs/:id" element={<JobDetails onLoginClick={onOpenAuth} />} />
          <Route path="/jobs/:id/:slug" element={<JobDetails onLoginClick={onOpenAuth} />} />
          <Route path="/companies" element={<CompaniesPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/financial" element={<FinancialPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/test" element={<TestPage onLoginClick={onOpenAuth} />} />
          <Route path="/mobile-auth" element={<MobileAuth />} />
          <Route path="/reset-password" element={<ResetPasswordPage onLoginClick={onOpenAuth} />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </div>
  );
}

function App() {
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [updateInfo, setUpdateInfo] = useState(null);

  useEffect(() => {
    const logoutReason = sessionStorage.getItem('st_logout_toast');
    if (logoutReason) {
      sessionStorage.removeItem('st_logout_toast');
      if (logoutReason === 'expired') {
        toast.warning('Session expired. Please sign in again.');
      } else {
        toast.info('Signed out successfully.');
      }
    }

    if (Capacitor.isNativePlatform()) {
      registerPushNotifications();
      checkAppVersion();
    }
  }, []);

  const checkAppVersion = async () => {
    try {
      const info = await CapacitorApp.getInfo();
      const currentVersion = info.version;
      
      // Call our new backend endpoint
      // Ensure this URL is correct for your production environment eventually
      const response = await fetch('https://shivanitech.in/api/app-version');
      const data = await response.json();
      
      // Basic version check (e.g. if current is 1.0.0 and latest is 1.0.1)
      if (currentVersion !== data.latestVersion) {
        setUpdateInfo(data);
      }
    } catch (error) {
      console.error("Failed to check app version", error);
    }
  };

  const registerPushNotifications = async () => {
    let permStatus = await PushNotifications.checkPermissions();

    if (permStatus.receive === 'prompt') {
      permStatus = await PushNotifications.requestPermissions();
    }

    if (permStatus.receive !== 'granted') {
      console.warn('User denied push notifications');
      return;
    }

    await PushNotifications.register();

    PushNotifications.addListener('registration', (token) => {
      console.log('Push registration success, token: ' + token.value);
      // Here you would typically send the token to your backend
    });

    PushNotifications.addListener('registrationError', (error) => {
      console.error('Error on registration: ', error);
    });

    PushNotifications.addListener('pushNotificationReceived', (notification) => {
      console.log('Push received: ', notification);
      // Show an in-app alert when the app is open (foreground)
      toast.info(
        <div>
          <strong>{notification.title}</strong>
          <p className="text-sm">{notification.body}</p>
        </div>,
        {
          position: "top-center",
          autoClose: 5000,
        }
      );
    });

    PushNotifications.addListener('pushNotificationActionPerformed', (notification) => {
      console.log('Push action performed: ', notification);
      // Handle the user tapping on the notification when outside the app
    });
  };
  if (updateInfo) {
    return (
      <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/90 p-4">
         <div className="bg-white rounded-xl p-8 max-w-sm w-full text-center shadow-2xl">
            <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
               <Download className="w-10 h-10 text-blue-600" />
            </div>
            <h2 className="text-2xl font-bold mb-3 text-slate-800">Update Required</h2>
            <p className="text-slate-600 mb-8 leading-relaxed">{updateInfo.releaseNotes}</p>
            <a 
              href={updateInfo.updateUrl} 
              className="block w-full bg-blue-600 text-white font-bold py-4 rounded-lg hover:bg-blue-700 transition shadow-lg shadow-blue-500/30"
            >
               Update Now
            </a>
            {!updateInfo.forceUpdate && (
              <button 
                onClick={() => setUpdateInfo(null)}
                className="mt-4 text-slate-500 font-medium hover:text-slate-700"
              >
                Maybe Later
              </button>
            )}
         </div>
      </div>
    );
  }

  return (
    <AuthProvider>
      <Router>
        <ScrollAndTrack />
        <NativeBackHandler />
        <ToastContainer 
          position="top-right"
          transition={Zoom}
          autoClose={3000}
          limit={3}
          hideProgressBar={false}
          newestOnTop={true}
          closeOnClick
          rtl={false}
          pauseOnFocusLoss
          draggable
          pauseOnHover
          theme="colored"
          style={{ marginTop: 'calc(4.25rem + env(safe-area-inset-top))', zIndex: 200 }}
        />
        <div id="main-container" className="min-h-[100dvh] bg-slate-50 dark:bg-[#0f172a] overflow-x-clip flex flex-col pt-[calc(4rem+env(safe-area-inset-top))] lg:pt-[calc(5rem+env(safe-area-inset-top))] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] w-full relative transition-colors duration-300">
          <Header onLoginClick={() => setIsAuthModalOpen(true)} />
          
          <AnimatedRoutes onOpenAuth={() => setIsAuthModalOpen(true)} />
          <Footer />

          {isAuthModalOpen && (
            <Suspense fallback={null}>
              <AuthModals 
                isOpen={isAuthModalOpen} 
                onClose={() => setIsAuthModalOpen(false)} 
              />
            </Suspense>
          )}
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;

