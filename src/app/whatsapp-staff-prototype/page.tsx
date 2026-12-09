'use client';

import React, { useEffect, useState } from 'react';
import DirectOwnerAssignView from './DirectOwnerAssignView';
import {
  CheckCircle2,
  Clock,
  Scissors,
  Sparkles,
  UserCheck,
  Send,
  ShieldCheck,
  ChevronRight,
  X,
  AlertCircle,
  ClipboardList,
  Phone,
  ArrowLeft,
  Copy,
  Share2,
  Eye,
  ShoppingBag,
} from 'lucide-react';

type StaffRole = 'CUTTING' | 'EMBROIDERY' | 'TAILOR';
type JobStatus = 'UNASSIGNED' | 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED';

interface StaffMember {
  id: number;
  name: string;
  role: StaffRole;
  roleLabel: string;
  phone: string;
}

interface PrototypeOutfit {
  id: string;
  orderNumber: string;
  customerName: string;
  outfitTitle: string;
  dueDate: string;
  urgency: 'STANDARD' | 'URGENT';
  measurements: { label: string; value: string }[];
  neckSpec: { label: string; value: string }[];
  sleeveHookSpec: { label: string; value: string }[];
  embroiderySpec: { label: string; value: string }[];
  cuttingSpec: { label: string; value: string }[];
  photos: { label: string; url: string }[];
  assignments: Record<
    StaffRole,
    {
      staffId: number | null;
      staffName: string | null;
      status: JobStatus;
      note: string;
      updatedAt: string | null;
      startedAt?: string | null;
      startedAtMs?: number | null;
      completedAt?: string | null;
      durationText?: string | null;
    }
  >;
}

interface SimMsg {
  id: string;
  sender: 'system' | 'user' | 'bot';
  text: string;
  time: string;
  ctaLabel?: string;
  onCta?: () => void;
  menuButtons?: { label: string; onClick: () => void }[];
}

const STAFF_LIST: StaffMember[] = [
  { id: 101, name: 'Ravi Kumar', role: 'CUTTING', roleLabel: 'Cutting Master', phone: '919876543210' },
  { id: 102, name: 'Meena Devi', role: 'EMBROIDERY', roleLabel: 'Aari & Embroidery', phone: '919876543211' },
  { id: 103, name: 'Karthik Raja', role: 'TAILOR', roleLabel: 'Master Tailor', phone: '919876543212' },
  { id: 104, name: 'Lakshmi S', role: 'TAILOR', roleLabel: 'Blouse Tailor', phone: '919876543213' },
];

const ROLE_LABELS: Record<StaffRole, string> = {
  CUTTING: 'Cutting Master',
  EMBROIDERY: 'Aari & Embroidery',
  TAILOR: 'Tailor',
};

interface CatalogProduct {
  id: string;
  sku: string;
  title: string;
  category: 'Pattern Blouse' | 'Embroidery Blouse' | 'Bridal Aari';
  price: string;
  imageUrl: string;
  description: string;
  url: string;
}

const PROTOTYPE_PRODUCTS: CatalogProduct[] = [
  {
    id: 'p1',
    sku: 'BLO-212',
    title: 'Mint Green Floral Cut-Out Pattern Blouse',
    category: 'Pattern Blouse',
    price: '₹2,450',
    imageUrl: '/blouse_necks/neck_27.jpg',
    description: 'Princess cut with custom cut-out back neck & elbow sleeves.',
    url: 'https://theinba.com/products/mint-green-floral-cut-out-blouse',
  },
  {
    id: 'p2',
    sku: 'BLO-245',
    title: 'Royal Boat Neck Contrast Piping Blouse',
    category: 'Pattern Blouse',
    price: '₹2,850',
    imageUrl: '/blouse_necks/close_neck.png',
    description: 'Boat front neck with keyhole back & contrast potli finish.',
    url: 'https://theinba.com/products/royal-boat-neck-blouse',
  },
  {
    id: 'p3',
    sku: 'EMB-108',
    title: 'Peacock Feather Aari Work Blouse',
    category: 'Embroidery Blouse',
    price: '₹4,600',
    imageUrl: '/blouse_necks/neck_6.jpg',
    description: 'Hand-crafted peacock motif in silk thread & antique beads.',
    url: 'https://theinba.com/products/peacock-feather-aari-blouse',
  },
  {
    id: 'p4',
    sku: 'EMB-134',
    title: 'Antique Gold Cutdana Sleeve Work Blouse',
    category: 'Embroidery Blouse',
    price: '₹6,800',
    imageUrl: '/blouse_necks/back_square_neck.png',
    description: 'Rich cutdana & sugar-bead border across sleeves and back.',
    url: 'https://theinba.com/products/antique-gold-cutdana-blouse',
  },
  {
    id: 'p5',
    sku: 'BRD-019',
    title: 'Grand Bridal Zardosi & Maggam Work Blouse',
    category: 'Bridal Aari',
    price: '₹12,500',
    imageUrl: '/real_blouse_neck_designs_reference.jpg',
    description: 'Full bridal zardosi, kundan & maggam work with custom tassels.',
    url: 'https://theinba.com/products/grand-bridal-zardosi-blouse',
  },
];

const nowTime = () =>
  new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

