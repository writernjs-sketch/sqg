export interface WebsiteSettings {
  brandName: string;
  logoImage?: string;
  tagline: string;
  heroBadge: string;
  heroImage?: string;
  heroImages?: string[];
  heroCardTitle?: string;
  heroCardDesc?: string;
  phone: string;
  email: string;
  address: string;
  businessRegNo: string;
  ceoName: string;
  primaryColor: string; // Hex color code
  fontFamily: 'sans' | 'serif' | 'mono' | 'gmarket';
  aboutTitle: string;
  aboutText: string;
  seoTitle: string;
  seoDesc: string;
  seoKeywords: string;
  socialInstagram: string;
  socialBlog: string;
  socialYoutube: string;
  heroTitleLine1?: string;
  heroTitleLine2?: string;
  mailOrderRegNo?: string;
  workHours?: string;
  copyright?: string;
  contactTitle?: string;
  promise1Title?: string;
  promise1Desc?: string;
  promise2Title?: string;
  promise2Desc?: string;
  promise3Title?: string;
  promise3Desc?: string;
  brandQuote?: string;
  submitSuccessTitle?: string;
  submitSuccessDesc?: string;
  inquiryPlaceholder?: string;
  ctaTitle?: string;
  noticeBadge?: string;
  noticeTitle?: string;
  noticeDesc?: string;
  tipCategoryName?: string;
  servicesTitle?: string;
  servicesDesc?: string;
  serviceSubtext?: string;
  ctaDesc?: string;
}

export interface ServiceItem {
  id: string;
  title: string;
  desc: string;
  price: string;
  icon: string;
  image: string;
}

export interface PostItem {
  id: string;
  title: string;
  category: '공지사항' | '청소 팁' | '시공사례';
  content: string;
  createdAt: string;
  views: number;
  author: string;
  image?: string;
  images?: string[];
}

export interface InquiryItem {
  id: string;
  name: string;
  phone: string;
  serviceType: string;
  message: string;
  status: '대기중' | '상담완료' | '보류';
  createdAt: string;
}
