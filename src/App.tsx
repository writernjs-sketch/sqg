import React, { useState, useEffect } from 'react';
import { 
  Sparkles, ShieldCheck, Clock, Users, ArrowRight, Settings, Phone, Mail, 
  MapPin, Send, Instagram, FileText, ChevronRight, MessageSquare, Menu, X, CheckCircle, ExternalLink, Calendar, Eye, Search
} from 'lucide-react';
import { WebsiteSettings, ServiceItem, PostItem, InquiryItem } from './types';
import { INITIAL_SETTINGS, INITIAL_SERVICES, INITIAL_POSTS, INITIAL_INQUIRIES } from './data';
import AdminDashboard from './components/AdminDashboard';

// Firebase imports
import { db, auth } from './firebase';
import { doc, getDoc, setDoc, getDocs, collection, deleteDoc } from 'firebase/firestore';
import { signInAnonymously } from 'firebase/auth';

export default function App() {
  // --- Persisted State Initialization ---
  const [settings, setSettings] = useState<WebsiteSettings>(() => {
    try {
      const saved = localStorage.getItem('squeegee_settings');
      return saved ? JSON.parse(saved) : INITIAL_SETTINGS;
    } catch (e) {
      console.warn('LocalStorage settings loading failed, using default:', e);
      return INITIAL_SETTINGS;
    }
  });

  const [services, setServices] = useState<ServiceItem[]>(() => {
    try {
      const saved = localStorage.getItem('squeegee_services');
      return saved ? JSON.parse(saved) : INITIAL_SERVICES;
    } catch (e) {
      console.warn('LocalStorage services loading failed, using default:', e);
      return INITIAL_SERVICES;
    }
  });

  const [posts, setPosts] = useState<PostItem[]>(() => {
    try {
      const saved = localStorage.getItem('squeegee_posts');
      return saved ? JSON.parse(saved) : INITIAL_POSTS;
    } catch (e) {
      console.warn('LocalStorage posts loading failed, using default:', e);
      return INITIAL_POSTS;
    }
  });

  const [inquiries, setInquiries] = useState<InquiryItem[]>(() => {
    try {
      const saved = localStorage.getItem('squeegee_inquiries');
      return saved ? JSON.parse(saved) : INITIAL_INQUIRIES;
    } catch (e) {
      console.warn('LocalStorage inquiries loading failed, using default:', e);
      return INITIAL_INQUIRIES;
    }
  });

  // --- Server State Synchronization ---
  const [isDbLoading, setIsDbLoading] = useState(true);

  // Authenticated state listener
  useEffect(() => {
    const isSessionAuth = sessionStorage.getItem('squeegee_admin_authorized') === 'true';
    if (isSessionAuth) {
      setIsAuthorized(true);
    }
  }, []);

  // Firebase Anonymous Authentication & Database Loading
  useEffect(() => {
    const timestamp = Date.now();

    const initSessionAndLoad = async () => {
      // 1. Ensure Firebase Auth session exists so security rules pass
      try {
        await signInAnonymously(auth);
        console.log('[Auth] Firebase Anonymous Session Verified.');
      } catch (authErr) {
        console.warn('[Auth] Firebase Anonymous Authentication Warning:', authErr);
      }

      // 2. Fetch from Firebase Firestore (Cloud Source of Truth)
      let loadedFromFirestore = false;
      try {
        console.log('[Sync] Firestore에서 최신 데이터를 가져오는 중...');
        const settingsRef = doc(db, 'settings', 'site');
        const settingsSnap = await getDoc(settingsRef);

        if (settingsSnap.exists()) {
          const fbSettings = settingsSnap.data() as WebsiteSettings;
          setSettings(fbSettings);

          // Services
          const servicesSnap = await getDocs(collection(db, 'services'));
          const fbServices: ServiceItem[] = [];
          servicesSnap.forEach(docSnap => {
            fbServices.push(docSnap.data() as ServiceItem);
          });
          if (fbServices.length > 0) {
            setServices(fbServices);
          }

          // Posts
          const postsSnap = await getDocs(collection(db, 'posts'));
          const fbPosts: PostItem[] = [];
          postsSnap.forEach(docSnap => {
            fbPosts.push(docSnap.data() as PostItem);
          });
          if (fbPosts.length > 0) {
            setPosts(fbPosts);
          }

          // Inquiries
          const inquiriesSnap = await getDocs(collection(db, 'inquiries'));
          const fbInquiries: InquiryItem[] = [];
          inquiriesSnap.forEach(docSnap => {
            fbInquiries.push(docSnap.data() as InquiryItem);
          });
          if (fbInquiries.length > 0) {
            setInquiries(fbInquiries);
          }

          // Save to LocalStorage immediately to keep offline cache in sync
          try {
            localStorage.setItem('squeegee_settings', JSON.stringify(fbSettings));
            if (fbServices.length > 0) localStorage.setItem('squeegee_services', JSON.stringify(fbServices));
            if (fbPosts.length > 0) localStorage.setItem('squeegee_posts', JSON.stringify(fbPosts));
            if (fbInquiries.length > 0) localStorage.setItem('squeegee_inquiries', JSON.stringify(fbInquiries));
          } catch (e) {
            console.warn('LocalStorage 캐싱 실패:', e);
          }

          console.log('[Sync] Firebase Firestore 데이터베이스 동기화 완료!');
          loadedFromFirestore = true;
          setIsDbLoading(false);
        } else {
          console.log('[Sync] Firestore에 초기 데이터가 없어 대체 백업을 시도합니다.');
        }
      } catch (err) {
        console.warn('[Sync] Firebase Firestore 로드 에러 (대체 저장소 시도):', err);
      }

      // 3. Fallback to Express backend or LocalStorage if Firestore load was skipped or failed
      if (!loadedFromFirestore) {
        try {
          const res = await fetch(`/api/db?nocache=${timestamp}`, { cache: 'no-store' });
          if (res.ok) {
            const data = await res.json();
            if (data && (data.settings || data.services || data.posts || data.inquiries)) {
              console.log('[Sync] 로컬 Express 서버 데이터베이스 동기화 완료!');
              if (data.settings) setSettings(data.settings);
              if (data.services) setServices(data.services);
              if (data.posts) setPosts(data.posts);
              if (data.inquiries) setInquiries(data.inquiries);

              try {
                localStorage.setItem('squeegee_settings', JSON.stringify(data.settings));
                localStorage.setItem('squeegee_services', JSON.stringify(data.services));
                localStorage.setItem('squeegee_posts', JSON.stringify(data.posts));
                localStorage.setItem('squeegee_inquiries', JSON.stringify(data.inquiries));
              } catch (e) {
                console.warn('LocalStorage 저장 중 오류:', e);
              }
            }
          }
        } catch (err) {
          console.warn('[Sync] 로컬 Express API 로드 실패, 기기 브라우저 캐시(LocalStorage)를 사용합니다.', err);
        }
        setIsDbLoading(false);
      }
    };

    initSessionAndLoad();
  }, []);

  const saveToServer = async (
    customSettings = settings,
    customServices = services,
    customPosts = posts,
    customInquiries = inquiries
  ) => {
    const payload = {
      settings: customSettings,
      services: customServices,
      posts: customPosts,
      inquiries: customInquiries,
    };

    // 1. Save to LocalStorage immediately
    try {
      localStorage.setItem('squeegee_settings', JSON.stringify(customSettings));
      localStorage.setItem('squeegee_services', JSON.stringify(customServices));
      localStorage.setItem('squeegee_posts', JSON.stringify(customPosts));
      localStorage.setItem('squeegee_inquiries', JSON.stringify(customInquiries));
    } catch (err) {
      console.error('[Save] LocalStorage 저장 실패:', err);
    }

    // 2. Save to Firebase Firestore (Real-time Cloud Sync across all containers/devices)
    try {
      console.log('[Save] Firestore에 데이터 업로드 중...');
      await setDoc(doc(db, 'settings', 'site'), customSettings);

      // Save services and cleanup deleted ones
      for (const srv of customServices) {
        await setDoc(doc(db, 'services', srv.id), srv);
      }
      const srvSnap = await getDocs(collection(db, 'services'));
      for (const d of srvSnap.docs) {
        if (!customServices.some(s => s.id === d.id)) {
          await deleteDoc(doc(db, 'services', d.id));
        }
      }

      // Save posts and cleanup deleted ones
      for (const post of customPosts) {
        await setDoc(doc(db, 'posts', post.id), post);
      }
      const postsSnap = await getDocs(collection(db, 'posts'));
      for (const d of postsSnap.docs) {
        if (!customPosts.some(p => p.id === d.id)) {
          await deleteDoc(doc(db, 'posts', d.id));
        }
      }

      // Save inquiries and cleanup deleted ones
      for (const inq of customInquiries) {
        await setDoc(doc(db, 'inquiries', inq.id), inq);
      }
      const inqSnap = await getDocs(collection(db, 'inquiries'));
      for (const d of inqSnap.docs) {
        if (!customInquiries.some(i => i.id === d.id)) {
          await deleteDoc(doc(db, 'inquiries', d.id));
        }
      }
      console.log('[Save] Firebase Firestore 동기화 전송 완료!');
    } catch (fsErr) {
      console.error('[Save] Firebase Firestore 저장 오류:', fsErr);
    }

    // 3. Save to Local Express server (which patches src/data.ts and db.json permanently as fallback)
    try {
      const response = await fetch('/api/db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (response.ok) {
        console.log('[Save] 로컬 Express 서버 저장 및 src/data.ts 코드 영구 패치 완료!');
      }
    } catch (err) {
      console.warn('[Save] 로컬 Express 서버 저장 건너뜀 (정적 호스팅 환경일 수 있음)');
    }

    return true;
  };

  // --- UI States ---
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState<PostItem | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>('전체');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // --- Admin Passcode Security States ---
  const [showPasscodeModal, setShowPasscodeModal] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [passcodeError, setPasscodeError] = useState('');
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [activeHeroIndex, setActiveHeroIndex] = useState(0);

  const handleOpenAdmin = () => {
    if (isAuthorized) {
      setIsAdminOpen(true);
    } else {
      setShowPasscodeModal(true);
      setPasscode('');
      setPasscodeError('');
    }
  };



  const handleVerifyPasscode = (e: React.FormEvent) => {
    e.preventDefault();
    if (passcode.trim() === 'zero6173^^') {
      setIsAuthorized(true);
      try {
        sessionStorage.setItem('squeegee_admin_authorized', 'true');
      } catch (err) {
        console.error(err);
      }
      setShowPasscodeModal(false);
      setIsAdminOpen(true);
      setPasscode('');
      setPasscodeError('');
    } else {
      setPasscodeError('올바르지 않은 비밀번호입니다. 다시 시도해주세요.');
    }
  };
  
  // Contact Form State
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formService, setFormService] = useState('입주 / 이사 청소');
  const [formMessage, setFormMessage] = useState('');
  const [formSuccess, setFormSuccess] = useState(false);

  // Keep formService in sync with the current services list
  useEffect(() => {
    if (services && services.length > 0) {
      const exists = services.some(srv => srv.title === formService);
      if (!exists) {
        setFormService(services[0].title);
      }
    }
  }, [services, formService]);

  // --- LocalStorage Synchronization ---
  useEffect(() => {
    if (isDbLoading) return;
    try {
      localStorage.setItem('squeegee_settings', JSON.stringify(settings));
    } catch (e) {
      console.warn('LocalStorage settings save failed:', e);
    }
  }, [settings, isDbLoading]);

  useEffect(() => {
    if (isDbLoading) return;
    try {
      localStorage.setItem('squeegee_services', JSON.stringify(services));
    } catch (e) {
      console.warn('LocalStorage services save failed:', e);
    }
  }, [services, isDbLoading]);

  useEffect(() => {
    if (isDbLoading) return;
    try {
      localStorage.setItem('squeegee_posts', JSON.stringify(posts));
    } catch (e) {
      console.warn('LocalStorage posts save failed:', e);
    }
  }, [posts, isDbLoading]);

  useEffect(() => {
    if (isDbLoading) return;
    try {
      localStorage.setItem('squeegee_inquiries', JSON.stringify(inquiries));
    } catch (e) {
      console.warn('LocalStorage inquiries save failed:', e);
    }
  }, [inquiries, isDbLoading]);

  // --- Cross-Tab Real-time Synchronization ---
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      try {
        if (!e.newValue) return;

        if (e.key === 'squeegee_settings') {
          const parsed = JSON.parse(e.newValue);
          setSettings(prev => ({ ...INITIAL_SETTINGS, ...prev, ...parsed }));
        } else if (e.key === 'squeegee_services') {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setServices(parsed);
        } else if (e.key === 'squeegee_posts') {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setPosts(parsed);
        } else if (e.key === 'squeegee_inquiries') {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setInquiries(parsed);
        }
      } catch (err) {
        console.error('Failed to parse storage update in event listener:', err);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // --- Inquiry submission ---
  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formPhone.trim()) {
      alert('성함과 연락처는 필수 입력 사항입니다.');
      return;
    }

    const newInquiry: InquiryItem = {
      id: `inq-${Date.now()}`,
      name: formName,
      phone: formPhone,
      serviceType: formService,
      message: formMessage || '선택한 분야에 대한 유선 견적 상담을 요청합니다.',
      status: '대기중',
      createdAt: new Date().toISOString().split('T')[0]
    };

    const updatedInquiries = [newInquiry, ...inquiries];
    setInquiries(updatedInquiries);
    saveToServer(settings, services, posts, updatedInquiries);

    setFormName('');
    setFormPhone('');
    setFormMessage('');
    setFormSuccess(true);

    // Auto close success banner after 5 seconds
    setTimeout(() => {
      setFormSuccess(false);
    }, 5000);
  };

  // --- Post Detail Viewer handler ---
  const handleViewPost = (post: PostItem) => {
    // Increment post views
    const updatedPosts = posts.map(p => p.id === post.id ? { ...p, views: p.views + 1 } : p);
    setPosts(updatedPosts);
    setSelectedPost({ ...post, views: post.views + 1 });
    saveToServer(settings, services, updatedPosts, inquiries);
  };

  // --- Filter and Search posts ---
  const filteredPosts = posts.filter(post => {
    const matchesCategory = activeCategory === '전체' || post.category === activeCategory;
    const matchesSearch = post.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          post.content.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // --- Font configuration class resolver ---
  const getFontClass = () => {
    const fontFamily = settings?.fontFamily || 'sans';
    switch (fontFamily) {
      case 'serif': return 'font-serif';
      case 'mono': return 'font-mono';
      default: return 'font-sans';
    }
  };

  // Helper to highlight orange point color
  const primaryColorHex = settings?.primaryColor || '#f97316';

  const rawImages = settings.heroImages && settings.heroImages.length > 0
    ? settings.heroImages
    : [settings.heroImage || "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&q=80&w=1000"];
  const displayImages = rawImages.slice(0, 3);

  return (
    <div 
      className={`min-h-screen bg-white ${getFontClass()} antialiased selection:bg-orange-100 selection:text-orange-900`}
      style={{ '--primary-color': primaryColorHex } as React.CSSProperties}
    >
      {/* Dynamic Style overrides for real-time customizable theme settings */}
      <style>{`
        .custom-primary-bg { background-color: ${primaryColorHex}; }
        .custom-primary-text { color: ${primaryColorHex}; }
        .custom-primary-border { border-color: ${primaryColorHex}; }
        .custom-primary-ring:focus { --tw-ring-color: ${primaryColorHex}; }
        .custom-primary-hover:hover { background-color: ${primaryColorHex}dd; }
      `}</style>

      {/* --- HEADER NAVIGATION --- */}
      <header className="bg-white/90 backdrop-blur-md border-b border-gray-100 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          
          {/* Logo */}
          <a href="#" className="flex items-center gap-2.5 group">
            {settings.logoImage && settings.logoImage.trim() !== '' ? (
              <img 
                src={settings.logoImage || null} 
                alt={settings.brandName} 
                className="w-10 h-10 object-contain rounded-xl shadow-sm transition-transform group-hover:scale-105 bg-white"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div 
                className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-extrabold text-xl shadow-md transition-transform group-hover:scale-105"
                style={{ backgroundColor: primaryColorHex }}
              >
                S
              </div>
            )}
            <div>
              <span className="font-extrabold text-xl text-gray-900 tracking-tight block">
                {settings.brandName}
              </span>
              <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider block -mt-1">
                Total Clean Care
              </span>
            </div>
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-600">
            <a href="#about" className="hover:text-gray-900 transition-colors">회사 소개</a>
            <a href="#services" className="hover:text-gray-900 transition-colors">서비스 항목</a>
            <a href="#notices" className="hover:text-gray-900 transition-colors">공지 & {settings.tipCategoryName || '청소팁'}</a>
            <a href="#contact" className="hover:text-gray-900 transition-colors">실시간 견적문의</a>
          </nav>

          {/* Contact and Dashboard CTA */}
          <div className="hidden md:flex items-center gap-4">
            <a 
              href={`tel:${settings.phone}`}
              className="flex items-center gap-1.5 font-bold text-gray-900 text-sm hover:underline"
            >
              <Phone className="w-4 h-4 text-orange-500" style={{ color: primaryColorHex }} />
              <span>{settings.phone}</span>
            </a>
            
            <a
              href="#contact"
              className="px-4 py-2 text-xs font-bold text-white rounded-lg transition-all custom-primary-bg custom-primary-hover shadow-sm"
            >
              실시간 견적문의
            </a>
          </div>

          {/* Mobile Menu Trigger */}
          <button 
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-gray-600 hover:text-gray-900 focus:outline-none"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Dropdown Nav */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-gray-100 px-6 py-4 space-y-3 shadow-lg absolute w-full left-0">
            <a 
              href="#about" 
              onClick={() => setMobileMenuOpen(false)}
              className="block font-medium text-gray-700 py-1.5 hover:text-gray-900"
            >
              회사 소개
            </a>
            <a 
              href="#services" 
              onClick={() => setMobileMenuOpen(false)}
              className="block font-medium text-gray-700 py-1.5 hover:text-gray-900"
            >
              서비스 항목
            </a>
            <a 
              href="#notices" 
              onClick={() => setMobileMenuOpen(false)}
              className="block font-medium text-gray-700 py-1.5 hover:text-gray-900"
            >
              공지 & {settings.tipCategoryName || '청소팁'}
            </a>
            <a 
              href="#contact" 
              onClick={() => setMobileMenuOpen(false)}
              className="block font-medium text-gray-700 py-1.5 hover:text-gray-900"
            >
              실시간 견적문의
            </a>
            <div className="pt-3 border-t border-gray-100 flex flex-col gap-3">
              <a 
                href={`tel:${settings.phone}`}
                className="flex items-center gap-2 font-bold text-gray-900 text-sm py-1"
              >
                <Phone className="w-4 h-4" style={{ color: primaryColorHex }} />
                <span>대표전화: {settings.phone}</span>
              </a>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleOpenAdmin();
                }}
                className="w-full text-center py-2.5 rounded-lg text-xs font-bold text-white transition-all custom-primary-bg"
              >
                관리자 CMS 로그인
              </button>
            </div>
          </div>
        )}
      </header>

      {/* --- HERO SECTION --- */}
      <section className="relative bg-white pt-10 pb-20 md:py-28 overflow-hidden">
        {/* Decorative Grid and Background effects */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[radial-gradient(#000_1px,transparent_1px)] [background-size:16px_16px]" />
        
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div className="grid md:grid-cols-12 gap-12 items-center">
            
            {/* Hero Left Content */}
            <div className="md:col-span-7 space-y-6">
              
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-orange-50 text-orange-600 text-xs font-semibold" style={{ backgroundColor: `${primaryColorHex}12`, color: primaryColorHex }}>
                <Sparkles className="w-3.5 h-3.5 animate-spin duration-3000" />
                <span>{settings.heroBadge}</span>
              </div>

              <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-gray-900 tracking-tight leading-[1.15]">
                {settings.heroTitleLine1 || `공간의 ${settings.brandName}다운`}<br />
                <span className="relative">
                  {settings.heroTitleLine2 || '완벽한 솔루션으로 깨끗하게.'}
                  <span className="absolute left-0 bottom-1 w-full h-3 bg-orange-500/10 -z-10" style={{ backgroundColor: `${primaryColorHex}1e` }} />
                </span>
              </h1>

              <p className="text-gray-600 text-base md:text-lg max-w-xl leading-relaxed">
                {settings.tagline}
              </p>

              <div className="flex flex-col sm:flex-row gap-3 pt-4">
                <a 
                  href="#contact"
                  className="px-6 py-3.5 rounded-xl font-bold text-white text-sm text-center shadow-lg hover:shadow-xl hover:translate-y-[-1px] transition-all duration-200 custom-primary-bg custom-primary-hover flex items-center justify-center gap-1.5"
                >
                  <span>30초 빠른 무료 견적 받기</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a 
                  href="#services"
                  className="px-6 py-3.5 rounded-xl font-bold text-gray-700 bg-gray-50 hover:bg-gray-100 text-sm text-center border border-gray-200/80 transition-colors"
                >
                  제공 서비스 탐색
                </a>
              </div>
            </div>

            {/* Hero Right Visuals */}
            <div className="md:col-span-5 relative flex items-center justify-center">
              {/* Decorative Blur Backdrops */}
              <div className="absolute -top-10 -left-10 w-32 h-32 bg-orange-100 rounded-full blur-3xl opacity-50 -z-10 animate-pulse" style={{ backgroundColor: `${primaryColorHex}22` }} />
              <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-orange-100 rounded-full blur-3xl opacity-50 -z-10" style={{ backgroundColor: `${primaryColorHex}15` }} />

              <div className="relative w-full aspect-[4/5] max-w-[340px] md:max-w-[360px]">
                {displayImages.map((imgUrl, idx) => {
                  const isActive = idx === activeHeroIndex;
                  
                  let styleClass = '';
                  
                  if (displayImages.length === 1) {
                    styleClass = "w-full h-full z-20 rotate-1 shadow-2xl";
                  } else if (displayImages.length === 2) {
                    if (isActive) {
                      styleClass = "w-full h-full z-20 rotate-1 shadow-2xl relative";
                    } else {
                      styleClass = "absolute top-6 -right-6 w-[95%] h-[95%] z-10 rotate-6 shadow-lg hover:rotate-3 cursor-pointer opacity-85 hover:opacity-100";
                    }
                  } else {
                    // 3 images fanned stack
                    if (isActive) {
                      styleClass = "w-[92%] h-[92%] z-20 rotate-1 shadow-2xl relative translate-x-1 translate-y-1";
                    } else {
                      const isLeft = (idx + 1) % displayImages.length === activeHeroIndex;
                      if (isLeft) {
                        styleClass = "absolute top-2 -left-6 w-[88%] h-[88%] z-10 -rotate-6 shadow-lg hover:-rotate-3 cursor-pointer opacity-80 hover:opacity-100";
                      } else {
                        styleClass = "absolute top-8 -right-6 w-[88%] h-[88%] z-0 rotate-8 shadow-md hover:rotate-4 cursor-pointer opacity-80 hover:opacity-100";
                      }
                    }
                  }

                  return (
                    <div 
                      key={imgUrl + '-' + idx}
                      onClick={() => setActiveHeroIndex(idx)}
                      className={`rounded-3xl overflow-hidden border-4 border-white bg-gray-50 transition-all duration-300 origin-center select-none ${styleClass}`}
                    >
                      <img 
                        src={imgUrl || null}
                        alt={`스퀴지 시공사례 ${idx + 1}`}
                        className="w-full h-full object-cover pointer-events-none"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  );
                })}

                {/* Float Card (with custom texts from admin panel settings) */}
                {(settings.heroCardTitle || settings.heroCardDesc) && (
                  <div className="absolute -bottom-4 left-4 right-4 bg-white/95 backdrop-blur-md p-3.5 rounded-2xl shadow-xl flex items-center gap-3 border border-white/50 z-30 transition-transform duration-200 hover:scale-[1.02]">
                    <div className="w-10 h-10 rounded-lg bg-orange-50 flex items-center justify-center shrink-0" style={{ backgroundColor: `${primaryColorHex}12` }}>
                      <ShieldCheck className="w-5 h-5 text-orange-600" style={{ color: primaryColorHex }} />
                    </div>
                    <div className="min-w-0 flex-1">
                      {settings.heroCardTitle && (
                        <div className="font-extrabold text-xs text-gray-900 truncate">{settings.heroCardTitle}</div>
                      )}
                      {settings.heroCardDesc && (
                        <div className="text-[10px] text-gray-400 mt-0.5 truncate">{settings.heroCardDesc}</div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* --- BRAND VALUE SECTION (ABOUT US) --- */}
      <section id="about" className="py-20 bg-gray-50/50 border-t border-b border-gray-100/60">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-3xl mx-auto text-center space-y-4 mb-16">
            <span className="text-xs font-bold uppercase tracking-wider custom-primary-text">Who We Are</span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 tracking-tight leading-tight">
              {settings.aboutTitle}
            </h2>
            <div className="w-12 h-1 mx-auto rounded-full custom-primary-bg" />
            <p className="text-gray-600 text-sm md:text-base leading-relaxed whitespace-pre-line max-w-2xl mx-auto pt-2">
              {settings.aboutText}
            </p>
          </div>

          {/* Three core promises */}
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-orange-50 flex items-center justify-center mb-6" style={{ backgroundColor: `${primaryColorHex}12` }}>
                <Clock className="w-6 h-6" style={{ color: primaryColorHex }} />
              </div>
              <h3 className="font-bold text-lg text-gray-900 mb-2">{settings.promise1Title || '철저한 시간 엄수 및 예약 보장'}</h3>
              <p className="text-gray-500 text-xs leading-relaxed whitespace-pre-line">
                {settings.promise1Desc || '고객님의 소중한 약속 시간을 단 1분도 어기지 않습니다. 철저한 사전 스케줄 예약과 본사 모니터링 시스템을 통해 안심하고 스케줄을 계획하실 수 있습니다.'}
              </p>
            </div>

            <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-orange-50 flex items-center justify-center mb-6" style={{ backgroundColor: `${primaryColorHex}12` }}>
                <Users className="w-6 h-6" style={{ color: primaryColorHex }} />
              </div>
              <h3 className="font-bold text-lg text-gray-900 mb-2">{settings.promise2Title || '100% 자체 아카데미 전문팀'}</h3>
              <p className="text-gray-500 text-xs leading-relaxed whitespace-pre-line">
                {settings.promise2Desc || '하청 없는 투명성. 스퀴지는 인력 파출소를 통하지 않습니다. 전원 정직원 및 스퀴지 위생 아카데미를 성실히 이수한 전문 자격 기술팀이 출동하여 디테일이 다릅니다.'}
              </p>
            </div>

            <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-orange-50 flex items-center justify-center mb-6" style={{ backgroundColor: `${primaryColorHex}12` }}>
                <Sparkles className="w-6 h-6" style={{ color: primaryColorHex }} />
              </div>
              <h3 className="font-bold text-lg text-gray-900 mb-2">{settings.promise3Title || '친환경 안전 세제 & 초고온 정밀 살균'}</h3>
              <p className="text-gray-500 text-xs leading-relaxed whitespace-pre-line">
                {settings.promise3Desc || '어린아이나 반려동물이 있는 공간도 완벽하게 안전합니다. 화학 잔여물 걱정이 없는 미국 친환경 그린씰 인증 세제와 독일 고압 스팀 소독을 통해 청정 구역을 만듭니다.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* --- SERVICES LIST SECTION --- */}
      <section id="services" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider custom-primary-text">Our Cleaning Solutions</span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 tracking-tight whitespace-pre-line">
              {settings.servicesTitle || `(주)${settings.brandName || '스퀴지'} 프리미엄 청소 관리 안내`}
            </h2>
            <p className="text-gray-500 text-xs max-w-lg mx-auto whitespace-pre-line">
              {settings.servicesDesc || '공간에 가치를 부여하고 최상의 깨끗함을 유지하기 위해 맞춤 솔루션을 제안해 드립니다.'}
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {services.map((service) => (
              <div 
                key={service.id} 
                className="group bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-xl hover:translate-y-[-4px] transition-all duration-300 flex flex-col"
              >
                {/* Photo Header */}
                <div className="h-44 overflow-hidden relative bg-gray-100">
                  <img 
                    src={service.image || null} 
                    alt={service.title} 
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-black/10 to-transparent" />
                  
                  {/* Floating Price Badge */}
                  <span 
                    className="absolute bottom-3 right-3 text-[11px] font-bold text-white px-2.5 py-1 rounded-md backdrop-blur-sm shadow-sm"
                    style={{ backgroundColor: `${primaryColorHex}ee` }}
                  >
                    {service.price}
                  </span>
                </div>

                {/* Body Details */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <h3 className="font-extrabold text-gray-900 text-base flex items-center gap-2">
                      <span className="w-1.5 h-4 rounded-full custom-primary-bg inline-block" />
                      {service.title}
                    </h3>
                    <p className="text-gray-500 text-xs leading-relaxed line-clamp-4 pt-1">
                      {service.desc}
                    </p>
                  </div>

                  <div className="pt-4 mt-4 border-t border-gray-50 flex items-center justify-between">
                    <span className="text-[10px] font-bold text-gray-400">{settings.serviceSubtext || '무상 친환경 세제 적용'}</span>
                    <a 
                      href="#contact" 
                      onClick={() => setFormService(service.title)}
                      className="inline-flex items-center gap-1 text-xs font-bold custom-primary-text hover:underline"
                    >
                      <span>상담신청</span>
                      <ChevronRight className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* --- NOTICE & INFORMATION BOARD SECTION --- */}
      <section id="notices" className="py-20 bg-gray-50/40 border-t border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider custom-primary-text">
                {settings.noticeBadge || 'News & Cleaning Guide'}
              </span>
              <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight whitespace-pre-line">
                {settings.noticeTitle || `${settings.brandName || '스퀴지'} 알림 및 살균 백과사전`}
              </h2>
              <p className="text-gray-500 text-xs whitespace-pre-line">
                {settings.noticeDesc || '공식 주요 소식과 함께, 일상에서 유용하게 쓰이는 전문 팁과 시공 실황을 만나보세요.'}
              </p>
            </div>

            {/* Category Tabs */}
            <div className="flex flex-wrap gap-1.5 bg-white p-1.5 rounded-xl border border-gray-200/60 max-w-md">
              {['전체', '공지사항', settings.tipCategoryName || '청소 팁', '시공사례'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    activeCategory === cat 
                      ? 'text-white shadow-sm custom-primary-bg' 
                      : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Search bar inside notice */}
          <div className="mb-6 relative max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input 
              type="text" 
              placeholder="궁금한 살균 정보 또는 공지 검색..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl text-xs bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 hover:text-gray-900"
              >
                지우기
              </button>
            )}
          </div>

          {/* Dynamic Posts Grid */}
          {filteredPosts.length > 0 ? (
            <div className="grid md:grid-cols-3 gap-6">
              {filteredPosts.map((post) => (
                <article 
                  key={post.id}
                  onClick={() => handleViewPost(post)}
                  className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md hover:border-gray-200 transition-all cursor-pointer flex flex-col justify-between overflow-hidden group"
                >
                  <div>
                    {post.image ? (
                      <div className="w-full h-44 overflow-hidden bg-gray-50 border-b border-gray-100">
                        <img 
                          src={post.image || null} 
                          alt={post.title} 
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    ) : null}
                    
                    <div className="p-6 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className={`px-2.5 py-0.5 rounded text-[10px] font-extrabold ${
                          post.category === '공지사항' 
                            ? 'bg-blue-50 text-blue-600' 
                            : post.category === (settings.tipCategoryName || '청소 팁')
                            ? 'bg-emerald-50 text-emerald-600'
                            : 'bg-amber-50 text-amber-600'
                        }`}>
                          {post.category}
                        </span>
                        <span className="text-[10px] text-gray-400 font-medium flex items-center gap-1">
                          <Eye className="w-3 h-3" /> {post.views}
                        </span>
                      </div>

                      <h3 className="font-extrabold text-gray-900 text-sm leading-snug line-clamp-2 hover:underline group-hover:text-orange-600 transition-colors" style={{ color: searchQuery ? primaryColorHex : undefined }}>
                        {post.title}
                      </h3>

                      <p className="text-gray-500 text-[11px] leading-relaxed line-clamp-3">
                        {post.content.replace(/\*\*/g, '').replace(/###/g, '')}
                      </p>
                    </div>
                  </div>

                  <div className="p-6 pt-0 mt-2 flex justify-between items-center text-[10px] text-gray-400">
                    <span>{post.createdAt}</span>
                    <span className="font-semibold text-gray-600 flex items-center gap-1">
                      <span>자세히 읽기</span>
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-2xl p-12 border border-gray-100 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mx-auto text-gray-400">
                <FileText className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-gray-900 text-sm">해당 카테고리나 검색어에 맞는 글이 없습니다.</h4>
              <p className="text-xs text-gray-400">관리자 대시보드에서 새로운 공지 및 팁을 발행해 보세요!</p>
            </div>
          )}
        </div>
      </section>

      {/* --- INQUIRY / CONSULTATION CONTACT FORM SECTION --- */}
      <section id="contact" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="bg-gradient-to-br from-gray-50 to-white border border-gray-100 rounded-3xl p-8 md:p-14 shadow-sm relative overflow-hidden">
            {/* Background design accents */}
            <div className="absolute top-0 right-0 w-80 h-80 bg-orange-100 rounded-full blur-3xl opacity-40 pointer-events-none" style={{ backgroundColor: `${primaryColorHex}12` }} />
            
            <div className="grid md:grid-cols-12 gap-12 items-center relative z-10">
              {/* Form left content */}
              <div className="md:col-span-5 space-y-6">
                <div className="space-y-2">
                  <span className="text-xs font-bold uppercase tracking-wider custom-primary-text">Free Consultation</span>
                  <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight leading-tight whitespace-pre-line">
                    {settings.ctaTitle ? settings.ctaTitle : `${settings.brandName || '스퀴지'}와 상담하여\n쾌적한 가치를 얻어보세요`}
                  </h2>
                  <p className="text-gray-500 text-xs leading-relaxed max-w-sm pt-1 whitespace-pre-line">
                    {settings.ctaDesc || '정확한 세부 견적과 전문 클리닝 마스터 출동 일정을 무상 조율해 드립니다. 본사 상담팀이 평일 기준 1시간 이내에 해피콜 연락을 드립니다.'}
                  </p>
                </div>

                <div className="space-y-4 pt-4 border-t border-gray-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-orange-50 flex items-center justify-center text-orange-600" style={{ backgroundColor: `${primaryColorHex}12`, color: primaryColorHex }}>
                      <Phone className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-[10px] text-gray-400 font-bold uppercase">상담 콜센터 직통</div>
                      <div className="font-extrabold text-gray-900 text-sm">{settings.phone}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-orange-50 flex items-center justify-center text-orange-600" style={{ backgroundColor: `${primaryColorHex}12`, color: primaryColorHex }}>
                      <Mail className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-[10px] text-gray-400 font-bold uppercase">대표 이메일 접수</div>
                      <div className="font-semibold text-gray-700 text-sm">{settings.email}</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Real Form right content */}
              <div className="md:col-span-7 bg-white border border-gray-100 p-6 md:p-8 rounded-2xl shadow-xl">
                <h3 className="font-extrabold text-gray-900 text-lg mb-6 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full custom-primary-bg inline-block" />
                  실시간 맞춤 견적 신청서
                </h3>

                {formSuccess && (
                  <div className="mb-6 p-4 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-100 text-xs flex items-center gap-2.5 animate-in fade-in duration-300">
                    <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                    <div>
                      <p className="font-bold text-emerald-900 whitespace-pre-line">{settings.submitSuccessTitle || '견적 신청서가 성공적으로 접수되었습니다!'}</p>
                      <p className="mt-0.5 text-emerald-700 whitespace-pre-line">{settings.submitSuccessDesc || "관리자 대시보드 > '실시간 견적 문의' 탭에서 즉시 확인하실 수 있습니다."}</p>
                    </div>
                  </div>
                )}

                <form onSubmit={handleInquirySubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">의뢰 고객명 *</label>
                      <input 
                        type="text" 
                        required
                        placeholder="성함 또는 기업명"
                        value={formName}
                        onChange={(e) => setFormName(e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-xs bg-gray-50/50 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">상담 연락처 *</label>
                      <input 
                        type="tel" 
                        required
                        placeholder="010-0000-0000"
                        value={formPhone}
                        onChange={(e) => setFormPhone(e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-xs bg-gray-50/50 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">관심 청소 분야 선택</label>
                    <select 
                      value={formService}
                      onChange={(e) => setFormService(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-xs bg-gray-50/50 focus:outline-none cursor-pointer"
                    >
                      {services.map(srv => (
                        <option key={srv.id} value={srv.title}>{srv.title}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">상세 의뢰 내용 (선택사항)</label>
                    <textarea 
                      rows={3}
                      placeholder={settings.inquiryPlaceholder || "평수, 현장 상태, 희망하시는 특이 희망 일자 등을 서술해 주세요."}
                      value={formMessage}
                      onChange={(e) => setFormMessage(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-xs bg-gray-50/50 focus:outline-none resize-none leading-normal"
                    />
                  </div>

                  <div className="pt-2">
                    <button 
                      type="submit"
                      className="w-full py-3.5 rounded-xl font-bold text-white text-xs text-center custom-primary-bg custom-primary-hover flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>무료 비대면 견적 접수하기</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* --- NOTICES OVERLAY VIEWER (MODAL) --- */}
      {selectedPost && (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-2xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200 flex flex-col max-h-[85vh]">
            {/* Header */}
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <span className={`px-2.5 py-0.5 rounded text-[10px] font-extrabold ${
                selectedPost.category === '공지사항' 
                  ? 'bg-blue-50 text-blue-600' 
                  : selectedPost.category === (settings.tipCategoryName || '청소 팁')
                  ? 'bg-emerald-50 text-emerald-600'
                  : 'bg-amber-50 text-amber-600'
              }`}>
                {selectedPost.category}
              </span>
              <button 
                onClick={() => setSelectedPost(null)}
                className="p-1 rounded-lg text-gray-400 hover:text-gray-900 hover:bg-gray-100 transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="p-6 md:p-8 overflow-y-auto space-y-6 flex-1">
              <div className="space-y-2">
                <h3 className="font-extrabold text-gray-900 text-xl leading-snug md:text-2xl">
                  {selectedPost.title}
                </h3>
                <div className="flex items-center gap-4 text-xs text-gray-400">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" /> {selectedPost.createdAt}
                  </span>
                  <span>작성자: {selectedPost.author}</span>
                  <span className="flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5" /> {selectedPost.views}회 조회
                  </span>
                </div>
              </div>

              {selectedPost.images && selectedPost.images.length > 0 ? (
                <div className="space-y-4">
                  {selectedPost.images.map((imgUrl, idx) => (
                    <div key={idx} className="w-full overflow-hidden rounded-xl border border-gray-100 bg-gray-50 flex items-center justify-center shadow-sm">
                      <img 
                        src={imgUrl || null} 
                        alt={`${selectedPost.title} - 이미지 ${idx + 1}`} 
                        className="w-full h-auto max-h-[450px] object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  ))}
                </div>
              ) : selectedPost.image ? (
                <div className="w-full max-h-80 overflow-hidden rounded-xl border border-gray-100 bg-gray-50 flex items-center justify-center">
                  <img 
                    src={selectedPost.image || null} 
                    alt={selectedPost.title} 
                    className="w-full h-full object-cover max-h-80"
                    referrerPolicy="no-referrer"
                  />
                </div>
              ) : null}

              <div className="prose prose-sm max-w-none text-gray-700 leading-relaxed whitespace-pre-wrap text-sm border-t border-gray-100 pt-6">
                {selectedPost.content}
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-gray-100 flex justify-end bg-gray-50">
              <button
                onClick={() => setSelectedPost(null)}
                className="px-4 py-2 bg-gray-900 text-white rounded-lg text-xs font-bold hover:bg-gray-800 transition-all"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- FOOTER SECTION --- */}
      <footer className="bg-gray-50 border-t border-gray-100 pt-16 pb-8 text-xs text-gray-500">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          
          {/* Footer Top Grid */}
          <div className="grid md:grid-cols-12 gap-8">
            <div className="md:col-span-4 space-y-4">
              <div className="flex items-center gap-2">
                {settings.logoImage && settings.logoImage.trim() !== '' ? (
                  <img 
                    src={settings.logoImage || null} 
                    alt={settings.brandName} 
                    className="w-8 h-8 object-contain rounded-lg bg-white"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-black text-lg custom-primary-bg">
                    S
                  </div>
                )}
                <span className="font-extrabold text-base text-gray-900 tracking-tight">
                  {settings.brandName}
                </span>
              </div>
              <p className="text-gray-400 max-w-sm leading-relaxed text-[11px] whitespace-pre-line">
                {settings.brandName}은 {settings.brandQuote || '위생을 넘어 공간 고유의 숨겨진 빛을 찾아드립니다. 철저한 마스터 정신으로 고객의 신뢰에 보답하겠습니다.'}
              </p>
              
              {/* SNS Links */}
              <div className="flex items-center gap-3.5 pt-2">
                <a 
                  href={settings.socialInstagram} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="w-7 h-7 rounded-full bg-gray-200/60 hover:bg-orange-100 hover:text-orange-600 transition-colors flex items-center justify-center text-gray-500"
                  title="인스타그램 바로가기"
                >
                  <Instagram className="w-4 h-4" />
                </a>
                <a 
                  href={settings.socialBlog} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="w-7 h-7 rounded-full bg-gray-200/60 hover:bg-orange-100 hover:text-orange-600 transition-colors flex items-center justify-center text-gray-500"
                  title="네이버 블로그 바로가기"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* Footer Navigation */}
            <div className="md:col-span-3 space-y-3">
              <h4 className="font-bold text-gray-900">클리닝 솔루션</h4>
              <ul className="space-y-2">
                {services.map(srv => (
                  <li key={srv.id}>
                    <a href="#services" className="hover:text-gray-900 hover:underline">{srv.title}</a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Contact links quick block */}
            <div className="md:col-span-5 space-y-3">
              <h4 className="font-bold text-gray-900">{settings.contactTitle || "안심 상담 지원"}</h4>
              <p className="leading-relaxed">
                대표번호: <span className="text-gray-800 font-bold">{settings.phone}</span> ({settings.workHours || "평일 09:00 - 18:00 / 토요일 오전 단축"})<br />
                직통 메일: <span className="text-gray-700">{settings.email}</span><br />
                주소: {settings.address}
              </p>
            </div>
          </div>

          {/* Footer Legal Details */}
          <div className="pt-8 border-t border-gray-200/60 text-[11px] text-gray-400 space-y-2 leading-relaxed">
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-gray-400">
              <span>상호명: {settings.brandName}</span>
              <span>담당자: {settings.ceoName}</span>
              <span>사업자등록번호: {settings.businessRegNo}</span>
              <span>통신판매업신고: {settings.mailOrderRegNo || "제 2026-서울강남-0992호"}</span>
            </div>
            <p>{settings.copyright || `© 2026 ${settings.brandName}. All rights reserved. Designed for Premium Total Clean Care.`}</p>
          </div>

        </div>
      </footer>

      {/* --- FLOATING ADMIN TRIGGER (BOTTOM RIGHT) --- */}
      <div className="fixed bottom-2 right-2 z-40">
        <button
          onClick={handleOpenAdmin}
          className="w-6 h-6 rounded bg-transparent text-gray-300 hover:text-gray-500 hover:bg-gray-100/50 flex items-center justify-center opacity-20 hover:opacity-100 transition-all duration-200"
          id="admin-floating-trigger"
        >
          <Settings className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* --- ADMIN PASSCODE VERIFICATION MODAL --- */}
      {showPasscodeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm" 
            onClick={() => setShowPasscodeModal(false)}
          />
          <div className="relative bg-white rounded-2xl shadow-2xl border border-gray-100 max-w-sm w-full overflow-hidden transform transition-all duration-300 scale-100 p-6 md:p-8 space-y-6">
            <button 
              onClick={() => setShowPasscodeModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-gray-900 hover:bg-gray-50 transition-all"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-2">
              <div 
                className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center text-white shadow-md"
                style={{ backgroundColor: primaryColorHex }}
              >
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-extrabold text-gray-900 mt-4">관리자 본인 인증</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                이 페이지는 관리자 전용 편집 공간입니다.<br />계속하려면 보안 액세스 코드를 입력하십시오.
              </p>
            </div>

            <form onSubmit={handleVerifyPasscode} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">보안 액세스 코드</label>
                <input 
                  type="password" 
                  value={passcode}
                  onChange={(e) => {
                    setPasscode(e.target.value);
                    setPasscodeError('');
                  }}
                  placeholder="••••••••"
                  autoFocus
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-center text-sm font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
                  style={{ '--tw-ring-color': primaryColorHex } as React.CSSProperties}
                />
                {passcodeError && (
                  <p className="text-red-500 text-xs font-semibold mt-1.5 text-center">{passcodeError}</p>
                )}
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPasscodeModal(false)}
                  className="flex-1 py-3 bg-gray-50 text-gray-500 rounded-xl text-xs font-bold hover:bg-gray-100 transition-all"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 text-white rounded-xl text-xs font-bold transition-all custom-primary-bg custom-primary-hover shadow-md hover:shadow-lg"
                >
                  인증 완료
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- DASHBOARD PORTAL COMPONENT --- */}
      {isAdminOpen && isAuthorized && (
        <AdminDashboard 
          settings={settings}
          setSettings={setSettings}
          services={services}
          setServices={setServices}
          posts={posts}
          setPosts={setPosts}
          inquiries={inquiries}
          setInquiries={setInquiries}
          onSaveToServer={saveToServer}
          onClose={() => {
            setIsAdminOpen(false);
            setIsAuthorized(false);
          }}
        />
      )}
    </div>
  );
}