const INITIAL_OUTFITS: PrototypeOutfit[] = [
  {
    id: 'ORD-156-1',
    orderNumber: '#ORD-156',
    customerName: 'Kayal',
    outfitTitle: 'Outfit 1 • Bridal Blouse',
    dueDate: '10 Dec 2026',
    urgency: 'URGENT',
    measurements: [
      { label: 'Chest', value: '36"' },
      { label: 'Waist', value: '30"' },
      { label: 'Length', value: '14.5"' },
      { label: 'Shoulder', value: '14"' },
      { label: 'Sleeve', value: '10.5"' },
      { label: 'Armhole', value: '16"' },
    ],
    neckSpec: [
      { label: 'Front Neck', value: 'Sweetheart (7.5")' },
      { label: 'Back Neck', value: 'Deep Pot Neck with Dori (9.5")' },
    ],
    sleeveHookSpec: [
      { label: 'Sleeve', value: 'Elbow Sleeve (10.5")' },
      { label: 'Fastening', value: 'Back Hook • Padded' },
    ],
    embroiderySpec: [
      { label: 'Work Type', value: 'Heavy Antique Gold Zardosi + Cutdana' },
      { label: 'Placement', value: 'Sleeves & Back Neck Border' },
    ],
    cuttingSpec: [
      { label: 'Cut Style', value: 'Princess Cut' },
      { label: 'Lining & Fabric', value: 'Silk Cotton lining • 1.2m bridal tissue silk' },
    ],
    photos: [
      { label: 'Bridal Pot Neck', url: '/blouse_necks/neck_6.jpg' },
      { label: 'Sleeve Border Ref', url: '/blouse_necks/neck_27.jpg' },
    ],
    assignments: {
      CUTTING: { staffId: null, staffName: null, status: 'UNASSIGNED', note: '', updatedAt: null },
      EMBROIDERY: { staffId: null, staffName: null, status: 'UNASSIGNED', note: '', updatedAt: null },
      TAILOR: { staffId: null, staffName: null, status: 'UNASSIGNED', note: '', updatedAt: null },
    },
  },
  {
    id: 'ORD-156-2',
    orderNumber: '#ORD-156',
    customerName: 'Kayal',
    outfitTitle: 'Outfit 2 • Pattern Blouse',
    dueDate: '12 Dec 2026',
    urgency: 'STANDARD',
    measurements: [
      { label: 'Chest', value: '36"' },
      { label: 'Waist', value: '30"' },
      { label: 'Length', value: '14"' },
      { label: 'Shoulder', value: '14"' },
      { label: 'Sleeve', value: '6"' },
      { label: 'Armhole', value: '15.5"' },
    ],
    neckSpec: [
      { label: 'Front Neck', value: 'Boat Neck (3.5")' },
      { label: 'Back Neck', value: 'Keyhole Cutout' },
    ],
    sleeveHookSpec: [
      { label: 'Sleeve', value: 'Short Puff Sleeve' },
      { label: 'Fastening', value: 'Side Concealed Zip' },
    ],
    embroiderySpec: [
      { label: 'Work Type', value: 'No embroidery' },
      { label: 'Finish', value: 'Contrast piping & potli buttons' },
    ],
    cuttingSpec: [
      { label: 'Cut Style', value: 'Boat neck darted cut' },
      { label: 'Lining & Fabric', value: 'Pure cotton lining included' },
    ],
    photos: [
      { label: 'Boat Keyhole Pattern', url: '/blouse_necks/close_neck.png' },
      { label: 'Back Cutout Ref', url: '/blouse_necks/back_square_neck.png' },
    ],
    assignments: {
      CUTTING: { staffId: 101, staffName: 'Ravi Kumar', status: 'COMPLETED', note: 'Cut ready on Rack B', updatedAt: '10:15 AM' },
      EMBROIDERY: { staffId: null, staffName: null, status: 'UNASSIGNED', note: '', updatedAt: null },
      TAILOR: { staffId: null, staffName: null, status: 'UNASSIGNED', note: '', updatedAt: null },
    },
  },
  {
    id: 'ENQ-010-1',
    orderNumber: '#ENQ-010',
    customerName: 'Bhuvan',
    outfitTitle: 'Outfit 1 • Designer Blouse',
    dueDate: '14 Dec 2026',
    urgency: 'STANDARD',
    measurements: [
      { label: 'Chest', value: '34"' },
      { label: 'Waist', value: '28"' },
      { label: 'Length', value: '14"' },
      { label: 'Shoulder', value: '13.5"' },
      { label: 'Sleeve', value: '11"' },
      { label: 'Armhole', value: '15"' },
    ],
    neckSpec: [
      { label: 'Front Neck', value: 'Normal U-Neck' },
      { label: 'Back Neck', value: 'Pot Neck' },
    ],
    sleeveHookSpec: [
      { label: 'Sleeve', value: 'Elbow Length (10–11 in)' },
      { label: 'Fastening', value: 'Side Concealed Zipper' },
    ],
    embroiderySpec: [
      { label: 'Work Type', value: 'Minimal stone & bead border' },
      { label: 'Placement', value: 'Sleeve hem' },
    ],
    cuttingSpec: [
      { label: 'Cut Style', value: 'Sample measurement blouse attached' },
      { label: 'Note', value: 'Match sample armhole & chest exactly' },
    ],
    photos: [
      { label: 'Sample Measurement Garment', url: '/real_blouse_neck_designs_reference.jpg' },
    ],
    assignments: {
      CUTTING: { staffId: null, staffName: null, status: 'UNASSIGNED', note: '', updatedAt: null },
      EMBROIDERY: { staffId: null, staffName: null, status: 'UNASSIGNED', note: '', updatedAt: null },
      TAILOR: { staffId: null, staffName: null, status: 'UNASSIGNED', note: '', updatedAt: null },
    },
  },
];

function renderWaText(text: string) {
  return text.split('\n').map((line, lineIdx) => {
    const parts = line.split(/(\*[^*]+\*|_[^_]+_)/g);
    return (
      <div key={lineIdx} className={line === '' ? 'h-2' : ''}>
        {parts.map((part, pIdx) => {
          if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
            return (
              <strong key={pIdx} className="font-semibold text-[#111B21]">
                {part.slice(1, -1)}
              </strong>
            );
          }
          if (part.startsWith('_') && part.endsWith('_') && part.length > 2) {
            return (
              <em key={pIdx} className="italic text-gray-600">
                {part.slice(1, -1)}
              </em>
            );
          }
          return (
            <span key={pIdx} className="text-gray-700 font-normal">
              {part}
            </span>
          );
        })}
      </div>
    );
  });
}

