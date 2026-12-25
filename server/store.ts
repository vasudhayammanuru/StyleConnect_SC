import fs from 'node:fs';
import path from 'node:path';
import type {
  ChatMessage,
  ChatThread,
  Consultation,
  Designer,
  Lookboard,
  Specialization,
  UserProfile,
} from '../src/types/models.ts';
import { hashPassword } from './security.ts';

export interface StoredUser extends UserProfile {
  passwordHash: string;
}

export interface AdminAuthRecord {
  passcodeHash: string;
  updatedAt: string;
}

export interface DatabaseSchema {
  users: StoredUser[];
  designers: Designer[];
  favoritesByUser: Record<string, string[]>;
  consultations: Consultation[];
  threads: ChatThread[];
  messages: Record<string, ChatMessage[]>;
  lookboards: Lookboard[];
  adminAuth?: AdminAuthRecord;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.resolve(DATA_DIR, 'styleconnect-db.json');

const IMAGES = {
  welcomeAtelier: '/src/assets/images/hero_welcome_atelier_1798175305540.jpg',
  ananyaBridal: '/src/assets/images/designer_ananya_bridal_1798175304652.jpg',
  meeraEthnic: '/src/assets/images/designer_meera_ethnic_1798175306277.jpg',
  zaraWestern: '/src/assets/images/designer_zara_western_1798175305174.jpg',
  lookboardMain: '/src/assets/images/lookboard_main_outfit_1798175307002.jpg',
  lookboardAccessories: '/src/assets/images/lookboard_accessories_1798175307060.jpg',
};

function buildInitialDatabase(): DatabaseSchema {
  const demoPasswordHash = hashPassword('style2026');

  const users: StoredUser[] = [
    {
      id: 'cust-demo',
      name: 'Priya Sharma',
      email: 'priya.sharma@example.com',
      role: 'customer',
      city: 'Bengaluru',
      bio: 'Looking for refined ethnic and evening ensembles.',
      joinedAt: '2026',
      preferredStyles: ['Ethnic Wear', 'Western Wear'] as Specialization[],
      passwordHash: demoPasswordHash,
    },
    {
      id: 'user-designer-demo',
      name: 'Ananya Rao',
      email: 'ananya@raoatelier.in',
      role: 'designer',
      city: 'Hyderabad',
      bio: 'Curating timeless bridal and festive couture.',
      joinedAt: '2026',
      designerId: 'des-ananya',
      passwordHash: demoPasswordHash,
    },
  ];

  const designers: Designer[] = [
    {
      id: 'des-ananya',
      name: 'Ananya Rao',
      studioName: 'Rao Atelier',
      tier: 'Senior Designer',
      city: 'Hyderabad',
      experienceYears: 7,
      rating: 4.9,
      reviewCount: 64,
      consultationFee: 799,
      offersFreeIntro: true,
      availability: 'Available Today',
      availableSlots: ['11:00 AM', '2:30 PM', '5:00 PM', '7:00 PM'],
      specializations: ['Bridal Wear', 'Festive Couture', 'Ethnic Wear'],
      bio: 'Blending handloom silk heritage with understated modern silhouettes. I work closely with brides and wedding guests to build timeless wardrobes without overwhelming ornamentation.',
      heroImage: IMAGES.ananyaBridal,
      accentGradient: 'from-[#681E2B]/80 via-[#8C3B48]/50 to-[#F2ECE3]',
      responseTime: 'Replies within 2 hrs',
      completedLooks: 118,
      portfolio: [
        {
          id: 'pf-an-1',
          title: 'Burgundy Handloom Bridal Drape',
          category: 'Bridal Wear',
          imageUrl: IMAGES.ananyaBridal,
          palette: ['#681E2B', '#C9A96E', '#FAF7F2'],
          description: 'Deep wine tussar silk drape with antique zari border crafted for an intimate evening ceremony.',
          estimatedRange: '₹42,000 – ₹68,000',
          year: '2026',
        },
        {
          id: 'pf-an-2',
          title: 'Dusty Rose Zardozi Ensemble',
          category: 'Festive Couture',
          imageUrl: IMAGES.lookboardMain,
          palette: ['#B57878', '#F2ECE3', '#681E2B'],
          description: 'Hand-embroidered silk blouse and pleated skirt paired with sheer ivory organza.',
          estimatedRange: '₹28,000 – ₹45,000',
          year: '2026',
        },
        {
          id: 'pf-an-3',
          title: 'Antique Gold Styling Detail',
          category: 'Bridal Wear',
          imageUrl: IMAGES.lookboardAccessories,
          palette: ['#681E2B', '#B57878', '#D8C3A5'],
          description: 'Curated accessory and beauty pairing to anchor minimalist couture silhouettes.',
          estimatedRange: '₹12,000 – ₹22,000',
          year: '2025',
        },
      ],
      reviews: [
        {
          id: 'rev-1',
          customerName: 'Kavya Nair',
          occasion: 'Sister’s Reception',
          rating: 5,
          comment: 'Ananya understood my comfort immediately. Her Complete Look Studio board saved me weeks of second-guessing my blouse cut and earrings.',
          date: '14 Nov 2026',
        },
        {
          id: 'rev-2',
          customerName: 'Niharika Reddy',
          occasion: 'Engagement Ceremony',
          rating: 5,
          comment: 'Warm, transparent pricing and genuinely thoughtful fabric pairings that stayed under my ₹35k budget.',
          date: '02 Nov 2026',
        },
      ],
    },
    {
      id: 'des-meera',
      name: 'Meera Kulkarni',
      studioName: 'Kora & Organza',
      tier: 'Boutique Owner',
      city: 'Bengaluru',
      experienceYears: 5,
      rating: 4.8,
      reviewCount: 41,
      consultationFee: 499,
      offersFreeIntro: true,
      availability: 'This Week',
      availableSlots: ['10:30 AM', '1:00 PM', '4:30 PM'],
      specializations: ['Ethnic Wear', 'Festive Couture', 'Sustainable Fashion'],
      bio: 'Soft organzas, breathable cotton-silks, and botanical hues tailored for effortless daytime celebrations and warm-weather weddings.',
      heroImage: IMAGES.meeraEthnic,
      accentGradient: 'from-[#B57878]/80 via-[#D1A59F]/40 to-[#FAF7F2]',
      responseTime: 'Replies within 3 hrs',
      completedLooks: 79,
      portfolio: [
        {
          id: 'pf-me-1',
          title: 'Rose Organza Courtyard Kurta',
          category: 'Ethnic Wear',
          imageUrl: IMAGES.meeraEthnic,
          palette: ['#C48B8B', '#FAF7F2', '#D8C3A5'],
          description: 'Featherweight chanderi-silk kurta layered with scalloped ivory organza dupatta.',
          estimatedRange: '₹14,000 – ₹22,000',
          year: '2026',
        },
        {
          id: 'pf-me-2',
          title: 'Ivory Raw Linen Power Suit',
          category: 'Sustainable Fashion',
          imageUrl: IMAGES.welcomeAtelier,
          palette: ['#FAF7F2', '#B57878', '#8B6F61'],
          description: 'Two-tone unbleached linen tailored suit designed for gallery openings and daytime hosting.',
          estimatedRange: '₹12,000 – ₹18,000',
          year: '2026',
        },
      ],
      reviews: [
        {
          id: 'rev-3',
          customerName: 'Sneha Deshmukh',
          occasion: 'Daytime Haldi & Brunch',
          rating: 5,
          comment: 'Her fabric recommendations photographed beautifully in daylight and felt effortless for eight hours straight.',
          date: '19 Nov 2026',
        },
      ],
    },
    {
      id: 'des-zara',
      name: 'Zara Kapoor',
      studioName: 'Form & Drape',
      tier: 'Independent Designer',
      city: 'Mumbai',
      experienceYears: 4,
      rating: 4.9,
      reviewCount: 38,
      consultationFee: 599,
      offersFreeIntro: false,
      availability: 'Available Today',
      availableSlots: ['12:00 PM', '3:00 PM', '6:30 PM', '8:00 PM'],
      specializations: ['Western Wear', 'Casual Wear', 'Sustainable Fashion'],
      bio: 'Quiet luxury tailoring, sculptural evening slips, and capsule workwear built around your body proportions and existing closet.',
      heroImage: IMAGES.zaraWestern,
      accentGradient: 'from-[#4E141F]/80 via-[#681E2B]/40 to-[#F2ECE3]',
      responseTime: 'Replies within 1 hr',
      completedLooks: 92,
      portfolio: [
        {
          id: 'pf-za-1',
          title: 'Wine Satin & Ivory Tailoring',
          category: 'Western Wear',
          imageUrl: IMAGES.zaraWestern,
          palette: ['#541521', '#FAF7F2', '#A89486'],
          description: 'Bias-cut burgundy satin slip softened with an unstructured warm ivory linen blazer.',
          estimatedRange: '₹16,000 – ₹24,000',
          year: '2026',
        },
        {
          id: 'pf-za-2',
          title: 'Minimalist Atelier Capsule',
          category: 'Casual Wear',
          imageUrl: IMAGES.welcomeAtelier,
          palette: ['#FAF7F2', '#B57878', '#241C19'],
          description: 'Elevated everyday suiting combining soft blush panels with breathable natural weaves.',
          estimatedRange: '₹9,500 – ₹15,000',
          year: '2026',
        },
      ],
      reviews: [
        {
          id: 'rev-4',
          customerName: 'Riya Malhotra',
          occasion: 'Cocktail Evening',
          rating: 5,
          comment: 'Zara helped me restyle a satin slip I already owned with a tailored blazer and sculptural heels. Worth every rupee.',
          date: '08 Dec 2026',
        },
      ],
    },
    {
      id: 'des-rohan',
      name: 'Rohan Varma',
      studioName: 'Varma Studio',
      tier: 'Fashion Student',
      city: 'Delhi',
      experienceYears: 2,
      rating: 4.7,
      reviewCount: 19,
      consultationFee: 0,
      offersFreeIntro: true,
      availability: 'Available Today',
      availableSlots: ['11:30 AM', '4:00 PM', '7:30 PM'],
      specializations: ['Casual Wear', 'Western Wear', 'Sustainable Fashion'],
      bio: 'Final-year NIFT fashion design student offering approachable wardrobe edits, college-to-office transitions, and smart budget styling.',
      accentGradient: 'from-[#6E5F57] via-[#8F7E74] to-[#E8DFD3]',
      responseTime: 'Replies within 2 hrs',
      completedLooks: 34,
      portfolio: [
        {
          id: 'pf-ro-1',
          title: 'Monochrome Linen Capsule',
          category: 'Casual Wear',
          palette: ['#FAF7F2', '#C7B9A7', '#4F423B'],
          description: 'Seven modular weekend pieces engineered to create fourteen crisp outfits.',
          estimatedRange: '₹6,000 – ₹10,000',
          year: '2026',
        },
      ],
      reviews: [
        {
          id: 'rev-5',
          customerName: 'Arjun Mehta',
          occasion: 'Smart Casual Travel Wardrobe',
          rating: 5,
          comment: 'Rohan put together a practical week-long packing list that stayed airy and well-coordinated.',
          date: '26 Nov 2026',
        },
      ],
    },
    {
      id: 'des-tara',
      name: 'Tara Sen',
      studioName: 'Sen Looms',
      tier: 'Independent Designer',
      city: 'Kolkata',
      experienceYears: 6,
      rating: 4.8,
      reviewCount: 29,
      consultationFee: 399,
      offersFreeIntro: true,
      availability: 'By Appointment',
      availableSlots: ['1:30 PM', '5:30 PM'],
      specializations: ['Ethnic Wear', 'Bridal Wear', 'Sustainable Fashion'],
      bio: 'Championing Bengal jamdani and mulmul drapes with understated ivory, rosewood, and antique gold palettes.',
      accentGradient: 'from-[#935A5A] via-[#B57878] to-[#F2ECE3]',
      responseTime: 'Replies within 4 hrs',
      completedLooks: 56,
      portfolio: [
        {
          id: 'pf-ta-1',
          title: 'Rosewood Jamdani Saree Edit',
          category: 'Ethnic Wear',
          palette: ['#935A5A', '#FAF7F2', '#681E2B'],
          description: 'Feather-light handwoven jamdani paired with a structured high-neck raw silk blouse.',
          estimatedRange: '₹18,000 – ₹32,000',
          year: '2026',
        },
      ],
      reviews: [
        {
          id: 'rev-6',
          customerName: 'Ishita Banerjee',
          occasion: 'Festive Family Gathering',
          rating: 5,
          comment: 'Tara brought a refreshing calm to ethnic styling — timeless, breathable, and deeply personal.',
          date: '11 Oct 2026',
        },
      ],
    },
  ];

  const lookboards: Lookboard[] = [
    {
      id: 'lb-001',
      title: 'Autumn Reception Edit',
      occasion: 'Evening Wedding Reception',
      customerId: 'cust-demo',
      customerName: 'Priya Sharma',
      designerId: 'des-ananya',
      designerName: 'Ananya Rao',
      createdAt: '18 Dec 2026',
      status: 'shared',
      mainOutfit: {
        name: 'Dusty Rose Hand-Embroidered Silk Ensemble',
        silhouette: 'Structured sweetheart blouse with softly pleated high-waist lehenga and sheer ivory organza drape.',
        notes: 'Keep the hemline clean and fluid so movement stays effortless. Opt for tonal threadwork rather than heavy mirror borders.',
        imageUrl: IMAGES.lookboardMain,
      },
      designInspiration: 'Quiet heritage couture — warm candlelight tones, soft linen textures, and heirloom gold accents inspired by early twentieth-century Deccan portraits.',
      fabricSuggestions: [
        'Pure dusty rose tussar or mulberry silk for main bodice & skirt',
        'Sheer ivory silk organza with scalloped zari edging for dupatta',
        'Deep burgundy raw velvet potli clutch or shawl accent for late evening',
      ],
      colorPalette: [
        { name: 'Dusty Rose', hex: '#B57878' },
        { name: 'Warm Ivory', hex: '#FAF7F2' },
        { name: 'Deep Burgundy', hex: '#681E2B' },
        { name: 'Antique Gold', hex: '#B99A62' },
      ],
      jewellery: 'Antique gold kundan choker with pearl drops and matching delicate chandbali earrings. Skip heavy bangles for a single sculpted kada.',
      footwear: 'Minimalist burgundy satin strappy block heels (2.5 inch) for indoor reception floors and outdoor lawn stability.',
      hairstyle: 'Soft center-parted low chignon with loose face-framing waves, finished with an antique pearl hair comb tucked above the right ear.',
      makeup: 'Luminous satin skin base, warm taupe shimmer wash across the lids, softly smudged espresso liner, and muted rosewood matte lip.',
      estimatedBudget: {
        min: 28000,
        max: 36000,
        currency: 'INR',
        breakdown: 'Outfit & tailoring ₹20–25k · Jewellery rental/buy ₹4–6k · Footwear & beauty ₹4–5k',
      },
      detailImageUrl: IMAGES.lookboardAccessories,
      modificationRequests: [],
    },
    {
      id: 'lb-002',
      title: 'Cocktail Linen & Satin Look',
      occasion: 'Gallery Dinner & Cocktail',
      customerId: 'cust-demo',
      customerName: 'Priya Sharma',
      designerId: 'des-zara',
      designerName: 'Zara Kapoor',
      createdAt: '09 Dec 2026',
      status: 'approved',
      mainOutfit: {
        name: 'Burgundy Bias-Cut Satin Slip with Ivory Blazer',
        silhouette: 'Fluid ankle-skimming slip paired with a relaxed single-breasted tailored linen blazer worn over the shoulders.',
        notes: 'Cinch the sleeves lightly for balanced proportion.',
        imageUrl: IMAGES.zaraWestern,
      },
      designInspiration: 'Architectural minimalism with rich evening contrast — matte ivory linen against luminous wine satin.',
      fabricSuggestions: [
        'Heavyweight silk-viscose bias satin (22 momme feel)',
        'Structured warm ivory Belgian-blend linen',
      ],
      colorPalette: [
        { name: 'Oxblood Wine', hex: '#541521' },
        { name: 'Soft Ivory', hex: '#F7F3EC' },
        { name: 'Champagne Gold', hex: '#C6B08E' },
      ],
      jewellery: 'Fine herringbone gold chain and sculpted mini hoops.',
      footwear: 'Pointed burgundy satin slingbacks or warm nude leather mules.',
      hairstyle: 'Tucked-back sleek low knot with natural texture.',
      makeup: 'Dewy highlighter, brushed brows, and sheer berry-tinted balm.',
      estimatedBudget: {
        min: 14500,
        max: 21000,
        currency: 'INR',
        breakdown: 'Slip dress ₹6–9k · Tailored blazer ₹6–8k · Accessories & shoes ₹2.5–4k',
      },
      detailImageUrl: IMAGES.lookboardAccessories,
      modificationRequests: [],
    },
  ];

  const consultations: Consultation[] = [
    {
      id: 'con-101',
      customerId: 'cust-demo',
      customerName: 'Priya Sharma',
      designerId: 'des-ananya',
      designerName: 'Ananya Rao',
      designerStudio: 'Rao Atelier',
      type: 'Paid Styling',
      fee: 799,
      status: 'confirmed',
      createdAt: '16 Dec 2026',
      lookboardId: 'lb-001',
      brief: {
        occasion: 'Evening Wedding Reception',
        budgetRange: '₹25,000 – ₹40,000',
        preferredColors: ['Dusty Rose', 'Ivory', 'Burgundy'],
        inspirationNotes: 'Prefer lightweight fabrics I can dance in, subtle embroidery, and heirloom gold jewellery styling.',
        preferredDate: '2026-12-26',
        preferredSlot: '5:00 PM',
      },
    },
    {
      id: 'con-102',
      customerId: 'cust-demo',
      customerName: 'Priya Sharma',
      designerId: 'des-zara',
      designerName: 'Zara Kapoor',
      designerStudio: 'Form & Drape',
      type: 'Paid Styling',
      fee: 599,
      status: 'completed',
      createdAt: '05 Dec 2026',
      lookboardId: 'lb-002',
      brief: {
        occasion: 'Gallery Dinner & Cocktail',
        budgetRange: '₹15,000 – ₹22,000',
        preferredColors: ['Burgundy', 'Ivory'],
        inspirationNotes: 'Want something sleek that transitions smoothly from dinner to evening drinks.',
        preferredDate: '2026-12-08',
        preferredSlot: '6:30 PM',
      },
    },
    {
      id: 'con-103',
      customerId: 'cust-aditi',
      customerName: 'Aditi Verma',
      designerId: 'des-ananya',
      designerName: 'Ananya Rao',
      designerStudio: 'Rao Atelier',
      type: 'Free Intro',
      fee: 0,
      status: 'pending',
      createdAt: '23 Dec 2026',
      brief: {
        occasion: 'Intimate Engagement Ceremony',
        budgetRange: '₹30,000 – ₹50,000',
        preferredColors: ['Warm Ivory', 'Champagne'],
        inspirationNotes: 'Looking for an understated saree or Anarkali with pearl detailing.',
        preferredDate: '2026-12-28',
        preferredSlot: '2:30 PM',
      },
    },
  ];

  const threads: ChatThread[] = [
    {
      id: 'thr-ananya',
      customerId: 'cust-demo',
      customerName: 'Priya Sharma',
      designerId: 'des-ananya',
      designerName: 'Ananya Rao',
      designerStudio: 'Rao Atelier',
      designerImage: IMAGES.ananyaBridal,
      lastMessage: 'I’ve shared your Autumn Reception lookboard — let me know how the burgundy heels feel!',
      lastMessageTime: '2h ago',
      unreadCount: 1,
    },
    {
      id: 'thr-zara',
      customerId: 'cust-demo',
      customerName: 'Priya Sharma',
      designerId: 'des-zara',
      designerName: 'Zara Kapoor',
      designerStudio: 'Form & Drape',
      designerImage: IMAGES.zaraWestern,
      lastMessage: 'Glad you loved the linen blazer proportion. Enjoy the dinner!',
      lastMessageTime: '3d ago',
      unreadCount: 0,
    },
  ];

  const messages: Record<string, ChatMessage[]> = {
    'thr-ananya': [
      {
        id: 'msg-1',
        threadId: 'thr-ananya',
        senderRole: 'customer',
        senderName: 'Priya Sharma',
        text: 'Hi Ananya! I’m attending a close friend’s evening reception in January and want something refined in dusty rose and ivory.',
        timestamp: '10:15 AM',
      },
      {
        id: 'msg-2',
        threadId: 'thr-ananya',
        senderRole: 'designer',
        senderName: 'Ananya Rao',
        text: 'Welcome Priya! That palette will look radiant under evening lighting. I’m putting together a Complete Look Studio board with organza draping options and heirloom jewellery pairings.',
        timestamp: '10:32 AM',
      },
      {
        id: 'msg-3',
        threadId: 'thr-ananya',
        senderRole: 'designer',
        senderName: 'Ananya Rao',
        text: 'I’ve shared your Autumn Reception lookboard — let me know how the burgundy heels feel!',
        timestamp: '11:04 AM',
        lookboardId: 'lb-001',
      },
    ],
    'thr-zara': [
      {
        id: 'msg-4',
        threadId: 'thr-zara',
        senderRole: 'designer',
        senderName: 'Zara Kapoor',
        text: 'Glad you loved the linen blazer proportion. Enjoy the dinner!',
        timestamp: 'Mon, 6:40 PM',
      },
    ],
  };

  return {
    users,
    designers,
    favoritesByUser: {
      'cust-demo': ['des-ananya', 'des-zara'],
    },
    consultations,
    threads,
    messages,
    lookboards,
  };
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadDatabase(): DatabaseSchema {
  ensureDataDir();
  if (!DB_PATH.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid database path');
  }
  if (!fs.existsSync(DB_PATH)) {
    const seeded = buildInitialDatabase();
    saveDatabase(seeded);
    return seeded;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(raw) as DatabaseSchema;
  } catch {
    const seeded = buildInitialDatabase();
    saveDatabase(seeded);
    return seeded;
  }
}

export function saveDatabase(db: DatabaseSchema): void {
  ensureDataDir();
  const tempPath = path.resolve(DATA_DIR, 'styleconnect-db.tmp.json');
  if (!tempPath.startsWith(DATA_DIR + path.sep) || !DB_PATH.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid database write path');
  }
  fs.writeFileSync(tempPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tempPath, DB_PATH);
}

export function toPublicUser(user: StoredUser): UserProfile {
  const { passwordHash: _removed, ...pub } = user;
  return pub;
}
