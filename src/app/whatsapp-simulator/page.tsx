'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Send,
  Mic,
  Camera,
  CheckCheck,
  X,
  ChevronLeft,
  ChevronDown,
  Scissors,
  Plus,
  Trash2,
  Crop,
  FileText,
  Sparkles,
  Phone,
  ShieldCheck,
  Code2,
  Database,
  Check,
  Volume2,
  Play,
  Pause,
  User,
  MapPin,
} from 'lucide-react';
import { FreeFormCropModal } from '@/components/FreeFormCropModal';

type FlowScreenId =
  | 'WELCOME_CUSTOMER'
  | 'GARMENT_STYLE'
  | 'FRONT_NECK'
  | 'BACK_NECK'
  | 'SLEEVE_DESIGN'
  | 'HOOK_FASTENING'
  | 'FABRIC_MATERIAL'
  | 'SAMPLE_GARMENT'
  | 'DELIVERY_CONFIRM';

type PhotoSection =
  | 'FRONT_NECK'
  | 'BACK_NECK'
  | 'SLEEVE_HOOK'
  | 'FABRIC_MATERIAL'
  | 'SAMPLE_GARMENT';

interface UploadedPhoto {
  id: string;
  section: PhotoSection;
  originalUrl: string;
  croppedUrl: string;
}

interface VoiceNoteItem {
  id: string;
  section: PhotoSection | 'GENERAL';
  durationSec: number;
  transcript: string;
  audioDataUrl?: string;
}

interface DraftOutfit {
  id: string;
  sequence: number;
  garmentType: string;
  addOns: string[];
  frontNeckStyle: string;
  frontNeckCustom?: string;
  frontNeckNotes?: string;
  backNeckStyle: string;
  backNeckCustom?: string;
  backNeckNotes?: string;
  sleeveLength: string;
  sleeveCustom?: string;
  hookPlacement: string;
  hookCustom?: string;
  sleeveNotes?: string;
  hookNotes?: string;
  urgency: 'NORMAL' | 'URGENT';
  styleNotes: string;
  fabricRemarks?: string;
  sampleGarmentRemarks?: string;
  specialFitInstructions?: string;
  photos: UploadedPhoto[];
  voiceNotes: VoiceNoteItem[];
  deliveryDate: string;
}

interface ChatMessage {
  id: string;
  sender: 'customer' | 'bot' | 'system';
  text?: string;
  time: string;
  buttons?: { id: string; label: string }[];
  flowCta?: { label: string; title: string };
  carouselItems?: {
    id: string;
    handle?: string;
    title: string;
    sku?: string;
    price?: string;
    imageUrl: string;
    description?: string;
    category: string;
  }[];
  outfitsSnapshot?: DraftOutfit[];
  documentUrl?: string;
  documentLabel?: string;
}

const GARMENT_OPTIONS = [
  { id: 'BRIDAL_BLOUSE', title: 'Bridal Blouse' },
  { id: 'DESIGNER_BLOUSE', title: 'Designer Blouse' },
  { id: 'SIMPLE_BLOUSE', title: 'Simple Blouse' },
  { id: 'KURTI', title: 'Kurti / Kurta' },
  { id: 'SALWAR', title: 'Salwar / Chudithar' },
  { id: 'LEHENGA', title: 'Lehenga' },
  { id: 'GOWN', title: 'Dress / Gown' },
];

const FRONT_NECK_OPTIONS = [
  { id: 'CLOSE_NECK', title: 'Close Neck', img: '/blouse_necks/clean_close_neck.png' },
  { id: 'COLLAR_NECK', title: 'Collar Neck', img: '/blouse_necks/clean_collar_neck.png' },
  { id: 'HIGH_NECK', title: 'High Neck', img: '/blouse_necks/clean_high_neck.png' },
  { id: 'BOAT_NECK', title: 'Boat Neck', img: '/blouse_necks/clean_boat_neck.png' },
  { id: 'NORMAL_NECK', title: 'Normal Neck', img: '/blouse_necks/clean_normal_neck.png' },
  { id: 'OTHERS', title: 'Others', img: '/blouse_necks/clean_others_neck.png' },
];

const BACK_NECK_OPTIONS = [
  { id: 'BACK_BOAT', title: 'Boat Neck', img: '/blouse_necks/back_boat_neck.png' },
  { id: 'BACK_HIGH', title: 'High Neck', img: '/blouse_necks/back_high_neck.png' },
  { id: 'BACK_NORMAL', title: 'Normal Neck', img: '/blouse_necks/back_normal_neck.png' },
  { id: 'BACK_POT', title: 'Pot Neck', img: '/blouse_necks/back_pot_neck.png' },
  { id: 'BACK_SQUARE', title: 'Square Neck', img: '/blouse_necks/back_square_neck.png' },
  { id: 'OTHERS', title: 'Others', img: '/blouse_necks/back_others_neck.png' },
];

const SLEEVE_OPTIONS = [
  { id: 'ELBOW', title: 'Elbow Length', sub: 'Standard 10-11 inch' },
  { id: 'SHORT', title: 'Short Sleeve (4-5 inch)', sub: 'Classic traditional' },
  { id: 'THREE_FOURTH', title: '3/4th Sleeve', sub: 'Graceful 14-16 inch' },
  { id: 'FULL', title: 'Full Sleeve', sub: 'Wrist length 20-22 inch' },
  { id: 'PUFF', title: 'Puff Sleeve', sub: 'Pleated shoulder' },
  { id: 'SLEEVELESS', title: 'Sleeveless', sub: 'Clean armhole' },
  { id: 'OTHERS', title: 'Others', sub: 'Custom sleeve cut' },
];

const HOOK_OPTIONS = [
  { id: 'FRONT_HOOK', title: 'Front Hook', sub: 'Standard front placket' },
  { id: 'BACK_HOOK', title: 'Back Hook', sub: 'Clean seamless front' },
  { id: 'SIDE_ZIP', title: 'Side Concealed Zipper', sub: 'Invisible side zip' },
  { id: 'SIDE_HOOK', title: 'Side Hook', sub: 'Traditional side hooks' },
  { id: 'OTHERS', title: 'Others', sub: 'Custom fastening / opening' },
];

const TERMS_LIST = [
  'Measurements will be verified in person or via sample garment at our boutique.',
  'Custom embroidery, Aari work, or bridal finishing requires 7–14 working days.',
  'Minor fitting alterations within 7 days of delivery are complimentary.',
  '50% advance payment confirms your production slot and delivery date.',
];

const STEP_LABELS: { id: FlowScreenId; num: number; label: string }[] = [
  { id: 'WELCOME_CUSTOMER', num: 1, label: 'Details' },
  { id: 'GARMENT_STYLE', num: 2, label: 'Garment' },
  { id: 'FRONT_NECK', num: 3, label: 'Front Neck' },
  { id: 'BACK_NECK', num: 4, label: 'Back Neck' },
  { id: 'SLEEVE_DESIGN', num: 5, label: 'Sleeve Design' },
  { id: 'HOOK_FASTENING', num: 6, label: 'Hook & Fastening' },
  { id: 'FABRIC_MATERIAL', num: 7, label: 'Fabric / Saree' },
  { id: 'SAMPLE_GARMENT', num: 8, label: 'Sample Garment' },
  { id: 'DELIVERY_CONFIRM', num: 9, label: 'Review & Submit' },
];

function getTodayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function createEmptyOutfit(seq: number): DraftOutfit {
  return {
    id: `OUTFIT-${String(seq).padStart(2, '0')}`,
    sequence: seq,
    garmentType: 'BRIDAL_BLOUSE',
    addOns: [],
    frontNeckStyle: '',
    backNeckStyle: '',
    sleeveLength: '',
    hookPlacement: '',
    urgency: 'NORMAL',
    styleNotes: '',
    photos: [],
    voiceNotes: [],
    deliveryDate: '',
  };
}