export default function WhatsAppStaffPrototypePage() {
  const [outfits, setOutfits] = useState<PrototypeOutfit[]>(INITIAL_OUTFITS);
  const [activeStaffId, setActiveStaffId] = useState<number>(102); // Default Meena (Aari)
  const [mobilePanel, setMobilePanel] = useState<'owner' | 'staff' | 'tracker'>('owner');
  const [directTab, setDirectTab] = useState<'assign' | 'products' | 'orders' | null>(null);

  // Owner WhatsApp state
  const [ownerMessages, setOwnerMessages] = useState<SimMsg[]>([
    {
      id: 'own-sys-1',
      sender: 'system',
      text: 'Kayal Boutique • Owner WhatsApp (918940423231)',
      time: nowTime(),
    },
    {
      id: 'own-bot-1',
      sender: 'bot',
      text: 'Vanakkam *Owner* ✨\n\nManage your boutique directly from WhatsApp (₹0 template mode). Tap an action below:',
      time: nowTime(),
      menuButtons: [
        { label: 'Assign Order to Staff', onClick: () => openAssignDrawer() },
        { label: 'Order Status & View', onClick: () => setOrderViewOpen(true) },
        { label: 'Browse & Share Products', onClick: () => setCatalogOpen(true) },
        { label: 'Track Staff Progress', onClick: () => sendOwnerProgressSummary() },
      ],
    },
  ]);

  // Staff WhatsApp state (keyed by staffId)
  const [staffMessages, setStaffMessages] = useState<Record<number, SimMsg[]>>({
    101: [{ id: 's101-0', sender: 'system', text: 'Ravi Kumar • Cutting Master WhatsApp', time: nowTime() }],
    102: [{ id: 's102-0', sender: 'system', text: 'Meena Devi • Aari & Embroidery WhatsApp', time: nowTime() }],
    103: [{ id: 's103-0', sender: 'system', text: 'Karthik Raja • Master Tailor WhatsApp', time: nowTime() }],
    104: [{ id: 's104-0', sender: 'system', text: 'Lakshmi S • Blouse Tailor WhatsApp', time: nowTime() }],
  });

  // Assign Drawer state (Owner In-App Browser)
  const [assignOpen, setAssignOpen] = useState(false);
  const [selectedOutfitId, setSelectedOutfitId] = useState<string>(INITIAL_OUTFITS[0].id);
  const [selectedRole, setSelectedRole] = useState<StaffRole>('EMBROIDERY');
  const [selectedStaffId, setSelectedStaffId] = useState<number>(102);
  const [assignNote, setAssignNote] = useState('');

  // Owner Order View & Product Share Drawers
  const [orderViewOpen, setOrderViewOpen] = useState(false);
  const [inspectedOutfitId, setInspectedOutfitId] = useState<string | null>(null);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [catalogTab, setCatalogTab] = useState<'All' | CatalogProduct['category']>('All');
  const [copiedProductId, setCopiedProductId] = useState<string | null>(null);
  const [shareCustomerPhone, setShareCustomerPhone] = useState('919843381333');

  // Staff Job Sheet Modal (Staff In-App Browser)
  const [jobSheet, setJobSheet] = useState<{
    outfitId: string;
    role: StaffRole;
    staffId: number;
  } | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<{ label: string; url: string } | null>(null);

  // Timeline tracking log
  const [trackingLogs, setTrackingLogs] = useState<
    { id: string; time: string; title: string; detail: string; badge: string; color: string }[]
  >([
    {
      id: 'log-0',
      time: '10:15 AM',
      title: '#ORD-156 • Outfit 2 Cutting Completed',
      detail: 'Ravi Kumar marked Cutting Master job completed (Cut ready on Rack B).',
      badge: 'COMPLETED',
      color: 'bg-emerald-100 text-emerald-700',
    },
  ]);

  const openAssignDrawer = (outfitId?: string, role?: StaffRole) => {
    if (outfitId) setSelectedOutfitId(outfitId);
    const nextRole = role || selectedRole;
    setSelectedRole(nextRole);
    const firstMatchingStaff = STAFF_LIST.find((s) => s.role === nextRole) || STAFF_LIST[0];
    setSelectedStaffId(firstMatchingStaff.id);
    setAssignNote('');
    setAssignOpen(true);
  };

  const sendOwnerProgressSummary = () => {
    setOutfits((current) => {
      const lines = current.map((o) => {
        const stages = (['CUTTING', 'EMBROIDERY', 'TAILOR'] as StaffRole[])
          .map((r) => `${ROLE_LABELS[r].split(' ')[0]}: ${o.assignments[r].status}`)
          .join(' | ');
        return `• *${o.orderNumber}* (${o.outfitTitle.split('•')[1]?.trim()})\n  ${stages}`;
      });
      setOwnerMessages((prev) => [
        ...prev,
        { id: `own-u-${Date.now()}`, sender: 'user', text: 'Track Staff Progress', time: nowTime() },
        {
          id: `own-b-${Date.now() + 1}`,
          sender: 'bot',
          text: `📊 *Live Staff Progress:*\n\n${lines.join('\n\n')}`,
          time: nowTime(),
          ctaLabel: 'Assign Next Stage',
          onCta: () => openAssignDrawer(),
        },
      ]);
      return current;
    });
  };

  const handleAssignSubmit = () => {
    const outfit = outfits.find((o) => o.id === selectedOutfitId);
    const staff = STAFF_LIST.find((s) => s.id === selectedStaffId);
    if (!outfit || !staff) return;

    const ts = nowTime();
    setOutfits((prev) =>
      prev.map((o) =>
        o.id !== outfit.id
          ? o
          : {
              ...o,
              assignments: {
                ...o.assignments,
                [selectedRole]: {
                  staffId: staff.id,
                  staffName: staff.name,
                  status: 'ASSIGNED',
                  note: assignNote.trim(),
                  updatedAt: ts,
                },
              },
            },
      ),
    );

    setOwnerMessages((prev) => [
      ...prev,
      {
        id: `own-assign-${Date.now()}`,
        sender: 'bot',
        text:
          `✅ *Assigned & Sent to Staff WhatsApp*\n` +
          `Order: *${outfit.orderNumber}* (${outfit.outfitTitle})\n` +
          `Role: *${ROLE_LABELS[selectedRole]}*\n` +
          `Staff: *${staff.name}* (+${staff.phone})`,
        time: ts,
      },
    ]);

    setStaffMessages((prev) => ({
      ...prev,
      [staff.id]: [
        ...(prev[staff.id] || []),
        {
          id: `stf-${Date.now()}`,
          sender: 'bot',
          text:
            `✂️ *New Job Assigned • ${outfit.orderNumber}*\n` +
            `*Outfit:* ${outfit.outfitTitle}\n` +
            `*Role:* ${ROLE_LABELS[selectedRole]}\n` +
            `*Due:* ${outfit.dueDate} (${outfit.urgency})\n` +
            (assignNote.trim() ? `*Owner Note:* _${assignNote.trim()}_\n` : '') +
            `\nTap *View Job Sheet* below to inspect specs & update status.`,
          time: ts,
          ctaLabel: 'View Job Sheet',
          onCta: () => {
            setActiveStaffId(staff.id);
            setJobSheet({ outfitId: outfit.id, role: selectedRole, staffId: staff.id });
          },
        },
      ],
    }));

    setTrackingLogs((prev) => [
      {
        id: `log-${Date.now()}`,
        time: ts,
        title: `${outfit.orderNumber} • ${ROLE_LABELS[selectedRole]} Assigned`,
        detail: `Owner assigned ${outfit.outfitTitle} to ${staff.name} (+${staff.phone}).`,
        badge: 'ASSIGNED',
        color: 'bg-indigo-100 text-indigo-700',
      },
      ...prev,
    ]);

    setAssignOpen(false);
    setActiveStaffId(staff.id);
    setMobilePanel('staff');
  };

  const formatDuration = (startMs?: number | null, endMs?: number) => {
    if (!startMs || !endMs || endMs <= startMs) return '< 1 min';
    const totalSec = Math.max(1, Math.round((endMs - startMs) / 1000));
    if (totalSec < 60) return `${totalSec} sec${totalSec === 1 ? '' : 's'}`;
    const totalMin = Math.floor(totalSec / 60);
    if (totalMin < 60) return `${totalMin} min${totalMin === 1 ? '' : 's'}`;
    const hrs = Math.floor(totalMin / 60);
    const remMin = totalMin % 60;
    return remMin > 0 ? `${hrs} hr ${remMin} min` : `${hrs} hr${hrs === 1 ? '' : 's'}`;
  };

  const handleStaffStatusUpdate = (
    outfitId: string,
    role: StaffRole,
    staffId: number,
    newStatus: 'IN_PROGRESS' | 'COMPLETED',
  ) => {
    const outfit = outfits.find((o) => o.id === outfitId);
    const staff = STAFF_LIST.find((s) => s.id === staffId);
    if (!outfit || !staff) return;

    const ts = nowTime();
    const nowMs = Date.now();
    const prevAssign = outfit.assignments[role];
    const startedAt = newStatus === 'IN_PROGRESS' ? ts : prevAssign.startedAt || prevAssign.updatedAt || ts;
    const startedAtMs = newStatus === 'IN_PROGRESS' ? nowMs : prevAssign.startedAtMs || nowMs;
    const completedAt = newStatus === 'COMPLETED' ? ts : null;
    const durationText = newStatus === 'COMPLETED' ? formatDuration(startedAtMs, nowMs) : null;

    setOutfits((prev) =>
      prev.map((o) =>
        o.id !== outfitId
          ? o
          : {
              ...o,
              assignments: {
                ...o.assignments,
                [role]: {
                  ...o.assignments[role],
                  status: newStatus,
                  updatedAt: ts,
                  startedAt,
                  startedAtMs,
                  completedAt,
                  durationText,
                },
              },
            },
      ),
    );

    const statusLabel = newStatus === 'IN_PROGRESS' ? 'Started Work' : 'Completed';
    setStaffMessages((prev) => ({
      ...prev,
      [staffId]: [
        ...(prev[staffId] || []),
        {
          id: `stf-upd-${Date.now()}`,
          sender: 'user',
          text: `${statusLabel} on ${outfit.orderNumber} (${outfit.outfitTitle})`,
          time: ts,
        },
      ],
    }));

    const ownerBody =
      newStatus === 'COMPLETED'
        ? `🎉 *Work Completed • ${outfit.orderNumber}*\n` +
          `*Staff:* ${staff.name} (${ROLE_LABELS[role]})\n` +
          `*Outfit:* ${outfit.outfitTitle}\n` +
          `*Started:* ${startedAt}\n` +
          `*Completed:* ${completedAt}\n` +
          `*Time Taken:* ${durationText}`
        : `🛠️ *Staff Update • ${outfit.orderNumber}*\n` +
          `*${staff.name}* (${ROLE_LABELS[role]}) started *${outfit.outfitTitle}* at ${ts}.`;

    setOwnerMessages((prev) => [
      ...prev,
      {
        id: `own-upd-${Date.now()}`,
        sender: 'bot',
        text: ownerBody,
        time: ts,
        ctaLabel: newStatus === 'COMPLETED' ? 'Assign Next Stage' : undefined,
        onCta:
          newStatus === 'COMPLETED'
            ? () =>
                openAssignDrawer(
                  outfit.id,
                  role === 'CUTTING' ? 'EMBROIDERY' : role === 'EMBROIDERY' ? 'TAILOR' : 'TAILOR',
                )
            : undefined,
      },
    ]);

    setTrackingLogs((prev) => [
      {
        id: `log-${Date.now()}`,
        time: ts,
        title: `${outfit.orderNumber} • ${ROLE_LABELS[role]} ${statusLabel}`,
        detail:
          newStatus === 'COMPLETED'
            ? `${staff.name} completed ${outfit.outfitTitle} (Started ${startedAt} → Completed ${completedAt} • Took ${durationText}).`
            : `${staff.name} started ${outfit.outfitTitle} at ${ts}.`,
        badge: newStatus === 'COMPLETED' ? 'COMPLETED' : 'IN PROGRESS',
        color:
          newStatus === 'COMPLETED'
            ? 'bg-emerald-100 text-emerald-700'
            : 'bg-amber-100 text-amber-800',
      },
      ...prev,
    ]);

    if (newStatus === 'COMPLETED') {
      setJobSheet(null);
    }
  };

  const handleCopyProduct = (p: CatalogProduct) => {
    const text = `✨ *${p.title}* (${p.sku})\n💰 Price: ${p.price}\n🔗 ${p.url}`;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedProductId(p.id);
    setTimeout(() => setCopiedProductId((cur) => (cur === p.id ? null : cur)), 1800);
  };

  const handleShareProductToCustomer = (p: CatalogProduct) => {
    const ts = nowTime();
    const cleanPhone = shareCustomerPhone.replace(/\D/g, '') || '919843381333';
    setOwnerMessages((prev) => [
      ...prev,
      {
        id: `own-share-${Date.now()}`,
        sender: 'bot',
        text:
          `📤 *Shared Product with Customer (+${cleanPhone})*\n` +
          `• *${p.title}* (${p.sku}) — ${p.price}\n` +
          `🔗 ${p.url}`,
        time: ts,
      },
    ]);
    setTrackingLogs((prev) => [
      {
        id: `log-share-${Date.now()}`,
        time: ts,
        title: `Product Shared • ${p.sku}`,
        detail: `Owner shared "${p.title}" (${p.price}) to customer +${cleanPhone}.`,
        badge: 'SHARED',
        color: 'bg-blue-100 text-blue-700',
      },
      ...prev,
    ]);
    setCatalogOpen(false);
  };

  const activeStaff = STAFF_LIST.find((s) => s.id === activeStaffId) || STAFF_LIST[1];
  const activeJobOutfit = jobSheet ? outfits.find((o) => o.id === jobSheet.outfitId) : null;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const tab = new URLSearchParams(window.location.search).get('tab');
    if (tab === 'assign') {
      setDirectTab('assign');
      setAssignOpen(true);
    } else if (tab === 'products') {
      setDirectTab('products');
      setCatalogOpen(true);
    } else if (tab === 'orders') {
      setDirectTab('orders');
      setOrderViewOpen(true);
    }
  }, []);

  if (directTab === 'assign') {
    return <DirectOwnerAssignView />;
  }

  return (
    <div className={directTab ? 'min-h-screen bg-white text-gray-900 flex flex-col' : 'min-h-screen bg-[#0B141A] text-gray-900 p-3 md:p-5 flex flex-col gap-4'}>
      {/* Prototype Banner */}
      {!directTab && (
      <div className="max-w-7xl w-full mx-auto bg-[#111B21] border border-white/10 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-white">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-full bg-[#25D366]/20 text-[#25D366] text-[10px] font-bold uppercase tracking-wider">
              Prototype
            </span>
            <h1 className="text-sm md:text-base font-bold">
              WhatsApp Boutique Owner → Staff Assignment &amp; Tracking Engine
            </h1>
          </div>
          <p className="text-xs text-white/70 mt-0.5">
            Zero staff app install • Works on iOS &amp; old Android • Role-filtered mobile Job Sheet
          </p>
        </div>

        {/* Mobile panel switcher */}
        <div className="flex lg:hidden items-center gap-1.5 bg-[#202C33] p-1 rounded-full">
          {(['owner', 'staff', 'tracker'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setMobilePanel(tab)}
              className={`px-3 py-1 rounded-full text-xs font-semibold capitalize transition ${
                mobilePanel === tab ? 'bg-[#00A884] text-white' : 'text-white/70'
              }`}
            >
              {tab === 'owner' ? '1. Owner WA' : tab === 'staff' ? '2. Staff WA' : '3. Tracker'}
            </button>
          ))}
        </div>
      </div>
      )}

      {/* 3-Column Interactive Prototype */}
      <div className={directTab ? 'w-full flex-1 flex flex-col' : 'max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-3 gap-4 flex-1'}>
        {/* 1. OWNER WHATSAPP */}
        <div
          className={
            directTab
              ? 'flex flex-col min-h-screen w-full max-w-lg mx-auto bg-white relative'
              : `${mobilePanel === 'owner' ? 'flex' : 'hidden lg:flex'} flex-col h-[78dvh] min-h-[560px] bg-[#EFEAE2] rounded-[28px] border-[5px] border-[#202C33] overflow-hidden shadow-2xl relative`
          }
        >
          {!directTab && (
          <header className="bg-[#075E54] text-white px-4 py-3 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#F6E08D] text-[#111B21] font-bold text-xs flex items-center justify-center">
                KB
              </div>
              <div>
                <div className="flex items-center gap-1 text-sm font-semibold">
                  Kayal Boutique (Owner)
                  <ShieldCheck className="w-3.5 h-3.5 text-[#25D366]" />
                </div>
                <div className="text-[11px] text-white/80">Owner WhatsApp • +91 89404 23231</div>
              </div>
            </div>
            <Phone className="w-4 h-4 opacity-80" />
          </header>
          )}

          <main className="flex-1 overflow-y-auto p-3 space-y-2.5">
            {ownerMessages.map((m) => (
              <div
                key={m.id}
                className={`flex ${
                  m.sender === 'system'
                    ? 'justify-center'
                    : m.sender === 'user'
                      ? 'justify-end'
                      : 'justify-start'
                }`}
              >
                {m.sender === 'system' ? (
                  <span className="bg-[#FFEECD] text-[#54656F] text-[10px] font-medium px-3 py-1 rounded-lg shadow-xs">
                    {m.text}
                  </span>
                ) : (
                  <div
                    className={`max-w-[88%] rounded-2xl px-3 py-2 text-xs shadow-xs space-y-2 ${
                      m.sender === 'user'
                        ? 'bg-[#D9FDD3] text-[#111B21] rounded-tr-sm'
                        : 'bg-white text-[#111B21] rounded-tl-sm'
                    }`}
                  >
                    <div className="leading-relaxed">{renderWaText(m.text)}</div>
                    {m.menuButtons && (
                      <div className="space-y-1.5 pt-1 border-t border-gray-100">
                        {m.menuButtons.map((btn) => (
                          <button
                            key={btn.label}
                            type="button"
                            onClick={btn.onClick}
                            className="w-full py-2 px-3 rounded-xl bg-[#F0F2F5] hover:bg-[#E5E7EB] text-[#008069] font-semibold text-xs flex items-center justify-between transition"
                          >
                            <span>{btn.label}</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        ))}
                      </div>
                    )}
                    {m.ctaLabel && m.onCta && (
                      <button
                        type="button"
                        onClick={m.onCta}
                        className="w-full py-2 rounded-xl bg-[#00A884]/10 hover:bg-[#00A884]/20 text-[#008069] font-bold text-xs transition"
                      >
                        {m.ctaLabel}
                      </button>
                    )}
                    <div className="text-[10px] text-gray-400 text-right">{m.time}</div>
                  </div>
                )}
              </div>
            ))}
          </main>

          <footer className="bg-[#F0F2F5] p-2 flex items-center gap-1.5 shrink-0 border-t border-gray-200">
            <button
              type="button"
              onClick={() => openAssignDrawer()}
              className="flex-1 py-2 px-2.5 rounded-full bg-[#00A884] hover:bg-[#008F6F] text-white text-[11px] font-semibold transition"
            >
              + Assign
            </button>
            <button
              type="button"
              onClick={() => setOrderViewOpen(true)}
              className="px-3 py-2 rounded-full bg-white border border-gray-300 text-gray-700 text-[11px] font-semibold hover:bg-gray-50 flex items-center gap-1"
            >
              <Eye className="w-3 h-3" /> Orders
            </button>
            <button
              type="button"
              onClick={() => setCatalogOpen(true)}
              className="px-3 py-2 rounded-full bg-white border border-gray-300 text-gray-700 text-[11px] font-semibold hover:bg-gray-50 flex items-center gap-1"
            >
              <ShoppingBag className="w-3 h-3" /> Products
            </button>
          </footer>

          {/* Owner In-App Browser: Assign Staff Modal */}
          {assignOpen && (
            <div className="absolute inset-0 bg-white z-20 flex flex-col">
              <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between bg-[#F8FAFC]">
                <button
                  type="button"
                  onClick={() => setAssignOpen(false)}
                  className="p-1 text-gray-600 hover:text-gray-900"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="text-xs font-bold text-gray-900">Assign Order to Staff</div>
                <div className="w-5" />
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
                    1. Select Order &amp; Outfit
                  </label>
                  <div className="space-y-2">
                    {outfits.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => setSelectedOutfitId(o.id)}
                        className={`w-full text-left p-2.5 rounded-xl border text-xs transition ${
                          selectedOutfitId === o.id
                            ? 'border-[#5B43EE] bg-[#5B43EE]/5'
                            : 'border-gray-200 hover:bg-gray-50'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-gray-900">
                            {o.orderNumber} • {o.customerName}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              o.urgency === 'URGENT'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            Due {o.dueDate}
                          </span>
                        </div>
                        <div className="text-gray-700 font-medium mt-0.5">{o.outfitTitle}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
                    2. Select Work Role
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['CUTTING', 'EMBROIDERY', 'TAILOR'] as StaffRole[]).map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => {
                          setSelectedRole(role);
                          const match = STAFF_LIST.find((s) => s.role === role);
                          if (match) setSelectedStaffId(match.id);
                        }}
                        className={`py-2 px-2 rounded-xl text-[11px] font-bold border transition ${
                          selectedRole === role
                            ? 'bg-[#5B43EE] text-white border-[#5B43EE]'
                            : 'bg-white text-gray-700 border-gray-200'
                        }`}
                      >
                        {ROLE_LABELS[role]}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1.5">
                    3. Select Staff (Sends to their WhatsApp)
                  </label>
                  <div className="space-y-1.5">
                    {STAFF_LIST.filter((s) => s.role === selectedRole).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSelectedStaffId(s.id)}
                        className={`w-full text-left p-2.5 rounded-xl border text-xs flex items-center justify-between ${
                          selectedStaffId === s.id
                            ? 'border-[#00A884] bg-[#00A884]/10'
                            : 'border-gray-200'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-gray-900">{s.name}</div>
                          <div className="text-[11px] text-gray-500">+{s.phone}</div>
                        </div>
                        <UserCheck className="w-4 h-4 text-[#00A884]" />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase mb-1">
                    4. Instruction Note (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={assignNote}
                    onChange={(e) => setAssignNote(e.target.value)}
                    placeholder="e.g. Heavy zardosi on sleeve border, finish by tomorrow 4 PM"
                    className="w-full rounded-xl border border-gray-200 p-2.5 text-xs outline-none focus:border-[#5B43EE]"
                  />
                </div>
              </div>

              <div className="p-3 border-t border-gray-200 bg-white">
                <button
                  type="button"
                  onClick={handleAssignSubmit}
                  className="w-full py-2.5 rounded-full bg-[#5B43EE] hover:bg-[#4A34D4] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <Send className="w-3.5 h-3.5" />
                  Assign &amp; Send to Staff WhatsApp
                </button>
              </div>
            </div>
          )}

          {/* Owner In-App Browser: Order Status & Detailed Order View */}
          {orderViewOpen && (
            <div className="absolute inset-0 bg-white z-20 flex flex-col">
              <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between bg-[#F8FAFC]">
                <button
                  type="button"
                  onClick={() => {
                    if (inspectedOutfitId) setInspectedOutfitId(null);
                    else setOrderViewOpen(false);
                  }}
                  className="p-1 text-gray-600 hover:text-gray-900 flex items-center gap-1 text-xs"
                >
                  <ArrowLeft className="w-4 h-4" />
                  {inspectedOutfitId ? 'All Orders' : 'Close'}
                </button>
                <div className="text-xs font-bold text-gray-900">
                  {inspectedOutfitId ? 'Order View & Stages' : 'Order Status & View'}
                </div>
                <div className="w-10" />
              </div>

              <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#F8F9FB]">
                {inspectedOutfitId ? (
                  (() => {
                    const ord = outfits.find((o) => o.id === inspectedOutfitId);
                    if (!ord) return null;
                    return (
                      <div className="space-y-3">
                        <div className="bg-white rounded-2xl border border-gray-200 p-3.5 space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-gray-900">
                              {ord.orderNumber} • {ord.customerName}
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                              Due {ord.dueDate}
                            </span>
                          </div>
                          <div className="text-xs font-semibold text-[#5B43EE]">
                            {ord.outfitTitle}
                          </div>
                        </div>

                        <div className="bg-white rounded-2xl border border-gray-200 p-3.5 space-y-2">
                          <div className="text-[11px] font-bold text-gray-500 uppercase">
                            Production Stages
                          </div>
                          {(['CUTTING', 'EMBROIDERY', 'TAILOR'] as StaffRole[]).map((role, idx) => {
                            const st = ord.assignments[role];
                            return (
                              <div
                                key={role}
                                className="p-2.5 rounded-xl border border-gray-200 flex items-center justify-between gap-2 text-xs"
                              >
                                <div>
                                  <div className="font-bold text-gray-900">
                                    Stage {idx + 1}: {ROLE_LABELS[role]}
                                  </div>
                                  <div className="text-[11px] text-gray-500">
                                    {st.staffName ? `${st.staffName} • ${st.status}` : 'Unassigned'}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOrderViewOpen(false);
                                    setInspectedOutfitId(null);
                                    openAssignDrawer(ord.id, role);
                                  }}
                                  className="px-3 py-1.5 rounded-full bg-[#5B43EE]/10 text-[#5B43EE] text-[11px] font-bold"
                                >
                                  {st.staffName ? 'Reassign' : 'Assign'}
                                </button>
                              </div>
                            );
                          })}
                        </div>

                        <div className="bg-white rounded-2xl border border-gray-200 p-3.5 space-y-2 text-xs">
                          <div className="text-[11px] font-bold text-gray-900 uppercase">
                            Specifications
                          </div>
                          <div className="grid grid-cols-3 gap-1.5">
                            {ord.measurements.map((m) => (
                              <div key={m.label} className="rounded-xl bg-gray-50 border border-gray-100 p-2">
                                <div className="text-[10px] font-bold text-gray-900">{m.label}</div>
                                <div className="text-xs font-normal text-gray-600">{m.value}</div>
                              </div>
                            ))}
                          </div>
                          {[...ord.neckSpec, ...ord.sleeveHookSpec, ...ord.embroiderySpec].map((row) => (
                            <div key={row.label} className="flex items-start justify-between gap-2 pt-1 border-t border-gray-100">
                              <span className="font-semibold text-gray-900">{row.label}</span>
                              <span className="font-normal text-gray-600 text-right">{row.value}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()
                ) : (
                  outfits.map((ord) => (
                    <div
                      key={ord.id}
                      className="bg-white rounded-2xl border border-gray-200 p-3 space-y-2 shadow-xs"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-xs font-bold text-gray-900">
                            {ord.orderNumber} • {ord.customerName}
                          </div>
                          <div className="text-[11px] text-gray-600">{ord.outfitTitle}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setInspectedOutfitId(ord.id)}
                          className="px-3 py-1.5 rounded-full bg-[#5B43EE] text-white text-[11px] font-semibold flex items-center gap-1"
                        >
                          <Eye className="w-3 h-3" /> View Order
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-1 text-[10px]">
                        {(['CUTTING', 'EMBROIDERY', 'TAILOR'] as StaffRole[]).map((role, idx) => {
                          const st = ord.assignments[role];
                          return (
                            <div
                              key={role}
                              className={`px-2 py-1.5 rounded-lg border ${
                                st.status === 'COMPLETED'
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                  : st.status === 'IN_PROGRESS'
                                    ? 'bg-amber-50 border-amber-200 text-amber-800'
                                    : st.status === 'ASSIGNED'
                                      ? 'bg-indigo-50 border-indigo-200 text-indigo-800'
                                      : 'bg-gray-50 border-gray-200 text-gray-500'
                              }`}
                            >
                              <div className="font-bold">S{idx + 1}: {role === 'EMBROIDERY' ? 'Emb' : role}</div>
                              <div className="truncate">{st.staffName || st.status}</div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Owner In-App Browser: Browse & Share Website Products */}
          {catalogOpen && (
            <div className="absolute inset-0 bg-white z-20 flex flex-col">
              <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between bg-[#F8FAFC]">
                <button
                  type="button"
                  onClick={() => setCatalogOpen(false)}
                  className="p-1 text-gray-600 hover:text-gray-900"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="text-xs font-bold text-gray-900">Website Catalog &amp; Share</div>
                <div className="w-5" />
              </div>

              <div className="px-3.5 pt-2.5 pb-2 border-b border-gray-100 space-y-2">
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  {(['All', 'Pattern Blouse', 'Embroidery Blouse', 'Bridal Aari'] as const).map(
                    (tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setCatalogTab(tab)}
                        className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                          catalogTab === tab
                            ? 'bg-[#111B21] text-white border-[#111B21]'
                            : 'bg-gray-50 text-gray-600 border-gray-200'
                        }`}
                      >
                        {tab}
                      </button>
                    ),
                  )}
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="text-gray-500 font-semibold shrink-0">Customer WA:</span>
                  <input
                    type="text"
                    value={shareCustomerPhone}
                    onChange={(e) => setShareCustomerPhone(e.target.value)}
                    placeholder="919843381333"
                    className="flex-1 rounded-lg border border-gray-200 px-2.5 py-1 text-xs outline-none focus:border-[#5B43EE]"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-3 bg-[#F8F9FB]">
                <div className="grid grid-cols-2 gap-2.5">
                  {PROTOTYPE_PRODUCTS.filter(
                    (p) => catalogTab === 'All' || p.category === catalogTab,
                  ).map((p) => (
                    <div
                      key={p.id}
                      className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs flex flex-col"
                    >
                      <div className="relative aspect-[4/3] bg-gray-100 overflow-hidden">
                        <img
                          src={p.imageUrl}
                          alt={p.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-2.5 flex-1 flex flex-col justify-between gap-2">
                        <div>
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] font-bold text-emerald-700">
                              {p.price}
                            </span>
                            <span className="text-[9px] font-bold text-[#5B43EE]">
                              {p.sku}
                            </span>
                          </div>
                          <div className="text-[11px] font-bold text-gray-900 mt-0.5 line-clamp-2 leading-tight">
                            {p.title}
                          </div>
                          <p className="text-[10px] text-gray-500 mt-0.5 line-clamp-2 leading-snug">
                            {p.description}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 pt-0.5">
                          <button
                            type="button"
                            onClick={() => handleCopyProduct(p)}
                            className="flex-1 py-1.5 px-2 rounded-full border border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-700 text-[10px] font-semibold flex items-center justify-center gap-1"
                          >
                            <Copy className="w-3 h-3" />
                            {copiedProductId === p.id ? 'Copied' : 'Copy'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleShareProductToCustomer(p)}
                            title="Share to Customer"
                            className="w-7 h-7 shrink-0 rounded-full bg-[#00A884] hover:bg-[#008F6F] text-white flex items-center justify-center shadow-xs transition"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 2. STAFF WHATSAPP + IN-APP JOB SHEET */}
        {!directTab && (
        <div
          className={`${
            mobilePanel === 'staff' ? 'flex' : 'hidden lg:flex'
          } flex-col h-[78dvh] min-h-[560px] bg-[#EFEAE2] rounded-[28px] border-[5px] border-[#202C33] overflow-hidden shadow-2xl relative`}
        >
          <header className="bg-[#075E54] text-white px-3.5 py-2.5 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-white/20 text-white font-bold text-xs flex items-center justify-center">
                {activeStaff.name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')}
              </div>
              <div>
                <div className="text-xs font-bold leading-tight">{activeStaff.name}</div>
                <div className="text-[10px] text-white/80">
                  {activeStaff.roleLabel} • +{activeStaff.phone}
                </div>
              </div>
            </div>
            <select
              value={activeStaffId}
              onChange={(e) => setActiveStaffId(Number(e.target.value))}
              className="bg-white/15 text-white text-[11px] font-semibold rounded-lg px-2 py-1 outline-none"
            >
              {STAFF_LIST.map((s) => (
                <option key={s.id} value={s.id} className="text-gray-900">
                  {s.name} ({s.roleLabel.split(' ')[0]})
                </option>
              ))}
            </select>
          </header>

          <main className="flex-1 overflow-y-auto p-3 space-y-2.5">
            {(staffMessages[activeStaffId] || []).map((m) => (
              <div
                key={m.id}
                className={`flex ${
                  m.sender === 'system'
                    ? 'justify-center'
                    : m.sender === 'user'
                      ? 'justify-end'
                      : 'justify-start'
                }`}
              >
                {m.sender === 'system' ? (
                  <span className="bg-[#FFEECD] text-[#54656F] text-[10px] font-medium px-3 py-1 rounded-lg shadow-xs">
                    {m.text}
                  </span>
                ) : (
                  <div
                    className={`max-w-[88%] rounded-2xl px-3 py-2 text-xs shadow-xs space-y-2 ${
                      m.sender === 'user'
                        ? 'bg-[#D9FDD3] text-[#111B21] rounded-tr-sm'
                        : 'bg-white text-[#111B21] rounded-tl-sm'
                    }`}
                  >
                    <div className="leading-relaxed">{renderWaText(m.text)}</div>
                    {m.ctaLabel && m.onCta && (
                      <button
                        type="button"
                        onClick={m.onCta}
                        className="w-full py-2 rounded-xl bg-[#5B43EE] hover:bg-[#4A34D4] text-white font-bold text-xs transition"
                      >
                        {m.ctaLabel}
                      </button>
                    )}
                    <div className="text-[10px] text-gray-400 text-right">{m.time}</div>
                  </div>
                )}
              </div>
            ))}
          </main>

          <footer className="bg-[#F0F2F5] px-3 py-2 text-[11px] text-gray-500 text-center border-t border-gray-200">
            Staff receives WhatsApp alert → taps <strong>View Job Sheet</strong> (no app install)
          </footer>

          {/* Staff In-App Browser: Role-Filtered Job Sheet */}
          {jobSheet && activeJobOutfit && (
            <div className="absolute inset-0 bg-white z-20 flex flex-col">
              <div className="px-3 py-3 border-b border-gray-200 flex items-center justify-between gap-2 bg-[#111B21] text-white shrink-0">
                <button
                  type="button"
                  onClick={() => setJobSheet(null)}
                  className="flex items-center gap-1 text-xs text-white/80 hover:text-white shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
                <div className="text-xs font-bold truncate">
                  {activeJobOutfit.orderNumber} • {ROLE_LABELS[jobSheet.role]}
                </div>
                <span
                  className={`text-[9px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                    activeJobOutfit.urgency === 'URGENT'
                      ? 'bg-red-500/25 text-red-200'
                      : 'bg-white/15 text-white'
                  }`}
                >
                  {activeJobOutfit.urgency}
                </span>
              </div>

              <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#F8F9FB]">
                <div className="bg-white rounded-2xl border border-gray-200 p-3.5 space-y-1.5 shadow-xs">
                  <div className="text-[10px] font-bold text-[#5B43EE] uppercase tracking-wider">
                    Assigned Job Sheet
                  </div>
                  <div className="text-sm font-bold text-gray-900">
                    {activeJobOutfit.outfitTitle}
                  </div>
                  <div className="flex items-center justify-between text-xs pt-0.5">
                    <span className="font-semibold text-gray-900">Customer</span>
                    <span className="text-gray-500 font-normal">{activeJobOutfit.customerName}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-gray-900">Due Date</span>
                    <span className="text-gray-500 font-normal">{activeJobOutfit.dueDate}</span>
                  </div>
                  {activeJobOutfit.assignments[jobSheet.role].note && (
                    <div className="mt-2 rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-xs">
                      <div className="font-bold text-gray-900">Owner Note</div>
                      <div className="text-gray-600 font-normal mt-0.5">
                        {activeJobOutfit.assignments[jobSheet.role].note}
                      </div>
                    </div>
                  )}
                </div>

                {/* Clean Measurement Boxes */}
                <div className="bg-white rounded-2xl border border-gray-200 p-3.5 space-y-2.5 shadow-xs">
                  <div className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
                    {jobSheet.role === 'CUTTING' ? (
                      <Scissors className="w-4 h-4 text-[#5B43EE]" />
                    ) : jobSheet.role === 'EMBROIDERY' ? (
                      <Sparkles className="w-4 h-4 text-[#5B43EE]" />
                    ) : (
                      <ClipboardList className="w-4 h-4 text-[#5B43EE]" />
                    )}
                    Measurements
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {activeJobOutfit.measurements.map((m) => (
                      <div
                        key={m.label}
                        className="rounded-xl border border-gray-200 bg-[#F8FAFC] px-2.5 py-2 text-center"
                      >
                        <div className="text-[10px] font-bold text-gray-900">{m.label}</div>
                        <div className="text-xs font-medium text-gray-500 mt-0.5">{m.value}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Role-specific Question (Dark) / Answer (Lighter) Boxes */}
                <div className="bg-white rounded-2xl border border-gray-200 p-3.5 space-y-2 shadow-xs">
                  <div className="text-xs font-bold text-gray-900">
                    {ROLE_LABELS[jobSheet.role]} Specifications
                  </div>
                  {(jobSheet.role === 'CUTTING'
                    ? activeJobOutfit.cuttingSpec
                    : jobSheet.role === 'EMBROIDERY'
                      ? activeJobOutfit.embroiderySpec
                      : [...activeJobOutfit.neckSpec, ...activeJobOutfit.sleeveHookSpec]
                  ).map((row) => (
                    <div
                      key={row.label}
                      className="rounded-xl bg-[#F8FAFC] border border-gray-100 p-2.5 flex items-start justify-between gap-3 text-xs"
                    >
                      <span className="font-bold text-gray-900 shrink-0">{row.label}</span>
                      <span className="font-normal text-gray-500 text-right">{row.value}</span>
                    </div>
                  ))}
                </div>

                {/* Actual Reference Photos Gallery */}
                <div className="bg-white rounded-2xl border border-gray-200 p-3.5 space-y-2 shadow-xs">
                  <div className="text-xs font-bold text-gray-900">
                    Reference Photos ({activeJobOutfit.photos.length})
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {activeJobOutfit.photos.map((photo) => (
                      <button
                        key={photo.label}
                        type="button"
                        onClick={() => setPreviewPhoto(photo)}
                        className="rounded-xl border border-gray-200 overflow-hidden bg-gray-50 text-left hover:border-[#5B43EE] transition"
                      >
                        <div className="aspect-[4/3] bg-gray-100 overflow-hidden">
                          <img
                            src={photo.url}
                            alt={photo.label}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="px-2 py-1.5 text-[10px] font-semibold text-gray-700 truncate">
                          {photo.label}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {previewPhoto && (
                <div
                  onClick={() => setPreviewPhoto(null)}
                  className="absolute inset-0 z-30 bg-black/85 flex flex-col items-center justify-center p-4 gap-3"
                >
                  <img
                    src={previewPhoto.url}
                    alt={previewPhoto.label}
                    className="max-h-[75%] max-w-full rounded-xl object-contain"
                  />
                  <div className="text-xs font-semibold text-white">{previewPhoto.label}</div>
                  <span className="text-[11px] text-white/70">Tap anywhere to close</span>
                </div>
              )}

              <div className="p-3 border-t border-gray-200 bg-white flex items-center gap-2">
                {activeJobOutfit.assignments[jobSheet.role].status === 'ASSIGNED' && (
                  <button
                    type="button"
                    onClick={() =>
                      handleStaffStatusUpdate(
                        activeJobOutfit.id,
                        jobSheet.role,
                        jobSheet.staffId,
                        'IN_PROGRESS',
                      )
                    }
                    className="flex-1 py-2.5 rounded-full bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition"
                  >
                    Start Work
                  </button>
                )}
                {activeJobOutfit.assignments[jobSheet.role].status !== 'COMPLETED' && (
                  <button
                    type="button"
                    onClick={() =>
                      handleStaffStatusUpdate(
                        activeJobOutfit.id,
                        jobSheet.role,
                        jobSheet.staffId,
                        'COMPLETED',
                      )
                    }
                    className="flex-1 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
                  >
                    Mark Completed ✓
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
        )}

        {/* 3. LIVE TRACKING & STAGE PIPELINE */}
        {!directTab && (
        <div
          className={`${
            mobilePanel === 'tracker' ? 'flex' : 'hidden lg:flex'
          } flex-col h-[78dvh] min-h-[560px] bg-white rounded-[24px] border border-gray-200 overflow-hidden shadow-2xl`}
        >
          <div className="px-4 py-3 border-b border-gray-200 bg-[#F8FAFC] flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-gray-900">Live Assignment &amp; Tracking</h2>
              <p className="text-[11px] text-gray-500">
                Real-time stage status synced from Staff WhatsApp
              </p>
            </div>
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-[#5B43EE]/10 text-[#5B43EE]">
              Kayal Boutique
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* Order Stage Cards */}
            <div className="space-y-2.5">
              {outfits.map((o) => (
                <div
                  key={o.id}
                  className="rounded-2xl border border-gray-200 p-3 space-y-2 bg-gray-50/50"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-900">
                      {o.orderNumber} • {o.outfitTitle}
                    </span>
                    <span className="text-[10px] text-gray-500">Due {o.dueDate}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['CUTTING', 'EMBROIDERY', 'TAILOR'] as StaffRole[]).map((role) => {
                      const st = o.assignments[role];
                      return (
                        <button
                          key={role}
                          type="button"
                          onClick={() => openAssignDrawer(o.id, role)}
                          className={`p-2 rounded-xl border text-left transition ${
                            st.status === 'COMPLETED'
                              ? 'bg-emerald-50 border-emerald-200'
                              : st.status === 'IN_PROGRESS'
                                ? 'bg-amber-50 border-amber-200'
                                : st.status === 'ASSIGNED'
                                  ? 'bg-indigo-50 border-indigo-200'
                                  : 'bg-white border-gray-200 hover:border-[#5B43EE]'
                          }`}
                        >
                          <div className="text-[10px] font-bold text-gray-500 uppercase">
                            {role === 'EMBROIDERY' ? 'Aari/Emb' : role}
                          </div>
                          <div className="text-[11px] font-bold text-gray-900 truncate mt-0.5">
                            {st.staffName || 'Tap to Assign'}
                          </div>
                          <div className="text-[10px] font-semibold mt-0.5 flex items-center gap-1">
                            {st.status === 'COMPLETED' ? (
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            ) : st.status === 'IN_PROGRESS' ? (
                              <Clock className="w-3 h-3 text-amber-600" />
                            ) : st.status === 'ASSIGNED' ? (
                              <UserCheck className="w-3 h-3 text-indigo-600" />
                            ) : (
                              <AlertCircle className="w-3 h-3 text-gray-400" />
                            )}
                            <span>{st.status.replace('_', ' ')}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Activity Timeline */}
            <div>
              <div className="text-[11px] font-bold text-gray-500 uppercase mb-2">
                WhatsApp Audit Timeline
              </div>
              <div className="space-y-2">
                {trackingLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-xl border border-gray-100 bg-gray-50 p-2.5 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-gray-900">{log.title}</span>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${log.color}`}>
                        {log.badge}
                      </span>
                    </div>
                    <div className="text-[11px] text-gray-600">{log.detail}</div>
                    <div className="text-[10px] text-gray-400">{log.time}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        )}
      </div>
    </div>
  );
}
