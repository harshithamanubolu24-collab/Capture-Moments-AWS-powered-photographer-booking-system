/* ==========================================================================
   Capturing Moments — Seed Data & Local State Repository
   Simulates Amazon DynamoDB tables persisted in localStorage
   ========================================================================== */

(function (global) {
  'use strict';

  const DB_KEY = 'cm_dynamodb_store_v3';

  const CATEGORIES = [
    'Weddings',
    'Heritage & Royal Weddings',
    'Haldi, Sangeet & Pre-Wedding',
    'Portraits',
    'Fashion & Couture',
    'Events',
    'Maternity & Family',
    'Baby & Milestone',
    'Product & Brand',
    'Nature & Landscapes',
    'Travel & Architecture'
  ];

  const LOCATIONS = [
    'Bengaluru',
    'Mumbai',
    'Hyderabad',
    'Delhi',
    'Jaipur',
    'Udaipur',
    'Chennai',
    'Kochi'
  ];

  const PURPOSES = [
    {
      id: 'pur-wedding',
      name: 'Wedding Ceremony & Vows',
      category: 'Weddings',
      tagline: 'Timeless documentary rituals, mandap moments & heartfelt portraits.',
      bestTime: 'Golden Hour / Morning Muhurtham',
      attireHint: 'Royal Bridal Couture'
    },
    {
      id: 'pur-prewed',
      name: 'Pre-Wedding & Save-the-Date',
      category: 'Haldi, Sangeet & Pre-Wedding',
      tagline: 'Editorial couple narratives at palaces, beaches, or heritage courtyards.',
      bestTime: 'Sunrise / Sunset Glow',
      attireHint: 'Minimalist Ivory Editorial'
    },
    {
      id: 'pur-haldi',
      name: 'Haldi, Mehendi & Sangeet',
      category: 'Haldi, Sangeet & Pre-Wedding',
      tagline: 'Vibrant candid laughter, floral showers, dance floors & twilight sparkle.',
      bestTime: 'Midday Sun / Twilight Lights',
      attireHint: 'Traditional Festive Radiance'
    },
    {
      id: 'pur-royal',
      name: 'Royal Destination Celebration',
      category: 'Heritage & Royal Weddings',
      tagline: 'Multi-day fort & palace celebrations framed with architectural grandeur.',
      bestTime: 'Full-Day Editorial Coverage',
      attireHint: 'Heritage & Palace Drapes'
    },
    {
      id: 'pur-engage',
      name: 'Engagement & Surprise Proposal',
      category: 'Portraits',
      tagline: 'Discreet storytelling for intimate rings, candlelit terraces & toasts.',
      bestTime: 'Blue Hour / Late Afternoon',
      attireHint: 'Black-Tie Gala Elegance'
    },
    {
      id: 'pur-fashion',
      name: 'Fashion Lookbook & Couture',
      category: 'Fashion & Couture',
      tagline: 'High-fashion draping, sculptural silhouettes & magazine-ready retouching.',
      bestTime: 'Studio / Sculpted Daylight',
      attireHint: 'Minimalist Ivory Editorial'
    },
    {
      id: 'pur-maternity',
      name: 'Maternity & Heirloom Family',
      category: 'Maternity & Family',
      tagline: 'Serene, poetic frames celebrating motherhood and multi-generational warmth.',
      bestTime: 'Soft Window Light / Sunset',
      attireHint: 'Soft Maternity & Heirloom'
    },
    {
      id: 'pur-baby',
      name: 'Newborn & First Milestone',
      category: 'Baby & Milestone',
      tagline: 'Gentle natural-light home sessions capturing tiny keepsake expressions.',
      bestTime: 'Morning Nursery Light',
      attireHint: 'Soft Maternity & Heirloom'
    },
    {
      id: 'pur-brand',
      name: 'Founder & Luxury Brand Launch',
      category: 'Product & Brand',
      tagline: 'Elevated executive portraits, fragrance still-life & boutique campaign sets.',
      bestTime: 'Studio Tethered Session',
      attireHint: 'Contemporary Brand & Street'
    },
    {
      id: 'pur-anniv',
      name: 'Anniversary & Private Soirée',
      category: 'Events',
      tagline: 'Candlelit dinners, milestone birthdays & intimate champagne celebrations.',
      bestTime: 'Evening Chandelier Light',
      attireHint: 'Black-Tie Gala Elegance'
    }
  ];

  const ATTIRE_STYLES = [
    {
      id: 'att-royal',
      name: 'Royal Bridal Couture',
      mood: 'Regal · Timeless · Silk',
      category: 'Heritage & Royal Weddings',
      image: 'assets/images/traditional-saree.jpg',
      fabrics: 'Kanjeevaram silk, antique gold zari, maang tikka, heirloom temple jewelry',
      palette: ['#C86B3C', '#C9A25B', '#3E1C28', '#141210'],
      paletteLabels: ['Copper Silk', 'Antique Gold', 'Plum', 'Noir'],
      note: 'Pairs beautifully with dramatic single-key studio light and temple heritage backdrops.'
    },
    {
      id: 'att-modern',
      name: 'Modern Garden Vows',
      mood: 'Romantic · Chic · Contemporary',
      category: 'Weddings',
      image: 'assets/images/modern-wedding.jpg',
      fabrics: 'Tailored charcoal suits, lace ivory gowns, wild botanical bouquets, soft veils',
      palette: ['#FAF7F2', '#4D5A47', '#C99B7F', '#2C2A28'],
      paletteLabels: ['Ivory Lace', 'Eucalyptus', 'Blush Rose', 'Charcoal'],
      note: 'Effortless modern wedding aesthetic framed in golden backlit outdoor foliage.'
    },
    {
      id: 'att-ivory',
      name: 'Minimalist Ivory Editorial',
      mood: 'Refined · Airy · Kinfolk',
      category: 'Portraits',
      image: 'assets/images/wedding-2.jpg',
      fabrics: 'Raw cream silk, tailored ivory linen blazers, pearl drops, pleated satin',
      palette: ['#FAF7F2', '#E8DDD0', '#B8864B', '#54504A'],
      paletteLabels: ['Alabaster', 'Warm Sand', 'Bronze', 'Charcoal'],
      note: 'Effortless monochrome elegance ideal for bridal prep, pre-weddings & portraits.'
    },
    {
      id: 'att-heritage',
      name: 'Heritage & Palace Drapes',
      mood: 'Architectural · Poetic · Warm',
      category: 'Travel & Architecture',
      image: 'assets/images/travel-1.jpg',
      fabrics: 'Banarasi brocade, bandhani dupattas, pastel sherwani, heirloom jhumkas',
      palette: ['#D4956A', '#9E5438', '#EFE2D1', '#3B4D42'],
      paletteLabels: ['Terracotta', 'Sienna', 'Sandstone', 'Forest'],
      note: 'Curated for Jaipur, Udaipur, and fort celebrations against arched stone geometry.'
    },
    {
      id: 'att-festive',
      name: 'Petal-Toss Celebration',
      mood: 'Joyful · Candid · Luminous',
      category: 'Weddings',
      image: 'assets/images/indian-wedding-1.jpg',
      fabrics: 'Powder-blue bridesmaid dresses, navy modern tux, flowing lace skirts, petals',
      palette: ['#82B1D3', '#243C64', '#F5EFE8', '#52604C'],
      paletteLabels: ['Sky Mist', 'Midnight Blue', 'Petal White', 'Garden Green'],
      note: 'Captures spontaneous laughter, flower petal showers, and joyous outdoor vows.'
    },
    {
      id: 'att-gala',
      name: 'Black-Tie Gala Elegance',
      mood: 'Noir · Cinematic · Dramatic',
      category: 'Events',
      image: 'assets/images/events-1.jpg',
      fabrics: 'Midnight velvet tuxedos, sculpted champagne satin gowns, crystal accents',
      palette: ['#181715', '#3B3530', '#CFA469', '#EAE2D3'],
      paletteLabels: ['Obsidian', 'Espresso', 'Champagne Gold', 'Pearl'],
      note: 'Best photographed with ambient chandelier bokeh, flash reportage, and rich shadows.'
    },
    {
      id: 'att-maternity',
      name: 'Soft Maternity & Heirloom',
      mood: 'Tender · Organic · Golden',
      category: 'Maternity & Family',
      image: 'assets/images/maternity-sunset.jpg',
      fabrics: 'Warm knitwear, draped muslin, earth-tone dresses, timeless neutral palettes',
      palette: ['#3A2E25', '#B98C5E', '#EFE4D2', '#6F7561'],
      paletteLabels: ['Espresso', 'Amber Glow', 'Cream', 'Meadow Olive'],
      note: 'Warm backlit silhouettes celebrating motherhood and family connection at sunset.'
    },
    {
      id: 'att-nature',
      name: 'Nature & Misty Elopement',
      mood: 'Wild · Atmospheric · Scenic',
      category: 'Nature & Landscapes',
      image: 'assets/images/nature-sunset.jpg',
      fabrics: 'Flowing outdoor capes, hiking boots under tulle, warm wool layers, linen',
      palette: ['#E89634', '#2F463B', '#B8C4C6', '#4A2C22'],
      paletteLabels: ['Sunburst Gold', 'Pine Green', 'Mountain Mist', 'Cedar'],
      note: 'Tailored for mountain overlooks, misty forests, alpine lakes, and waterfalls.'
    },
    {
      id: 'att-brand',
      name: 'Contemporary Brand & Street',
      mood: 'Sculptural · Crisp · Modern',
      category: 'Product & Brand',
      image: 'assets/images/product-1.jpg',
      fabrics: 'Structured wool coats, tonal travertine neutrals, brushed bronze accessories',
      palette: ['#E9E2D8', '#A87D51', '#5D564E', '#201E1B'],
      paletteLabels: ['Travertine', 'Amber Glass', 'Stone', 'Noir Ink'],
      note: 'Built for luxury D2C campaigns, fragrance launches, founder lookbooks & magazines.'
    },
    {
      id: 'att-heirloom-rings',
      name: 'Bridal Detail & Rings',
      mood: 'Intimate · Delicate · Timeless',
      category: 'Weddings',
      image: 'assets/images/indian-wedding-2.jpg',
      fabrics: 'Polished gold bands, calligraphy linen stationery, fine lace & dried foliage',
      palette: ['#C8A458', '#EDEAE3', '#8B8E82', '#5A4A3A'],
      paletteLabels: ['Classic Gold', 'Linen White', 'Sage', 'Warm Bronze'],
      note: 'Macro flat-lay storytelling preserving heirlooms, rings, and handwritten vows.'
    }
  ];

  const TIME_SLOTS = [
    '06:30 AM – 09:30 AM (Golden Morning)',
    '10:00 AM – 01:00 PM (Daylight Session)',
    '02:00 PM – 05:00 PM (Afternoon)',
    '04:30 PM – 07:30 PM (Sunset / Golden Hour)',
    '06:30 PM – 10:30 PM (Evening Event)',
    'Full Day Coverage (8–10 hrs)'
  ];

  // Dynamic upcoming date helper relative to today so calendar is always fresh
  function offsetDate(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function createSeedData() {
    return {
      users: [
        {
          id: 'u-admin-1',
          role: 'admin',
          name: 'Harshitha Rao',
          email: 'admin@capturingmoments.aws',
          password: 'Admin@123',
          phone: '+91 98450 11001',
          location: 'Bengaluru',
          status: 'active',
          joinedAt: '2025-01-10',
          favorites: []
        },
        {
          id: 'u-cust-1',
          role: 'customer',
          name: 'Priya Menon',
          email: 'priya@example.com',
          password: 'Customer@123',
          phone: '+91 99001 44552',
          location: 'Bengaluru',
          status: 'active',
          joinedAt: '2025-08-14',
          favorites: ['p-1', 'p-2']
        },
        {
          id: 'u-cust-2',
          role: 'customer',
          name: 'Rohan Kulkarni',
          email: 'rohan@example.com',
          password: 'Customer@123',
          phone: '+91 98202 33819',
          location: 'Mumbai',
          status: 'active',
          joinedAt: '2025-09-22',
          favorites: ['p-3']
        },
        {
          id: 'u-cust-3',
          role: 'customer',
          name: 'Ananya Reddy',
          email: 'ananya@example.com',
          password: 'Customer@123',
          phone: '+91 97014 66210',
          location: 'Hyderabad',
          status: 'active',
          joinedAt: '2025-11-03',
          favorites: ['p-4', 'p-5']
        },
        {
          id: 'u-cust-4',
          role: 'customer',
          name: 'Siddharth Verma',
          email: 'siddharth@example.com',
          password: 'Customer@123',
          phone: '+91 98111 72904',
          location: 'Delhi',
          status: 'active',
          joinedAt: '2026-01-18',
          favorites: ['p-1']
        },
        {
          id: 'u-photo-1',
          role: 'photographer',
          photographerId: 'p-1',
          name: 'Arjun Malhotra',
          email: 'arjun@lenscraft.in',
          password: 'Photo@123',
          phone: '+91 98452 70112',
          location: 'Bengaluru',
          status: 'active',
          joinedAt: '2025-02-05',
          favorites: []
        },
        {
          id: 'u-photo-2',
          role: 'photographer',
          photographerId: 'p-2',
          name: 'Meera Iyer',
          email: 'meera@velvetlight.in',
          password: 'Photo@123',
          phone: '+91 98209 55103',
          location: 'Mumbai',
          status: 'active',
          joinedAt: '2025-03-12',
          favorites: []
        },
        {
          id: 'u-photo-3',
          role: 'photographer',
          photographerId: 'p-3',
          name: 'Kabir Sen',
          email: 'kabir@noirframe.in',
          password: 'Photo@123',
          phone: '+91 97041 22891',
          location: 'Hyderabad',
          status: 'active',
          joinedAt: '2025-04-20',
          favorites: []
        },
        {
          id: 'u-photo-4',
          role: 'photographer',
          photographerId: 'p-4',
          name: 'Devika Sharma',
          email: 'devika@solstice.studio',
          password: 'Photo@123',
          phone: '+91 98104 66712',
          location: 'Jaipur',
          status: 'active',
          joinedAt: '2025-06-08',
          favorites: []
        },
        {
          id: 'u-photo-5',
          role: 'photographer',
          photographerId: 'p-5',
          name: 'Vikram Nair',
          email: 'vikram@atelierlens.in',
          password: 'Photo@123',
          phone: '+91 98401 33490',
          location: 'Chennai',
          status: 'active',
          joinedAt: '2025-07-19',
          favorites: []
        },
        {
          id: 'u-photo-6',
          role: 'photographer',
          photographerId: 'p-6',
          name: 'Nisha Kapoor',
          email: 'nisha@goldenhour.in',
          password: 'Photo@123',
          phone: '+91 98119 88321',
          location: 'Delhi',
          status: 'active',
          joinedAt: '2026-12-18',
          favorites: []
        }
      ],

      photographers: [
        {
          id: 'p-1',
          userId: 'u-photo-1',
          name: 'Arjun Malhotra',
          studioName: 'Lenscraft Editorial',
          email: 'arjun@lenscraft.in',
          phone: '+91 98452 70112',
          location: 'Bengaluru',
          avatar: '',
          coverImage: 'assets/images/modern-wedding.jpg',
          bio: 'Editorial wedding and destination storyteller blending candid documentary warmth with timeless medium-format composition. Over 140 celebrations captured across India and Europe.',
          experienceYears: 9,
          languages: ['English', 'Hindi', 'Kannada'],
          gear: 'Leica SL3 · Sony A1 · 35mm / 50mm / 85mm f/1.4 GM',
          categories: ['Weddings', 'Heritage & Royal Weddings', 'Haldi, Sangeet & Pre-Wedding', 'Events'],
          attireStyles: ['Royal Bridal Couture', 'Minimalist Ivory Editorial', 'Traditional Festive Radiance'],
          purposes: ['Wedding Ceremony & Vows', 'Pre-Wedding & Save-the-Date', 'Haldi, Mehendi & Sangeet'],
          aestheticTone: 'Warm Editorial Film',
          startingPrice: 45000,
          approvalStatus: 'approved',
          featured: true,
          responseTime: '< 2 hrs',
          blockedDates: [offsetDate(4), offsetDate(5), offsetDate(14)],
          packages: [
            {
              id: 'pkg-1a',
              name: 'Intimate Elopement',
              category: 'Weddings',
              price: 45000,
              duration: '4 Hours',
              deliverables: '220 edited high-res photos',
              features: ['1 lead photographer', 'Online S3 cloud gallery', '7-day sneak peek', 'Print-ready license']
            },
            {
              id: 'pkg-1b',
              name: 'Signature Wedding',
              category: 'Weddings',
              price: 85000,
              duration: 'Full Day (10 hrs)',
              featured: true,
              deliverables: '550+ curated editorial images',
              features: ['Lead + second shooter', 'Pre-wedding consultation', 'Private CloudFront gallery', 'Handcrafted linen album credit']
            },
            {
              id: 'pkg-1c',
              name: 'Royal Destination Suite',
              category: 'Weddings',
              price: 165000,
              duration: '2 Full Days',
              deliverables: '1,100+ edited photographs',
              features: ['3-member creative crew', 'Drone aerial coverage', '48-hour highlight reel', 'Two heirloom photobooks']
            }
          ]
        },
        {
          id: 'p-2',
          userId: 'u-photo-2',
          name: 'Meera Iyer',
          studioName: 'Velvet Light Studio',
          email: 'meera@velvetlight.in',
          phone: '+91 98209 55103',
          location: 'Mumbai',
          avatar: 'assets/images/avatar-2.jpg',
          coverImage: 'assets/images/wedding-2.jpg',
          bio: 'Fine-art portrait, bridal preparation, and maternity photographer known for serene window light, tactile color palettes, and calm direction that puts every subject at ease.',
          experienceYears: 7,
          languages: ['English', 'Hindi', 'Tamil', 'Marathi'],
          gear: 'Hasselblad X2D 100C · Fujifilm GFX 100S · Profoto B10X',
          categories: ['Portraits', 'Maternity & Family', 'Baby & Milestone', 'Fashion & Couture'],
          attireStyles: ['Minimalist Ivory Editorial', 'Soft Maternity & Heirloom', 'Avant-Garde Fashion & Silk'],
          purposes: ['Maternity & Heirloom Family', 'Newborn & First Milestone', 'Fashion Lookbook & Couture'],
          aestheticTone: 'Serene Window Light',
          startingPrice: 18000,
          approvalStatus: 'approved',
          featured: true,
          responseTime: '< 1 hr',
          blockedDates: [offsetDate(6), offsetDate(11), offsetDate(19)],
          packages: [
            {
              id: 'pkg-2a',
              name: 'Editorial Portrait',
              category: 'Portraits',
              price: 18000,
              duration: '2 Hours',
              deliverables: '45 retouched portraits',
              features: ['Studio or outdoor light', '2 wardrobe changes', 'Skin & tone fine retouching', 'Digital cloud delivery']
            },
            {
              id: 'pkg-2b',
              name: 'Golden Hour Maternity',
              category: 'Maternity & Family',
              price: 28000,
              duration: '3 Hours',
              featured: true,
              deliverables: '85 curated family frames',
              features: ['Partner & family included', 'Wardrobe styling guide', 'Location scouting', '20 fine-art 8×10 prints']
            },
            {
              id: 'pkg-2c',
              name: 'Bridal Lookbook',
              category: 'Weddings',
              price: 52000,
              duration: '6 Hours',
              deliverables: '260 editorial images',
              features: ['Getting-ready documentary', 'Solo & couple portraits', 'Priority 10-day delivery', 'Private shareable gallery']
            }
          ]
        },
        {
          id: 'p-3',
          userId: 'u-photo-3',
          name: 'Kabir Sen',
          studioName: 'Noir Frame Collective',
          email: 'kabir@noirframe.in',
          phone: '+91 97041 22891',
          location: 'Hyderabad',
          avatar: '',
          coverImage: 'assets/images/events-1.jpg',
          bio: 'Atmospheric reportage for luxury galas, corporate summits, black-tie receptions, and cultural festivals. Sharp instincts for candid emotion in dramatic low-light venues.',
          experienceYears: 11,
          languages: ['English', 'Hindi', 'Telugu', 'Bengali'],
          gear: 'Canon EOS R5 Mark II · Dual R3 · RF 28-70 f/2L',
          categories: ['Events', 'Portraits', 'Haldi, Sangeet & Pre-Wedding'],
          attireStyles: ['Black-Tie Gala Elegance', 'Traditional Festive Radiance'],
          purposes: ['Anniversary & Private Soirée', 'Engagement & Surprise Proposal', 'Haldi, Mehendi & Sangeet'],
          aestheticTone: 'Noir Candlelight',
          startingPrice: 24000,
          approvalStatus: 'approved',
          featured: true,
          responseTime: '< 3 hrs',
          blockedDates: [offsetDate(8), offsetDate(15)],
          packages: [
            {
              id: 'pkg-3a',
              name: 'Private Soirée',
              category: 'Events',
              price: 24000,
              duration: '4 Hours',
              deliverables: '180 edited event photos',
              features: ['Ambient lighting expertise', 'Next-day press selection (15 photos)', 'Full usage rights', 'Fast cloud download']
            },
            {
              id: 'pkg-3b',
              name: 'Grand Gala Coverage',
              category: 'Events',
              price: 48000,
              duration: '8 Hours',
              featured: true,
              deliverables: '450+ edited photographs',
              features: ['2 senior photographers', 'Live highlight upload', 'Executive headshots booth', 'Dedicated account manager']
            },
            {
              id: 'pkg-3c',
              name: 'Multi-Day Summit',
              category: 'Events',
              price: 95000,
              duration: '2 Days',
              deliverables: '900+ press-ready images',
              features: ['3-person event team', 'Real-time PR selects', 'Keynote & stage coverage', 'Archival backup for 3 years']
            }
          ]
        },
        {
          id: 'p-4',
          userId: 'u-photo-4',
          name: 'Devika Sharma',
          studioName: 'Solstice Atelier',
          email: 'devika@solstice.studio',
          phone: '+91 98104 66712',
          location: 'Jaipur',
          avatar: '',
          coverImage: 'assets/images/travel-1.jpg',
          bio: 'Architectural, hospitality, and destination wedding photographer celebrating Rajasthan’s heritage palaces, sculptural shadows, and quiet morning light across India and Southeast Asia.',
          experienceYears: 8,
          languages: ['English', 'Hindi'],
          gear: 'Sony A7R V · Tilt-Shift 24mm f/3.5 · Mavic 3 Pro Cine',
          categories: ['Travel & Architecture', 'Heritage & Royal Weddings', 'Nature & Landscapes'],
          attireStyles: ['Heritage & Palace Drapes', 'Nature & Misty Elopement', 'Royal Bridal Couture'],
          purposes: ['Royal Destination Celebration', 'Pre-Wedding & Save-the-Date', 'Fashion Lookbook & Couture'],
          aestheticTone: 'Archival Sandstone',
          startingPrice: 32000,
          approvalStatus: 'approved',
          featured: true,
          responseTime: '< 2 hrs',
          blockedDates: [offsetDate(9), offsetDate(10), offsetDate(22)],
          packages: [
            {
              id: 'pkg-4a',
              name: 'Boutique Space Story',
              category: 'Travel & Architecture',
              price: 32000,
              duration: 'Half Day (5 hrs)',
              deliverables: '35 architecturally retouched frames',
              features: ['Perspective correction', 'Golden hour exterior set', 'Commercial licensing', 'Web & print exports']
            },
            {
              id: 'pkg-4b',
              name: 'Heritage Hospitality',
              category: 'Travel & Architecture',
              price: 62000,
              duration: 'Full Day + Dusk',
              featured: true,
              deliverables: '75 editorial frames',
              features: ['Interior, culinary & drone sets', 'Art direction & styling', 'Global ad license', 'Color-calibrated delivery']
            },
            {
              id: 'pkg-4c',
              name: 'Jaipur Palace Couple',
              category: 'Weddings',
              price: 58000,
              duration: '6 Hours',
              deliverables: '240 romantic frames',
              features: ['Permit guidance', '2 iconic heritage locations', 'Fine-art film grading', 'Online keepsake gallery']
            }
          ]
        },
        {
          id: 'p-5',
          userId: 'u-photo-5',
          name: 'Vikram Nair',
          studioName: 'Atelier Lens Commercial',
          email: 'vikram@atelierlens.in',
          phone: '+91 98401 33490',
          location: 'Chennai',
          avatar: '',
          coverImage: 'assets/images/product-1.jpg',
          bio: 'Minimalist commercial still-life, beauty, fragrance, and luxury D2C campaign director crafting high-converting visual identities with sculptural lighting and set design.',
          experienceYears: 6,
          languages: ['English', 'Tamil', 'Malayalam'],
          gear: 'Phase One IQ4 150MP · Macro 120mm · Broncolor Siros',
          categories: ['Product & Brand', 'Fashion & Couture', 'Portraits'],
          attireStyles: ['Contemporary Brand & Street', 'Avant-Garde Fashion & Silk', 'Minimalist Ivory Editorial'],
          purposes: ['Founder & Luxury Brand Launch', 'Fashion Lookbook & Couture'],
          aestheticTone: 'Sculptural Studio',
          startingPrice: 22000,
          approvalStatus: 'approved',
          featured: true,
          responseTime: '< 4 hrs',
          blockedDates: [offsetDate(7), offsetDate(16)],
          packages: [
            {
              id: 'pkg-5a',
              name: 'Hero Product Drop',
              category: 'Product & Brand',
              price: 22000,
              duration: 'Half Day',
              deliverables: '12 sculpted still-life images',
              features: ['Stone & linen prop library', 'High-end composite retouch', 'Social & e-commerce crops', 'Commercial rights']
            },
            {
              id: 'pkg-5b',
              name: 'Full Brand Campaign',
              category: 'Product & Brand',
              price: 55000,
              duration: 'Full Day Studio',
              featured: true,
              deliverables: '35 campaign-ready assets',
              features: ['Creative moodboard deck', 'Set stylist included', 'Tethered client preview', 'Global paid-ad licensing']
            },
            {
              id: 'pkg-5c',
              name: 'Founder Editorial Set',
              category: 'Portraits',
              price: 26000,
              duration: '3 Hours',
              deliverables: '30 PR-ready portraits',
              features: ['On-location or studio', 'Art direction', 'Fast 4-day turnaround', 'Press & LinkedIn formats']
            }
          ]
        },
        {
          id: 'p-7',
          userId: 'u-photo-1',
          name: 'Aaravi Deshmukh',
          studioName: 'Maharani Frame House',
          email: 'aaravi@maharaniframe.in',
          phone: '+91 98290 44120',
          location: 'Udaipur',
          avatar: '',
          coverImage: 'assets/images/traditional-saree.jpg',
          bio: 'Destination palace wedding and couture stylist-photographer crafting heirloom portraits across Udaipur’s lakefront havelis with antique film toning and royal drapery direction.',
          experienceYears: 10,
          languages: ['English', 'Hindi', 'Marathi', 'Rajasthani'],
          gear: 'Leica M11 · Hasselblad X2D · 50mm f/1.2 Noctilux',
          categories: ['Heritage & Royal Weddings', 'Haldi, Sangeet & Pre-Wedding', 'Fashion & Couture'],
          attireStyles: ['Royal Bridal Couture', 'Heritage & Palace Drapes', 'Traditional Festive Radiance'],
          purposes: ['Royal Destination Celebration', 'Wedding Ceremony & Vows', 'Haldi, Mehendi & Sangeet'],
          aestheticTone: 'Regal Golden Hour',
          startingPrice: 68000,
          approvalStatus: 'approved',
          featured: true,
          responseTime: '< 2 hrs',
          blockedDates: [offsetDate(5), offsetDate(13), offsetDate(20)],
          packages: [
            {
              id: 'pkg-7a',
              name: 'Palace Pre-Wedding Story',
              category: 'Haldi, Sangeet & Pre-Wedding',
              price: 68000,
              duration: 'Full Day (8 hrs)',
              deliverables: '320 editorial photographs',
              features: ['Permit & location scouting', 'Attire & styling guidance', 'Private S3 gallery', '7-day preview set']
            },
            {
              id: 'pkg-7b',
              name: 'Lakefront Royal Wedding',
              category: 'Heritage & Royal Weddings',
              price: 185000,
              duration: '2 Full Days',
              featured: true,
              deliverables: '1,200+ museum-grade images',
              features: ['4-member creative crew', 'Drone & courtyard cinema stills', 'Velvet heirloom album', '48-hour highlight edit']
            }
          ]
        },
        {
          id: 'p-8',
          userId: 'u-photo-2',
          name: 'Tara Krishnan',
          studioName: 'Kora & Light Studio',
          email: 'tara@koralight.in',
          phone: '+91 98471 19822',
          location: 'Kochi',
          avatar: '',
          coverImage: 'assets/images/maternity-sunset.jpg',
          bio: 'Intimate South Indian kasavu wedding, newborn, and coastal heritage storyteller celebrating natural golden light, heirloom silk textures, and unhurried family warmth.',
          experienceYears: 6,
          languages: ['English', 'Malayalam', 'Tamil'],
          gear: 'Fujifilm GFX 100 II · Leica Q3 · Natural Diffusion Kit',
          categories: ['Baby & Milestone', 'Maternity & Family', 'Weddings'],
          attireStyles: ['Soft Maternity & Heirloom', 'Traditional Festive Radiance', 'Minimalist Ivory Editorial'],
          purposes: ['Newborn & First Milestone', 'Maternity & Heirloom Family', 'Wedding Ceremony & Vows'],
          aestheticTone: 'Organic Daylight',
          startingPrice: 19500,
          approvalStatus: 'approved',
          featured: true,
          responseTime: '< 1 hr',
          blockedDates: [offsetDate(6), offsetDate(17)],
          packages: [
            {
              id: 'pkg-8a',
              name: 'Heirloom Newborn & Nursery',
              category: 'Baby & Milestone',
              price: 19500,
              duration: '2.5 Hours',
              deliverables: '55 soft archival frames',
              features: ['Calm home session', 'Organic muslin wraps', 'Sibling & parent portraits', 'Print-ready cloud album']
            },
            {
              id: 'pkg-8b',
              name: 'Kasavu Intimate Muhurtham',
              category: 'Weddings',
              price: 54000,
              duration: '6 Hours',
              featured: true,
              deliverables: '340 warm candid frames',
              features: ['2 documentary photographers', 'Traditional ritual expertise', 'Private CloudFront gallery', 'Fine-art silk print box']
            }
          ]
        },
        {
          id: 'p-6',
          userId: 'u-photo-6',
          name: 'Nisha Kapoor',
          studioName: 'Golden Hour Tales',
          email: 'nisha@goldenhour.in',
          phone: '+91 98119 88321',
          location: 'Delhi',
          avatar: '',
          coverImage: 'assets/images/wedding-2.jpg',
          bio: 'Natural-light family, newborn, and intimate wedding storyteller specializing in organic outdoor sessions at sunrise and sunset. Recently applied to join Capturing Moments.',
          experienceYears: 4,
          languages: ['English', 'Hindi', 'Punjabi'],
          gear: 'Nikon Z8 · 35mm f/1.2 · 85mm f/1.2 S',
          categories: ['Maternity & Family', 'Weddings', 'Portraits'],
          attireStyles: ['Soft Maternity & Heirloom', 'Minimalist Ivory Editorial'],
          purposes: ['Maternity & Heirloom Family', 'Wedding Ceremony & Vows'],
          aestheticTone: 'Golden Meadow',
          startingPrice: 16000,
          approvalStatus: 'pending',
          featured: false,
          responseTime: '< 3 hrs',
          blockedDates: [],
          packages: [
            {
              id: 'pkg-6a',
              name: 'Family Meadow Walk',
              category: 'Maternity & Family',
              price: 16000,
              duration: '2 Hours',
              deliverables: '60 warm candid frames',
              features: ['Outdoor park/garden shoot', 'Up to 6 family members', '15-day cloud gallery']
            },
            {
              id: 'pkg-6b',
              name: 'Intimate Roka Story',
              category: 'Weddings',
              price: 34000,
              duration: '5 Hours',
              featured: true,
              deliverables: '240 edited photographs',
              features: ['Candid family storytelling', 'Couple portrait walk', 'Same-week highlight gallery']
            }
          ]
        }
      ],

      portfolio: [
        {
          id: 'pf-1',
          photographerId: 'p-7',
          title: 'Copper Silk & Maang Tikka',
          category: 'Heritage & Royal Weddings',
          location: 'Udaipur',
          imageUrl: 'assets/images/traditional-saree.jpg',
          caption: 'Double-exposure editorial portrait celebrating Kanjeevaram silk and heirloom jewelry.'
        },
        {
          id: 'pf-2',
          photographerId: 'p-1',
          title: 'Golden Backlit Modern Vows',
          category: 'Weddings',
          location: 'Bengaluru',
          imageUrl: 'assets/images/modern-wedding.jpg',
          caption: 'Tailored suit, delicate lace gown, and organic botanical bouquet in sunset haze.'
        },
        {
          id: 'pf-3',
          photographerId: 'p-4',
          title: 'Valley Sunburst at Dawn',
          category: 'Nature & Landscapes',
          location: 'Himalayas',
          imageUrl: 'assets/images/nature-sunset.jpg',
          caption: 'Golden sunbeams breaking across misty evergreen ridges during first light.'
        },
        {
          id: 'pf-4',
          photographerId: 'p-1',
          title: 'Sunlit Olive Terrace Vows',
          category: 'Weddings',
          location: 'Bengaluru',
          imageUrl: 'assets/images/wedding-1.jpg',
          caption: 'Golden-hour garden ceremony framed by hand-tied ivory floral arches.'
        },
        {
          id: 'pf-5',
          photographerId: 'p-1',
          title: 'Petal-Toss Garden Ceremony',
          category: 'Haldi, Sangeet & Pre-Wedding',
          location: 'Goa',
          imageUrl: 'assets/images/indian-wedding-1.jpg',
          caption: 'Joyful spontaneous kiss framed by falling white petals and loved ones.'
        },
        {
          id: 'pf-6',
          photographerId: 'p-8',
          title: 'Golden Hour Maternity Promise',
          category: 'Maternity & Family',
          location: 'Kochi',
          imageUrl: 'assets/images/maternity-sunset.jpg',
          caption: 'Tender backlit silhouette celebrating motherhood in soft evening light.'
        },
        {
          id: 'pf-7',
          photographerId: 'p-3',
          title: 'Candlelit Patron Gala',
          category: 'Events',
          location: 'Hyderabad',
          imageUrl: 'assets/images/events-1.jpg',
          caption: 'Rich chandelier bokeh and intimate dinner reportage at Falaknuma.'
        },
        {
          id: 'pf-8',
          photographerId: 'p-4',
          title: 'Alpine River Sunrise Mirror',
          category: 'Nature & Landscapes',
          location: 'Kashmir',
          imageUrl: 'assets/images/nature-lake.jpg',
          caption: 'Pastel rose skies reflected softly over glacial stone waters and pines.'
        },
        {
          id: 'pf-9',
          photographerId: 'p-4',
          title: 'Sandstone Arches at Dusk',
          category: 'Travel & Architecture',
          location: 'Jaipur',
          imageUrl: 'assets/images/travel-1.jpg',
          caption: 'Minimalist geometry carved by late-afternoon Rajasthan light.'
        },
        {
          id: 'pf-10',
          photographerId: 'p-2',
          title: 'Quiet Bridal Preparation',
          category: 'Portraits',
          location: 'Mumbai',
          imageUrl: 'assets/images/wedding-2.jpg',
          caption: 'Pearl drops and silk veil caught beside tall sunlit courtyard windows.'
        },
        {
          id: 'pf-11',
          photographerId: 'p-5',
          title: 'Botanical Amber Still Life',
          category: 'Product & Brand',
          location: 'Chennai',
          imageUrl: 'assets/images/product-1.jpg',
          caption: 'Travertine slabs and dappled window shadows for an artisanal fragrance house.'
        },
        {
          id: 'pf-12',
          photographerId: 'p-4',
          title: 'Emerald Twin Waterfall',
          category: 'Nature & Landscapes',
          location: 'Meghalaya',
          imageUrl: 'assets/images/nature-forest.jpg',
          caption: 'Moss-covered canyon falls roaring through deep monsoon forest.'
        },
        {
          id: 'pf-13',
          photographerId: 'p-2',
          title: 'Baby Announcement Keepsake',
          category: 'Baby & Milestone',
          location: 'Mumbai',
          imageUrl: 'assets/images/maternity-outdoor.jpg',
          caption: 'Bright outdoor portrait celebrating a couple’s upcoming arrival.'
        },
        {
          id: 'pf-14',
          photographerId: 'p-4',
          title: 'Silver Mist Over Pine Ridges',
          category: 'Nature & Landscapes',
          location: 'Coorg',
          imageUrl: 'assets/images/nature-mist.jpg',
          caption: 'Quiet monochrome morning fog drifting through ancient mountain evergreens.'
        },
        {
          id: 'pf-15',
          photographerId: 'p-1',
          title: 'Heirloom Gold Wedding Bands',
          category: 'Weddings',
          location: 'Bengaluru',
          imageUrl: 'assets/images/indian-wedding-2.jpg',
          caption: 'Macro still-life of handcrafted gold rings resting on linen invitations.'
        },
        {
          id: 'pf-16',
          photographerId: 'p-2',
          title: 'Velvet Light Studio Portrait',
          category: 'Fashion & Couture',
          location: 'Mumbai',
          imageUrl: 'assets/images/avatar-2.jpg',
          caption: 'Calm ivory knitwear and natural alabaster daylight for editorial branding.'
        }
      ],

      bookings: [
        {
          id: 'CM-2026-1042',
          customerId: 'u-cust-1',
          customerName: 'Priya Menon',
          customerEmail: 'priya@example.com',
          customerPhone: '+91 99001 44552',
          photographerId: 'p-1',
          photographerName: 'Arjun Malhotra',
          packageId: 'pkg-1b',
          packageName: 'Signature Wedding',
          category: 'Weddings',
          eventDate: offsetDate(12),
          timeSlot: 'Full Day Coverage (8–10 hrs)',
          location: 'Bengaluru — Taj West End Lawns',
          guests: 220,
          price: 85000,
          platformFee: 2550,
          totalAmount: 87550,
          notes: 'Would love extra candid moments of grandparents and golden hour couple portraits under the banyan tree.',
          status: 'confirmed',
          createdAt: offsetDate(-8),
          reviewed: false,
          photographerNote: 'Confirmed! Excited to capture your special day. Pre-wedding call scheduled.'
        },
        {
          id: 'CM-2026-1043',
          customerId: 'u-cust-1',
          customerName: 'Priya Menon',
          customerEmail: 'priya@example.com',
          customerPhone: '+91 99001 44552',
          photographerId: 'p-2',
          photographerName: 'Meera Iyer',
          packageId: 'pkg-2a',
          packageName: 'Editorial Portrait',
          category: 'Portraits',
          eventDate: offsetDate(-14),
          timeSlot: '10:00 AM – 01:00 PM (Daylight Session)',
          location: 'Mumbai — Kala Ghoda Daylight Studio',
          guests: 1,
          price: 18000,
          platformFee: 540,
          totalAmount: 18540,
          notes: 'Looking for warm linen tones for personal branding and author bio.',
          status: 'completed',
          createdAt: offsetDate(-26),
          reviewed: true,
          photographerNote: 'Full cloud gallery delivered via S3/CloudFront.'
        },
        {
          id: 'CM-2026-1044',
          customerId: 'u-cust-2',
          customerName: 'Rohan Kulkarni',
          customerEmail: 'rohan@example.com',
          customerPhone: '+91 98202 33819',
          photographerId: 'p-3',
          photographerName: 'Kabir Sen',
          packageId: 'pkg-3b',
          packageName: 'Grand Gala Coverage',
          category: 'Events',
          eventDate: offsetDate(18),
          timeSlot: '06:30 PM – 10:30 PM (Evening Event)',
          location: 'Hyderabad — HICC Ballroom',
          guests: 350,
          price: 48000,
          platformFee: 1440,
          totalAmount: 49440,
          notes: 'Annual design awards dinner. Need same-night press kit of 15 images.',
          status: 'pending',
          createdAt: offsetDate(-1),
          reviewed: false,
          photographerNote: ''
        },
        {
          id: 'CM-2026-1045',
          customerId: 'u-cust-3',
          customerName: 'Ananya Reddy',
          customerEmail: 'ananya@example.com',
          customerPhone: '+91 97014 66210',
          photographerId: 'p-5',
          photographerName: 'Vikram Nair',
          packageId: 'pkg-5b',
          packageName: 'Full Brand Campaign',
          category: 'Product & Brand',
          eventDate: offsetDate(-22),
          timeSlot: '10:00 AM – 01:00 PM (Daylight Session)',
          location: 'Chennai — Studio Atelier',
          guests: 4,
          price: 55000,
          platformFee: 1650,
          totalAmount: 56650,
          notes: 'Botanical skincare launch campaign with amber glass bottles.',
          status: 'completed',
          createdAt: offsetDate(-35),
          reviewed: true,
          photographerNote: 'All 35 retouched masters uploaded.'
        },
        {
          id: 'CM-2026-1046',
          customerId: 'u-cust-4',
          customerName: 'Siddharth Verma',
          customerEmail: 'siddharth@example.com',
          customerPhone: '+91 98111 72904',
          photographerId: 'p-1',
          photographerName: 'Arjun Malhotra',
          packageId: 'pkg-1a',
          packageName: 'Intimate Elopement',
          category: 'Weddings',
          eventDate: offsetDate(25),
          timeSlot: '04:30 PM – 07:30 PM (Sunset / Golden Hour)',
          location: 'Bengaluru — Nandi Hills Private Estate',
          guests: 40,
          price: 45000,
          platformFee: 1350,
          totalAmount: 46350,
          notes: 'Intimate sunset vow renewal with immediate family.',
          status: 'pending',
          createdAt: offsetDate(0),
          reviewed: false,
          photographerNote: ''
        },
        {
          id: 'CM-2026-1047',
          customerId: 'u-cust-3',
          customerName: 'Ananya Reddy',
          customerEmail: 'ananya@example.com',
          customerPhone: '+91 97014 66210',
          photographerId: 'p-4',
          photographerName: 'Devika Sharma',
          packageId: 'pkg-4b',
          packageName: 'Heritage Hospitality',
          category: 'Travel & Architecture',
          eventDate: offsetDate(-5),
          timeSlot: 'Full Day Coverage (8–10 hrs)',
          location: 'Jaipur — Samode Courtyard Villa',
          guests: 2,
          price: 62000,
          platformFee: 1860,
          totalAmount: 63860,
          notes: 'Architectural documentation for boutique villa reopening.',
          status: 'completed',
          createdAt: offsetDate(-19),
          reviewed: true,
          photographerNote: 'Completed on schedule. Deliverables sent.'
        },
        {
          id: 'CM-2026-1048',
          customerId: 'u-cust-2',
          customerName: 'Rohan Kulkarni',
          customerEmail: 'rohan@example.com',
          customerPhone: '+91 98202 33819',
          photographerId: 'p-2',
          photographerName: 'Meera Iyer',
          packageId: 'pkg-2b',
          packageName: 'Golden Hour Maternity',
          category: 'Maternity & Family',
          eventDate: offsetDate(3),
          timeSlot: '04:30 PM – 07:30 PM (Sunset / Golden Hour)',
          location: 'Mumbai — Bandra Promenade',
          guests: 2,
          price: 28000,
          platformFee: 840,
          totalAmount: 28840,
          notes: 'Outdoor sunset session.',
          status: 'cancelled',
          createdAt: offsetDate(-10),
          reviewed: false,
          photographerNote: 'Cancelled by customer due to travel reschedule.'
        }
      ],

      reviews: [
        {
          id: 'rev-1',
          photographerId: 'p-2',
          bookingId: 'CM-2026-1043',
          customerId: 'u-cust-1',
          customerName: 'Priya Menon',
          rating: 5,
          title: 'Effortless direction & museum-grade light',
          comment: 'Meera made me feel completely calm within minutes. Every portrait glows with natural warmth and looks straight out of Kinfolk magazine.',
          createdAt: offsetDate(-11)
        },
        {
          id: 'rev-2',
          photographerId: 'p-1',
          bookingId: 'seed-1',
          customerId: 'u-cust-4',
          customerName: 'Siddharth Verma',
          rating: 5,
          title: 'Every candid emotion preserved perfectly',
          comment: 'Arjun and his crew blended right into our family celebration. Getting our sneak peek within 48 hours via the online gallery blew everyone away.',
          createdAt: offsetDate(-32)
        },
        {
          id: 'rev-3',
          photographerId: 'p-5',
          bookingId: 'CM-2026-1045',
          customerId: 'u-cust-3',
          customerName: 'Ananya Reddy',
          rating: 5,
          title: 'Elevated our entire skincare launch',
          comment: 'Vikram’s eye for travertine textures and shadow play instantly gave our brand a luxury editorial presence. Our conversion rate jumped after updating the storefront.',
          createdAt: offsetDate(-18)
        },
        {
          id: 'rev-4',
          photographerId: 'p-4',
          bookingId: 'CM-2026-1047',
          customerId: 'u-cust-3',
          customerName: 'Ananya Reddy',
          rating: 5,
          title: 'Poetic architectural storytelling',
          comment: 'Devika waited patiently for the exact amber light across our courtyard arches. The photos look timeless.',
          createdAt: offsetDate(-3)
        },
        {
          id: 'rev-5',
          photographerId: 'p-3',
          bookingId: 'seed-2',
          customerId: 'u-cust-2',
          customerName: 'Rohan Kulkarni',
          rating: 4,
          title: 'Crisp low-light event coverage',
          comment: 'Kabir handled a challenging candlelit ballroom effortlessly and delivered press-ready highlights before breakfast the next morning.',
          createdAt: offsetDate(-40)
        },
        {
          id: 'rev-6',
          photographerId: 'p-1',
          bookingId: 'seed-3',
          customerId: 'u-cust-1',
          customerName: 'Priya Menon',
          rating: 5,
          title: 'Warm, punctual, and deeply artistic',
          comment: 'Communication from booking through gallery delivery was seamless. Truly the best photography investment we made.',
          createdAt: offsetDate(-52)
        }
      ],

      customerNotes: {
        'u-cust-1': 'Prefers warm natural light & candid family frames. Venue: Taj West End.',
        'u-cust-4': 'Requested drone add-on quote for sunset vows.'
      }
    };
  }

  function loadStore() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.photographers)) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Resetting local store:', e);
    }
    const seed = createSeedData();
    saveStore(seed);
    return seed;
  }

  function saveStore(data) {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(data));
    } catch (e) {
      console.error('Storage quota exceeded:', e);
      throw new Error('Local browser storage is full. Please upload smaller images or remove unused portfolio photos.');
    }
  }

  const DB = {
    CATEGORIES,
    LOCATIONS,
    TIME_SLOTS,
    PURPOSES,
    ATTIRE_STYLES,
    offsetDate,

    state: loadStore(),

    save() {
      saveStore(this.state);
    },

    resetDemo() {
      this.state = createSeedData();
      this.save();
      if (global.AWSService) {
        global.AWSService.log('DynamoDB', 'Demo tables re-seeded to initial state');
      }
    },

    getRatingStats(photographerId) {
      const revs = this.state.reviews.filter(r => r.photographerId === photographerId);
      if (!revs.length) return { avg: 5.0, count: 0, isNew: true };
      const sum = revs.reduce((acc, r) => acc + Number(r.rating), 0);
      return { avg: Number((sum / revs.length).toFixed(1)), count: revs.length, isNew: false };
    },

    isDateBooked(photographerId, dateStr) {
      return this.state.bookings.some(
        b => b.photographerId === photographerId &&
          b.eventDate === dateStr &&
          (b.status === 'confirmed' || b.status === 'pending')
      );
    },

    isDateAvailable(photographerId, dateStr) {
      const p = this.state.photographers.find(x => x.id === photographerId);
      if (!p) return false;
      if ((p.blockedDates || []).includes(dateStr)) return false;
      if (this.isDateBooked(photographerId, dateStr)) return false;
      return true;
    },

    generateBookingId() {
      const num = 1050 + this.state.bookings.length + Math.floor(Math.random() * 80);
      return `CM-2026-${num}`;
    }
  };

  global.CM_DB = DB;
})(window);
