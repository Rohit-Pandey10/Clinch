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
  category: 'Organize' | 'Convert' | 'Edit' | 'Optimize' | 'Advanced' | 'General';
  howToTitle?: string;
  howToSteps?: SEOHowToStep[];
  faqs?: SEOFAQ[];
}

export const SITE_URL = APP_URL;
export const SITE_NAME = APP_NAME;
export { DEFAULT_OG_IMAGE };

function mapCategory(category: string): 'Organize' | 'Convert' | 'Edit' | 'Optimize' | 'Advanced' | 'General' {
  switch (category) {
    case 'organize':
      return 'Organize';
    case 'convert':
      return 'Convert';
    case 'edit':
      return 'Edit';
    case 'optimize-secure':
      return 'Optimize';
    default:
      return 'General';
  }
}

// 1. Home Route
const HOME_SEO: RouteSEOInfo = {
  title: 'Clinch — Free, Private PDF Tools in Your Browser',
  description: 'Merge, split, compress, convert, and edit PDFs directly in your browser. Free, offline-ready, and 100% private with zero file uploads to any server.',
  keywords: [
    'pdf tools',
    'free pdf editor',
    'compress pdf',
    'merge pdf',
    'split pdf',
    'convert pdf to word',
    'client-side pdf',
    'private pdf tools',
    'offline pdf',
    'pdf to jpg',
    'jpg to pdf',
    'protect pdf',
    'ocr pdf online',
    'excel to pdf',
    'powerpoint to pdf',
    'zero server uploads',
    'zero server upload pdf'
  ],
  canonical: `${APP_URL}/`,
  category: 'General',
  howToTitle: 'How to Use Clinch Private PDF Tools',
  howToSteps: [
    { name: 'Choose a PDF Tool', text: 'Select any tool from Organize, Convert, Edit, or Optimize & Secure categories.' },
    { name: 'Drop Your Document', text: 'Select or drop your PDF or document file directly into the tool window.' },
    { name: 'Process Locally & Download', text: 'Your file is modified in browser memory with zero cloud uploads. Download your finished document instantly.' }
  ],
  faqs: [
    {
      question: 'Are my files uploaded to any cloud server?',
      answer: 'Never. Clinch is built with client-side WebAssembly, PDF.js, and browser APIs. All file processing happens entirely inside your local device RAM.'
    },
    {
      question: 'Is Clinch completely free to use?',
      answer: 'Yes, 100% free with no subscriptions, no account creation, no watermarks, and no artificial daily limits.'
    },
    {
      question: 'Can Clinch work without internet?',
      answer: 'Yes! Clinch registers a Service Worker and functions as a Progressive Web App (PWA). Once loaded, core PDF manipulation tools work completely offline.'
    }
  ]
};

// 2. Info and Legal Routes
const INFO_SEO: Record<string, RouteSEOInfo> = {
  '/privacy': {
    title: 'Privacy Policy & Zero-Upload Guarantee — Clinch',
    description: 'Learn how Clinch protects your confidential documents with 100% in-browser processing, local WebAssembly execution, and zero cloud server uploads.',
    keywords: [
      'clinch privacy policy',
      'zero upload pdf',
      'client side privacy',
      'local document processing',
      'confidential pdf tools',
      'offline pdf security'
    ],
    canonical: `${APP_URL}/privacy`,
    category: 'General',
    faqs: [
      {
        question: 'Does Clinch transmit any document data over the network?',
        answer: 'No. All document operations execute strictly within local browser RAM. Zero bytes of your files or passwords ever leave your machine.'
      },
      {
        question: 'How can I verify that my files are processed locally?',
        answer: 'You can disconnect Wi-Fi or turn on Airplane mode; Clinch continues to work completely offline.'
      }
    ]
  },
  '/terms': {
    title: 'Terms of Service & MIT Open Source — Clinch',
    description: 'Read the Clinch terms of service. Free, open-source software licensed under MIT with local document processing and zero cloud server file storage.',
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
    description: 'Review open-source licenses and software credits powering Clinch. Built with pdf-lib, PDF.js, qpdf WASM, Tesseract.js, and browser Web Standards.',
    keywords: [
      'clinch open source licenses',
      'pdf-lib license',
      'pdf.js license',
      'qpdf license',
      'tesseract license'
    ],
    canonical: `${APP_URL}/licenses`,
    category: 'General'
  }
};

// 3. Compile Registry: Home + 21 Tools + Info Routes
export const SEO_DATA: Record<string, RouteSEOInfo> = {
  '/': HOME_SEO,
  ...Object.fromEntries(
    TOOLS.map((tool) => [
      tool.path,
      {
        title: tool.seo?.title || `${tool.name} — ${APP_NAME}`,
        description: tool.seo?.description || tool.description,
        keywords: tool.seo?.keywords || [tool.name.toLowerCase(), 'pdf tool'],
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
