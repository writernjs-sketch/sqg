import React, { useState } from 'react';
import { 
  Settings, Palette, FileText, MessageSquare, Globe, Plus, Trash2, Check, 
  ExternalLink, ArrowRight, Eye, Phone, Mail, MapPin, Search, Lock, ShieldAlert, Sparkles, Home, Building2, Trash,
  UploadCloud, Image as ImageIcon, X
} from 'lucide-react';
import { WebsiteSettings, ServiceItem, PostItem, InquiryItem } from '../types';

interface AdminDashboardProps {
  settings: WebsiteSettings;
  setSettings: React.Dispatch<React.SetStateAction<WebsiteSettings>>;
  services: ServiceItem[];
  setServices: React.Dispatch<React.SetStateAction<ServiceItem[]>>;
  posts: PostItem[];
  setPosts: React.Dispatch<React.SetStateAction<PostItem[]>>;
  inquiries: InquiryItem[];
  setInquiries: React.Dispatch<React.SetStateAction<InquiryItem[]>>;
  onSaveToServer: (
    settings?: WebsiteSettings,
    services?: ServiceItem[],
    posts?: PostItem[],
    inquiries?: InquiryItem[]
  ) => Promise<boolean>;
  onClose: () => void;
}

// --- Image Compression and Optimization Utility ---
const compressImage = (file: File, maxWidth = 1000, maxHeight = 1000, quality = 0.75): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = document.createElement('img');
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/jpeg', quality);
          resolve(compressed);
        } else {
          resolve(event.target?.result as string);
        }
      };
      img.onerror = () => reject(new Error('이미지 로딩에 실패했습니다.'));
    };
    reader.onerror = (error) => reject(error);
  });
};

// --- Drag and Drop Image Uploader Component ---
interface ImageUploadProps {
  currentImage: string;
  onImageUploaded: (base64: string) => void;
  onImageRemoved?: () => void;
  label?: string;
  primaryColor: string;
}

