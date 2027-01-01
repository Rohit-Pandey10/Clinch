import { APP_NAME, APP_URL, DEFAULT_OG_IMAGE } from '../config/brand';
import { TOOLS } from './tools';

export interface SEOHowToStep {
  name: string;
  text: string;
}

export interface SEOFAQ {
  question: string;
  answer: string;
}

export interface RouteSEOInfo {
  title: string;
  description: string;
  keywords: string[];
  canonical: string;
  category: 'Organize' | 'Convert' | 'Edit' | 'Optimize' | 'Images' | 'Advanced' | 'General';
  howToTitle?: string;
  howToSteps?: SEOHowToStep[];
  faqs?: SEOFAQ[];
  noindex?: boolean;
}

export const SITE_URL = APP_URL;
export const SITE_NAME = APP_NAME;
export { DEFAULT_OG_IMAGE };

function mapCategory(category: string): RouteSEOInfo['category'] {
  switch (category) {
    case 'organize':
      return 'Organize';
    case 'convert':
      return 'Convert';
    case 'edit':
      return 'Edit';
    case 'optimize-secure':
      return 'Optimize';
    case 'images':
      return 'Images';
    default:
      return 'General';
  }
}

// 1. Home Route
const HOME_SEO: RouteSEOInfo = {
  title: 'Free PDF Tools Online, Private and Offline | Clinch',
  description: 'Merge, split, compress and edit PDFs in your browser with Clinch. Free tools for documents, images and video, with no file uploads.',
  keywords: [
    'pdf tools',
    'free pdf editor',
    'compress pdf',
    'merge pdf',
    'split pdf',
    'pdf to word',
    'word to pdf',
    'excel to pdf',
    'pptx to pdf',
    'ocr pdf',
    'protect pdf',
    'image converter',
    'resize image',
    'compress image',
    'png to jpg',
    'jpg to webp',
    'avif to jpg',
    'strip exif',
    'heic to jpg',
    'pages to pdf',
    'keynote to pdf',
    'tiff to jpg',
    'icns to png',
    'video converter',
    'mov to mp4',
    'mp4 to gif',
    'mp4 to mp3',
    'offline file converter',
    'zero upload converter',
    'client-side wasm'
  ],
  canonical: `${APP_URL}/`,
  category: 'General',
  howToTitle: 'How to Convert and Edit Files Locally with Clinch',
  howToSteps: [
    { name: 'Pick a Tool', text: 'Select any PDF, Office, Image, Mac File, or Video tool from the top bar or press Cmd/Ctrl+K.' },
    { name: 'Drop Your File', text: 'Drop your document, photo, or video clip directly into the browser window — nothing is uploaded.' },
    { name: 'Process Locally & Download', text: 'Clinch runs WebAssembly and Web Workers inside your local RAM with generous desktop limits. Download immediately.' }
  ],
  faqs: [
    {
      question: 'Are my files uploaded to any cloud server?',
      answer: 'Never. Clinch processes PDF, Office, image, Mac, and video files exclusively inside your browser using WebAssembly and Web Workers with zero uploads.'
    },
    {
      question: 'Is Clinch completely free to use?',
      answer: 'Yes, 100% free and MIT open source — no accounts, no subscriptions, no watermarks, and no daily quotas.'
    },
    {
      question: 'What file types does Clinch support?',
      answer: 'PDF, DOCX, XLSX/XLS/CSV, PPTX, JPG, JPEG, PNG, WebP, AVIF, BMP, ICO, SVG, HEIC, HEIF, TIFF, Pages, Numbers, Keynote, ICNS, MP4, MOV, WebM, MKV, AVI, GIF, MP3, M4A, and WAV.'
    },
    {
      question: 'Can Clinch work offline?',
      answer: 'Yes. Clinch registers a Service Worker as an offline-first PWA. Once loaded, core tools continue to work with Wi-Fi off.'
    }
  ]
};

// 2. Info and Legal Routes
const INFO_SEO: Record<string, RouteSEOInfo> = {
  '/all-tools': {
    title: 'All PDF and File Tools — Clinch',
    description: 'Browse Clinch PDF, document, image and video tools. Process files privately in your browser without uploading them.',
    keywords: ['pdf tools', 'file tools', 'clinch tools'],
    canonical: `${APP_URL}/all-tools`,
    category: 'General',
  },
  '/recent': {
    title: 'Recent Operations — Clinch',
    description: 'View operations saved on this device.',
    keywords: [],
    canonical: `${APP_URL}/recent`,
    category: 'General',
    noindex: true,
  },
  '/settings': {
    title: 'Settings and Appearance — Clinch',
    description: 'Manage Clinch appearance and local settings.',
    keywords: [],
    canonical: `${APP_URL}/settings`,
    category: 'General',
    noindex: true,
  },
  '/privacy': {
    title: 'Privacy Policy & Zero-Upload Guarantee — Clinch',
    description: 'Learn how Clinch protects your confidential documents, photos, and videos with 100% in-browser processing, strict CSP, and zero cloud uploads.',
    keywords: [
      'clinch privacy policy',
      'zero upload pdf',
      'client side privacy',
      'local document processing',
      'offline video converter privacy',
      'offline pdf security'
    ],
    canonical: `${APP_URL}/privacy`,
    category: 'General',
    faqs: [
      {
        question: 'Does Clinch transmit any document data over the network?',
        answer: 'No. All document, image, Mac, and video operations execute strictly inside local browser memory. Zero bytes of your files or passwords leave your machine.'
      },
      {
        question: 'How can I verify that my files are processed locally?',
        answer: 'Disconnect Wi-Fi or turn on Airplane mode; Clinch continues to process files completely offline.'
      }
    ]
  },
  '/terms': {
    title: 'Terms of Service & MIT Open Source — Clinch',
    description: 'Read the Clinch terms of service. Free, open-source software licensed under MIT with local file processing and zero cloud storage.',
    keywords: [
      'clinch terms of service',
      'mit license pdf',
      'open source pdf tools',
      'free pdf software terms'
    ],
    canonical: `${APP_URL}/terms`,
    category: 'General'
  },
  '/licenses': {
    title: 'Open Source Software Licenses & Credits — Clinch',
    description: 'Review open-source licenses and software credits powering Clinch: pdf-lib, PDF.js, qpdf WASM, FFmpeg WASM (MIT), Tesseract.js, heic2any, and utif2.',
    keywords: [
      'clinch open source licenses',
      'pdf-lib license',
      'ffmpeg wasm mit',
      'qpdf license',
      'tesseract license'
    ],
    canonical: `${APP_URL}/licenses`,
    category: 'General'
  }
};

// 3. Compile Registry: Home + 27 Tools + Info Routes
export const SEO_DATA: Record<string, RouteSEOInfo> = {
  '/': HOME_SEO,
  ...Object.fromEntries(
    TOOLS.map((tool) => [
      tool.path,
      {
        title: tool.seo?.title || `${tool.name} — ${APP_NAME}`,
        description: tool.seo?.description || tool.description,
        keywords: tool.seo?.keywords || [tool.name.toLowerCase(), 'local file tool'],
        canonical: `${APP_URL}${tool.path}`,
        category: mapCategory(tool.category),
        howToTitle: tool.seo?.howToTitle,
        howToSteps: tool.seo?.howToSteps,
        faqs: tool.seo?.faqs,
      } as RouteSEOInfo,
    ])
  ),
  ...INFO_SEO,
};