function nowTime() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function renderWhatsAppText(text: string) {
  const parts = text.split(/(\*[^*]+\*|_[^_]+_)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(1, -1)}
        </strong>
      );
    }
    if (part.startsWith('_') && part.endsWith('_') && part.length > 2) {
      return (
        <em key={idx} className="italic text-[#4A5568]">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export default function WhatsAppSimulatorPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'sys-1',
      sender: 'system',
      text: 'End-to-end encrypted • The Inba WhatsApp Flow Sandbox',
      time: nowTime(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [showJsonInspector, setShowJsonInspector] = useState(true);

  // Customer DB pre-fill
  const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3021';
  const [customerDbId] = useState('CU01');
  const [waPhone, setWaPhone] = useState('919843381333');
  const [customerName, setCustomerName] = useState('');
  const [customerCity, setCustomerCity] = useState('');
  const [isDirectMode, setIsDirectMode] = useState(false);
  const [directView, setDirectView] = useState<'order' | 'orders' | 'catalog'>('order');
  const [directSubmittedOrder, setDirectSubmittedOrder] = useState<string | null>(null);
  const [redirectCountdown, setRedirectCountdown] = useState<number>(3);
  const boutiqueWaDigits = (process.env.NEXT_PUBLIC_BOUTIQUE_WHATSAPP_NUMBER || '919843381333').replace(/\D/g, '');
  const compressImageDataUrl = useCallback(
    (dataUrl: string, maxDim = 1280, quality = 0.78): Promise<string> =>
      new Promise((resolve) => {
        if (!dataUrl || !dataUrl.startsWith('data:image/') || dataUrl.length < 220_000) {
          resolve(dataUrl);
          return;
        }
        const img = new Image();
        img.onload = () => {
          try {
            let { width, height } = img;
            if (width > maxDim || height > maxDim) {
              const scale = maxDim / Math.max(width, height);
              width = Math.round(width * scale);
              height = Math.round(height * scale);
            }
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              resolve(dataUrl);
              return;
            }
            ctx.drawImage(img, 0, 0, width, height);
            const compressed = canvas.toDataURL('image/jpeg', quality);
            resolve(compressed && compressed.length < dataUrl.length ? compressed : dataUrl);
          } catch {
            resolve(dataUrl);
          }
        };
        img.onerror = () => resolve(dataUrl);
        img.src = dataUrl;
      }),
    [],
  );

  const returnToWhatsApp = useCallback(() => {
    if (typeof window === 'undefined') return;
    window.location.href = `https://wa.me/${boutiqueWaDigits}`;
  }, [boutiqueWaDigits]);
  const [directNotice, setDirectNotice] = useState<string | null>(null);
  const [catalogCategory, setCatalogCategory] = useState<'Pattern Blouse' | 'Embroidery Blouse'>('Pattern Blouse');
  const [catalogPriceTier, setCatalogPriceTier] = useState<'all' | 'under_3k' | 'under_5k' | 'under_7k' | 'under_10k' | 'above_10k'>('all');
  const [catalogItems, setCatalogItems] = useState<any[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [cancellingOrderId, setCancellingOrderId] = useState<number | null>(null);
  const [expandedMyOrderId, setExpandedMyOrderId] = useState<number | null>(null);
  const [serviceType, setServiceType] = useState<'STITCHING' | 'ALTERATION'>('STITCHING');
  const [confirmedOrderNumber, setConfirmedOrderNumber] = useState<string | null>(null);
  const [submittingEnquiry, setSubmittingEnquiry] = useState(false);
  const [lastOutboxId, setLastOutboxId] = useState(0);
  const [humanHandoff, setHumanHandoff] = useState(false);
  const [botConfig, setBotConfig] = useState<any>(null);
  const [outfitOptions, setOutfitOptions] = useState<{ id: string; title: string }[]>(GARMENT_OPTIONS);
  const [carouselLimit, setCarouselLimit] = useState<Record<string, number>>({});

  // Standalone Design Enquiry Form state (from Pattern / Embroidery Carousel)
  const [designEnquiryItem, setDesignEnquiryItem] = useState<{
    id: string;
    handle?: string;
    title: string;
    sku?: string;
    price?: string;
    imageUrl: string;
    description?: string;
    category: string;
  } | null>(null);
  const [enquiryNotes, setEnquiryNotes] = useState('');
  const [enquiryPhotos, setEnquiryPhotos] = useState<{ id: string; originalUrl: string; dataUrl: string }[]>([]);
  const [enquiryVoices, setEnquiryVoices] = useState<{ id: string; durationSec: number; transcript: string; audioDataUrl?: string }[]>([]);
  const [recordingEnquiryVoice, setRecordingEnquiryVoice] = useState(false);
  const [transcribingEnquiryVoice, setTranscribingEnquiryVoice] = useState(false);
  const [submittingDesignEnquiry, setSubmittingDesignEnquiry] = useState(false);
  const enquiryRecorderRef = useRef<MediaRecorder | null>(null);
  const enquiryChunksRef = useRef<Blob[]>([]);

  const loadCustomerOrders = async (phoneArg?: string) => {
    const targetPhone = (phoneArg || waPhone || '').replace(/\D/g, '');
    if (!targetPhone) return;
    setLoadingChangeOrders(true);
    try {
      const res = await fetch(
        `${API_BASE}/api/whatsapp/simulator/customer-orders?phone=${encodeURIComponent(targetPhone)}`,
      );
      const rows = await res.json();
      setChangeOrders(Array.isArray(rows) ? rows : []);
    } catch {
      setChangeOrders([]);
    } finally {
      setLoadingChangeOrders(false);
    }
  };

  const loadCatalogItems = async (categoryArg: 'Pattern Blouse' | 'Embroidery Blouse') => {
    setLoadingCatalog(true);
    const catalogBase =
      process.env.NEXT_PUBLIC_INBA_CATALOG_URL ||
      (typeof window !== 'undefined' && window.location.hostname === 'localhost'
        ? 'http://localhost:3002'
        : 'https://admin.theinba.com');
    try {
      const res = await fetch(
        `${catalogBase}/api/products?category=${encodeURIComponent(categoryArg)}&limit=60`,
      );
      const products = await res.json();
      const items = (Array.isArray(products) ? products : [])
        .filter((p: any) => p.image_url || p.images?.[0])
        .map((p: any) => {
          const numericPrice = p.price && Number(p.price) > 0 ? Number(p.price) : 0;
          return {
            id: String(p.id),
            handle: p.handle || '',
            title: p.title || p.name || categoryArg,
            sku: p.sku || p.display_id || '',
            numericPrice,
            price: numericPrice > 0 ? `₹${numericPrice.toLocaleString('en-IN')}` : 'Custom Quote',
            imageUrl: p.image_url || p.images?.[0],
            description: p.description || '',
            category: categoryArg,
          };
        });
      setCatalogItems(items);
    } catch {
      setCatalogItems([]);
    } finally {
      setLoadingCatalog(false);
    }
  };

  const handleCancelCustomerOrder = async (ord: any) => {
    if (cancellingOrderId) return;
    if (
      typeof window !== 'undefined' &&
      !window.confirm(`Cancel ${ord.order_number}? Our boutique team will be notified.`)
    ) {
      return;
    }
    setCancellingOrderId(ord.order_id);
    try {
      const res = await fetch(`${API_BASE}/api/whatsapp/simulator/cancel-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          wa_phone: waPhone,
          order_id: ord.order_id,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setDirectNotice(`Cancelled ${ord.order_number}. Confirmation sent to WhatsApp.`);
        await loadCustomerOrders(waPhone);
      } else {
        alert(data.error || 'Failed to cancel order');
      }
    } finally {
      setCancellingOrderId(null);
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const pPhone = params.get('phone');
      const pName = params.get('name');
      const pMode = params.get('mode');
      const pView = params.get('view');
      const pCat = params.get('category');
      const pTier = params.get('priceTier');
      const cleanPhone = pPhone ? pPhone.replace(/\D/g, '') : '';
      if (cleanPhone) {
        setWaPhone(cleanPhone);
        void fetch(`${API_BASE}/api/whatsapp/simulator/customer?phone=${encodeURIComponent(cleanPhone)}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (data?.found) {
              if (data.name) setCustomerName(data.name);
              setCustomerCity(data.location || '');
            }
          })
          .catch(() => undefined);
      }
      if (pName) setCustomerName(pName);
      if (pMode === 'direct') {
        setIsDirectMode(true);
        setShowJsonInspector(false);
        if (pView === 'orders') {
          setDirectView('orders');
          setFlowOpen(false);
          void loadCustomerOrders(cleanPhone || waPhone);
        } else if (pView === 'catalog') {
          const cat: 'Pattern Blouse' | 'Embroidery Blouse' =
            pCat && pCat.toLowerCase().includes('embroidery')
              ? 'Embroidery Blouse'
              : 'Pattern Blouse';
          const validTiers = ['all', 'under_3k', 'under_5k', 'under_7k', 'under_10k', 'above_10k'] as const;
          const tier = validTiers.includes(pTier as any)
            ? (pTier as typeof catalogPriceTier)
            : 'all';
          setCatalogCategory(cat);
          setCatalogPriceTier(tier);
          setDirectView('catalog');
          setFlowOpen(false);
          void loadCatalogItems(cat);
        } else {
          setDirectView('order');
          setFlowOpen(true);
        }
      }
    }
    fetch(`${API_BASE}/api/whatsapp/admin/config`)
      .then((r) => r.json())
      .then((cfg) => {
        if (cfg && Array.isArray(cfg.menu_buttons)) {
          setBotConfig(cfg);
        }
      })
      .catch(() => {});
    fetch(`${API_BASE}/api/whatsapp/simulator/outfits`)
      .then((r) => r.json())
      .then((rows) => {
        if (Array.isArray(rows) && rows.length > 0) {
          setOutfitOptions(rows);
          setOutfits((prev) =>
            prev.map((o, i) =>
              i === 0 && !rows.some((opt: any) => opt.id === o.garmentType)
                ? { ...o, garmentType: rows[0].id }
                : o,
            ),
          );
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [API_BASE]);

  const getLiveMenuButtons = () => {
    const fallback = [
      { id: 'NEW_ORDER', label: 'New Stitching Order' },
      { id: 'ORDER_CHANGE', label: 'Request Order Change' },
      { id: 'LOCATION', label: 'Boutique Location' },
      { id: 'CATALOGS', label: 'Pattern & Embroidery Catalogs' },
      { id: 'WEBSITE', label: 'Website & Online Orders' },
      { id: 'HANDOFF', label: 'Talk to Our Team' },
    ];
    if (!botConfig?.menu_buttons?.length) return fallback;
    const enabled = botConfig.menu_buttons
      .filter((b: any) => b.enabled !== false)
      .map((b: any) => ({ id: b.id, label: b.label }));
    if (!enabled.some((b: any) => b.id === 'ORDER_CHANGE')) {
      enabled.splice(1, 0, { id: 'ORDER_CHANGE', label: 'Request Order Change' });
    }
    return enabled;
  };

  // Multi-outfit tab state
  const [outfits, setOutfits] = useState<DraftOutfit[]>([createEmptyOutfit(1)]);
  const [activeOutfitIdx, setActiveOutfitIdx] = useState(0);
  const [flowOpen, setFlowOpen] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [confirmRemoveOutfitIdx, setConfirmRemoveOutfitIdx] = useState<number | null>(null);
  const [flowScreen, setFlowScreen] = useState<FlowScreenId>('WELCOME_CUSTOMER');
  const [pendingDraft, setPendingDraft] = useState<any | null>(null);
  const [draftCheckedKey, setDraftCheckedKey] = useState<string>('');

  const getDraftKey = useCallback((phone: string) => {
    const l10 = (phone || '').replace(/\D/g, '').slice(-10) || 'guest';
    return `sewvee_wa_draft_${l10}`;
  }, []);

  // Detect unfinished draft when opening the stitching flow
  useEffect(() => {
    if (typeof window === 'undefined' || !flowOpen || directSubmittedOrder) return;
    const key = getDraftKey(waPhone);
    if (draftCheckedKey === key) return;
    setDraftCheckedKey(key);
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      const ageMs = Date.now() - Number(parsed?.savedAt || 0);
      if (ageMs > 7 * 24 * 60 * 60 * 1000) {
        window.localStorage.removeItem(key);
        return;
      }
      const hasProgress =
        (parsed?.flowScreen && parsed.flowScreen !== 'WELCOME_CUSTOMER') ||
        (Array.isArray(parsed?.outfits) && parsed.outfits.length > 1) ||
        Boolean(parsed?.outfits?.[0]?.photos?.length) ||
        Boolean(parsed?.outfits?.[0]?.voiceNotes?.length);
      if (hasProgress) {
        setPendingDraft(parsed);
      }
    } catch {
      // ignore corrupted draft
    }
  }, [flowOpen, directSubmittedOrder, waPhone, draftCheckedKey, getDraftKey]);

  // Auto-save progress on every step/change
  useEffect(() => {
    if (typeof window === 'undefined' || !flowOpen || directSubmittedOrder || pendingDraft) return;
    const hasProgress =
      flowScreen !== 'WELCOME_CUSTOMER' ||
      outfits.length > 1 ||
      Boolean(outfits[0]?.photos?.length) ||
      Boolean(outfits[0]?.voiceNotes?.length);
    if (!hasProgress) return;

    const timer = setTimeout(() => {
      const key = getDraftKey(waPhone);
      const draftPayload = {
        outfits,
        activeOutfitIdx,
        flowScreen,
        customerName,
        customerCity,
        serviceType,
        savedAt: Date.now(),
      };
      try {
        window.localStorage.setItem(key, JSON.stringify(draftPayload));
      } catch {
        // Fallback: save selections without heavy media if localStorage quota is full
        try {
          const lightOutfits = outfits.map((o) => ({
            ...o,
            photos: [],
            voiceNotes: o.voiceNotes.map((v) => ({ ...v, audioDataUrl: '' })),
          }));
          window.localStorage.setItem(
            key,
            JSON.stringify({ ...draftPayload, outfits: lightOutfits }),
          );
        } catch {
          // ignore
        }
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [flowOpen, directSubmittedOrder, pendingDraft, outfits, activeOutfitIdx, flowScreen, customerName, customerCity, serviceType, waPhone, getDraftKey]);

  // Auto-redirect countdown (3 -> 2 -> 1 -> WhatsApp) after direct submission
  useEffect(() => {
    if (!isDirectMode || !directSubmittedOrder) return;
    setRedirectCountdown(3);
    const iv = setInterval(() => {
      setRedirectCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(iv);
          returnToWhatsApp();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [isDirectMode, directSubmittedOrder, returnToWhatsApp]);

  // Warn before closing/leaving tab while an order flow is in progress
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!flowOpen || directSubmittedOrder) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [flowOpen, directSubmittedOrder]);
  const [flowTerms, setFlowTerms] = useState(false);
  const [highlightTerms, setHighlightTerms] = useState(false);
  const termsCheckboxRef = useRef<HTMLLabelElement | null>(null);
  const [readyToConfirm, setReadyToConfirm] = useState(false);

  // Post-confirmation Order Change / Correction state
  const [changeOpen, setChangeOpen] = useState(false);
  const [changeStep, setChangeStep] = useState<1 | 2 | 3>(1);
  const [loadingChangeOrders, setLoadingChangeOrders] = useState(false);
  const [changeOrders, setChangeOrders] = useState<any[]>([]);
  const [selectedChangeOrderId, setSelectedChangeOrderId] = useState<number | null>(null);
  const [selectedChangeOutfitId, setSelectedChangeOutfitId] = useState<number | null>(null);
  const [changeNotes, setChangeNotes] = useState('');
  const [changePhotos, setChangePhotos] = useState<{ id: string; originalUrl: string; dataUrl: string }[]>([]);
  const [changeVoices, setChangeVoices] = useState<{ id: string; durationSec: number; transcript: string; audioDataUrl?: string }[]>([]);
  const [recordingChangeVoice, setRecordingChangeVoice] = useState(false);
  const [transcribingChangeVoice, setTranscribingChangeVoice] = useState(false);
  const [submittingChange, setSubmittingChange] = useState(false);
  const changeRecorderRef = useRef<MediaRecorder | null>(null);
  const changeChunksRef = useRef<Blob[]>([]);

  // Crop queue (auto pop-up on upload + re-crop)
  const [pendingCrop, setPendingCrop] = useState<{
    section: PhotoSection;
    originalUrl: string;
    existingPhotoId?: string;
    isChangePhoto?: boolean;
    isEnquiryPhoto?: boolean;
  } | null>(null);

  // Real mic + ElevenLabs Scribe v3 voice recorder state
  const [recordingSection, setRecordingSection] = useState<PhotoSection | null>(null);
  const [transcribingSection, setTranscribingSection] = useState<PhotoSection | null>(null);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordingSecondsRef = useRef(0);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const flowBodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (flowBodyRef.current) {
      flowBodyRef.current.scrollTop = 0;
    }
  }, [flowScreen, activeOutfitIdx, flowOpen]);

  // Poll backend outbox for Invoice PDF / confirmation once enquiry is submitted
  useEffect(() => {
    if (!confirmedOrderNumber) return;
    const timer = setInterval(async () => {
      try {
        const res = await fetch(
          `${API_BASE}/api/whatsapp/simulator/outbox?phone=${waPhone}&afterId=${lastOutboxId}`,
        );
        if (!res.ok) return;
        const data = await res.json();
        const msgs = Array.isArray(data?.messages) ? data.messages : [];
        if (msgs.length > 0) {
          let maxId = lastOutboxId;
          for (const m of msgs) {
            if (m.id > maxId) maxId = m.id;
            const fullMediaUrl =
              m.media_url && !m.media_url.startsWith('http')
                ? `${API_BASE}${m.media_url.startsWith('/') ? '' : '/'}${m.media_url}`
                : m.media_url || undefined;
            pushMessage({
              sender: 'bot',
              text: m.content_summary,
              documentUrl: fullMediaUrl,
              documentLabel: fullMediaUrl ? 'View / Download Invoice PDF' : undefined,
            });
          }
          setLastOutboxId(maxId);
        }
      } catch {
        // Ignore transient polling errors
      }
    }, 4000);
    return () => clearInterval(timer);
  }, [confirmedOrderNumber, lastOutboxId, API_BASE, waPhone]);

  const activeOutfit = outfits[activeOutfitIdx] || outfits[0];

  const updateActiveOutfit = (patch: Partial<DraftOutfit>) => {
    setOutfits((prev) =>
      prev.map((o, idx) => (idx === activeOutfitIdx ? { ...o, ...patch } : o)),
    );
  };

  const pushMessage = (msg: Omit<ChatMessage, 'id' | 'time'>) => {
    setMessages((prev) => [
      ...prev,
      { ...msg, id: `${Date.now()}-${Math.random()}`, time: nowTime() },
    ]);
  };

  const handleSendText = (overrideText?: string) => {
    const text = (overrideText ?? inputText).trim();
    if (!text) return;
    if (!overrideText) setInputText('');

    pushMessage({ sender: 'customer', text });

    const wantsBotResume = /^(hi|hello|hey|menu|start|new order|vanakkam|வணக்கம்)$/i.test(text);
    if (humanHandoff && !wantsBotResume) {
      setTimeout(() => {
        pushMessage({
          sender: 'bot',
          text: 'Our boutique stylist has received your message and will reply shortly via Staff Dashboard.',
          buttons: [{ id: 'RESUME_BOT', label: '🤖 Resume Automated Assistant' }],
        });
      }, 280);
      return;
    }
    if (humanHandoff && wantsBotResume) {
      setHumanHandoff(false);
    }

    void (async () => {
      try {
        const res = await fetch(`${API_BASE}/api/whatsapp/ai/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: text, customerName }),
        });
        const ai = await res.json();
        if (ai?.action === 'HANDOFF_TEAM') {
          setHumanHandoff(true);
        }

        pushMessage({
          sender: 'bot',
          text:
            ai?.action === 'SHOW_MENU' && botConfig?.welcome_greeting
              ? botConfig.welcome_greeting
              : ai?.replyText || `Welcome to *The Inba*, *${customerName}*! How can we help you today?`,
          ...(ai?.action === 'SHOW_MENU'
            ? {
                buttons: getLiveMenuButtons(),
              }
            : {}),
          ...(ai?.action === 'LAUNCH_ORDER_FLOW'
            ? {
                flowCta: {
                  label: 'Start Order',
                  title: 'The Inba - Stitching Order Flow',
                },
              }
            : {}),
        });
      } catch {
        pushMessage({
          sender: 'bot',
          text: botConfig?.welcome_greeting || `Welcome to *The Inba*, *${customerName}*! How can we help you today?`,
          buttons: getLiveMenuButtons(),
        });
      }
    })();
  };

  const handleButtonClick = (id: string, label: string) => {
    pushMessage({ sender: 'customer', text: label });

    const matchedBtn = botConfig?.menu_buttons?.find((b: any) => b.id === id);
    if (matchedBtn || ['NEW_ORDER', 'ORDER_CHANGE', 'LOCATION', 'CATALOGS', 'WEBSITE', 'HANDOFF'].includes(id)) {
      fetch(`${API_BASE}/api/whatsapp/admin/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventType: 'MENU_CLICK', eventKey: id, waPhone }),
      }).catch(() => {});
    }

    if (id === 'RESUME_BOT') {
      setHumanHandoff(false);
      setTimeout(() => {
        pushMessage({
          sender: 'bot',
          text: `Automated assistant resumed! How can I help you today, *${customerName}*?`,
          buttons: getLiveMenuButtons(),
        });
      }, 250);
      return;
    }

    if (id === 'ORDER_CHANGE') {
      setChangeOpen(true);
      setChangeStep(1);
      setLoadingChangeOrders(true);
      setSelectedChangeOrderId(null);
      setSelectedChangeOutfitId(null);
      setChangeNotes('');
      setChangePhotos([]);
      setChangeVoices([]);
      fetch(`${API_BASE}/api/whatsapp/simulator/customer-orders?phone=${encodeURIComponent(waPhone)}`)
        .then((r) => r.json())
        .then((list) => {
          setChangeOrders(Array.isArray(list) ? list : []);
        })
        .catch(() => setChangeOrders([]))
        .finally(() => setLoadingChangeOrders(false));
      return;
    }

    if (id === 'EDIT_FLOW') {
      setFlowScreen('DELIVERY_CONFIRM');
      setFlowOpen(true);
      return;
    }

    if (id === 'LOCATION' || matchedBtn?.action === 'LOCATION' || matchedBtn?.action === 'TIMINGS') {
      const loc =
        botConfig?.boutique_location ||
        'RNR Complex, 10 A, Opp. to Annamar Petrol Bunk, Erode, Tamil Nadu – 638002\nhttps://maps.google.com/?q=The+Inba+Boutique+RNR+Complex+Erode+638002';
      const tim =
        botConfig?.boutique_timings ||
        '10:00 AM – 6:30 PM (Lunch Break: 2:00 – 3:00 PM) | Sunday Holiday';
      const prefix = matchedBtn?.replyText?.trim() ? `${matchedBtn.replyText.trim()}\n\n` : '';
      setTimeout(() => {
        pushMessage({
          sender: 'bot',
          text: `${prefix}📍 *The Inba Boutique and Designer Studio*\n${loc}\n\n🕒 *Shop Timings:*\n${tim}\n\n📞 *Call / WhatsApp:* 98433 81333`,
        });
      }, 280);
      return;
    }

    if (matchedBtn?.action === 'PRICE_GUIDE') {
      const pg = botConfig?.pricing_guide || {};
      const prefix = matchedBtn?.replyText?.trim() ? `${matchedBtn.replyText.trim()}\n\n` : '';
      setTimeout(() => {
        pushMessage({
          sender: 'bot',
          text:
            `${prefix}*The Inba Boutique — Price Card*\n\n` +
            `*Blouse Collection*\n${pg.simpleBlouse || 'Normal Blouse: ₹350 | Lining Blouse: ₹700 | Princess Cut: ₹800'}\n\n` +
            `*Other Stitching*\n${pg.patternDesignerBlouse || 'Chudi: ₹700 | Tops: ₹350 | Gown: ₹1,500'}\n\n` +
            `*Add-ons & Embroidery*\n${pg.aariEmbroidery || 'Aari Embroidery Blouse: ₹1,200 onwards | Falls: ₹150'}\n\n` +
            `*Custom Note*\n${pg.zardosiBridal || 'Custom Designs Available — Piping & pattern charges vary based on design.'}`,
          flowCta: {
            label: 'Send Stitching Enquiry',
            title: 'The Inba - Stitching Order Flow',
          },
        });
      }, 280);
      return;
    }

    if (id === 'CATALOGS' || matchedBtn?.action === 'CATALOGS') {
      const catUrl = botConfig?.catalogs || 'https://theinba.com/collections';
      const prefix = matchedBtn?.replyText?.trim() ? `${matchedBtn.replyText.trim()}\n\n` : '';
      setTimeout(() => {
        pushMessage({
          sender: 'bot',
          text: `${prefix}✨ *Pattern & Embroidery Blouse Catalogs*\nExplore our collections:\n${catUrl}`,
        });
      }, 280);
      return;
    }

    if (
      id === 'pattern_blouses' ||
      id === 'embroidery_blouses' ||
      matchedBtn?.action === 'PATTERN_CAROUSEL' ||
      matchedBtn?.action === 'EMBROIDERY_CAROUSEL'
    ) {
      const isEmbroidery =
        id === 'embroidery_blouses' || matchedBtn?.action === 'EMBROIDERY_CAROUSEL';
      const categoryQuery = isEmbroidery ? 'Embroidery Blouse' : 'Pattern Blouse';
      const catalogBase =
        process.env.NEXT_PUBLIC_INBA_CATALOG_URL ||
        (typeof window !== 'undefined' && window.location.hostname === 'localhost'
          ? 'http://localhost:3002'
          : 'https://admin.theinba.com');
      const prefix = matchedBtn?.replyText?.trim()
        ? `${matchedBtn.replyText.trim()}\n\n`
        : isEmbroidery
          ? '*Embroidery Blouse Designs*\nSwipe through our collection and tap *Send Enquiry* on any design you like.'
          : '*Pattern Blouse Designs*\nSwipe through our collection and tap *Send Enquiry* on any design you like.';

      void (async () => {
        try {
          const res = await fetch(
            `${catalogBase}/api/products?category=${encodeURIComponent(categoryQuery)}&limit=60`,
          );
          const products = await res.json();
          const items = (Array.isArray(products) ? products : [])
            .filter((p: any) => p.image_url || p.images?.[0])
            .map((p: any) => ({
              id: String(p.id),
              handle: p.handle || '',
              title: p.title || p.name || categoryQuery,
              sku: p.sku || p.display_id || '',
              price: p.price && Number(p.price) > 0 ? `₹${Number(p.price).toLocaleString('en-IN')}` : '',
              imageUrl: p.image_url || p.images?.[0],
              description: p.description || '',
              category: categoryQuery,
            }));

          pushMessage({
            sender: 'bot',
            text: prefix,
            carouselItems: items,
          });
        } catch {
          pushMessage({
            sender: 'bot',
            text: `✨ Browse our ${categoryQuery} collection online at ${botConfig?.catalogs || 'https://theinba.com/collections'}`,
          });
        }
      })();
      return;
    }

    if (id === 'WEBSITE' || matchedBtn?.action === 'WEBSITE') {
      const webUrl = botConfig?.website_url || 'https://theinba.com';
      const prefix = matchedBtn?.replyText?.trim() ? `${matchedBtn.replyText.trim()}\n\n` : '';
      setTimeout(() => {
        pushMessage({
          sender: 'bot',
          text: `${prefix}🌐 *The Inba Official Website*\nBrowse ready-to-wear & custom collections online:\n${webUrl}`,
        });
      }, 280);
      return;
    }

    if (id === 'HANDOFF' || matchedBtn?.action === 'HANDOFF_TEAM') {
      setHumanHandoff(true);
      fetch(`${API_BASE}/api/whatsapp/admin/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventType: 'HANDOFF_REQUESTED', eventKey: id, waPhone }),
      }).catch(() => {});
      setTimeout(() => {
        pushMessage({
          sender: 'bot',
          text: matchedBtn?.replyText?.trim() || '🔔 *Highlighted for Our Team!* Our boutique stylist has been notified and will reply to you directly here shortly.',
        });
      }, 280);
      return;
    }

    if (id === 'NEW_ORDER' || id === 'ALTERATION' || matchedBtn?.action === 'LAUNCH_FLOW') {
      setServiceType(id === 'ALTERATION' ? 'ALTERATION' : 'STITCHING');
      setTimeout(() => {
        pushMessage({
          sender: 'bot',
          text: matchedBtn?.replyText?.trim() || `We found your profile (*${customerName}* • ${customerCity}). Tap *Start Order* below to customize your outfits.`,
          flowCta: {
            label: 'Start Order',
            title: 'The Inba - Stitching Order Flow',
          },
        });
      }, 280);
      return;
    }

    if (matchedBtn?.action === 'CUSTOM_REPLY') {
      setTimeout(() => {
        pushMessage({
          sender: 'bot',
          text: matchedBtn.replyText?.trim() || `Thank you for selecting *${matchedBtn.label}*!`,
        });
      }, 280);
      return;
    }

    if (id === 'CONFIRM_FINAL') {
      if (submittingEnquiry) return;
      setSubmittingEnquiry(true);
      void (async () => {
        try {
          const payload = {
            customer: {
              name: customerName,
              location: customerCity,
              wa_phone: waPhone,
            },
            service_type: serviceType,
            outfits: outfits.map((o) => ({
              outfit_type: outfitOptions.find((g) => g.id === o.garmentType)?.title || o.garmentType,
              add_ons: o.addOns,
              front_neck: o.frontNeckStyle === 'OTHERS' ? o.frontNeckCustom || 'OTHERS' : o.frontNeckStyle,
              front_neck_notes: o.frontNeckNotes || null,
              back_neck: o.backNeckStyle === 'OTHERS' ? o.backNeckCustom || 'OTHERS' : o.backNeckStyle,
              back_neck_notes: o.backNeckNotes || null,
              sleeve_length: o.sleeveLength === 'OTHERS' ? o.sleeveCustom || 'OTHERS' : o.sleeveLength,
              hook_placement: o.hookPlacement === 'OTHERS' ? o.hookCustom || 'OTHERS' : o.hookPlacement,
              sleeve_notes: o.sleeveNotes || null,
              hook_notes: o.hookNotes || null,
              urgency: o.urgency,
              style_notes: o.styleNotes || null,
              fabric_remarks: o.fabricRemarks || null,
              sample_garment_remarks: o.sampleGarmentRemarks || null,
              special_fit_instructions: o.specialFitInstructions || null,
              delivery_date: o.deliveryDate,
              photos: o.photos.map((p) => ({ section: p.section, dataUrl: p.croppedUrl })),
              voice_notes: o.voiceNotes,
            })),
          };

          const res = await fetch(`${API_BASE}/api/whatsapp/simulator/submit-enquiry`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          const data = await res.json();
          if (!res.ok || !data?.orderNumber) {
            throw new Error(data?.message || 'Failed to submit enquiry');
          }

          if (typeof data.latestOutboxId === 'number') {
            setLastOutboxId(data.latestOutboxId);
          }
          setConfirmedOrderNumber(data.orderNumber);
          const outfitLines = outfits
            .map(
              (o) =>
                `• *Outfit ${String(o.sequence).padStart(2, '0')}:* ${outfitOptions.find((g) => g.id === o.garmentType)?.title || o.garmentType} (Delivery: ${o.deliveryDate})`,
            )
            .join('\n');

          pushMessage({
            sender: 'bot',
            text: `✅ *Enquiry Submitted!*\nEnquiry ID: *${data.orderNumber}*\nTotal Outfits: *${outfits.length}*\n\n${outfitLines}\n\nThank you, *${customerName}*! Our boutique team is reviewing your enquiry and will send your confirmed Order ID & Invoice PDF shortly.`,
          });
        } catch (err: any) {
          pushMessage({
            sender: 'bot',
            text: `⚠️ Could not reach local backend (${API_BASE}): ${err?.message || 'Unknown error'}. Make sure Sewvee-Backend-API is running on port 3021.`,
          });
        } finally {
          setSubmittingEnquiry(false);
        }
      })();
      return;
    }

    if (id === 'CANCEL_DRAFT') {
      setOutfits([createEmptyOutfit(1)]);
      setActiveOutfitIdx(0);
      setConfirmedOrderNumber(null);
      setTimeout(() => {
        pushMessage({
          sender: 'bot',
          text: 'Draft order cancelled. Send *Hi* anytime to start a new order.',
        });
      }, 280);
    }
  };

  const openFlowModal = () => {
    setFlowScreen('WELCOME_CUSTOMER');
    setReadyToConfirm(false);
    setFlowOpen(true);
  };

  const handleAddAnotherOutfitTab = () => {
    const nextSeq = outfits.length + 1;
    const fresh = createEmptyOutfit(nextSeq);
    setOutfits((prev) => [...prev, fresh]);
    setActiveOutfitIdx(nextSeq - 1);
    setReadyToConfirm(false);
    setFlowScreen('GARMENT_STYLE');
  };

  const handlePhotoFileSelect = (
    section: PhotoSection,
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPendingCrop({
          section,
          originalUrl: reader.result,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const startVoiceRecording = async (section: PhotoSection) => {
    if (recordingSection) return;
    setRecordingSection(section);
    setRecordingSeconds(0);
    recordingSecondsRef.current = 0;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      audioChunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const rawBlob = new Blob(audioChunksRef.current, { type: mr.mimeType || 'audio/webm' });
        let finalBlob: Blob = rawBlob;
        try {
          const buf = await rawBlob.arrayBuffer();
          const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          if (AudioCtx) {
            const ctx = new AudioCtx();
            try {
              const audioBuf = await ctx.decodeAudioData(buf);
              const ch = audioBuf.getChannelData(0);
              const sr = audioBuf.sampleRate;
              const wavBuf = new ArrayBuffer(44 + ch.length * 2);
              const v = new DataView(wavBuf);
              const ws = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
              ws(0, 'RIFF'); v.setUint32(4, 36 + ch.length * 2, true); ws(8, 'WAVE'); ws(12, 'fmt ');
              v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
              v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
              ws(36, 'data'); v.setUint32(40, ch.length * 2, true);
              let off = 44;
              for (let i = 0; i < ch.length; i++) {
                const s = Math.max(-1, Math.min(1, ch[i]));
                v.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true);
                off += 2;
              }
              finalBlob = new Blob([wavBuf], { type: 'audio/wav' });
            } finally {
              void ctx.close().catch(() => undefined);
            }
          }
        } catch {
          // fallback to rawBlob
        }
        const reader = new FileReader();
        reader.onloadend = async () => {
          const audioDataUrl = typeof reader.result === 'string' ? reader.result : undefined;
          const voiceId = `vn-${Date.now()}-${Math.random()}`;
          const duration = Math.max(1, recordingSecondsRef.current);

          setOutfits((prev) =>
            prev.map((o, idx) =>
              idx === activeOutfitIdx
                ? {
                    ...o,
                    voiceNotes: [
                      ...o.voiceNotes,
                      {
                        id: voiceId,
                        section,
                        durationSec: duration,
                        transcript: 'Transcribing with ElevenLabs...',
                        audioDataUrl,
                      },
                    ],
                  }
                : o,
            ),
          );

          if (audioDataUrl) {
            setTranscribingSection(section);
            try {
              const res = await fetch(`${API_BASE}/api/whatsapp/stt/transcribe`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ audioDataUrl }),
              });
              const stt = await res.json();
              const finalText =
                stt?.success && stt?.text ? stt.text : 'Audio instruction attached';

              const noteField: keyof DraftOutfit =
                section === 'FRONT_NECK'
                  ? 'frontNeckNotes'
                  : section === 'BACK_NECK'
                    ? 'backNeckNotes'
                    : 'sleeveNotes';

              setOutfits((prev) =>
                prev.map((o, idx) => {
                  if (idx !== activeOutfitIdx) return o;
                  const existingNote = (o[noteField] as string | undefined) || '';
                  const updatedNote =
                    stt?.success && stt?.text
                      ? existingNote
                        ? `${existingNote}\n${finalText}`
                        : finalText
                      : existingNote;
                  return {
                    ...o,
                    [noteField]: updatedNote,
                    voiceNotes: o.voiceNotes.map((v) =>
                      v.id === voiceId ? { ...v, transcript: finalText } : v,
                    ),
                  };
                }),
              );
            } catch {
              // Keep fallback text
            } finally {
              setTranscribingSection(null);
            }
          }
        };
        reader.readAsDataURL(finalBlob);
      };
      mr.start();
      mediaRecorderRef.current = mr;
    } catch {
      setRecordingSection(null);
      return;
    }

    recTimerRef.current = setInterval(() => {
      recordingSecondsRef.current += 1;
      setRecordingSeconds((s) => s + 1);
    }, 1000);
  };

  const togglePlayVoice = (voice: VoiceNoteItem) => {
    if (!voice.audioDataUrl) return;
    if (playingVoiceId === voice.id) {
      audioPlayerRef.current?.pause();
      setPlayingVoiceId(null);
      return;
    }
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
    }
    const audio = new Audio(voice.audioDataUrl);
    audio.onended = () => setPlayingVoiceId(null);
    audioPlayerRef.current = audio;
    setPlayingVoiceId(voice.id);
    void audio.play();
  };

  const stopVoiceRecording = () => {
    if (recTimerRef.current) {
      clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current = null;
    }
    setRecordingSection(null);
  };

  const handleFlowFinalSubmit = () => {
    stopVoiceRecording();
    if (isDirectMode) {
      if (submittingEnquiry) return;
      setSubmittingEnquiry(true);
      void (async () => {
        try {
          const payload = {
            customer: {
              name: customerName,
              location: customerCity,
              wa_phone: waPhone,
            },
            service_type: serviceType,
            outfits: await Promise.all(
              outfits.map(async (o) => ({
                outfit_type: o.garmentType,
                add_ons: o.addOns,
                front_neck: o.frontNeckStyle === 'OTHERS' ? o.frontNeckCustom || 'OTHERS' : o.frontNeckStyle,
                front_neck_notes: o.frontNeckNotes || null,
                back_neck: o.backNeckStyle === 'OTHERS' ? o.backNeckCustom || 'OTHERS' : o.backNeckStyle,
                back_neck_notes: o.backNeckNotes || null,
                sleeve_length: o.sleeveLength === 'OTHERS' ? o.sleeveCustom || 'OTHERS' : o.sleeveLength,
                hook_placement: o.hookPlacement === 'OTHERS' ? o.hookCustom || 'OTHERS' : o.hookPlacement,
                sleeve_notes: o.sleeveNotes || null,
                hook_notes: o.hookNotes || null,
                urgency: o.urgency,
                style_notes: o.styleNotes || null,
                fabric_remarks: o.fabricRemarks || null,
                sample_garment_remarks: o.sampleGarmentRemarks || null,
                special_fit_instructions: o.specialFitInstructions || null,
                delivery_date: o.deliveryDate,
                photos: await Promise.all(
                  o.photos.map(async (p) => ({
                    section: p.section,
                    dataUrl: await compressImageDataUrl(p.croppedUrl),
                  })),
                ),
                voice_notes: o.voiceNotes.map((v) => ({
                  section: v.section,
                  durationSec: v.durationSec,
                  transcript: v.transcript,
                  audioDataUrl: v.audioDataUrl,
                })),
              })),
            ),
          };
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 45000);
          let res: Response;
          try {
            res = await fetch(`${API_BASE}/api/whatsapp/simulator/submit-enquiry`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload),
              signal: controller.signal,
            });
          } finally {
            clearTimeout(timer);
          }
          const rawText = await res.text();
          let data: any = {};
          try {
            data = rawText ? JSON.parse(rawText) : {};
          } catch {
            data = {};
          }
          if (res.ok && data?.success) {
            if (typeof window !== 'undefined') {
              window.localStorage.removeItem(getDraftKey(waPhone));
            }
            setFlowOpen(false);
            setDirectSubmittedOrder(data.orderNumber);
          } else {
            alert(data?.message || data?.error || `Failed to submit enquiry (HTTP ${res.status}). Please try again.`);
          }
        } catch (err: any) {
          alert(
            err?.name === 'AbortError'
              ? 'Submission timed out on slow network. Please try again.'
              : err?.message || 'Network error while submitting. Please try again.',
          );
        } finally {
          setSubmittingEnquiry(false);
        }
      })();
      return;
    }

    setFlowOpen(false);
    pushMessage({
      sender: 'customer',
      text: `Submitted *${outfits.length} Outfit(s)* for review`,
      outfitsSnapshot: outfits,
    });

    const summaryLines = outfits
      .map(
        (o) =>
          `*OUTFIT ${String(o.sequence).padStart(2, '0')} – ${outfitOptions.find((g) => g.id === o.garmentType)?.title || o.garmentType}*\n• Front: ${o.frontNeckStyle === 'OTHERS' ? o.frontNeckCustom || 'Custom' : o.frontNeckStyle} | Back: ${o.backNeckStyle === 'OTHERS' ? o.backNeckCustom || 'Custom' : o.backNeckStyle}\n• Sleeve: ${o.sleeveLength} | Hook: ${o.hookPlacement}\n• Photos: ${o.photos.length} | Voice: ${o.voiceNotes.length} | Delivery: ${o.deliveryDate}`,
      )
      .join('\n\n');

    setTimeout(() => {
      pushMessage({
        sender: 'bot',
        text: `*THE INBA – ORDER REVIEW*\nCustomer: *${customerName}* (${customerCity})\n\n${summaryLines}\n\nTerms & Conditions: *Accepted*`,
        buttons: [
          { id: 'CONFIRM_FINAL', label: 'Confirm Order' },
          { id: 'EDIT_FLOW', label: 'Edit / Add Another Outfit' },
          { id: 'CANCEL_DRAFT', label: 'Cancel Draft' },
        ],
      });
    }, 320);
  };

  const backendPayloadPreview = {
    source: 'WHATSAPP',
    draft_code: 'INBA-DRAFT-001',
    confirmed_order_number: confirmedOrderNumber,
    customer: {
      customer_id: customerDbId,
      name: customerName || null,
      location: customerCity || null,
      wa_phone: waPhone || '919843381333',
    },
    service_type: serviceType,
    outfits: outfits.map((o) => ({
      outfit_sequence: o.sequence,
      outfit_type: o.garmentType,
      add_ons: o.addOns,
      front_neck: o.frontNeckStyle === 'OTHERS' ? o.frontNeckCustom || 'OTHERS' : o.frontNeckStyle,
      front_neck_notes: o.frontNeckNotes || null,
      back_neck: o.backNeckStyle === 'OTHERS' ? o.backNeckCustom || 'OTHERS' : o.backNeckStyle,
      back_neck_notes: o.backNeckNotes || null,
      sleeve_length: o.sleeveLength === 'OTHERS' ? o.sleeveCustom || 'OTHERS' : o.sleeveLength,
      hook_placement: o.hookPlacement === 'OTHERS' ? o.hookCustom || 'OTHERS' : o.hookPlacement,
      sleeve_notes: o.sleeveNotes || null,
      hook_notes: o.hookNotes || null,
      fabric_remarks: o.fabricRemarks || null,
      sample_garment_remarks: o.sampleGarmentRemarks || null,
      special_fit_instructions: o.specialFitInstructions || null,
      urgency: o.urgency,
      photos: o.photos.map((p) => ({ section: p.section, cropped: true })),
      voice_notes: o.voiceNotes.length,
      delivery_date: o.deliveryDate,
    })),
  };

  const renderSectionMediaControls = (section: PhotoSection) => {
    const sectionPhotos = activeOutfit.photos.filter((p) => p.section === section);
    const sectionVoices = activeOutfit.voiceNotes.filter((v) => v.section === section);
    const isRecordingHere = recordingSection === section;
    const totalAttached = sectionPhotos.length + sectionVoices.length;

    return (
      <div className="mt-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-800">
            Reference Photo &amp; Voice Note
          </span>
          {totalAttached > 0 ? (
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
              ✓ {totalAttached} Added
            </span>
          ) : (
            <span className="text-[11px] font-semibold text-[#5B43EE] bg-[#5B43EE]/10 px-2.5 py-0.5 rounded-full">
              Recommended
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <label
            className={`flex flex-col items-center justify-center text-center gap-1.5 rounded-xl border-2 border-dashed px-2.5 py-3 cursor-pointer transition ${
              sectionPhotos.length > 0
                ? 'border-emerald-300 bg-emerald-50/70 text-emerald-900'
                : 'border-[#5B43EE]/40 bg-white hover:bg-[#F5F3FF] text-slate-900'
            }`}
          >
            <span
              className={`w-9 h-9 rounded-full flex items-center justify-center ${
                sectionPhotos.length > 0
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-[#5B43EE]/10 text-[#5B43EE]'
              }`}
            >
              <Camera className="w-4 h-4" />
            </span>
            <span className="text-[13px] font-bold leading-tight">
              {sectionPhotos.length > 0 ? `Add Photo (${sectionPhotos.length})` : 'Upload Photo'}
            </span>
            <span className="text-[11px] text-slate-600 leading-tight">
              {sectionPhotos.length > 0 ? 'Tap to add more' : 'Tap to attach design'}
            </span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handlePhotoFileSelect(section, e)}
              className="hidden"
            />
          </label>

          <button
            type="button"
            onClick={() =>
              isRecordingHere ? stopVoiceRecording() : startVoiceRecording(section)
            }
            className={`flex flex-col items-center justify-center text-center gap-1.5 rounded-xl border-2 border-dashed px-2.5 py-3 transition ${
              isRecordingHere
                ? 'border-red-400 bg-red-50 text-red-700 animate-pulse'
                : sectionVoices.length > 0
                  ? 'border-emerald-300 bg-emerald-50/70 text-emerald-900'
                  : 'border-slate-300 bg-white hover:bg-slate-50 text-slate-900'
            }`}
          >
            <span
              className={`w-9 h-9 rounded-full flex items-center justify-center ${
                isRecordingHere
                  ? 'bg-red-100 text-red-600'
                  : sectionVoices.length > 0
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-[#5B43EE]/10 text-[#5B43EE]'
              }`}
            >
              <Mic className="w-4 h-4" />
            </span>
            <span className="text-[13px] font-bold leading-tight">
              {isRecordingHere
                ? `Stop (${Math.floor(recordingSeconds / 60)}:${String(recordingSeconds % 60).padStart(2, '0')})`
                : sectionVoices.length > 0
                  ? `Record Voice (${sectionVoices.length})`
                  : 'Record Voice'}
            </span>
            <span className="text-[11px] text-slate-600 leading-tight">
              {isRecordingHere
                ? 'Tap to finish & save'
                : sectionVoices.length > 0
                  ? 'Tap to add another'
                  : 'Speak your instructions'}
            </span>
          </button>
        </div>

        {/* Clean Recording / Transcribing Indicator (uses ElevenLabs Scribe v3 on Stop) */}
        {isRecordingHere && (
          <div className="border border-red-200 bg-red-50/70 rounded-xl px-3 py-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-red-600 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
              Recording voice note...
            </span>
            <span className="text-[11px] text-red-500 font-medium">
              Tap Stop to transcribe
            </span>
          </div>
        )}
        {transcribingSection === section && (
          <div className="border border-[#5B43EE]/25 bg-[#F3F1FF] rounded-xl px-3 py-2 text-xs font-medium text-[#5B43EE]">
            Transcribing into description box with ElevenLabs...
          </div>
        )}

        {sectionPhotos.length > 0 && (
          <div className="flex gap-2 flex-wrap">
            {sectionPhotos.map((p) => (
              <div
                key={p.id}
                className="relative group w-16 h-16 rounded-xl overflow-hidden border border-gray-200 shadow-xs"
              >
                <img src={p.croppedUrl} alt={section} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setPendingCrop({
                        section,
                        originalUrl: p.originalUrl,
                        existingPhotoId: p.id,
                      })
                    }
                    className="p-1 bg-white rounded-md text-gray-800"
                    title="Re-crop"
                  >
                    <Crop className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateActiveOutfit({
                        photos: activeOutfit.photos.filter((x) => x.id !== p.id),
                      })
                    }
                    className="p-1 bg-white rounded-md text-red-600"
                    title="Remove"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {sectionVoices.map((v) => {
          const isPlaying = playingVoiceId === v.id;
          return (
            <div
              key={v.id}
              className="flex items-center justify-between bg-[#F3F1FF] border border-[#5B43EE]/20 rounded-xl px-2.5 py-1.5 text-[11px]"
            >
              <div className="flex items-center gap-2 text-[#5B43EE] min-w-0 flex-1">
                {v.audioDataUrl ? (
                  <button
                    type="button"
                    onClick={() => togglePlayVoice(v)}
                    className="w-6 h-6 rounded-full bg-[#5B43EE] text-white flex items-center justify-center shrink-0 hover:bg-[#4A34D4] transition"
                    title={isPlaying ? 'Pause' : 'Play voice note'}
                  >
                    {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 ml-0.5" />}
                  </button>
                ) : (
                  <Volume2 className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className="truncate">
                  0:{String(v.durationSec).padStart(2, '0')} • &ldquo;{v.transcript}&rdquo;
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (isPlaying) {
                    audioPlayerRef.current?.pause();
                    setPlayingVoiceId(null);
                  }
                  updateActiveOutfit({
                    voiceNotes: activeOutfit.voiceNotes.filter((x) => x.id !== v.id),
                  });
                }}
                className="text-red-500 ml-2 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div
      className={
        isDirectMode
          ? 'h-dvh w-full bg-white md:bg-[#0B141A] flex items-stretch md:items-center justify-center p-0 md:p-6 overflow-hidden'
          : 'min-h-screen bg-[#0B141A] flex items-center justify-center p-2 md:p-6 gap-6'
      }
    >
      {/* Phone Frame */}
      <div
        className={
          isDirectMode
            ? 'w-full md:max-w-[480px] h-full md:h-[92dvh] md:rounded-2xl bg-white overflow-hidden flex flex-col relative md:shadow-xl'
            : 'w-full max-w-[420px] h-[92dvh] max-h-[860px] bg-[#EFEAE2] rounded-[32px] shadow-2xl overflow-hidden flex flex-col border-[6px] border-[#202C33] relative'
        }
      >
        {isDirectMode && directSubmittedOrder && (
          <div className="absolute inset-0 z-40 bg-white flex flex-col items-center justify-center p-6 text-center space-y-4">
            <div className="relative flex items-center justify-center">
              <span className="absolute w-24 h-24 rounded-full bg-emerald-400/20 animate-ping" />
              <span className="absolute w-20 h-20 rounded-full bg-emerald-100 animate-pulse" />
              <div className="relative w-16 h-16 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30 animate-bounce">
                <svg className="w-9 h-9" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </div>
            <h2 className="text-lg font-bold text-gray-900">
              Stitching Enquiry Submitted! 🎉
            </h2>
            <div className="px-4 py-1.5 rounded-full bg-[#5B43EE]/10 text-[#5B43EE] font-bold text-sm">
              {directSubmittedOrder}
            </div>
            <p className="text-xs text-gray-600 max-w-xs leading-relaxed">
              We have sent your confirmation to WhatsApp. Our boutique stylist will review your design &amp; photos and share your quote + invoice right in your WhatsApp chat.
            </p>
            <div className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3.5 py-1.5 rounded-full">
              Returning to WhatsApp in {redirectCountdown}s...
            </div>
            <div className="flex flex-col gap-2 w-full max-w-xs pt-1">
              <button
                type="button"
                onClick={returnToWhatsApp}
                className="w-full px-6 py-2.5 rounded-full bg-[#075E54] hover:bg-[#064e46] text-white text-xs font-semibold shadow-sm transition-colors"
              >
                Return to WhatsApp ({redirectCountdown}s)
              </button>
              <button
                type="button"
                onClick={() => {
                  setDirectSubmittedOrder(null);
                  setDirectView('orders');
                  setFlowOpen(false);
                  void loadCustomerOrders(waPhone);
                }}
                className="w-full px-6 py-2.5 rounded-full border border-gray-200 bg-white text-gray-700 text-xs font-semibold hover:bg-gray-50"
              >
                View My Orders / Request Change
              </button>
            </div>
          </div>
        )}
        {isDirectMode && !directSubmittedOrder && (
          <div className="bg-white border-b border-gray-100 px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 flex items-center gap-1.5 shrink-0 z-20">
            {[
              { id: 'order' as const, label: 'New Order' },
              { id: 'orders' as const, label: 'My Orders' },
              { id: 'catalog' as const, label: 'Catalog' },
            ].map((tab) => {
              const active = directView === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setDirectView(tab.id);
                    setDirectNotice(null);
                    if (tab.id === 'order') {
                      setFlowOpen(true);
                    } else if (tab.id === 'orders') {
                      setFlowOpen(false);
                      void loadCustomerOrders(waPhone);
                    } else {
                      setFlowOpen(false);
                      if (catalogItems.length === 0) void loadCatalogItems(catalogCategory);
                    }
                  }}
                  className={`flex-1 py-2 rounded-full text-xs font-semibold transition ${
                    active
                      ? 'bg-[#5B43EE] text-white shadow-sm'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}
        {isDirectMode && directView === 'orders' && !flowOpen && (
          <div className="flex-1 overflow-y-auto bg-[#F8F9FB] p-4 space-y-3">
            <div>
              <h2 className="text-base font-bold text-gray-900">My Orders &amp; Enquiries</h2>
              <p className="text-[11px] text-gray-500">
                View your raised enquiries or confirmed orders, request changes, or cancel.
              </p>
            </div>
            {directNotice && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800 font-medium">
                {directNotice}
              </div>
            )}
            {loadingChangeOrders ? (
              <div className="py-12 text-center text-xs text-gray-500">
                Loading your orders...
              </div>
            ) : changeOrders.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <p className="text-xs text-gray-500">
                  No orders or enquiries found for +{waPhone}.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setDirectView('order');
                    setFlowOpen(true);
                  }}
                  className="px-5 py-2 rounded-full bg-[#5B43EE] text-white text-xs font-semibold"
                >
                  Start New Stitching Order
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {changeOrders.map((ord) => {
                  const isCancelled = String(ord.status_name || '').toLowerCase() === 'cancelled';
                  const isEnquiry = ord.order_type === 'STITCHING_REQUEST';
                  const isConfirmed = !isEnquiry && !isCancelled;
                  const outfitSummary =
                    (ord.outfits || [])
                      .map((of: any) => of.outfit_label || of.outfit_type || 'Outfit')
                      .join(', ') || 'Custom Stitching';
                  const orderDate = ord.created_at
                    ? new Date(ord.created_at).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })
                    : '';
                  const changeHistory: any[] = Array.isArray(ord.change_requests)
                    ? ord.change_requests
                    : [];
                  const isExpanded = expandedMyOrderId === ord.order_id;
                  return (
                    <div
                      key={ord.order_id}
                      className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs hover:border-[#5B43EE]/40 transition"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedMyOrderId(isExpanded ? null : ord.order_id)
                        }
                        className="w-full text-left p-3.5 flex items-start justify-between gap-3 cursor-pointer"
                      >
                        {/* Primary Info (Left) */}
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-gray-900 text-[15px] tracking-tight">
                              {ord.order_number}
                            </span>
                            {changeHistory.length > 0 && (
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                                {changeHistory.length} Change{changeHistory.length > 1 ? 's' : ''}
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-medium text-gray-600 truncate">
                            {outfitSummary}
                          </div>
                          <div className="text-[11px] font-medium text-[#5B43EE]">
                            {isExpanded ? 'Hide outfit & change history' : 'Tap to view outfit & change history'}
                          </div>
                        </div>

                        {/* Secondary Info (Right) */}
                        <div className="flex flex-col items-end shrink-0 gap-1.5">
                          <div className="flex items-center gap-1">
                            <span
                              className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                                isCancelled
                                  ? 'bg-red-100 text-red-700'
                                  : isEnquiry
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {isCancelled
                                ? 'Cancelled'
                                : isEnquiry
                                  ? 'Enquiry'
                                  : 'Confirmed'}
                            </span>
                            <ChevronDown
                              className={`w-4 h-4 text-gray-400 transition-transform ${
                                isExpanded ? 'rotate-180' : ''
                              }`}
                            />
                          </div>
                          {orderDate && (
                            <span className="text-[11px] font-medium text-gray-400">
                              {orderDate}
                            </span>
                          )}
                        </div>
                      </button>

                      {isExpanded && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="px-3.5 pb-3.5 pt-2.5 border-t border-gray-100 space-y-2.5 bg-gray-50/40"
                        >
                          {(ord.outfits || []).map((of: any, idx: number) => (
                            <div
                              key={of.order_outfit_id || idx}
                              className="rounded-xl bg-white border border-gray-200/80 p-3 space-y-2"
                            >
                              <div className="text-xs font-bold text-gray-900">
                                Outfit {String(idx + 1).padStart(2, '0')} ·{' '}
                                {of.outfit_label || of.outfit_type || 'Outfit'}
                              </div>
                              {of.customer_notes && (
                                <p className="text-xs text-gray-600 leading-relaxed whitespace-pre-line">
                                  {of.customer_notes}
                                </p>
                              )}
                              {Array.isArray(of.photos) && of.photos.length > 0 && (
                                <div className="grid grid-cols-3 gap-1.5 pt-1">
                                  {of.photos.map((ph: any, pIdx: number) => (
                                    <div
                                      key={pIdx}
                                      className="rounded-lg border border-gray-200 overflow-hidden bg-white"
                                    >
                                      <img
                                        src={ph.url}
                                        alt={ph.category || 'Photo'}
                                        className="w-full h-16 object-cover"
                                      />
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}

                          {changeHistory.length > 0 && (
                            <div className="rounded-xl bg-indigo-50/60 border border-indigo-100 p-3 space-y-2">
                              <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-800">
                                Change Request History ({changeHistory.length})
                              </div>
                              <div className="space-y-2">
                                {changeHistory.map((cr: any, cIdx: number) => (
                                  <div
                                    key={cr.id || cIdx}
                                    className="rounded-lg bg-white border border-indigo-100/80 p-2.5 space-y-1.5"
                                  >
                                    <div className="flex items-center justify-between text-[10px] text-gray-400 font-medium">
                                      <span className="text-indigo-700 font-semibold">
                                        Change #{changeHistory.length - cIdx}
                                      </span>
                                      {cr.created_at && (
                                        <span>
                                          {new Date(cr.created_at).toLocaleString('en-IN', {
                                            day: '2-digit',
                                            month: 'short',
                                            hour: '2-digit',
                                            minute: '2-digit',
                                          })}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs text-gray-700 whitespace-pre-line leading-relaxed">
                                      {cr.message}
                                    </p>
                                    {cr.attachment_url && (
                                      <img
                                        src={cr.attachment_url}
                                        alt="Change attachment"
                                        className="w-16 h-16 rounded-lg object-cover border border-gray-200"
                                      />
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Horizontal divider + Clean 2-button bar with vertical divider */}
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="border-t border-gray-200/80"
                      >
                        {isCancelled ? (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedMyOrderId(isExpanded ? null : ord.order_id)
                            }
                            className="w-full py-2.5 text-xs font-semibold text-gray-600 hover:bg-gray-50 transition"
                          >
                            {isExpanded ? 'Hide Details' : 'View Details'}
                          </button>
                        ) : (
                          <div className="grid grid-cols-2 divide-x divide-gray-200/80">
                            {isConfirmed ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedMyOrderId(isExpanded ? null : ord.order_id)
                                }
                                className="py-2.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition"
                              >
                                {isExpanded ? 'Hide Details' : 'View Details'}
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={cancellingOrderId === ord.order_id}
                                onClick={() => void handleCancelCustomerOrder(ord)}
                                className="py-2.5 text-xs font-semibold text-red-600 hover:bg-red-50/70 disabled:opacity-50 transition"
                              >
                                {cancellingOrderId === ord.order_id ? 'Cancelling...' : 'Cancel'}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedChangeOrderId(ord.order_id);
                                setSelectedChangeOutfitId(ord.outfits?.[0]?.order_outfit_id || null);
                                setChangeNotes('');
                                setChangePhotos([]);
                                setChangeVoices([]);
                                setChangeStep(2);
                                setChangeOpen(true);
                              }}
                              className="py-2.5 text-xs font-semibold text-[#5B43EE] hover:bg-[#5B43EE]/5 transition"
                            >
                              Request Change
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
        {isDirectMode && directView === 'catalog' && !flowOpen && (
          <div className="flex-1 overflow-y-auto bg-[#F8F9FB] p-4 space-y-3">
            <div className="flex items-center gap-2">
              {(['Pattern Blouse', 'Embroidery Blouse'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCatalogCategory(cat);
                    void loadCatalogItems(cat);
                  }}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold border transition ${
                    catalogCategory === cat
                      ? 'bg-[#111B21] text-white border-[#111B21]'
                      : 'bg-white text-gray-700 border-gray-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {[
                { id: 'all' as const, label: 'All' },
                { id: 'under_3k' as const, label: 'Under ₹3k' },
                { id: 'under_5k' as const, label: 'Under ₹5k' },
                { id: 'under_7k' as const, label: 'Under ₹7k' },
                { id: 'under_10k' as const, label: 'Under ₹10k' },
                { id: 'above_10k' as const, label: 'Above ₹10k' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setCatalogPriceTier(t.id)}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-semibold border transition ${
                    catalogPriceTier === t.id
                      ? 'bg-[#5B43EE] text-white border-[#5B43EE]'
                      : 'bg-white text-gray-600 border-gray-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            {loadingCatalog ? (
              <div className="py-12 text-center text-xs text-gray-500">
                Loading {catalogCategory} designs...
              </div>
            ) : (
              (() => {
                const filtered = catalogItems.filter((item) => {
                  const p = Number(item.numericPrice || 0);
                  if (catalogPriceTier === 'all') return true;
                  if (catalogPriceTier === 'under_3k') return p > 0 && p < 3000;
                  if (catalogPriceTier === 'under_5k') return p > 0 && p < 5000;
                  if (catalogPriceTier === 'under_7k') return p > 0 && p < 7000;
                  if (catalogPriceTier === 'under_10k') return p > 0 && p < 10000;
                  if (catalogPriceTier === 'above_10k') return p >= 10000;
                  return true;
                });
                if (filtered.length === 0) {
                  return (
                    <div className="py-12 text-center space-y-2">
                      <p className="text-xs text-gray-500">
                        No {catalogCategory} designs found in this price range.
                      </p>
                      <button
                        type="button"
                        onClick={() => setCatalogPriceTier('all')}
                        className="px-4 py-1.5 rounded-full bg-white border border-gray-200 text-xs font-semibold text-gray-700"
                      >
                        Show All Prices
                      </button>
                    </div>
                  );
                }
                return (
                  <div className="grid grid-cols-2 gap-3">
                    {filtered.map((item) => (
                      <div
                        key={item.id}
                        className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm flex flex-col"
                      >
                        <div className="aspect-[3/4] bg-gray-100 relative overflow-hidden">
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            className="w-full h-full object-cover"
                          />
                          {item.price && (
                            <span className="absolute bottom-2 left-2 bg-black/75 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                              {item.price}
                            </span>
                          )}
                        </div>
                        <div className="p-2.5 flex-1 flex flex-col justify-between gap-2">
                          <div>
                            {item.sku && (
                              <div className="text-[10px] font-semibold text-[#5B43EE]">
                                {item.sku}
                              </div>
                            )}
                            <div className="text-xs font-bold text-gray-900 line-clamp-2 leading-snug">
                              {item.title}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setEnquiryNotes('');
                              setEnquiryPhotos([]);
                              setEnquiryVoices([]);
                              setDesignEnquiryItem(item);
                            }}
                            className="w-full py-1.5 rounded-full bg-[#5B43EE] text-white text-[11px] font-semibold hover:bg-[#4A34D4] transition"
                          >
                            Enquire Now
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()
            )}
          </div>
        )}
        {!isDirectMode && (
          <>
            {/* WhatsApp Top Bar */}
            <header className="bg-[#075E54] text-white px-4 py-3 flex items-center justify-between shrink-0 shadow-md z-10">
          <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 rounded-full bg-gradient-to-br from-[#F6E08D] to-[#C99B2B] text-[#111B21] font-bold flex items-center justify-center text-sm shadow">
              TI
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-[#25D366] border-2 border-[#075E54] rounded-full" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="font-semibold text-sm leading-tight tracking-wide">
                  The Inba Boutique
                </h1>
                <ShieldCheck className="w-3.5 h-3.5 text-[#25D366]" />
              </div>
              <p className="text-[11px] text-white/80">Official Business • Online</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowJsonInspector((v) => !v)}
              className="hidden lg:flex items-center gap-1 text-[11px] bg-white/15 hover:bg-white/25 px-2.5 py-1 rounded-full transition"
              title="Toggle Backend Sync Payload"
            >
              <Code2 className="w-3.5 h-3.5" />
              JSON
            </button>
            <Phone className="w-4 h-4 opacity-85" />
          </div>
        </header>

        {/* Chat Messages */}
        <main
          className="flex-1 overflow-y-auto p-3.5 space-y-3"
          style={{
            backgroundImage:
              'radial-gradient(rgba(17, 27, 33, 0.06) 1px, transparent 1px), radial-gradient(rgba(17, 27, 33, 0.04) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
            backgroundPosition: '0 0, 12px 12px',
          }}
        >
          {messages.map((m) => {
            if (m.sender === 'system') {
              return (
                <div key={m.id} className="flex justify-center my-1">
                  <span className="bg-[#FFEECD]/95 text-[#54656F] text-[10.5px] px-3 py-1 rounded-lg shadow-xs text-center font-medium">
                    {m.text}
                  </span>
                </div>
              );
            }

            const isCustomer = m.sender === 'customer';
            return (
              <div
                key={m.id}
                className={`flex flex-col ${isCustomer ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[84%] rounded-2xl px-3.5 py-2 shadow-xs text-[13px] leading-[1.45] whitespace-pre-line ${
                    isCustomer
                      ? 'bg-[#D9FDD3] text-[#111B21] rounded-tr-sm'
                      : 'bg-white text-[#111B21] rounded-tl-sm'
                  }`}
                >
                  {m.text && <div>{renderWhatsAppText(m.text)}</div>}

                  {m.documentUrl && (
                    <a
                      href={m.documentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 flex items-center gap-2 bg-[#F3F1FF] hover:bg-[#EAE6FF] text-[#5B43EE] font-semibold text-xs px-3 py-2 rounded-xl border border-[#5B43EE]/20 transition"
                    >
                      <FileText className="w-4 h-4 shrink-0" />
                      <span>{m.documentLabel || 'Download Invoice PDF'}</span>
                    </a>
                  )}

                  {m.outfitsSnapshot && (
                    <div className="mt-2 space-y-1.5">
                      {m.outfitsSnapshot.map((o) => (
                        <div
                          key={o.id}
                          className="p-2 bg-black/[0.04] rounded-xl text-[11px] border border-black/5"
                        >
                          <div className="font-semibold text-[#075E54]">
                            Outfit {String(o.sequence).padStart(2, '0')}:{' '}
                            {outfitOptions.find((g) => g.id === o.garmentType)?.title}
                          </div>
                          {o.photos.length > 0 && (
                            <div className="flex gap-1.5 flex-wrap pt-1">
                              {o.photos.map((p) => (
                                <img
                                  key={p.id}
                                  src={p.croppedUrl}
                                  alt={p.section}
                                  className="w-10 h-10 object-cover rounded-md border border-black/10"
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-1 mt-1 text-[10px] text-[#667781]">
                    <span>{m.time}</span>
                    {isCustomer && <CheckCheck className="w-3.5 h-3.5 text-[#53BDEB]" />}
                  </div>
                </div>

                {m.flowCta && (
                  <button
                    onClick={openFlowModal}
                    className="mt-1.5 w-[84%] bg-white hover:bg-[#F7F9F8] active:scale-[0.99] transition text-[#00A884] font-semibold text-xs py-2.5 px-3 rounded-xl shadow-xs flex items-center justify-center gap-2 border border-gray-200/80"
                  >
                    <Sparkles className="w-4 h-4" />
                    {m.flowCta.label}
                  </button>
                )}

                {m.buttons && (
                  <div className="mt-1.5 w-[84%] bg-white/95 rounded-xl shadow-xs overflow-hidden divide-y divide-gray-100 border border-gray-200/80">
                    {m.buttons.map((btn) => (
                      <button
                        key={btn.id}
                        onClick={() => handleButtonClick(btn.id, btn.label)}
                        className="w-full hover:bg-[#F5F7F6] active:bg-[#EBF2EF] transition text-[#00A884] font-medium text-xs py-2.5 px-3 text-center"
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>
                )}

                {m.carouselItems && m.carouselItems.length > 0 && (() => {
                  const visibleLimit = carouselLimit[m.id] || 12;
                  const visibleItems = m.carouselItems.slice(0, visibleLimit);
                  const remaining = m.carouselItems.length - visibleItems.length;
                  return (
                    <div className="mt-2 w-full flex gap-2.5 overflow-x-auto pb-2 pr-2 snap-x">
                      {visibleItems.map((item) => (
                        <div
                          key={item.id}
                          className="w-[210px] shrink-0 snap-start bg-white rounded-2xl border border-gray-200/90 shadow-sm overflow-hidden flex flex-col"
                        >
                          <div className="relative">
                            <img
                              src={item.imageUrl}
                              alt={item.title}
                              className="w-full h-40 object-cover bg-gray-100"
                            />
                            {item.sku && (
                              <span className="absolute top-2 left-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/90 text-[#5B43EE] shadow-xs backdrop-blur-xs">
                                {item.sku}
                              </span>
                            )}
                          </div>
                          <div className="p-3 flex-1 flex flex-col gap-1.5">
                            <div className="text-xs font-bold text-gray-900 line-clamp-2 leading-snug">
                              {item.title}
                            </div>
                            {item.price && (
                              <div className="text-xs font-bold text-emerald-700">
                                {item.price}
                              </div>
                            )}
                            {item.description && (
                              <p className="text-[11px] text-gray-500 line-clamp-2 leading-relaxed">
                                {item.description}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setDesignEnquiryItem(item);
                              setEnquiryNotes('');
                              setEnquiryPhotos([]);
                              setEnquiryVoices([]);
                            }}
                            className="w-full py-2.5 px-3 border-t border-gray-100 text-[#00A884] hover:bg-[#F5F7F6] font-semibold text-xs text-center transition"
                          >
                            Send Enquiry
                          </button>
                        </div>
                      ))}

                      {remaining > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setCarouselLimit((prev) => ({
                              ...prev,
                              [m.id]: visibleLimit + 12,
                            }))
                          }
                          className="w-[150px] shrink-0 snap-start bg-white/95 hover:bg-white rounded-2xl border border-dashed border-[#00A884] shadow-sm p-4 flex flex-col items-center justify-center gap-1.5 text-center transition"
                        >
                          <span className="w-9 h-9 rounded-full bg-[#00A884]/10 text-[#00A884] flex items-center justify-center font-bold text-base">
                            +
                          </span>
                          <span className="text-xs font-bold text-[#00A884]">
                            Load More Designs
                          </span>
                          <span className="text-[11px] text-gray-500">
                            {remaining} more available
                          </span>
                        </button>
                      )}
                    </div>
                  );
                })()}
              </div>
            );
          })}
          <div ref={chatEndRef} />
        </main>

        {messages.length === 1 && (
          <div className="px-3.5 pb-2 flex gap-2">
            <button
              onClick={() => handleSendText('Hi')}
              className="bg-[#00A884] text-white text-xs font-semibold px-4 py-2 rounded-full shadow-md hover:bg-[#008F6F] transition"
            >
              Send &ldquo;Hi&rdquo; to Start
            </button>
          </div>
        )}

        <footer className="bg-[#F0F2F5] px-3 py-2.5 flex items-center gap-2 shrink-0 border-t border-gray-200/80">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSendText()}
            placeholder="Message The Inba..."
            className="flex-1 bg-white rounded-full px-4 py-2 text-sm text-[#111B21] outline-none shadow-xs"
          />
          <button
            onClick={() => handleSendText()}
            className="w-10 h-10 rounded-full bg-[#00A884] hover:bg-[#008F6F] text-white flex items-center justify-center shadow"
          >
            <Send className="w-4 h-4" />
          </button>
        </footer>
          </>
        )}

        {/* Full-Page WhatsApp Browser Order Flow */}
        {flowOpen && (
          <div className="absolute inset-0 z-30 bg-white flex flex-col overflow-hidden">
            <div className="w-full h-full bg-white flex flex-col overflow-hidden">
              {/* Flow Header */}
              <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between bg-[#F8FAFC] shrink-0">
                <button
                  onClick={() => {
                    const order: FlowScreenId[] = [
                      'WELCOME_CUSTOMER',
                      'GARMENT_STYLE',
                      'FRONT_NECK',
                      'BACK_NECK',
                      'SLEEVE_DESIGN',
                      'HOOK_FASTENING',
                      'FABRIC_MATERIAL',
                      'SAMPLE_GARMENT',
                      'DELIVERY_CONFIRM',
                    ];
                    const idx = order.indexOf(flowScreen);
                    stopVoiceRecording();
                    if (idx > 0) setFlowScreen(order[idx - 1]);
                    else setConfirmCancelOpen(true);
                  }}
                  className="p-1 text-gray-600 hover:text-gray-900"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div className="text-center">
                  <div className="text-base font-bold text-slate-900">
                    The Inba • Outfit {String(activeOutfit.sequence).padStart(2, '0')}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmCancelOpen(true)}
                  className="px-2.5 py-1 rounded-lg text-sm font-semibold text-red-600 hover:bg-red-50 transition"
                >
                  Cancel
                </button>
              </div>

              {/* Row 1 (Top): Browser-Style Connected Outfit Tabs (zero bottom gap) */}
              <div className="px-3 pt-2 bg-[#EEF2F6] border-b border-gray-200 flex items-end justify-between gap-1.5">
                <div className="flex items-end overflow-x-auto no-scrollbar">
                  {outfits.map((o, idx) => {
                    const isActive = idx === activeOutfitIdx;
                    return (
                      <div
                        key={o.id}
                        className={`flex items-center shrink-0 ${
                          !isActive && idx !== activeOutfitIdx - 1
                            ? 'border-r border-gray-300/70 my-1'
                            : ''
                        }`}
                      >
                        <div
                          className={`flex items-center gap-1.5 px-3.5 text-xs font-semibold transition-all cursor-pointer ${
                            isActive
                              ? 'bg-white text-[#5B43EE] rounded-t-xl border-t border-x border-gray-200 pt-2 pb-2.5 -mb-px relative z-10 shadow-[0_-1px_3px_rgba(0,0,0,0.03)]'
                              : 'text-gray-500 hover:text-gray-800 py-1.5'
                          }`}
                          onClick={() => setActiveOutfitIdx(idx)}
                        >
                          <span>Outfit {String(o.sequence).padStart(2, '0')}</span>
                          {outfits.length > 1 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmRemoveOutfitIdx(idx);
                              }}
                              className="p-0.5 rounded-full hover:bg-gray-200/80 text-gray-400 hover:text-gray-700"
                              title="Remove outfit"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={handleAddAnotherOutfitTab}
                  className="shrink-0 mb-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-[#5B43EE] hover:bg-white/80 flex items-center gap-1 transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Outfit
                </button>
              </div>

              {/* Row 2: Clean Animated Progress Bar */}
              {(() => {
                const currentStep = STEP_LABELS.find((s) => s.id === flowScreen) || STEP_LABELS[0];
                const totalSteps = STEP_LABELS.length;
                const pct = Math.round((currentStep.num / totalSteps) * 100);
                const leftCount = totalSteps - currentStep.num;
                return (
                  <div className="px-4 py-2.5 bg-white border-b border-gray-100 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900">
                        Step {currentStep.num} of {totalSteps} •{' '}
                        <span className="text-[#5B43EE]">{currentStep.label}</span>
                      </span>
                      <span className="text-slate-600 font-medium">
                        {leftCount === 0
                          ? 'Final Step'
                          : `${leftCount} step${leftCount > 1 ? 's' : ''} left`}
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden relative">
                      <div
                        className="h-full bg-[#5B43EE] rounded-full transition-all duration-500 ease-out flex items-center justify-end pr-1.5"
                        style={{
                          width: `${pct}%`,
                          backgroundImage:
                            'linear-gradient(45deg, rgba(255,255,255,0.16) 25%, transparent 25%, transparent 50%, rgba(255,255,255,0.16) 50%, rgba(255,255,255,0.16) 75%, transparent 75%, transparent)',
                          backgroundSize: '14px 14px',
                        }}
                      />
                    </div>
                  </div>
                );
              })()}

              {/* Flow Body */}
              <div
                ref={flowBodyRef}
                className="flex-1 overflow-y-auto p-4 space-y-4 text-base text-gray-900"
              >
                {flowScreen === 'WELCOME_CUSTOMER' && (
                  <div className="space-y-4">
                    <div className="bg-gray-50/70 border border-gray-200/80 rounded-2xl p-4 space-y-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wide mb-1.5">
                          Your Name *
                        </label>
                        <div className="relative">
                          <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                            className="w-full bg-white border border-gray-200 rounded-xl pl-9 pr-3 py-3 text-base text-gray-900 focus:border-[#5B43EE] focus:ring-2 focus:ring-[#5B43EE]/15 outline-none transition"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wide mb-1.5">
                          City / Area *
                        </label>
                        <div className="relative">
                          <MapPin className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={customerCity}
                            onChange={(e) => setCustomerCity(e.target.value)}
                            className="w-full bg-white border border-gray-200 rounded-xl pl-9 pr-3 py-3 text-base text-gray-900 focus:border-[#5B43EE] focus:ring-2 focus:ring-[#5B43EE]/15 outline-none transition"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wide mb-2">
                        Service Required *
                      </label>
                      <div className="grid grid-cols-2 gap-2.5">
                        {[
                          { id: 'STITCHING' as const, title: 'New Stitching', sub: 'Custom fit & design' },
                          { id: 'ALTERATION' as const, title: 'Alteration', sub: 'Size or fit adjust' },
                        ].map((svc) => {
                          const selected = serviceType === svc.id;
                          return (
                            <button
                              key={svc.id}
                              type="button"
                              onClick={() => setServiceType(svc.id)}
                              className={`relative border rounded-2xl p-3.5 text-left transition ${
                                selected
                                  ? 'border-2 border-[#5B43EE] bg-[#F3F1FF] shadow-xs'
                                  : 'border-gray-200 bg-white hover:border-gray-300'
                              }`}
                            >
                              {selected && (
                                <span className="absolute top-2.5 right-2.5 w-4 h-4 rounded-full bg-[#5B43EE] text-white flex items-center justify-center">
                                  <Check className="w-2.5 h-2.5 stroke-[2.5]" />
                                </span>
                              )}
                              <div className={`text-sm font-semibold pr-5 ${selected ? 'text-[#3E2BB8]' : 'text-gray-900'}`}>
                                {svc.title}
                              </div>
                              <div className="text-xs text-gray-500 mt-0.5">{svc.sub}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {flowScreen === 'GARMENT_STYLE' && (
                  <div className="space-y-4">
                    <div className="bg-gray-50/70 border border-gray-200/80 rounded-2xl p-3.5 space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wide mb-1.5">
                          Outfit Type *
                        </label>
                        <div className="relative">
                          <select
                            value={activeOutfit.garmentType}
                            onChange={(e) => updateActiveOutfit({ garmentType: e.target.value })}
                            className="w-full appearance-none border border-gray-200 rounded-xl pl-3.5 pr-10 py-2.5 text-base font-medium text-gray-900 bg-white outline-none focus:border-[#5B43EE] focus:ring-2 focus:ring-[#5B43EE]/15 transition"
                          >
                            {outfitOptions.map((g) => (
                              <option key={g.id} value={g.id}>
                                {g.title}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="w-4 h-4 text-gray-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-gray-600 uppercase tracking-wide mb-2">
                          Add-ons
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          {[
                            { id: 'BUTTAS', title: 'Buttas Required' },
                            { id: 'LINING', title: 'Lining Required' },
                            { id: 'PADDED', title: 'Padded Cups' },
                            { id: 'TASSELS', title: 'Tassels / Latkans' },
                          ].map((opt) => {
                            const checked = activeOutfit.addOns.includes(opt.id);
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() =>
                                  updateActiveOutfit({
                                    addOns: checked
                                      ? activeOutfit.addOns.filter((x) => x !== opt.id)
                                      : [...activeOutfit.addOns, opt.id],
                                  })
                                }
                                className={`flex items-center gap-2 border rounded-xl px-3 py-2.5 text-xs text-left transition ${
                                  checked
                                    ? 'border-[#5B43EE] bg-[#F3F1FF] text-[#3E2BB8] font-semibold shadow-xs'
                                    : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                                }`}
                              >
                                <span
                                  className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 border transition ${
                                    checked
                                      ? 'bg-[#5B43EE] border-[#5B43EE] text-white'
                                      : 'border-gray-300 bg-white'
                                  }`}
                                >
                                  {checked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                                </span>
                                <span className="truncate">{opt.title}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-gray-600 uppercase tracking-wide mb-2">
                        Order Urgency
                      </label>
                      <div className="grid grid-cols-2 gap-2.5">
                        {[
                          { id: 'NORMAL' as const, title: 'Standard', sub: '7–14 days' },
                          { id: 'URGENT' as const, title: 'Urgent Express', sub: 'Priority delivery' },
                        ].map((u) => {
                          const selected = activeOutfit.urgency === u.id;
                          return (
                            <button
                              key={u.id}
                              type="button"
                              onClick={() => updateActiveOutfit({ urgency: u.id })}
                              className={`relative border rounded-2xl p-2.5 text-left transition ${
                                selected
                                  ? 'border-2 border-[#5B43EE] bg-[#F3F1FF] shadow-xs'
                                  : 'border-gray-200 bg-white hover:border-gray-300'
                              }`}
                            >
                              {selected && (
                                <span className="absolute top-2 right-2 w-4 h-4 rounded-full bg-[#5B43EE] text-white flex items-center justify-center">
                                  <Check className="w-2.5 h-2.5 stroke-[2.5]" />
                                </span>
                              )}
                              <div className={`text-xs font-semibold pr-5 ${selected ? 'text-[#3E2BB8]' : 'text-gray-900'}`}>
                                {u.title}
                              </div>
                              <div className="text-[10.5px] text-gray-500">{u.sub}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-gray-600 uppercase tracking-wide mb-1.5">
                        General Style Notes
                      </label>
                      <textarea
                        rows={3}
                        value={activeOutfit.styleNotes}
                        onChange={(e) => updateActiveOutfit({ styleNotes: e.target.value })}
                        placeholder="Princess cut, potli buttons, saree fall/pico..."
                        className="w-full bg-gray-50/60 focus:bg-white border border-gray-200 rounded-2xl px-3.5 py-2.5 text-sm outline-none focus:border-[#5B43EE] focus:ring-2 focus:ring-[#5B43EE]/15 resize-none transition"
                      />
                    </div>
                  </div>
                )}

                {flowScreen === 'FRONT_NECK' && (
                  <div className="border border-gray-200 rounded-2xl p-4 space-y-3 bg-gray-50/70">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-bold text-slate-900">
                        Front Neck Design
                      </div>
                      <span className="text-xs font-medium text-slate-500">Tap to select</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2.5">
                      {FRONT_NECK_OPTIONS.map((opt) => {
                        const selected = activeOutfit.frontNeckStyle === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updateActiveOutfit({ frontNeckStyle: opt.id })}
                            className={`relative border rounded-xl p-2 text-center transition bg-white ${
                              selected
                                ? 'border-2 border-[#5B43EE] bg-[#F3F1FF] shadow-xs'
                                : 'border-gray-200 hover:border-gray-300'
                            }`}
                          >
                            {selected && (
                              <span className="z-10 absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#5B43EE] text-white flex items-center justify-center shadow-xs">
                                <Check className="w-3 h-3 stroke-[2.5]" />
                              </span>
                            )}
                            <div className="w-20 h-20 mx-auto overflow-hidden flex items-center justify-center pointer-events-none">
                              <img
                                src={opt.img}
                                alt={opt.title}
                                className="w-20 h-20 object-contain"
                              />
                            </div>
                            <div className="text-xs font-semibold mt-1.5 leading-snug text-slate-800">
                              {opt.title}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    {activeOutfit.frontNeckStyle === 'OTHERS' && (
                      <input
                        type="text"
                        value={activeOutfit.frontNeckCustom || ''}
                        onChange={(e) => updateActiveOutfit({ frontNeckCustom: e.target.value })}
                        placeholder="Name your Custom Front Neck Style..."
                        className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 bg-white outline-none focus:border-[#5B43EE]"
                      />
                    )}
                    <textarea
                      rows={2}
                      value={activeOutfit.frontNeckNotes || ''}
                      onChange={(e) => updateActiveOutfit({ frontNeckNotes: e.target.value })}
                      placeholder="Front neck description / depth notes..."
                      className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 bg-white outline-none focus:border-[#5B43EE]"
                    />
                    {renderSectionMediaControls('FRONT_NECK')}
                  </div>
                )}

                {flowScreen === 'BACK_NECK' && (
                  <div className="border border-gray-200 rounded-2xl p-4 space-y-3 bg-gray-50/70">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-bold text-slate-900">
                        Back Neck Design
                      </div>
                      <span className="text-xs font-medium text-slate-500">Tap to select</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2.5">
                      {BACK_NECK_OPTIONS.map((opt) => {
                        const selected = activeOutfit.backNeckStyle === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updateActiveOutfit({ backNeckStyle: opt.id })}
                            className={`relative border rounded-xl p-2 text-center transition bg-white ${
                              selected
                                ? 'border-2 border-[#5B43EE] bg-[#F3F1FF] shadow-xs'
                                : 'border-gray-200 hover:border-gray-300'
                            }`}
                          >
                            {selected && (
                              <span className="z-10 absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#5B43EE] text-white flex items-center justify-center shadow-xs">
                                <Check className="w-3 h-3 stroke-[2.5]" />
                              </span>
                            )}
                            <div className="w-20 h-20 mx-auto overflow-hidden flex items-center justify-center pointer-events-none">
                              <img
                                src={opt.img}
                                alt={opt.title}
                                className="w-20 h-20 object-contain scale-105"
                              />
                            </div>
                            <div className="text-xs font-semibold mt-1.5 leading-snug text-slate-800">
                              {opt.title}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    {activeOutfit.backNeckStyle === 'OTHERS' && (
                      <input
                        type="text"
                        value={activeOutfit.backNeckCustom || ''}
                        onChange={(e) => updateActiveOutfit({ backNeckCustom: e.target.value })}
                        placeholder="Name your Custom Back Neck Style..."
                        className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 bg-white outline-none focus:border-[#5B43EE]"
                      />
                    )}
                    <textarea
                      rows={2}
                      value={activeOutfit.backNeckNotes || ''}
                      onChange={(e) => updateActiveOutfit({ backNeckNotes: e.target.value })}
                      placeholder="Back neck description / dori / knot notes..."
                      className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 bg-white outline-none focus:border-[#5B43EE]"
                    />
                    {renderSectionMediaControls('BACK_NECK')}
                  </div>
                )}

                {flowScreen === 'SLEEVE_DESIGN' && (
                  <div className="border border-gray-200 rounded-2xl p-4 space-y-3 bg-gray-50/70">
                    <div className="flex items-center justify-between">
                      <div className="text-base font-bold text-slate-900">
                        Choose Sleeve Design
                      </div>
                      <span className="text-xs font-medium text-slate-500">Tap to select</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      {SLEEVE_OPTIONS.map((opt) => {
                        const selected = activeOutfit.sleeveLength === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updateActiveOutfit({ sleeveLength: opt.id })}
                            className={`relative border rounded-xl p-3 text-left transition bg-white ${
                              opt.id === 'OTHERS' ? 'col-span-2' : ''
                            } ${
                              selected
                                ? 'border-2 border-[#5B43EE] bg-[#F3F1FF]'
                                : 'border-gray-200 hover:border-gray-300'
                            }`}
                          >
                            {selected && (
                              <span className="z-10 absolute top-2 right-2 w-5 h-5 rounded-full bg-[#5B43EE] text-white flex items-center justify-center">
                                <Check className="w-3 h-3 stroke-[2.5]" />
                              </span>
                            )}
                            <div className="text-sm font-semibold pr-6 text-slate-900">{opt.title}</div>
                            <div className="text-xs text-gray-500 mt-0.5">{opt.sub}</div>
                          </button>
                        );
                      })}
                    </div>
                    {activeOutfit.sleeveLength === 'OTHERS' && (
                      <input
                        type="text"
                        value={activeOutfit.sleeveCustom || ''}
                        onChange={(e) => updateActiveOutfit({ sleeveCustom: e.target.value })}
                        placeholder="Describe your custom sleeve cut..."
                        className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm bg-white outline-none focus:border-[#5B43EE]"
                      />
                    )}
                    <textarea
                      rows={2}
                      value={activeOutfit.sleeveNotes || ''}
                      onChange={(e) => updateActiveOutfit({ sleeveNotes: e.target.value })}
                      placeholder="Sleeve border / pattern notes..."
                      className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm bg-white outline-none focus:border-[#5B43EE]"
                    />
                    {renderSectionMediaControls('SLEEVE_HOOK')}
                  </div>
                )}

                {flowScreen === 'HOOK_FASTENING' && (
                  <div className="border border-gray-200 rounded-2xl p-4 space-y-3 bg-gray-50/70">
                    <div className="flex items-center justify-between">
                      <div className="text-base font-bold text-slate-900">
                        Hook &amp; Fastening Placement
                      </div>
                      <span className="text-xs font-medium text-slate-500">Tap to select</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      {HOOK_OPTIONS.map((opt) => {
                        const selected = activeOutfit.hookPlacement === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updateActiveOutfit({ hookPlacement: opt.id })}
                            className={`relative border rounded-xl p-3 text-left transition bg-white ${
                              opt.id === 'OTHERS' ? 'col-span-2' : ''
                            } ${
                              selected
                                ? 'border-2 border-[#5B43EE] bg-[#F3F1FF]'
                                : 'border-gray-200 hover:border-gray-300'
                            }`}
                          >
                            {selected && (
                              <span className="z-10 absolute top-2 right-2 w-5 h-5 rounded-full bg-[#5B43EE] text-white flex items-center justify-center">
                                <Check className="w-3 h-3 stroke-[2.5]" />
                              </span>
                            )}
                            <div className="text-sm font-semibold pr-6 text-slate-900">{opt.title}</div>
                            <div className="text-xs text-gray-500 mt-0.5">{opt.sub}</div>
                          </button>
                        );
                      })}
                    </div>
                    {activeOutfit.hookPlacement === 'OTHERS' && (
                      <input
                        type="text"
                        value={activeOutfit.hookCustom || ''}
                        onChange={(e) => updateActiveOutfit({ hookCustom: e.target.value })}
                        placeholder="Describe your custom fastening / opening..."
                        className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm bg-white outline-none focus:border-[#5B43EE]"
                      />
                    )}
                    <textarea
                      rows={2}
                      value={activeOutfit.hookNotes || ''}
                      onChange={(e) => updateActiveOutfit({ hookNotes: e.target.value })}
                      placeholder="Hook / zipper finishing notes..."
                      className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm bg-white outline-none focus:border-[#5B43EE]"
                    />
                  </div>
                )}

                {flowScreen === 'FABRIC_MATERIAL' && (
                  <div className="border border-gray-200 rounded-2xl p-4 space-y-3 bg-gray-50/70">
                    <div className="flex items-center justify-between">
                      <div className="text-base font-bold text-slate-900">
                        Fabric / Saree Material
                      </div>
                      <span className="text-xs font-medium text-slate-500">Optional</span>
                    </div>
                    <textarea
                      rows={3}
                      value={activeOutfit.fabricRemarks || ''}
                      onChange={(e) => updateActiveOutfit({ fabricRemarks: e.target.value })}
                      placeholder="Fabric colour, lining preference, saree border details..."
                      className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 bg-white outline-none focus:border-[#5B43EE]"
                    />
                    {renderSectionMediaControls('FABRIC_MATERIAL')}
                  </div>
                )}

                {flowScreen === 'SAMPLE_GARMENT' && (
                  <div className="space-y-4">
                    <div className="border border-gray-200 rounded-2xl p-4 space-y-3 bg-gray-50/70">
                      <div className="flex items-center justify-between">
                        <div className="text-base font-bold text-slate-900">
                          Sample Measurement Garment
                        </div>
                        <span className="text-xs font-medium text-slate-500">Optional</span>
                      </div>
                      <textarea
                        rows={3}
                        value={activeOutfit.sampleGarmentRemarks || ''}
                        onChange={(e) =>
                          updateActiveOutfit({ sampleGarmentRemarks: e.target.value })
                        }
                        placeholder="Sample blouse size adjustments, chest/waist/armhole notes..."
                        className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 bg-white outline-none focus:border-[#5B43EE]"
                      />
                      {renderSectionMediaControls('SAMPLE_GARMENT')}
                    </div>

                    <div className="border border-gray-200 rounded-2xl p-4 space-y-2 bg-gray-50/70">
                      <div className="flex items-center justify-between">
                        <label className="text-sm font-bold text-slate-900">
                          Special Fit &amp; Tailor Instructions
                        </label>
                        <span className="text-xs text-slate-500">Optional</span>
                      </div>
                      <textarea
                        rows={2}
                        value={activeOutfit.specialFitInstructions || ''}
                        onChange={(e) =>
                          updateActiveOutfit({ specialFitInstructions: e.target.value })
                        }
                        placeholder="Special fit or tailor notes..."
                        className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm bg-white outline-none focus:border-[#5B43EE]"
                      />
                    </div>
                  </div>
                )}

                {flowScreen === 'DELIVERY_CONFIRM' && (
                  <div className="space-y-4">
                    {/* Summary + Uploaded Photos */}
                    <div className="bg-gradient-to-br from-[#F3F1FF] to-white border border-[#5B43EE]/20 rounded-2xl p-4 space-y-3 shadow-xs">
                      <div className="flex items-center justify-between">
                        <div className="text-sm font-bold text-[#3E2BB8] flex items-center gap-1.5">
                          <Scissors className="w-4 h-4" />
                          Outfit {String(activeOutfit.sequence).padStart(2, '0')} Summary
                        </div>
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#5B43EE]/15 text-[#5B43EE]">
                          {activeOutfit.urgency === 'URGENT' ? 'Urgent' : 'Standard'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs text-gray-700">
                        <div>
                          <span className="font-bold text-gray-900">Garment:</span>{' '}
                          {outfitOptions.find((g) => g.id === activeOutfit.garmentType)?.title}
                        </div>
                        <div>
                          <span className="font-bold text-gray-900">Add-ons:</span>{' '}
                          {activeOutfit.addOns.length > 0
                            ? activeOutfit.addOns.map((a) => a.replace(/_/g, ' ')).join(', ')
                            : 'None'}
                        </div>
                        <div>
                          <span className="font-bold text-gray-900">Front Neck:</span>{' '}
                          {activeOutfit.frontNeckStyle === 'OTHERS'
                            ? activeOutfit.frontNeckCustom || 'Custom'
                            : FRONT_NECK_OPTIONS.find((n) => n.id === activeOutfit.frontNeckStyle)
                                ?.title || activeOutfit.frontNeckStyle}
                        </div>
                        <div>
                          <span className="font-bold text-gray-900">Back Neck:</span>{' '}
                          {activeOutfit.backNeckStyle === 'OTHERS'
                            ? activeOutfit.backNeckCustom || 'Custom'
                            : BACK_NECK_OPTIONS.find((n) => n.id === activeOutfit.backNeckStyle)
                                ?.title || activeOutfit.backNeckStyle}
                        </div>
                        <div>
                          <span className="font-bold text-gray-900">Sleeve:</span>{' '}
                          {activeOutfit.sleeveLength === 'OTHERS'
                            ? activeOutfit.sleeveCustom || 'Custom'
                            : SLEEVE_OPTIONS.find((s) => s.id === activeOutfit.sleeveLength)
                                ?.title || activeOutfit.sleeveLength}
                        </div>
                        <div>
                          <span className="font-bold text-gray-900">Hook:</span>{' '}
                          {activeOutfit.hookPlacement === 'OTHERS'
                            ? activeOutfit.hookCustom || 'Custom'
                            : HOOK_OPTIONS.find((h) => h.id === activeOutfit.hookPlacement)
                                ?.title || activeOutfit.hookPlacement}
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-[#5B43EE]/15 space-y-2">
                        <div className="text-xs font-bold text-[#3E2BB8]">
                          Uploaded Photos ({activeOutfit.photos.length})
                        </div>
                        {activeOutfit.photos.length === 0 ? (
                          <p className="text-xs text-gray-500">
                            No photos uploaded for this outfit yet.
                          </p>
                        ) : (
                          <div className="grid grid-cols-3 gap-2">
                            {activeOutfit.photos.map((p) => (
                              <div
                                key={p.id}
                                className="border border-gray-200 rounded-xl overflow-hidden bg-white shadow-xs"
                              >
                                <img
                                  src={p.croppedUrl}
                                  alt={p.section}
                                  className="w-full h-18 object-cover"
                                />
                                <div className="text-[10px] font-semibold text-center py-1 bg-gray-50 text-gray-600 truncate px-1">
                                  {p.section.replace(/_/g, ' ')}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Add Another Outfit (same page) */}
                    <div className="border border-[#5B43EE]/30 bg-[#F3F1FF]/70 rounded-2xl p-3.5 flex items-center justify-between gap-3">
                      <div className="text-xs font-semibold text-[#3E2BB8]">
                        Need to stitch another blouse or outfit?
                      </div>
                      <button
                        type="button"
                        onClick={handleAddAnotherOutfitTab}
                        className="shrink-0 px-3.5 py-2 rounded-xl border border-[#5B43EE] bg-white hover:bg-[#EAE6FF] text-[#5B43EE] text-xs font-bold transition"
                      >
                        + Add Outfit {String(outfits.length + 1).padStart(2, '0')}
                      </button>
                    </div>

                    {/* Required Delivery Date */}
                    <div>
                      <label className="block text-sm font-semibold text-gray-800 mb-1.5">
                        Required Delivery Date *
                      </label>
                      <input
                        type="date"
                        min={getTodayIso()}
                        required
                        value={activeOutfit.deliveryDate}
                        onChange={(e) => updateActiveOutfit({ deliveryDate: e.target.value })}
                        className={`w-full border rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#5B43EE] ${
                          !activeOutfit.deliveryDate || activeOutfit.deliveryDate < getTodayIso()
                            ? 'border-amber-300 bg-amber-50/40'
                            : 'border-gray-200'
                        }`}
                      />
                      {!activeOutfit.deliveryDate ? (
                        <p className="text-[11px] text-amber-700 font-medium mt-1">
                          Please select your preferred delivery date.
                        </p>
                      ) : activeOutfit.deliveryDate < getTodayIso() ? (
                        <p className="text-[11px] text-rose-600 font-medium mt-1">
                          Past date selected — please choose today or a future date.
                        </p>
                      ) : null}
                    </div>

                    {/* Terms & Conditions */}
                    <div className="border border-gray-200 rounded-2xl p-4 bg-[#FFFDF8] space-y-2">
                      <div className="text-sm font-bold text-gray-900">
                        The Inba – Terms &amp; Conditions
                      </div>
                      <ol className="list-decimal list-inside space-y-1 text-xs text-gray-600 leading-relaxed">
                        {TERMS_LIST.map((term, i) => (
                          <li key={i}>{term}</li>
                        ))}
                      </ol>
                    </div>

                    <label
                      ref={termsCheckboxRef}
                      className={`flex items-start gap-2.5 border rounded-xl p-3.5 cursor-pointer transition ${
                        highlightTerms && !flowTerms
                          ? 'border-[#5B43EE] ring-2 ring-[#5B43EE]/40 bg-[#5B43EE]/5'
                          : 'border-gray-200 bg-white'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={flowTerms}
                        onChange={(e) => {
                          setFlowTerms(e.target.checked);
                          if (e.target.checked) setHighlightTerms(false);
                        }}
                        className="mt-0.5 w-4 h-4 accent-[#5B43EE]"
                      />
                      <div className="space-y-0.5">
                        <span className="text-sm font-medium text-gray-800 block">
                          I confirm all {outfits.length} outfit(s) and accept The Inba Terms &amp;
                          Conditions
                        </span>
                        {highlightTerms && !flowTerms && (
                          <span className="text-xs font-semibold text-[#5B43EE] block">
                            Please tick this box to confirm &amp; submit your order.
                          </span>
                        )}
                      </div>
                    </label>
                  </div>
                )}
              </div>

              {/* Flow Footer CTA with Back + Continue/Submit */}
              <div className="p-3.5 border-t border-gray-200 bg-white flex items-center gap-2.5">
                {flowScreen !== 'WELCOME_CUSTOMER' && (
                  <button
                    type="button"
                    onClick={() => {
                      const prevMap: Record<FlowScreenId, FlowScreenId> = {
                        WELCOME_CUSTOMER: 'WELCOME_CUSTOMER',
                        GARMENT_STYLE: 'WELCOME_CUSTOMER',
                        FRONT_NECK: 'GARMENT_STYLE',
                        BACK_NECK: 'FRONT_NECK',
                        SLEEVE_DESIGN: 'BACK_NECK',
                        HOOK_FASTENING: 'SLEEVE_DESIGN',
                        FABRIC_MATERIAL: 'HOOK_FASTENING',
                        SAMPLE_GARMENT: 'FABRIC_MATERIAL',
                        DELIVERY_CONFIRM: 'SAMPLE_GARMENT',
                      };
                      stopVoiceRecording();
                      setFlowScreen(prevMap[flowScreen]);
                    }}
                    className="px-5 py-2.5 rounded-full border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 font-semibold text-sm transition"
                  >
                    Back
                  </button>
                )}
                {flowScreen !== 'DELIVERY_CONFIRM' ? (
                  <button
                    type="button"
                    onClick={() => {
                      const nextMap: Record<FlowScreenId, FlowScreenId> = {
                        WELCOME_CUSTOMER: 'GARMENT_STYLE',
                        GARMENT_STYLE: 'FRONT_NECK',
                        FRONT_NECK: 'BACK_NECK',
                        BACK_NECK: 'SLEEVE_DESIGN',
                        SLEEVE_DESIGN: 'HOOK_FASTENING',
                        HOOK_FASTENING: 'FABRIC_MATERIAL',
                        FABRIC_MATERIAL: 'SAMPLE_GARMENT',
                        SAMPLE_GARMENT: 'DELIVERY_CONFIRM',
                        DELIVERY_CONFIRM: 'DELIVERY_CONFIRM',
                      };
                      stopVoiceRecording();
                      setFlowScreen(nextMap[flowScreen]);
                    }}
                    disabled={
                      (flowScreen === 'WELCOME_CUSTOMER' &&
                        (!customerName.trim() || !customerCity.trim())) ||
                      (flowScreen === 'FRONT_NECK' &&
                        (!activeOutfit.frontNeckStyle ||
                          (activeOutfit.frontNeckStyle === 'OTHERS' &&
                            !activeOutfit.frontNeckCustom?.trim()))) ||
                      (flowScreen === 'BACK_NECK' &&
                        (!activeOutfit.backNeckStyle ||
                          (activeOutfit.backNeckStyle === 'OTHERS' &&
                            !activeOutfit.backNeckCustom?.trim()))) ||
                      (flowScreen === 'SLEEVE_DESIGN' &&
                        (!activeOutfit.sleeveLength ||
                          (activeOutfit.sleeveLength === 'OTHERS' &&
                            !activeOutfit.sleeveCustom?.trim()))) ||
                      (flowScreen === 'HOOK_FASTENING' &&
                        (!activeOutfit.hookPlacement ||
                          (activeOutfit.hookPlacement === 'OTHERS' &&
                            !activeOutfit.hookCustom?.trim())))
                    }
                    className="flex-1 bg-[#5B43EE] hover:bg-[#4A34D4] disabled:bg-gray-300 text-white font-semibold py-2.5 rounded-full text-sm transition shadow-sm"
                  >
                    Continue
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (!flowTerms) {
                        setHighlightTerms(true);
                        termsCheckboxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        setTimeout(() => setHighlightTerms(false), 3500);
                        return;
                      }
                      handleFlowFinalSubmit();
                    }}
                    disabled={submittingEnquiry}
                    className={`flex-1 font-semibold py-2.5 rounded-full text-sm transition shadow-sm ${
                      !flowTerms
                        ? 'bg-[#5B43EE]/85 hover:bg-[#5B43EE] text-white'
                        : 'bg-[#5B43EE] hover:bg-[#4A34D4] text-white'
                    } disabled:bg-gray-300`}
                  >
                    {submittingEnquiry
                      ? 'Submitting...'
                      : `Confirm & Submit ${outfits.length} Outfit(s)`}
                  </button>
                )}
              </div>
            </div>

            {/* Remove Outfit Tab Confirmation Popup */}
            {confirmRemoveOutfitIdx !== null && outfits[confirmRemoveOutfitIdx] && (
              <div className="absolute inset-0 z-40 bg-black/50 flex items-center justify-center p-5">
                <div className="w-full max-w-xs bg-white rounded-2xl p-5 shadow-xl space-y-3 text-center">
                  <div className="text-base font-bold text-gray-900">
                    Remove Outfit {String(outfits[confirmRemoveOutfitIdx].sequence).padStart(2, '0')}?
                  </div>
                  <p className="text-sm text-gray-600">
                    All selected designs, notes, and uploaded photos for this outfit will be removed.
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setConfirmRemoveOutfitIdx(null)}
                      className="flex-1 py-2.5 rounded-full border border-gray-200 bg-white text-gray-700 text-sm font-semibold"
                    >
                      Keep Outfit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const removeIdx = confirmRemoveOutfitIdx;
                        const next = outfits
                          .filter((_, i) => i !== removeIdx)
                          .map((item, i) => ({
                            ...item,
                            sequence: i + 1,
                            id: `OUTFIT-${String(i + 1).padStart(2, '0')}`,
                          }));
                        setOutfits(next);
                        setActiveOutfitIdx(Math.max(0, Math.min(activeOutfitIdx, next.length - 1)));
                        setConfirmRemoveOutfitIdx(null);
                      }}
                      className="flex-1 py-2.5 rounded-full bg-red-600 text-white text-sm font-semibold"
                    >
                      Yes, Remove
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Resume Auto-Saved Draft Modal */}
            {pendingDraft && (
              <div className="absolute inset-0 z-50 bg-black/55 flex items-center justify-center p-5">
                <div className="w-full max-w-xs bg-white rounded-2xl p-5 shadow-2xl space-y-3.5 text-center">
                  <div className="w-11 h-11 rounded-full bg-[#5B43EE]/10 text-[#5B43EE] flex items-center justify-center mx-auto text-xl">
                    📝
                  </div>
                  <div className="space-y-1">
                    <div className="text-base font-bold text-gray-900">
                      Continue your saved enquiry?
                    </div>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      You have an unfinished draft with{' '}
                      <strong>{pendingDraft.outfits?.length || 1} outfit(s)</strong> saved automatically.
                    </p>
                  </div>
                  <div className="flex flex-col gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (Array.isArray(pendingDraft.outfits) && pendingDraft.outfits.length > 0) {
                          setOutfits(pendingDraft.outfits);
                        }
                        if (typeof pendingDraft.activeOutfitIdx === 'number') {
                          setActiveOutfitIdx(pendingDraft.activeOutfitIdx);
                        }
                        if (pendingDraft.flowScreen) {
                          setFlowScreen(pendingDraft.flowScreen);
                        }
                        if (pendingDraft.customerName) setCustomerName(pendingDraft.customerName);
                        if (pendingDraft.customerCity) setCustomerCity(pendingDraft.customerCity);
                        if (pendingDraft.serviceType) setServiceType(pendingDraft.serviceType);
                        setPendingDraft(null);
                      }}
                      className="w-full py-2.5 rounded-full bg-[#5B43EE] hover:bg-[#4A34D4] text-white text-xs font-bold shadow-sm transition"
                    >
                      Continue Where I Left Off
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (typeof window !== 'undefined') {
                          window.localStorage.removeItem(getDraftKey(waPhone));
                        }
                        setPendingDraft(null);
                      }}
                      className="w-full py-2.5 rounded-full border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-semibold transition"
                    >
                      Start Fresh
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Cancel Confirmation Warning Popup */}
            {confirmCancelOpen && (
              <div className="absolute inset-0 z-40 bg-black/50 flex items-center justify-center p-5">
                <div className="w-full max-w-xs bg-white rounded-2xl p-5 shadow-xl space-y-3 text-center">
                  <div className="text-base font-bold text-gray-900">
                    Cancel this stitching order?
                  </div>
                  <p className="text-sm text-gray-600">
                    Your selected designs and uploaded photos will not be saved.
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setConfirmCancelOpen(false)}
                      className="flex-1 py-2.5 rounded-full border border-gray-200 bg-white text-gray-700 text-sm font-semibold"
                    >
                      Keep Editing
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmCancelOpen(false);
                        setFlowOpen(false);
                        if (isDirectMode) window.close();
                      }}
                      className="flex-1 py-2.5 rounded-full bg-red-600 text-white text-sm font-semibold"
                    >
                      Yes, Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── 3-Step Order Change / Correction Modal ───────────────────── */}
        {changeOpen && (() => {
          const extractGarment = (of: any) => {
            const m = /👗\s*Garment:\s*([^\n]+)/i.exec(of?.customer_notes || '');
            return m ? m[1].trim() : of?.outfit_label || 'Outfit';
          };
          const selectedOrd = changeOrders.find((o) => o.order_id === selectedChangeOrderId);
          const selectedOut = selectedOrd?.outfits?.find(
            (of: any) => of.order_outfit_id === selectedChangeOutfitId,
          );

          return (
            <div className="absolute inset-0 z-30 bg-black/50 flex items-end justify-center">
              <div className="w-full h-[88%] bg-white rounded-t-3xl shadow-2xl flex flex-col overflow-hidden">
                {/* Header + Progress */}
                <div className="px-4 pt-3.5 pb-2.5 border-b border-gray-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-bold text-gray-900">Request Order Change</div>
                      <div className="text-[11px] text-gray-500">
                        Step {changeStep} of 3 ·{' '}
                        {changeStep === 1
                          ? 'Select Existing Order / Enquiry'
                          : changeStep === 2
                            ? `Select Outfit in ${selectedOrd?.order_number || ''}`
                            : `${selectedOrd?.order_number || ''} • ${extractGarment(selectedOut)}`}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setChangeOpen(false)}
                      className="p-1 rounded-full hover:bg-gray-100 text-gray-500"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#5B43EE] transition-all duration-300 rounded-full"
                      style={{ width: `${(changeStep / 3) * 100}%` }}
                    />
                  </div>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {loadingChangeOrders ? (
                    <div className="py-10 text-center text-xs text-gray-500">
                      Loading your existing orders...
                    </div>
                  ) : changeOrders.length === 0 ? (
                    <div className="py-10 text-center text-xs text-gray-500">
                      No previous orders found for +{waPhone}. Submit a New Stitching Order first.
                    </div>
                  ) : changeStep === 1 ? (
                    <div className="space-y-2">
                      {changeOrders.map((ord) => {
                        const active = selectedChangeOrderId === ord.order_id;
                        const outfitSummary =
                          (ord.outfits || []).map((of: any) => extractGarment(of)).join(', ') ||
                          'Custom Stitching';
                        const orderDate = ord.created_at
                          ? new Date(ord.created_at).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })
                          : '';
                        return (
                          <button
                            key={ord.order_id}
                            type="button"
                            onClick={() => {
                              setSelectedChangeOrderId(ord.order_id);
                              setSelectedChangeOutfitId(ord.outfits?.[0]?.order_outfit_id || null);
                              setChangeStep(2);
                            }}
                            className={`w-full text-left p-3 rounded-2xl border text-xs transition ${
                              active
                                ? 'border-[#5B43EE] bg-[#5B43EE]/5'
                                : 'border-gray-200 hover:bg-gray-50'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-gray-900 text-sm">
                                {ord.order_number}
                              </span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  ord.order_type === 'STITCHING_REQUEST'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {ord.order_type === 'STITCHING_REQUEST' ? 'Enquiry' : 'Confirmed'}
                              </span>
                            </div>
                            <div className="text-xs font-semibold text-gray-700 mt-1">
                              {outfitSummary}
                            </div>
                            <div className="text-[11px] text-gray-500 mt-0.5 flex items-center justify-between">
                              <span>Ordered: {orderDate}</span>
                              <span className="text-[#5B43EE] font-semibold">Select →</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : changeStep === 2 && selectedOrd ? (
                    <div className="space-y-2.5">
                      {(selectedOrd.outfits || []).map((of: any, idx: number) => {
                        const active = selectedChangeOutfitId === of.order_outfit_id;
                        const garmentName = extractGarment(of);
                        return (
                          <button
                            key={of.order_outfit_id}
                            type="button"
                            onClick={() => {
                              setSelectedChangeOutfitId(of.order_outfit_id);
                              setChangeStep(3);
                            }}
                            className={`w-full text-left p-3.5 rounded-2xl border text-xs transition space-y-1 ${
                              active
                                ? 'border-[#5B43EE] bg-[#5B43EE]/5'
                                : 'border-gray-200 hover:bg-gray-50'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-gray-900 text-sm">
                                Outfit {String(idx + 1).padStart(2, '0')} · {garmentName}
                              </span>
                              <span className="text-[#5B43EE] font-semibold">Edit →</span>
                            </div>
                            {of.customer_notes && (
                              <p className="text-xs text-gray-600 leading-relaxed whitespace-pre-line">
                                {of.customer_notes}
                              </p>
                            )}
                            {Array.isArray(of.photos) && of.photos.length > 0 && (
                              <div className="grid grid-cols-3 gap-1.5 pt-2">
                                {of.photos.map((ph: any, pIdx: number) => (
                                  <div
                                    key={pIdx}
                                    className="rounded-lg border border-gray-200 overflow-hidden bg-gray-50"
                                  >
                                    <img
                                      src={ph.url}
                                      alt={ph.category || 'Photo'}
                                      className="w-full h-16 object-cover"
                                    />
                                  </div>
                                ))}
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      <div>
                        <label className="block text-xs font-bold text-gray-800 mb-1.5">
                          Describe Changes Needed
                        </label>
                        <textarea
                          rows={3}
                          placeholder="e.g. Change back neck to Deep U-Neck, keep sleeve 10.5 inches..."
                          value={changeNotes}
                          onChange={(e) => setChangeNotes(e.target.value)}
                          className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs text-gray-900"
                        />
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        <label className="px-3.5 py-2 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-xs font-semibold text-gray-700 cursor-pointer flex items-center gap-1.5">
                          <Camera className="w-3.5 h-3.5 text-[#5B43EE]" />
                          <span>Add Photo + Crop ({changePhotos.length})</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const reader = new FileReader();
                              reader.onload = () => {
                                if (typeof reader.result === 'string') {
                                  setPendingCrop({
                                    section: 'FRONT_NECK',
                                    originalUrl: reader.result,
                                    isChangePhoto: true,
                                  });
                                }
                              };
                              reader.readAsDataURL(file);
                              e.target.value = '';
                            }}
                          />
                        </label>

                        <button
                          type="button"
                          onClick={async () => {
                            if (recordingChangeVoice) {
                              changeRecorderRef.current?.stop();
                              setRecordingChangeVoice(false);
                              return;
                            }
                            try {
                              const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                              const rec = new MediaRecorder(stream);
                              changeChunksRef.current = [];
                              rec.ondataavailable = (ev) => {
                                if (ev.data.size > 0) changeChunksRef.current.push(ev.data);
                              };
                              rec.onstop = async () => {
                                stream.getTracks().forEach((t) => t.stop());
                                const blob = new Blob(changeChunksRef.current, { type: 'audio/webm' });
                                const reader = new FileReader();
                                reader.onloadend = async () => {
                                  const dataUrl = typeof reader.result === 'string' ? reader.result : '';
                                  setTranscribingChangeVoice(true);
                                  let transcript = 'Voice correction note';
                                  try {
                                    const sttRes = await fetch(`${API_BASE}/api/whatsapp/stt/transcribe`, {
                                      method: 'POST',
                                      headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify({ audioDataUrl: dataUrl }),
                                    });
                                    const sttData = await sttRes.json();
                                    if (sttData.success && sttData.text) transcript = sttData.text;
                                  } catch {}
                                  setChangeVoices((prev) => [
                                    ...prev,
                                    { id: `cv_${Date.now()}`, durationSec: 5, transcript, audioDataUrl: dataUrl },
                                  ]);
                                  if (transcript && transcript !== 'Voice correction note') {
                                    setChangeNotes((prev) => (prev ? `${prev}\n${transcript}` : transcript));
                                  }
                                  setTranscribingChangeVoice(false);
                                };
                                reader.readAsDataURL(blob);
                              };
                              changeRecorderRef.current = rec;
                              rec.start();
                              setRecordingChangeVoice(true);
                            } catch {
                              alert('Microphone permission is required for voice notes.');
                            }
                          }}
                          className={`px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 ${
                            recordingChangeVoice
                              ? 'bg-red-50 border-red-300 text-red-600'
                              : 'bg-gray-50 border-gray-200 text-gray-700'
                          }`}
                        >
                          <Mic className="w-3.5 h-3.5" />
                          <span>
                            {recordingChangeVoice
                              ? 'Stop Recording'
                              : transcribingChangeVoice
                                ? 'Transcribing...'
                                : `Voice Note (${changeVoices.length})`}
                          </span>
                        </button>
                      </div>

                      {changePhotos.length > 0 && (
                        <div className="grid grid-cols-3 gap-2">
                          {changePhotos.map((cp) => (
                            <div
                              key={cp.id}
                              className="relative rounded-xl overflow-hidden border border-gray-200 bg-gray-50"
                            >
                              <img
                                src={cp.dataUrl}
                                alt="Change"
                                className="w-full h-20 object-cover"
                              />
                              <div className="flex items-center justify-between px-1.5 py-1 bg-white border-t border-gray-100">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPendingCrop({
                                      section: 'FRONT_NECK',
                                      originalUrl: cp.originalUrl,
                                      existingPhotoId: cp.id,
                                      isChangePhoto: true,
                                    })
                                  }
                                  className="text-[10px] font-bold text-[#5B43EE] flex items-center gap-0.5"
                                >
                                  <Crop className="w-3 h-3" /> Crop
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setChangePhotos((prev) => prev.filter((p) => p.id !== cp.id))
                                  }
                                  className="text-[10px] font-bold text-red-500"
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {changeVoices.length > 0 && (
                        <div className="space-y-1.5">
                          {changeVoices.map((vn) => (
                            <div
                              key={vn.id}
                              className="flex items-center justify-between gap-2 p-2 rounded-xl bg-gray-50 border border-gray-200 text-[11px]"
                            >
                              <span className="truncate text-gray-700">🎤 {vn.transcript}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  setChangeVoices((prev) => prev.filter((v) => v.id !== vn.id))
                                }
                                className="text-red-500 font-bold shrink-0"
                              >
                                ×
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div className="p-3.5 border-t border-gray-200 bg-white flex items-center gap-2">
                  {changeStep > 1 ? (
                    <button
                      type="button"
                      onClick={() => setChangeStep(changeStep === 3 ? 2 : 1)}
                      className="px-4 py-2 rounded-full border border-gray-200 text-xs font-semibold text-gray-700"
                    >
                      Back
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setChangeOpen(false)}
                      className="px-4 py-2 rounded-full border border-gray-200 text-xs font-semibold text-gray-700"
                    >
                      Cancel
                    </button>
                  )}
                  {changeStep === 3 && (
                    <button
                      type="button"
                      disabled={
                        submittingChange ||
                        (!changeNotes.trim() && changePhotos.length === 0 && changeVoices.length === 0)
                      }
                      onClick={async () => {
                        try {
                          setSubmittingChange(true);
                          const res = await fetch(`${API_BASE}/api/whatsapp/simulator/submit-order-change`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              wa_phone: waPhone,
                              order_id: selectedChangeOrderId,
                              order_outfit_id: selectedChangeOutfitId,
                              change_notes: changeNotes.trim(),
                              photos: changePhotos.map((p) => ({ section: 'CHANGE_REQUEST', dataUrl: p.dataUrl })),
                              voice_notes: changeVoices.map((v) => ({
                                section: 'CHANGE_REQUEST',
                                durationSec: v.durationSec,
                                transcript: v.transcript,
                                audioDataUrl: v.audioDataUrl,
                              })),
                            }),
                          });
                          const data = await res.json();
                          if (data.success) {
                            setChangeOpen(false);
                            if (isDirectMode) {
                              setDirectNotice(
                                `Change request saved on ${data.orderNumber} (${data.outfitLabel}). Sent to WhatsApp!`,
                              );
                              void loadCustomerOrders(waPhone);
                            }
                            pushMessage({
                              sender: 'bot',
                              text: `✅ *Change Request Saved!*\nOrder: *${data.orderNumber}*\nOutfit: *${data.outfitLabel}*\n\nOur tailoring team has received your updated notes/media inside ${data.orderNumber}.`,
                            });
                          } else {
                            alert(data.error || 'Failed to save change request');
                          }
                        } finally {
                          setSubmittingChange(false);
                        }
                      }}
                      className="flex-1 bg-[#5B43EE] hover:bg-[#4A34D4] disabled:bg-gray-300 text-white font-semibold py-2 rounded-full text-xs transition"
                    >
                      {submittingChange ? 'Saving Change...' : 'Submit Change to Order'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

        {/* ── Standalone Design Enquiry Form Modal ─────────────────────── */}
        {designEnquiryItem && (
          <div className="absolute inset-0 z-30 bg-black/50 flex items-end justify-center">
            <div className="w-full max-h-[90%] bg-white rounded-t-3xl shadow-2xl flex flex-col overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
                <div>
                  <div className="text-sm font-bold text-gray-900">Design Enquiry Form</div>
                  <div className="text-[11px] text-gray-500 mt-0.5">
                    Share your details, extra reference photos or voice notes
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDesignEnquiryItem(null)}
                  className="p-1.5 rounded-full hover:bg-gray-100 text-gray-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                {/* Selected Website Design Card */}
                <div className="flex gap-3.5 p-3.5 rounded-2xl bg-[#5B43EE]/5 border border-[#5B43EE]/20 items-center">
                  <img
                    src={designEnquiryItem.imageUrl}
                    alt={designEnquiryItem.title}
                    className="w-18 h-18 rounded-xl object-cover shrink-0 bg-gray-100 border border-white shadow-xs"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5">
                      {designEnquiryItem.sku && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-[#5B43EE] border border-[#5B43EE]/20">
                          {designEnquiryItem.sku}
                        </span>
                      )}
                      <span className="text-[10px] font-semibold text-gray-500">
                        {designEnquiryItem.category}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-gray-900 line-clamp-2 leading-snug">
                      {designEnquiryItem.title}
                    </div>
                    {designEnquiryItem.price && (
                      <div className="text-xs font-bold text-emerald-700">
                        {designEnquiryItem.price}
                      </div>
                    )}
                  </div>
                </div>

                {/* Preloaded Customer Details */}
                <div className="bg-gray-50/70 rounded-2xl p-4 border border-gray-100 space-y-3">
                  <div className="text-xs font-bold text-gray-800">Your Contact Details</div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-semibold text-gray-500 mb-1">
                        Name
                      </label>
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-gray-500 mb-1">
                        WhatsApp Number
                      </label>
                      <input
                        type="text"
                        value={`+${waPhone}`}
                        readOnly
                        className="w-full rounded-xl border border-gray-200 bg-gray-100/80 px-3 py-2 text-xs text-gray-600"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-gray-500 mb-1">
                      City / Area
                    </label>
                    <input
                      type="text"
                      value={customerCity}
                      onChange={(e) => setCustomerCity(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900"
                    />
                  </div>
                </div>

                {/* Instructions / Description */}
                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1">
                    Description / Instructions (Optional)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="e.g. Need this design on my silk saree blouse, please share approximate quote & delivery time..."
                    value={enquiryNotes}
                    onChange={(e) => setEnquiryNotes(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs text-gray-900"
                  />
                </div>

                {/* Optional Extra Reference Photos & Voice Note */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-gray-800">
                    Additional Reference Photos or Voice Note (Optional)
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <label className="px-3 py-1.5 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-xs font-semibold text-gray-700 cursor-pointer flex items-center gap-1.5">
                      <Camera className="w-3.5 h-3.5 text-[#5B43EE]" />
                      <span>Add Photo + Crop ({enquiryPhotos.length})</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            if (typeof reader.result === 'string') {
                              setPendingCrop({
                                section: 'FRONT_NECK',
                                originalUrl: reader.result,
                                isEnquiryPhoto: true,
                              });
                            }
                          };
                          reader.readAsDataURL(file);
                          e.target.value = '';
                        }}
                      />
                    </label>

                    <button
                      type="button"
                      onClick={async () => {
                        if (recordingEnquiryVoice) {
                          enquiryRecorderRef.current?.stop();
                          setRecordingEnquiryVoice(false);
                          return;
                        }
                        try {
                          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                          const rec = new MediaRecorder(stream);
                          enquiryChunksRef.current = [];
                          rec.ondataavailable = (ev) => {
                            if (ev.data.size > 0) enquiryChunksRef.current.push(ev.data);
                          };
                          rec.onstop = async () => {
                            stream.getTracks().forEach((t) => t.stop());
                            const blob = new Blob(enquiryChunksRef.current, { type: 'audio/webm' });
                            const reader = new FileReader();
                            reader.onloadend = async () => {
                              const dataUrl = typeof reader.result === 'string' ? reader.result : '';
                              setTranscribingEnquiryVoice(true);
                              let transcript = 'Voice enquiry note';
                              try {
                                const sttRes = await fetch(`${API_BASE}/api/whatsapp/stt/transcribe`, {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ audioDataUrl: dataUrl }),
                                });
                                const sttData = await sttRes.json();
                                if (sttData.success && sttData.text) transcript = sttData.text;
                              } catch {}
                              setEnquiryVoices((prev) => [
                                ...prev,
                                { id: `ev_${Date.now()}`, durationSec: 5, transcript, audioDataUrl: dataUrl },
                              ]);
                              if (transcript && transcript !== 'Voice enquiry note') {
                                setEnquiryNotes((prev) => (prev ? `${prev}\n${transcript}` : transcript));
                              }
                              setTranscribingEnquiryVoice(false);
                            };
                            reader.readAsDataURL(blob);
                          };
                          enquiryRecorderRef.current = rec;
                          rec.start();
                          setRecordingEnquiryVoice(true);
                        } catch {
                          alert('Microphone permission is required for voice notes.');
                        }
                      }}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 ${
                        recordingEnquiryVoice
                          ? 'bg-red-50 border-red-300 text-red-600'
                          : 'bg-gray-50 border-gray-200 text-gray-700'
                      }`}
                    >
                      <Mic className="w-3.5 h-3.5" />
                      <span>
                        {recordingEnquiryVoice
                          ? 'Stop Recording'
                          : transcribingEnquiryVoice
                            ? 'Transcribing...'
                            : `Voice Note (${enquiryVoices.length})`}
                      </span>
                    </button>
                  </div>

                  {enquiryPhotos.length > 0 && (
                    <div className="grid grid-cols-3 gap-2 pt-1">
                      {enquiryPhotos.map((ep) => (
                        <div
                          key={ep.id}
                          className="rounded-xl overflow-hidden border border-gray-200 bg-gray-50"
                        >
                          <img
                            src={ep.dataUrl}
                            alt="Reference"
                            className="w-full h-20 object-cover"
                          />
                          <div className="flex items-center justify-between px-1.5 py-1 bg-white border-t border-gray-100">
                            <button
                              type="button"
                              onClick={() =>
                                setPendingCrop({
                                  section: 'FRONT_NECK',
                                  originalUrl: ep.originalUrl,
                                  existingPhotoId: ep.id,
                                  isEnquiryPhoto: true,
                                })
                              }
                              className="text-[10px] font-bold text-[#5B43EE] flex items-center gap-0.5"
                            >
                              <Crop className="w-3 h-3" /> Crop
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setEnquiryPhotos((prev) => prev.filter((p) => p.id !== ep.id))
                              }
                              className="text-[10px] font-bold text-red-500"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="p-3.5 border-t border-gray-200 bg-white flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDesignEnquiryItem(null)}
                  className="px-4 py-2 rounded-full border border-gray-200 text-xs font-semibold text-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={submittingDesignEnquiry || !customerName.trim()}
                  onClick={async () => {
                    try {
                      setSubmittingDesignEnquiry(true);
                      const isEmb = designEnquiryItem.category.toLowerCase().includes('embroidery');
                      const payload = {
                        customer: {
                          name: customerName,
                          location: customerCity,
                          wa_phone: waPhone,
                        },
                        service_type: 'STITCHING',
                        outfits: [
                          {
                            outfit_type: isEmb ? 'BRIDAL_BLOUSE' : 'PATTERN_BLOUSE',
                            add_ons: [],
                            front_neck: 'AS_PER_DESIGN',
                            back_neck: 'AS_PER_DESIGN',
                            sleeve_length: 'AS_PER_DESIGN',
                            hook_placement: 'BACK_HOOK',
                            urgency: 'NORMAL',
                            catalog_image_url: designEnquiryItem.imageUrl,
                            catalog_url: designEnquiryItem.handle
                              ? `https://theinba.com/products/${designEnquiryItem.handle}`
                              : `https://theinba.com/collections/${isEmb ? 'embroidery-blouse' : 'blouse'}`,
                            style_notes: `Catalog Design Enquiry: ${designEnquiryItem.title}${designEnquiryItem.sku ? ` (${designEnquiryItem.sku})` : ''}${enquiryNotes.trim() ? `\nCustomer Notes: ${enquiryNotes.trim()}` : ''}`,
                            photos: enquiryPhotos.map((p) => ({
                              section: 'DESIGN_ENQUIRY',
                              dataUrl: p.dataUrl,
                            })),
                            voice_notes: enquiryVoices.map((v) => ({
                              section: 'DESIGN_ENQUIRY',
                              durationSec: v.durationSec,
                              transcript: v.transcript,
                              audioDataUrl: v.audioDataUrl,
                            })),
                          },
                        ],
                      };

                      const res = await fetch(`${API_BASE}/api/whatsapp/simulator/submit-enquiry`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(payload),
                      });
                      const data = await res.json();
                      if (data.success) {
                        const chosen = designEnquiryItem;
                        const cleanNotes = enquiryNotes.trim();
                        const photoCount = enquiryPhotos.length;
                        setDesignEnquiryItem(null);
                        if (isDirectMode) {
                          setDirectSubmittedOrder(data.orderNumber);
                        }
                        pushMessage({
                          sender: 'bot',
                          text: [
                            `✅ *Design Enquiry Received • ${data.orderNumber}*`,
                            ``,
                            `*Design:* ${chosen.title}${chosen.sku ? ` (${chosen.sku})` : ''}`,
                            chosen.price ? `*Catalog Price:* ${chosen.price}` : '',
                            `*Customer:* ${customerName}`,
                            cleanNotes ? `*Notes:* ${cleanNotes}` : '',
                            photoCount > 0 ? `*Reference Photos:* ${photoCount} attached` : '',
                            ``,
                            `_Thank you! Our boutique stylist will review your enquiry and reply here shortly with pricing & delivery timeline._`,
                          ]
                            .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
                            .join('\n'),
                        });
                      } else {
                        alert(data.error || 'Failed to submit enquiry');
                      }
                    } finally {
                      setSubmittingDesignEnquiry(false);
                    }
                  }}
                  className="flex-1 bg-[#00A884] hover:bg-[#008F6F] disabled:bg-gray-300 text-white font-semibold py-2 rounded-full text-xs transition"
                >
                  {submittingDesignEnquiry ? 'Sending Enquiry...' : 'Submit Design Enquiry'}
                </button>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* Desktop Backend Sync Inspector */}
      {showJsonInspector && (
        <aside className="hidden lg:flex flex-col w-[420px] h-[92dvh] max-h-[860px] bg-[#1E293B] text-slate-100 rounded-2xl p-4 border border-slate-700 shadow-2xl">
          <div className="flex items-center justify-between pb-3 border-b border-slate-700">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#25D366]" />
              <h2 className="text-sm font-semibold">Live Backend Sync Payload</h2>
            </div>
            <span className="text-[11px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded">
              Sandbox Safe
            </span>
          </div>
          <p className="text-xs text-slate-400 my-2">
            Exact structured data captured from WhatsApp Flow ready to sync to{' '}
            <code className="text-emerald-300">Sewvee-Backend-API</code> &amp;{' '}
            <code className="text-emerald-300">Sewvee-Business-Web</code>:
          </p>
          <pre className="flex-1 overflow-auto bg-[#0F172A] rounded-xl p-3 text-[11px] text-emerald-300 leading-relaxed">
            {JSON.stringify(backendPayloadPreview, null, 2)}
          </pre>
          <div className="mt-3 pt-3 border-t border-slate-700 flex items-center justify-between text-xs text-slate-400">
            <span>Outfits in Draft: {outfits.length}</span>
            <button
              onClick={() => {
                setOutfits([createEmptyOutfit(1)]);
                setActiveOutfitIdx(0);
                setConfirmedOrderNumber(null);
                setHumanHandoff(false);
                setFlowTerms(false);
                setMessages([
                  {
                    id: 'sys-reset',
                    sender: 'system',
                    text: 'Simulator Reset — Send "Hi" to test again',
                    time: nowTime(),
                  },
                ]);
              }}
              className="text-rose-400 hover:text-rose-300 font-medium flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5 rotate-45" /> Reset Session
            </button>
          </div>
        </aside>
      )}

      {/* Free-Form 4-Corner Auto Crop Pop-up */}
      <FreeFormCropModal
        open={Boolean(pendingCrop)}
        imageSrc={pendingCrop?.originalUrl || null}
        sectionTitle={pendingCrop?.section.replace('_', ' ') || 'Design Photo'}
        onClose={() => setPendingCrop(null)}
        onCropComplete={(croppedDataUrl: string) => {
          if (!pendingCrop) return;
          if (pendingCrop.isEnquiryPhoto) {
            if (pendingCrop.existingPhotoId) {
              setEnquiryPhotos((prev) =>
                prev.map((p) =>
                  p.id === pendingCrop.existingPhotoId ? { ...p, dataUrl: croppedDataUrl } : p,
                ),
              );
            } else {
              setEnquiryPhotos((prev) => [
                ...prev,
                {
                  id: `ep_${Date.now()}_${Math.random()}`,
                  originalUrl: pendingCrop.originalUrl,
                  dataUrl: croppedDataUrl,
                },
              ]);
            }
            setPendingCrop(null);
            return;
          }
          if (pendingCrop.isChangePhoto) {
            if (pendingCrop.existingPhotoId) {
              setChangePhotos((prev) =>
                prev.map((p) =>
                  p.id === pendingCrop.existingPhotoId ? { ...p, dataUrl: croppedDataUrl } : p,
                ),
              );
            } else {
              setChangePhotos((prev) => [
                ...prev,
                {
                  id: `cp_${Date.now()}_${Math.random()}`,
                  originalUrl: pendingCrop.originalUrl,
                  dataUrl: croppedDataUrl,
                },
              ]);
            }
            setPendingCrop(null);
            return;
          }
          if (pendingCrop.existingPhotoId) {
            updateActiveOutfit({
              photos: activeOutfit.photos.map((p) =>
                p.id === pendingCrop.existingPhotoId ? { ...p, croppedUrl: croppedDataUrl } : p,
              ),
            });
          } else {
            const newPhoto: UploadedPhoto = {
              id: `ph-${Date.now()}-${Math.random()}`,
              section: pendingCrop.section,
              originalUrl: pendingCrop.originalUrl,
              croppedUrl: croppedDataUrl,
            };
            updateActiveOutfit({ photos: [...activeOutfit.photos, newPhoto] });
          }
          setPendingCrop(null);
        }}
      />
    </div>
  );
}