function ImageUpload({ currentImage, onImageUploaded, onImageRemoved, label, primaryColor }: ImageUploadProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);

  const handleProcessFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('이미지 파일만 업로드할 수 있습니다.');
      return;
    }
    setIsCompressing(true);
    try {
      const compressed = await compressImage(file);
      onImageUploaded(compressed);
    } catch (err) {
      console.error(err);
      alert('이미지 최적화 처리 중 오류가 발생했습니다.');
    } finally {
      setIsCompressing(false);
    }
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const onDragLeave = () => {
    setIsDragOver(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleProcessFile(e.dataTransfer.files[0]);
    }
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleProcessFile(e.target.files[0]);
    }
  };

  return (
    <div className="space-y-1.5">
      {label && <label className="block text-xs font-semibold text-gray-700">{label}</label>}
      <div 
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={`relative border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-center transition-all ${
          isDragOver 
            ? 'border-orange-500 bg-orange-50/50' 
            : 'border-gray-200 hover:border-gray-300 bg-gray-50/30'
        }`}
        style={isDragOver ? { borderColor: primaryColor, backgroundColor: `${primaryColor}08` } : {}}
      >
        <div className="flex items-center gap-4 w-full">
          {currentImage ? (
            <div className="w-14 h-14 rounded-lg overflow-hidden border border-gray-150 shadow-sm shrink-0 bg-white relative group">
              <img src={currentImage || null} alt="Preview" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-[10px] text-white font-bold transition-opacity">
                교체
              </div>
            </div>
          ) : (
            <div className="w-14 h-14 rounded-lg border-2 border-dashed border-gray-200 flex items-center justify-center shrink-0 bg-white text-gray-400">
              <ImageIcon className="w-5 h-5" />
            </div>
          )}
          
          <div className="flex-1 text-left">
            <p className="text-xs font-semibold text-gray-800">
              {isCompressing ? '이미지 최적화 용량 압축 중...' : '마우스로 파일을 끌어다 놓거나 선택하세요'}
            </p>
            <p className="text-[10px] text-gray-400 mt-0.5">JPG, PNG 가로세로 최대 1000px 자동 리사이징</p>
            
            <div className="flex items-center gap-1.5 mt-2">
              <label className="inline-flex px-2.5 py-1 text-[10px] font-bold text-gray-700 bg-white border border-gray-200 rounded shadow-sm hover:bg-gray-50 cursor-pointer transition-all">
                파일 선택
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={onFileChange} 
                  className="hidden" 
                />
              </label>
              {currentImage && onImageRemoved && (
                <button
                  type="button"
                  onClick={onImageRemoved}
                  className="inline-flex px-2.5 py-1 text-[10px] font-bold text-red-600 bg-red-50 hover:bg-red-100 rounded border border-transparent transition-all"
                >
                  지우기
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboard({
  settings,
  setSettings,
  services,
  setServices,
  posts,
  setPosts,
  inquiries,
  setInquiries,
  onSaveToServer,
  onClose
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'general' | 'design' | 'posts' | 'inquiries' | 'seo'>('general');
  const [isSaving, setIsSaving] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(true); // For testing simplicity, auto-login but can mock auth
  const [adminPassword, setAdminPassword] = useState<string>('');
  const [authError, setAuthError] = useState<string>('');

  // Post Creator State
  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostCategory, setNewPostCategory] = useState<'공지사항' | '청소 팁' | '시공사례'>('공지사항');
  const [newPostContent, setNewPostContent] = useState('');
  const [newPostAuthor, setNewPostAuthor] = useState('관리자');
  const [newPostImage, setNewPostImage] = useState('');
  const [newPostImages, setNewPostImages] = useState<string[]>([]);

  // Service Editor State
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [serviceEditTitle, setServiceEditTitle] = useState('');
  const [serviceEditDesc, setServiceEditDesc] = useState('');
  const [serviceEditPrice, setServiceEditPrice] = useState('');
  const [serviceEditImage, setServiceEditImage] = useState('');

  // Inquiry Subtab State
  const [inquirySubTab, setInquirySubTab] = useState<'new' | 'confirmed'>('new');

  // Primary Color Presets
  const COLOR_PRESETS = [
    { name: '스퀴지 오렌지 (대표)', hex: '#f97316' },
    { name: '클래식 앰버', hex: '#d97706' },
    { name: '로열 블루', hex: '#2563eb' },
    { name: '에메랄드 그린', hex: '#059669' },
    { name: '시그니처 차콜', hex: '#4b5563' },
    { name: '인디고 퍼플', hex: '#4f46e5' },
    { name: '크림슨 레드', hex: '#dc2626' }
  ];

  const FONTS = [
    { id: 'sans', name: 'Pretendard (기본 고딕)' },
    { id: 'serif', name: 'Noto Serif KR (우아한 명조)' },
    { id: 'mono', name: 'JetBrains Mono (현대적 모노)' }
  ];

  // Handle Settings Changes
  const handleSettingsChange = (key: keyof WebsiteSettings, value: any) => {
    setSettings(prev => ({
      ...prev,
      [key]: value
    }));
  };

  // Add Post
  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPostTitle.trim() || !newPostContent.trim()) {
      alert('제목과 내용을 모두 입력해주세요.');
      return;
    }

    const finalImages = newPostImages.filter(url => !!url);
    const newPost: PostItem = {
      id: `post-${Date.now()}`,
      title: newPostTitle,
      category: newPostCategory,
      content: newPostContent,
      createdAt: new Date().toISOString().split('T')[0],
      views: 0,
      author: newPostAuthor || '관리자',
      image: newPostImage || finalImages[0] || undefined,
      images: finalImages.length > 0 ? finalImages : undefined
    };

    setPosts(prev => [newPost, ...prev]);
    setNewPostTitle('');
    setNewPostContent('');
    setNewPostImage('');
    setNewPostImages([]);
    alert('새로운 글이 성공적으로 등록되었습니다.');
  };

  // Delete Post
  const handleDeletePost = (id: string) => {
    if (confirm('정말로 이 글을 삭제하시겠습니까?')) {
      setPosts(prev => prev.filter(post => post.id !== id));
    }
  };

  // Update Inquiry Status
  const handleInquiryStatusChange = (id: string, status: '대기중' | '상담완료' | '보류') => {
    setInquiries(prev => prev.map(inq => inq.id === id ? { ...inq, status } : inq));
  };

  // Delete Inquiry
  const handleDeleteInquiry = (id: string) => {
    if (confirm('이 문의 내역을 목록에서 삭제하시겠습니까?')) {
      setInquiries(prev => prev.filter(inq => inq.id !== id));
    }
  };

  // Edit Service Save
  const handleSaveServiceEdit = (id: string) => {
    setServices(prev => prev.map(srv => {
      if (srv.id === id) {
        return {
          ...srv,
          title: serviceEditTitle,
          desc: serviceEditDesc,
          price: serviceEditPrice,
          image: serviceEditImage
        };
      }
      return srv;
    }));
    setEditingServiceId(null);
  };

  const startEditingService = (srv: ServiceItem) => {
    setEditingServiceId(srv.id);
    setServiceEditTitle(srv.title);
    setServiceEditDesc(srv.desc);
    setServiceEditPrice(srv.price);
    setServiceEditImage(srv.image);
  };

  return (
    <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm z-50 flex justify-end">
      {/* Sidebar Panel container */}
      <div className="w-full max-w-4xl bg-white h-full shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-300">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500 flex items-center justify-center text-white font-bold text-lg">
              S
            </div>
            <div>
              <h1 className="font-bold text-gray-900 flex items-center gap-1.5">
                스퀴지 CMS 관리자 모드
                <span className="text-xs bg-orange-100 text-orange-600 px-2 py-0.5 rounded-full font-medium">Live</span>
              </h1>
              <p className="text-xs text-gray-500">실시간 웹사이트 편집 및 통합 대시보드</p>
            </div>
          </div>
          
          <button 
            onClick={onClose}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <Eye className="w-4 h-4 text-gray-400" />
            <span>프리뷰 사이트 복귀</span>
          </button>
        </div>

        {/* Dashboard Main layout */}
        <div className="flex-1 flex overflow-hidden">
          {/* Navigation Sidebar */}
          <div className="w-60 border-r border-gray-100 bg-gray-50/50 p-4 flex flex-col gap-1.5">
            <button
              onClick={() => setActiveTab('general')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === 'general' 
                  ? 'bg-orange-50 text-orange-600' 
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <Settings className="w-4 h-4" />
              <span>기본 정보 & 본문 편집</span>
            </button>

            <button
              onClick={() => setActiveTab('design')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === 'design' 
                  ? 'bg-orange-50 text-orange-600' 
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <Palette className="w-4 h-4" />
              <span>디자인 & 테마 커스텀</span>
            </button>

            <button
              onClick={() => setActiveTab('posts')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === 'posts' 
                  ? 'bg-orange-50 text-orange-600' 
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>새 게시글 작성 & 관리</span>
            </button>

            <button
              onClick={() => setActiveTab('inquiries')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === 'inquiries' 
                  ? 'bg-orange-50 text-orange-600' 
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <div className="relative">
                <MessageSquare className="w-4 h-4" />
                {inquiries.filter(i => i.status === '대기중').length > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 w-2 h-2 rounded-full bg-red-500" />
                )}
              </div>
              <span className="flex-1 text-left">실시간 견적 문의</span>
              <span className="text-xs font-semibold bg-gray-200 text-gray-700 px-1.5 py-0.5 rounded">
                {inquiries.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('seo')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === 'seo' 
                  ? 'bg-orange-50 text-orange-600' 
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <Globe className="w-4 h-4" />
              <span>SEO 도구 & 소셜 연동</span>
            </button>

            <div className="mt-auto pt-6 border-t border-gray-100">
              <div className="bg-gray-100 rounded-lg p-3 text-xs text-gray-500">
                <div className="font-semibold text-gray-700 mb-1">대시보드 알림</div>
                <p>수정사항은 프리뷰 페이지에 즉시 반영되며, 브라우저 로컬 저장소에 안전하게 유지됩니다.</p>
              </div>
            </div>
          </div>

          {/* Active Tab Content Workspace */}
          <div className="flex-1 overflow-y-auto p-6">
            
            {/* 1. GENERAL CONFIG TAB */}
            {activeTab === 'general' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-bold text-gray-900 mb-1">기본 기업 정보 편집</h2>
                  <p className="text-sm text-gray-500">웹사이트 헤더, 푸터 및 문의창에 사용되는 핵심 연락처와 기업 정보를 편집합니다.</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">브랜드명 (회사명)</label>
                    <input 
                      type="text" 
                      value={settings.brandName} 
                      onChange={(e) => handleSettingsChange('brandName', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">담당자명</label>
                    <input 
                      type="text" 
                      value={settings.ceoName} 
                      onChange={(e) => handleSettingsChange('ceoName', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">메인 슬로건 (한 줄 핵심 가치)</label>
                    <input 
                      type="text" 
                      value={settings.tagline} 
                      onChange={(e) => handleSettingsChange('tagline', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                  </div>
                  <div className="col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">메인 히어로 대제목 - 첫 번째 줄</label>
                      <input 
                        type="text" 
                        value={settings.heroTitleLine1 || ''} 
                        onChange={(e) => handleSettingsChange('heroTitleLine1', e.target.value)}
                        placeholder="예: 공간의 (주)스퀴지다운"
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">메인 히어로 대제목 - 두 번째 줄 (강조 표시)</label>
                      <input 
                        type="text" 
                        value={settings.heroTitleLine2 || ''} 
                        onChange={(e) => handleSettingsChange('heroTitleLine2', e.target.value)}
                        placeholder="예: 완벽한 솔루션으로 깨끗하게."
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">히어로 배지 문구 (최상단 강조 텍스트)</label>
                    <input 
                      type="text" 
                      value={settings.heroBadge || ''} 
                      onChange={(e) => handleSettingsChange('heroBadge', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                  </div>
                  <div className="col-span-2 pt-1 pb-1">
                    <ImageUpload 
                      label="브랜드 대표 로고 마크 교체 (끌어다 놓기 지원, 미등록 시 기본 'S' 마크 적용)"
                      currentImage={settings.logoImage || ''}
                      onImageUploaded={(base64) => handleSettingsChange('logoImage', base64)}
                      onImageRemoved={() => handleSettingsChange('logoImage', '')}
                      primaryColor={settings.primaryColor}
                    />
                  </div>
                  <div className="col-span-2 pt-2 border-t border-gray-100/80 mt-2">
                    <h4 className="text-xs font-bold text-gray-800 mb-1">메인 화면 히어로 카드형 이미지 관리 (최대 3장)</h4>
                    <p className="text-[11px] text-gray-400 mb-3">각 사진을 등록하면 메인 화면의 우측에 겹쳐진 카드 스타일로 노출되며, 방문자가 클릭하여 넘겨볼 수 있습니다.</p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {[0, 1, 2].map((idx) => {
                        const imgList = settings.heroImages || [];
                        const currentImg = imgList[idx] || (idx === 0 ? settings.heroImage : '') || '';
                        
                        return (
                          <div key={idx} className="bg-gray-50/50 p-3 rounded-xl border border-gray-100">
                            <ImageUpload 
                              label={`히어로 사진 #${idx + 1}`}
                              currentImage={currentImg}
                              onImageUploaded={(base64) => {
                                const newList = [...imgList];
                                newList[idx] = base64;
                                handleSettingsChange('heroImages', newList);
                                if (idx === 0) {
                                  handleSettingsChange('heroImage', base64);
                                }
                              }}
                              onImageRemoved={() => {
                                const newList = [...imgList];
                                newList[idx] = '';
                                const filtered = newList.filter(url => !!url);
                                handleSettingsChange('heroImages', filtered);
                                if (idx === 0) {
                                  handleSettingsChange('heroImage', filtered[0] || '');
                                }
                              }}
                              primaryColor={settings.primaryColor}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">히어로 보증 카드 제목</label>
                      <input 
                        type="text" 
                        value={settings.heroCardTitle || ''} 
                        onChange={(e) => handleSettingsChange('heroCardTitle', e.target.value)}
                        placeholder="예: 현대해상 영업배상책임가입"
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">히어로 보증 카드 설명</label>
                      <input 
                        type="text" 
                        value={settings.heroCardDesc || ''} 
                        onChange={(e) => handleSettingsChange('heroCardDesc', e.target.value)}
                        placeholder="예: 최대 3억원 안심 시공 보상제 보장"
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">대표 전화번호</label>
                    <input 
                      type="text" 
                      value={settings.phone} 
                      onChange={(e) => handleSettingsChange('phone', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">이메일 주소</label>
                    <input 
                      type="text" 
                      value={settings.email} 
                      onChange={(e) => handleSettingsChange('email', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">회사 소재지 (주소)</label>
                    <input 
                      type="text" 
                      value={settings.address} 
                      onChange={(e) => handleSettingsChange('address', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">사업자 등록번호</label>
                    <input 
                      type="text" 
                      value={settings.businessRegNo} 
                      onChange={(e) => handleSettingsChange('businessRegNo', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">통신판매업 신고번호</label>
                    <input 
                      type="text" 
                      value={settings.mailOrderRegNo || ''} 
                      onChange={(e) => handleSettingsChange('mailOrderRegNo', e.target.value)}
                      placeholder="예: 제 2026-서울강남-0992호"
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">상담지원 영업시간</label>
                    <input 
                      type="text" 
                      value={settings.workHours || ''} 
                      onChange={(e) => handleSettingsChange('workHours', e.target.value)}
                      placeholder="예: 평일 09:00 - 18:00 / 토요일 오전 단축"
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">안심 상담 지원 제목</label>
                    <input 
                      type="text" 
                      value={settings.contactTitle || ''} 
                      onChange={(e) => handleSettingsChange('contactTitle', e.target.value)}
                      placeholder="예: 안심 상담 지원"
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">푸터 카피라이트 문구</label>
                    <input 
                      type="text" 
                      value={settings.copyright || ''} 
                      onChange={(e) => handleSettingsChange('copyright', e.target.value)}
                      placeholder="예: © 2026 (주)스퀴지. All rights reserved."
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div className="pt-6 border-t border-gray-100">
                  <h3 className="font-bold text-gray-900 text-sm mb-3">소개(About Us) 영역 글감 작성</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">소개 제목</label>
                      <input 
                        type="text" 
                        value={settings.aboutTitle} 
                        onChange={(e) => handleSettingsChange('aboutTitle', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">소개 본문 소개글</label>
                      <textarea 
                        rows={4}
                        value={settings.aboutText} 
                        onChange={(e) => handleSettingsChange('aboutText', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none leading-relaxed"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-6 border-t border-gray-100">
                  <h3 className="font-bold text-gray-900 text-sm mb-1">브랜드 3대 약속 (핵심 가치) 편집</h3>
                  <p className="text-xs text-gray-500 mb-4">회사 소개 하단에 배치되는 3가지 주요 약속과 가치들을 직접 맞춤 수정합니다.</p>
                  
                  <div className="space-y-4">
                    {/* 약속 1 */}
                    <div className="bg-gray-50/50 p-4 rounded-xl border border-gray-150 space-y-3">
                      <div className="font-semibold text-xs text-gray-800">첫 번째 약속 (시계 아이콘)</div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">약속 제목</label>
                        <input 
                          type="text" 
                          value={settings.promise1Title || ''} 
                          onChange={(e) => handleSettingsChange('promise1Title', e.target.value)}
                          placeholder="예: 철저한 시간 엄수 및 예약 보장"
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">약속 세부 설명</label>
                        <textarea 
                          rows={2}
                          value={settings.promise1Desc || ''} 
                          onChange={(e) => handleSettingsChange('promise1Desc', e.target.value)}
                          placeholder="약속의 세부적인 내용을 입력하세요."
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none leading-relaxed"
                        />
                      </div>
                    </div>

                    {/* 약속 2 */}
                    <div className="bg-gray-50/50 p-4 rounded-xl border border-gray-150 space-y-3">
                      <div className="font-semibold text-xs text-gray-800">두 번째 약속 (그룹 아이콘)</div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">약속 제목</label>
                        <input 
                          type="text" 
                          value={settings.promise2Title || ''} 
                          onChange={(e) => handleSettingsChange('promise2Title', e.target.value)}
                          placeholder="예: 100% 자체 아카데미 전문팀"
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">약속 세부 설명</label>
                        <textarea 
                          rows={2}
                          value={settings.promise2Desc || ''} 
                          onChange={(e) => handleSettingsChange('promise2Desc', e.target.value)}
                          placeholder="약속의 세부적인 내용을 입력하세요."
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none leading-relaxed"
                        />
                      </div>
                    </div>

                    {/* 약속 3 */}
                    <div className="bg-gray-50/50 p-4 rounded-xl border border-gray-150 space-y-3">
                      <div className="font-semibold text-xs text-gray-800">세 번째 약속 (반짝임 아이콘)</div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">약속 제목</label>
                        <input 
                          type="text" 
                          value={settings.promise3Title || ''} 
                          onChange={(e) => handleSettingsChange('promise3Title', e.target.value)}
                          placeholder="예: 친환경 안전 세제 & 초고온 정밀 살균"
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">약속 세부 설명</label>
                        <textarea 
                          rows={2}
                          value={settings.promise3Desc || ''} 
                          onChange={(e) => handleSettingsChange('promise3Desc', e.target.value)}
                          placeholder="약속의 세부적인 내용을 입력하세요."
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none leading-relaxed"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 브랜드 한줄 소개 */}
                  <div className="mt-5 pt-5 border-t border-dashed border-gray-150 space-y-3">
                    <div className="font-semibold text-xs text-gray-800">푸터 슬로건 / 브랜드 한줄 소개</div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
                        소개글 ({settings.brandName}은 ...)
                      </label>
                      <textarea 
                        rows={2}
                        value={settings.brandQuote || ''} 
                        onChange={(e) => handleSettingsChange('brandQuote', e.target.value)}
                        placeholder="예: 위생을 넘어 공간 고유의 숨겨진 빛을 찾아드립니다. 철저한 마스터 정신으로 고객의 신뢰에 보답하겠습니다."
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none leading-relaxed"
                      />
                      <p className="text-[10px] text-gray-400 mt-1">
                        푸터 브랜드 로고 오른쪽에 나타나는 소개글입니다. `{"{"}{settings.brandName}{"}"}은` 문구 뒤에 자연스럽게 이어지도록 입력해 주세요.
                      </p>
                    </div>
                  </div>

                  {/* 견적 신청 완료 메시지 설정 */}
                  <div className="mt-5 pt-5 border-t border-dashed border-gray-150 space-y-4">
                    <div className="font-semibold text-xs text-gray-800">실시간 견적 신청 성공 메시지 편집</div>
                    
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">견적 신청 성공 타이틀</label>
                      <input 
                        type="text" 
                        value={settings.submitSuccessTitle || ''} 
                        onChange={(e) => handleSettingsChange('submitSuccessTitle', e.target.value)}
                        placeholder="예: 견적 신청서가 성공적으로 접수되었습니다!"
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">견적 신청 성공 본문 안내</label>
                      <textarea 
                        rows={2}
                        value={settings.submitSuccessDesc || ''} 
                        onChange={(e) => handleSettingsChange('submitSuccessDesc', e.target.value)}
                        placeholder="예: 관리자 대시보드 > '실시간 견적 문의' 탭에서 즉시 확인하실 수 있습니다."
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none leading-relaxed"
                      />
                    </div>
                  </div>

                  {/* 간편 문의 플레이스홀더 설정 */}
                  <div className="mt-5 pt-5 border-t border-dashed border-gray-150 space-y-3">
                    <div className="font-semibold text-xs text-gray-800">간편 문의 입력창 안내 문구 (Placeholder) 편집</div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">안내 문구 (Placeholder)</label>
                      <textarea 
                        rows={2}
                        value={settings.inquiryPlaceholder || ''} 
                        onChange={(e) => handleSettingsChange('inquiryPlaceholder', e.target.value)}
                        placeholder="예: 평수, 현장 상태, 희망하시는 특이 희망 일자 등을 서술해 주세요."
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none leading-relaxed"
                      />
                      <p className="text-[10px] text-gray-400 mt-1">
                        간편 견적 문의 폼의 상세 의뢰 내용 입력창 안에 흐리게 보여지는 안내 문구(플레이스홀더)입니다.
                      </p>
                    </div>
                  </div>

                  {/* 서비스 안내 섹션 편집 */}
                  <div className="mt-5 pt-5 border-t border-dashed border-gray-150 space-y-3">
                    <div className="font-semibold text-xs text-gray-800">서비스 안내 섹션 타이틀 편집</div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">서비스 섹션 타이틀</label>
                      <input 
                        type="text"
                        value={settings.servicesTitle || ''} 
                        onChange={(e) => handleSettingsChange('servicesTitle', e.target.value)}
                        placeholder="예: (주)스퀴지 프리미엄 청소 관리 안내"
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">서비스 섹션 상세설명</label>
                      <textarea 
                        rows={2}
                        value={settings.servicesDesc || ''} 
                        onChange={(e) => handleSettingsChange('servicesDesc', e.target.value)}
                        placeholder="예: 공간에 가치를 부여하고 최상의 깨끗함을 유지하기 위해 맞춤 솔루션을 제안해 드립니다."
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none leading-relaxed"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">서비스 카드 하단 공통 태그</label>
                      <input 
                        type="text"
                        value={settings.serviceSubtext || ''} 
                        onChange={(e) => handleSettingsChange('serviceSubtext', e.target.value)}
                        placeholder="예: 무상 친환경 세제 적용"
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      />
                      <p className="text-[10px] text-gray-400 mt-1">
                        각 청소 서비스 항목 카드 맨 아래에 작게 표시되는 공통 안내 태그입니다.
                      </p>
                    </div>
                  </div>

                  {/* 살균 백과사전 & 공지사항 섹션 편집 */}
                  <div className="mt-5 pt-5 border-t border-dashed border-gray-150 space-y-3">
                    <div className="font-semibold text-xs text-gray-800">공지사항 & 살균 백과사전 섹션 편집</div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">상단 소제목 (영문 등)</label>
                        <input 
                          type="text"
                          value={settings.noticeBadge || ''} 
                          onChange={(e) => handleSettingsChange('noticeBadge', e.target.value)}
                          placeholder="예: News & Cleaning Guide"
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">팁 카테고리 명칭 (메뉴 및 태그)</label>
                        <input 
                          type="text"
                          value={settings.tipCategoryName || ''} 
                          onChange={(e) => handleSettingsChange('tipCategoryName', e.target.value)}
                          placeholder="예: 청소 팁"
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">섹션 메인 타이틀</label>
                      <input 
                        type="text"
                        value={settings.noticeTitle || ''} 
                        onChange={(e) => handleSettingsChange('noticeTitle', e.target.value)}
                        placeholder="예: 스퀴지 알림 및 살균 백과사전"
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">섹션 상세 설명</label>
                      <textarea 
                        rows={2}
                        value={settings.noticeDesc || ''} 
                        onChange={(e) => handleSettingsChange('noticeDesc', e.target.value)}
                        placeholder="예: 공식 주요 소식과 함께, 일상에서 유용하게 쓰이는 전문 팁과 시공 실황을 만나보세요."
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none leading-relaxed"
                      />
                    </div>
                  </div>

                  {/* 간편 견적 하단 CTA 문구 편집 */}
                  <div className="mt-5 pt-5 border-t border-dashed border-gray-150 space-y-3">
                    <div className="font-semibold text-xs text-gray-800">간편 견적 좌측 상담 안내 문구 편집</div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">상담 타이틀 (줄바꿈 가능)</label>
                      <textarea 
                        rows={2}
                        value={settings.ctaTitle || ''} 
                        onChange={(e) => handleSettingsChange('ctaTitle', e.target.value)}
                        placeholder="예: 스퀴지와 상담하여&#10;쾌적한 가치를 얻어보세요"
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none leading-relaxed"
                      />
                      <p className="text-[10px] text-gray-400 mt-1">
                        간편 견적 신청 양식 바로 왼쪽에 표시되는 굵은 타이틀 문구입니다.
                      </p>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">상담 상세 설명 (줄바꿈 가능)</label>
                      <textarea 
                        rows={3}
                        value={settings.ctaDesc || ''} 
                        onChange={(e) => handleSettingsChange('ctaDesc', e.target.value)}
                        placeholder="예: 정확한 세부 견적과 전문 클리닝 마스터 출동 일정을 무상 조율해 드립니다..."
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none leading-relaxed"
                      />
                      <p className="text-[10px] text-gray-400 mt-1">
                        상담 타이틀 바로 아래에 표시되는 안내 본문 메시지입니다.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-6 border-t border-gray-100">
                  <h3 className="font-bold text-gray-900 text-sm mb-3">청소 서비스 정보 개별 편집</h3>
                  <p className="text-xs text-gray-500 mb-4">메인 화면에 노출되는 4개 토탈 청소 서비스의 타이틀 및 세부 설명, 단가를 직접 맞춤 수정합니다.</p>
                  
                  <div className="space-y-4">
                    {services.map((srv) => (
                      <div key={srv.id} className="border border-gray-200 rounded-xl p-4 bg-white hover:shadow-sm transition-shadow">
                        {editingServiceId === srv.id ? (
                          <div className="space-y-3">
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <label className="block text-[10px] font-bold text-gray-500 uppercase">서비스 이름</label>
                                <input 
                                  type="text" 
                                  value={serviceEditTitle}
                                  onChange={(e) => setServiceEditTitle(e.target.value)}
                                  className="w-full mt-1 px-3 py-1.5 border border-gray-200 rounded text-sm"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-gray-500 uppercase">단가 / 가격 요약</label>
                                <input 
                                  type="text" 
                                  value={serviceEditPrice}
                                  onChange={(e) => setServiceEditPrice(e.target.value)}
                                  className="w-full mt-1 px-3 py-1.5 border border-gray-200 rounded text-sm"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-gray-500 uppercase">세부 안내 설명</label>
                              <textarea 
                                rows={2}
                                value={serviceEditDesc}
                                onChange={(e) => setServiceEditDesc(e.target.value)}
                                className="w-full mt-1 px-3 py-1.5 border border-gray-200 rounded text-sm resize-none"
                              />
                            </div>
                            <div className="mt-2">
                              <ImageUpload 
                                label="서비스 대표 이미지 교체 (끌어다 놓기 지원)"
                                currentImage={serviceEditImage}
                                onImageUploaded={(base64) => setServiceEditImage(base64)}
                                onImageRemoved={() => setServiceEditImage('')}
                                primaryColor={settings.primaryColor}
                              />
                            </div>
                            <div className="flex justify-end gap-2 pt-1">
                              <button 
                                onClick={() => setEditingServiceId(null)}
                                className="px-3 py-1 text-xs text-gray-500 hover:bg-gray-100 rounded"
                              >
                                취소
                              </button>
                              <button 
                                onClick={() => handleSaveServiceEdit(srv.id)}
                                className="px-3 py-1 text-xs bg-orange-500 text-white font-medium rounded hover:bg-orange-600"
                              >
                                저장완료
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex gap-3">
                              {srv.image ? (
                                <div className="w-12 h-12 rounded-lg overflow-hidden border border-gray-100 shrink-0 bg-gray-50">
                                  <img src={srv.image || null} alt={srv.title} className="w-full h-full object-cover" />
                                </div>
                              ) : (
                                <div className="w-12 h-12 rounded-lg bg-orange-50 flex items-center justify-center text-orange-600 shrink-0" style={{ backgroundColor: `${settings.primaryColor}12`, color: settings.primaryColor }}>
                                  {srv.icon === 'Home' && <Home className="w-5 h-5" />}
                                  {srv.icon === 'Building2' && <Building2 className="w-5 h-5" />}
                                  {srv.icon === 'Sparkles' && <Sparkles className="w-5 h-5" />}
                                  {srv.icon === 'ShieldAlert' && <ShieldAlert className="w-5 h-5" />}
                                </div>
                              )}
                              <div>
                                <h4 className="font-semibold text-gray-900 text-sm">{srv.title}</h4>
                                <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{srv.desc}</p>
                                <span className="inline-block text-[10px] font-semibold text-orange-600 mt-1 bg-orange-50 px-2 py-0.5 rounded" style={{ color: settings.primaryColor, backgroundColor: `${settings.primaryColor}12` }}>
                                  {srv.price}
                                </span>
                              </div>
                            </div>
                            <button 
                              onClick={() => startEditingService(srv)}
                              className="text-xs text-gray-600 hover:text-orange-500 hover:underline shrink-0"
                            >
                              수정하기
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 2. DESIGN & THEME CUSTOM TAB */}
            {activeTab === 'design' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-bold text-gray-900 mb-1">실시간 디자인 & 테마 커스텀</h2>
                  <p className="text-sm text-gray-500">브랜드 아이덴티티를 살리는 고품격 컬러 및 폰트 세팅을 변경합니다. 웹사이트에 완벽 결합됩니다.</p>
                </div>

                <div className="space-y-4">
                  <label className="block text-sm font-bold text-gray-800">1. 포인트 브랜드 컬러 선정</label>
                  <p className="text-xs text-gray-500 -mt-2">제시된 세련된 가구/인테리어 청소 어울림 색상을 선택하거나, 직접 HEX 컬러코드를 입력해 조화롭게 구성하세요.</p>
                  
                  <div className="grid grid-cols-4 gap-3">
                    {COLOR_PRESETS.map((preset) => (
                      <button
                        key={preset.hex}
                        onClick={() => handleSettingsChange('primaryColor', preset.hex)}
                        className={`flex flex-col items-center p-3 rounded-xl border transition-all text-left ${
                          settings.primaryColor === preset.hex 
                            ? 'border-gray-900 bg-gray-50 ring-2 ring-gray-900 ring-offset-2' 
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <span className="w-8 h-8 rounded-full mb-2 border border-black/10" style={{ backgroundColor: preset.hex }} />
                        <span className="text-[11px] font-medium text-gray-800">{preset.name}</span>
                        <span className="text-[9px] text-gray-400 font-mono mt-0.5">{preset.hex}</span>
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-3 bg-gray-50 p-3 rounded-lg border border-gray-100 max-w-sm">
                    <span className="text-xs font-semibold text-gray-600">직접 입력색상 (HEX):</span>
                    <input 
                      type="color" 
                      value={settings.primaryColor}
                      onChange={(e) => handleSettingsChange('primaryColor', e.target.value)}
                      className="w-8 h-8 rounded border-0 cursor-pointer"
                    />
                    <input 
                      type="text" 
                      value={settings.primaryColor}
                      onChange={(e) => handleSettingsChange('primaryColor', e.target.value)}
                      placeholder="#F97316"
                      className="flex-1 min-w-[80px] text-center font-mono text-xs uppercase px-2 py-1 border border-gray-200 rounded"
                    />
                  </div>
                </div>

                <div className="pt-6 border-t border-gray-100 space-y-4">
                  <label className="block text-sm font-bold text-gray-800">2. 서체 및 타이포그래피 스타일</label>
                  <p className="text-xs text-gray-500 -mt-2">웹폰트를 기반으로 하여 웹사이트의 분위기를 모던/신뢰/세련되게 바꿉니다.</p>

                  <div className="grid grid-cols-3 gap-3">
                    {FONTS.map((font) => (
                      <button
                        key={font.id}
                        onClick={() => handleSettingsChange('fontFamily', font.id as any)}
                        className={`p-4 rounded-xl border text-left transition-all ${
                          settings.fontFamily === font.id 
                            ? 'border-gray-900 bg-gray-50 ring-2 ring-gray-900' 
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <span className={`block font-bold text-sm mb-1 ${
                          font.id === 'serif' ? 'font-serif' : font.id === 'mono' ? 'font-mono' : 'font-sans'
                        }`}>
                          스퀴지 청소 마스터
                        </span>
                        <span className="text-xs text-gray-500">{font.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-6 border-t border-gray-100">
                  <h3 className="font-bold text-gray-900 text-sm mb-3">럭셔리 브랜드 프리미어 가치 체험</h3>
                  <div className="p-4 rounded-xl border border-gray-200 bg-white space-y-3">
                    <div className="text-xs text-gray-400 font-semibold uppercase">포인트 컬러가 즉시 입혀진 샘플 버튼 뷰어</div>
                    <div className="flex flex-wrap gap-3">
                      <button 
                        className="px-4 py-2 rounded-lg text-white font-semibold text-xs transition-opacity hover:opacity-90"
                        style={{ backgroundColor: settings.primaryColor }}
                      >
                        주문하기 / 상담 요청
                      </button>
                      <button 
                        className="px-4 py-2 rounded-lg font-semibold text-xs border transition-colors bg-white hover:bg-gray-50"
                        style={{ borderColor: settings.primaryColor, color: settings.primaryColor }}
                      >
                        포트폴리오(시공) 보기
                      </button>
                      <span className="inline-flex items-center gap-1 text-xs font-bold" style={{ color: settings.primaryColor }}>
                        인기글 보러가기 <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 3. POSTS MANAGER TAB */}
            {activeTab === 'posts' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-bold text-gray-900 mb-1">새 게시글 작성 및 관리 시스템</h2>
                  <p className="text-sm text-gray-500">공지사항, 유용한 청소 가이드 팁, 전후 비교 시공사례 글을 작성하고 즉각 발행합니다.</p>
                </div>

                {/* Create New Post Form */}
                <form onSubmit={handleCreatePost} className="bg-gray-50 border border-gray-100 p-5 rounded-2xl space-y-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Plus className="w-5 h-5 text-orange-500" />
                    <h3 className="font-bold text-gray-900 text-sm">에디터 - 신규 포스트 작성</h3>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2">
                      <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">글 제목</label>
                      <input 
                        type="text" 
                        placeholder="제목을 입력하세요 (예: 거주 청소 정기 할인 패키지 론칭)"
                        value={newPostTitle}
                        onChange={(e) => setNewPostTitle(e.target.value)}
                        className="w-full px-3 py-1.5 border border-gray-200 rounded-lg text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">카테고리</label>
                      <select 
                        value={newPostCategory}
                        onChange={(e) => setNewPostCategory(e.target.value as any)}
                        className="w-full px-3 py-1.5 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none"
                      >
                        <option value="공지사항">📢 공지사항</option>
                        <option value="청소 팁">💡 청소 팁</option>
                        <option value="시공사례">✨ 시공사례</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="block text-[10px] font-bold text-gray-500 uppercase">상세 본문 내용</label>
                      <span className="text-[10px] text-gray-400">마크다운 및 단순 텍스트 개행이 자동 지원됩니다.</span>
                    </div>
                    <textarea 
                      rows={6}
                      placeholder="공간 케어 전후 과정 또는 팁 내용을 진정성 있게 서술해 주세요."
                      value={newPostContent}
                      onChange={(e) => setNewPostContent(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white resize-none leading-relaxed"
                    />
                  </div>

                  <div className="pt-2">
                    <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">포스트 첨부 사진 목록 (최대 5장)</label>
                    <p className="text-[10px] text-gray-400 mb-2.5">여러 장의 사진을 등록하면 본문 상세 보기에서 슬라이드 형태로 함께 노출됩니다. 첫 번째 사진이 썸네일(대표 사진)로 지정됩니다.</p>
                    <div className="grid grid-cols-1 sm:grid-cols-5 gap-3.5">
                      {[0, 1, 2, 3, 4].map((idx) => {
                        const currentImg = newPostImages[idx] || (idx === 0 ? newPostImage : '') || '';
                        return (
                          <div key={idx} className="bg-gray-50/50 p-2.5 rounded-xl border border-gray-150/60 shadow-sm">
                            <ImageUpload 
                              label={`사진 #${idx + 1}`}
                              currentImage={currentImg}
                              onImageUploaded={(base64) => {
                                const newList = [...newPostImages];
                                newList[idx] = base64;
                                setNewPostImages(newList);
                                if (idx === 0) {
                                  setNewPostImage(base64);
                                }
                              }}
                              onImageRemoved={() => {
                                const newList = [...newPostImages];
                                newList[idx] = '';
                                const filtered = newList.filter(url => !!url);
                                setNewPostImages(filtered);
                                if (idx === 0) {
                                  setNewPostImage(filtered[0] || '');
                                }
                              }}
                              primaryColor={settings.primaryColor}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex justify-between items-center pt-2">
                    <div className="flex items-center gap-2">
                      <label className="text-xs text-gray-500">작성자 명의:</label>
                      <input 
                        type="text" 
                        value={newPostAuthor}
                        onChange={(e) => setNewPostAuthor(e.target.value)}
                        className="w-24 px-2 py-1 border border-gray-200 rounded text-xs bg-white text-center font-medium"
                      />
                    </div>
                    <button 
                      type="submit"
                      className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>포스팅 즉시 발행</span>
                    </button>
                  </div>
                </form>

                {/* Post List */}
                <div className="space-y-3">
                  <h3 className="font-bold text-gray-900 text-sm">현재 등록된 게시글 목록 ({posts.length}개)</h3>
                  
                  <div className="border border-gray-100 rounded-xl overflow-hidden bg-white">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-gray-50 text-gray-500 font-bold text-xs border-b border-gray-100">
                          <th className="p-3 w-20">분류</th>
                          <th className="p-3">제목</th>
                          <th className="p-3 w-24">작성일</th>
                          <th className="p-3 w-20 text-center">조회수</th>
                          <th className="p-3 w-16 text-center">삭제</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 text-xs">
                        {posts.map((post) => (
                          <tr key={post.id} className="hover:bg-gray-50/50">
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded font-semibold ${
                                post.category === '공지사항' 
                                  ? 'bg-blue-50 text-blue-600' 
                                  : post.category === '청소 팁'
                                  ? 'bg-emerald-50 text-emerald-600'
                                  : 'bg-amber-50 text-amber-600'
                              }`}>
                                {post.category}
                              </span>
                            </td>
                            <td className="p-3 font-medium text-gray-900 truncate max-w-xs">
                              <div className="flex items-center gap-2">
                                {post.image && (
                                  <img 
                                    src={post.image || null} 
                                    alt="썸네일" 
                                    className="w-6 h-6 rounded object-cover shrink-0 border border-gray-150"
                                    referrerPolicy="no-referrer"
                                  />
                                )}
                                <span className="truncate">{post.title}</span>
                              </div>
                            </td>
                            <td className="p-3 text-gray-400">{post.createdAt}</td>
                            <td className="p-3 text-center text-gray-500">{post.views}회</td>
                            <td className="p-3 text-center">
                              <button 
                                onClick={() => handleDeletePost(post.id)}
                                className="text-gray-400 hover:text-red-500 p-1"
                              >
                                <Trash className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* 4. INQUIRIES LOG TAB */}
            {activeTab === 'inquiries' && (() => {
              const newInquiries = inquiries.filter(inq => inq.status === '대기중');
              const confirmedInquiries = inquiries.filter(inq => inq.status === '상담완료' || inq.status === '보류');
              
              return (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900 mb-1">실시간 견적 및 시공 상담 로그</h2>
                    <p className="text-sm text-gray-500">웹사이트 고객들이 접수한 실시간 상담 내역입니다. 신규 접수건과 확인 완료 건을 나누어 체계적으로 관리합니다.</p>
                  </div>

                  {/* Sub tabs for Inquiries */}
                  <div className="flex border-b border-gray-200">
                    <button
                      onClick={() => setInquirySubTab('new')}
                      className={`px-4 py-2.5 font-bold text-xs border-b-2 transition-all flex items-center gap-2 ${
                        inquirySubTab === 'new'
                          ? 'border-orange-500 text-orange-600'
                          : 'border-transparent text-gray-400 hover:text-gray-900'
                      }`}
                      style={inquirySubTab === 'new' ? { borderColor: settings.primaryColor, color: settings.primaryColor } : {}}
                    >
                      <span>신규 접수 문의 ({newInquiries.length})</span>
                      {newInquiries.length > 0 && (
                        <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                      )}
                    </button>
                    <button
                      onClick={() => setInquirySubTab('confirmed')}
                      className={`px-4 py-2.5 font-bold text-xs border-b-2 transition-all flex items-center gap-2 ${
                        inquirySubTab === 'confirmed'
                          ? 'border-orange-500 text-orange-600'
                          : 'border-transparent text-gray-400 hover:text-gray-900'
                      }`}
                      style={inquirySubTab === 'confirmed' ? { borderColor: settings.primaryColor, color: settings.primaryColor } : {}}
                    >
                      <span>처리 및 확인 완료 ({confirmedInquiries.length})</span>
                    </button>
                  </div>

                  <div className="border border-gray-100 rounded-xl overflow-hidden bg-white">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-gray-50 text-gray-500 font-bold text-xs border-b border-gray-100">
                          <th className="p-3.5">고객명</th>
                          <th className="p-3.5">연락처</th>
                          <th className="p-3.5">청소 분야</th>
                          <th className="p-3.5">신청일자</th>
                          <th className="p-3.5 text-center">진행 상태</th>
                          {inquirySubTab === 'confirmed' ? (
                            <th className="p-3.5 text-center">삭제</th>
                          ) : (
                            <th className="p-3.5 text-center">간편 처리</th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 text-xs">
                        {(inquirySubTab === 'new' ? newInquiries : confirmedInquiries).length === 0 ? (
                          <tr>
                            <td colSpan={6} className="p-12 text-center text-gray-400">
                              접수된 문의 내역이 존재하지 않습니다.
                            </td>
                          </tr>
                        ) : (
                          (inquirySubTab === 'new' ? newInquiries : confirmedInquiries).map((inq) => (
                            <React.Fragment key={inq.id}>
                              <tr className="hover:bg-gray-50/50">
                                <td className="p-3.5 font-bold text-gray-900">{inq.name}</td>
                                <td className="p-3.5 text-gray-600 font-mono">{inq.phone}</td>
                                <td className="p-3.5 text-gray-500">{inq.serviceType}</td>
                                <td className="p-3.5 text-gray-400">{inq.createdAt}</td>
                                <td className="p-3.5 text-center">
                                  <select 
                                    value={inq.status}
                                    onChange={(e) => handleInquiryStatusChange(inq.id, e.target.value as any)}
                                    className={`px-2 py-1 rounded font-bold border-0 text-center text-[11px] focus:outline-none cursor-pointer ${
                                      inq.status === '대기중'
                                        ? 'bg-rose-50 text-rose-600'
                                        : inq.status === '상담완료'
                                        ? 'bg-green-50 text-green-600'
                                        : 'bg-amber-50 text-amber-600'
                                    }`}
                                  >
                                    <option value="대기중">대기중</option>
                                    <option value="상담완료">상담완료</option>
                                    <option value="보류">보류</option>
                                  </select>
                                </td>
                                <td className="p-3.5 text-center">
                                  {inquirySubTab === 'confirmed' ? (
                                    <button 
                                      onClick={() => handleDeleteInquiry(inq.id)}
                                      className="text-red-500 hover:text-red-600 p-1 font-semibold flex items-center justify-center gap-1 mx-auto transition-colors"
                                      title="문의 내역 삭제"
                                    >
                                      <Trash className="w-3.5 h-3.5" />
                                      <span className="text-[10px]">삭제</span>
                                    </button>
                                  ) : (
                                    <button 
                                      onClick={() => handleInquiryStatusChange(inq.id, '상담완료')}
                                      className="px-2.5 py-1 bg-green-50 hover:bg-green-100 text-green-700 rounded-lg font-bold text-[10px] transition-all"
                                    >
                                      상담완료 처리
                                    </button>
                                  )}
                                </td>
                              </tr>
                              <tr>
                                <td colSpan={6} className="bg-gray-50/40 px-6 py-3 border-b border-gray-100 text-xs text-gray-600 leading-relaxed">
                                  <div className="font-semibold text-gray-800 mb-1 flex items-center gap-1">
                                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-orange-500" style={{ backgroundColor: settings.primaryColor }} />
                                    접수 메시지 본문 내용:
                                  </div>
                                  <p className="whitespace-pre-wrap pl-2.5 text-gray-700">{inq.message}</p>
                                </td>
                              </tr>
                            </React.Fragment>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}

            {/* 5. SEO & SOCIAL CONFIG TAB */}
            {activeTab === 'seo' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-bold text-gray-900 mb-1">SEO 검색 최적화 & 소셜 네트워크 연동</h2>
                  <p className="text-sm text-gray-500">네이버, 구글 검색엔진에 노출되는 마크업 및 제목 정보와 공식 SNS 계정을 세팅합니다.</p>
                </div>

                <div className="space-y-4">
                  <h3 className="font-bold text-gray-900 text-sm">1. 메타 태그 & 키워드 세팅</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                      <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">대표 웹사이트 제목 (SEO Title)</label>
                      <input 
                        type="text" 
                        value={settings.seoTitle} 
                        onChange={(e) => handleSettingsChange('seoTitle', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">웹사이트 요약 묘사글 (Meta Description)</label>
                      <textarea 
                        rows={2}
                        value={settings.seoDesc} 
                        onChange={(e) => handleSettingsChange('seoDesc', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">핵심 검색 키워드 (쉼표 구분)</label>
                      <input 
                        type="text" 
                        value={settings.seoKeywords} 
                        onChange={(e) => handleSettingsChange('seoKeywords', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Google Search Live Preview */}
                <div className="pt-6 border-t border-gray-100 space-y-3">
                  <h3 className="font-bold text-gray-900 text-xs text-gray-400 uppercase">Live - 구글 모바일 검색결과 화면 시뮬레이션</h3>
                  <div className="bg-[#f8f9fa] border border-gray-200 rounded-xl p-4 max-w-xl">
                    <div className="flex items-center gap-1.5 text-xs text-gray-600 mb-1 truncate">
                      <span>https://squeegee.co.kr</span>
                      <span className="text-gray-400">›</span>
                      <span>total-cleaning</span>
                    </div>
                    <h4 className="text-[#1a0dab] hover:underline font-medium text-base leading-tight mb-1 truncate cursor-pointer">
                      {settings.seoTitle}
                    </h4>
                    <p className="text-[#4d5156] text-xs leading-normal line-clamp-2">
                      {settings.seoDesc}
                    </p>
                  </div>
                </div>

                <div className="pt-6 border-t border-gray-100 space-y-4">
                  <h3 className="font-bold text-gray-900 text-sm">2. 소셜 미디어(SNS) 공식 주소 연동</h3>
                  <p className="text-xs text-gray-500 -mt-2">웹사이트 푸터와 안내 영역에 고정으로 연결되는 하이퍼링크 주소입니다.</p>
                  
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">인스타그램 주소</label>
                      <input 
                        type="text" 
                        value={settings.socialInstagram} 
                        onChange={(e) => handleSettingsChange('socialInstagram', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">네이버 공식 블로그</label>
                      <input 
                        type="text" 
                        value={settings.socialBlog} 
                        onChange={(e) => handleSettingsChange('socialBlog', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">유튜브 채널</label>
                      <input 
                        type="text" 
                        value={settings.socialYoutube} 
                        onChange={(e) => handleSettingsChange('socialYoutube', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                      />
                    </div>
                  </div>
                </div>

                {/* Kakao share card preview */}
                <div className="pt-6 border-t border-gray-100 space-y-3">
                  <h3 className="font-bold text-gray-900 text-xs text-gray-400 uppercase">Live - 카카오톡 링크 공유 카드 미리보기</h3>
                  <div className="bg-white border border-gray-200 rounded-xl overflow-hidden max-w-[320px] shadow-sm">
                    <div className="h-36 bg-gray-100 relative flex items-center justify-center">
                      <div className="absolute inset-0 bg-cover bg-center opacity-70" style={{ backgroundImage: `url(${services[0]?.image})` }} />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                      <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-sm px-2 py-0.5 rounded text-[10px] font-bold" style={{ color: settings.primaryColor }}>
                        {settings.brandName}
                      </div>
                    </div>
                    <div className="p-3 bg-gray-50 border-t border-gray-100">
                      <h4 className="font-semibold text-gray-900 text-xs mb-1 truncate">{settings.seoTitle}</h4>
                      <p className="text-gray-500 text-[10px] line-clamp-2 leading-relaxed mb-2">{settings.seoDesc}</p>
                      <div className="text-[9px] text-gray-400">squeegee.co.kr</div>
                    </div>
                  </div>
                </div>

              </div>
            )}

          </div>
        </div>

        {/* Sticky Action Footer for Server Sync */}
        <div className="bg-gray-50 border-t border-gray-100 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            <p className="text-xs text-gray-500 leading-relaxed text-left">
              편집 중인 모든 정보는 실시간 프리뷰에 우선 적용됩니다. 모바일 및 다른 디바이스에도 완전히 동일하게 동기화하려면 오른쪽 버튼을 클릭하여 서버에 영구 반영하십시오.
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-xl transition-all cursor-pointer"
            >
              대시보드 닫기
            </button>
            <button
              type="button"
              onClick={async () => {
                setIsSaving(true);
                const success = await onSaveToServer(settings, services, posts, inquiries);
                setIsSaving(false);
                if (success) {
                  alert('🎉 변경사항이 서버에 영구 저장되었으며, 모바일과 다른 기기에도 즉시 적용되었습니다!');
                } else {
                  alert('❌ 서버 저장에 실패했습니다. 네트워크 연결 상태를 확인해 주세요.');
                }
              }}
              disabled={isSaving}
              className="px-6 py-2 text-white text-xs font-extrabold rounded-xl shadow-md hover:shadow-lg transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              style={{ backgroundColor: settings.primaryColor }}
            >
              {isSaving ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>적용 중...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>확인 및 홈페이지 적용 (실시간 서버 동기화)</span>
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
