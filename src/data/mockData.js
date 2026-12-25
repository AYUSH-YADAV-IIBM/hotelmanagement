/**
 * Multi-tenant FOODCRAFT SaaS data layer.
 * First demo tenant: Nirmal Sweets & Namkeen (Muzaffarpur, Bihar).
 *
 * IMPORTANT DATA RULES:
 * - No invented phone numbers, operating hours, or delivery availability.
 * - Sample menu products and prices are explicitly marked as demo data.
 * - Does NOT imply restaurant approval of this website.
 */

export const DEFAULT_TENANT_SLUG = 'nirmal-sweets-namkeen';

export const TENANTS = [
  {
    id: 'ten-nirmal',
    slug: 'nirmal-sweets-namkeen',
    name: 'Nirmal Sweets & Namkeen',
    established: 'Since 1989',
    location: 'Rewa Road, Manikpur, Muzaffarpur, Bihar 843126, India',
    shortLocation: 'Rewa Road, Manikpur, Muzaffarpur',
    currency: 'INR',
    plan: 'Growth',
    status: 'Demo Preview',
    tables: 12,
    mrr: 0,
    ordersToday: 0,
    isDemoTenant: true,
    approvalNotice: 'Demo preview created for showcase purposes. Not officially approved by Nirmal Sweets & Namkeen.',
    businessProfile: [
      'Indian Sweets Shop',
      'Bakery',
      'Fast Food',
      'Dine-in',
      'Quick Bites',
      'Small Plates',
      'Family & Kids Friendly',
    ],
    // Missing details intentionally left blank and editable in Owner Dashboard
    editableInfo: {
      tagline: 'Traditional Indian sweets, namkeen, bakery & quick bites',
      phone: '',
      email: '',
      operatingHours: '',
      deliveryStatus: 'Not specified (edit in Owner Dashboard)',
      whatsappNumber: '',
      address: 'Rewa Road, Manikpur, Muzaffarpur, Bihar 843126, India',
      fssaiNote: '',
      aboutNote:
        'A family-friendly destination on Rewa Road, Manikpur offering Indian sweets, namkeen, bakery items, fast food, and quick bites for dine-in and takeaway. Establishment reference on signboard: Since 1989.',
    },
    branding: {
      primaryColor: '#132238',
      accentColor: '#E06D3B',
      backgroundColor: '#FAF6F0',
    },
    // Expected paths for user-supplied reference photographs
    photos: {
      storefront: '/images/nirmal/storefront.jpg',
      interior: '/images/nirmal/interior.jpg',
      foodShowcase: '/images/nirmal/food-showcase.jpg',
    },
  },
  {
    id: 'ten-saffron',
    slug: 'saffron-hearth',
    name: 'Saffron & Hearth',
    established: 'Demo Tenant',
    location: 'Sample SaaS Tenant #2',
    shortLocation: 'Sample Tenant',
    currency: 'USD',
    plan: 'Enterprise',
    status: 'Active',
    tables: 24,
    mrr: 349,
    ordersToday: 128,
    isDemoTenant: true,
  },
  {
    id: 'ten-casa',
    slug: 'casa-verde',
    name: 'Casa Verde Bistro',
    established: 'Demo Tenant',
    location: 'Sample SaaS Tenant #3',
    shortLocation: 'Sample Tenant',
    currency: 'USD',
    plan: 'Starter',
    status: 'Trial',
    tables: 12,
    mrr: 0,
    ordersToday: 38,
    isDemoTenant: true,
  },
];

export const NIRMAL_CATEGORIES = [
  { id: 'all', name: 'All' },
  { id: 'sweets', name: 'Sweets' },
  { id: 'namkeen', name: 'Namkeen' },
  { id: 'bakery', name: 'Bakery' },
  { id: 'fast-food', name: 'Fast Food' },
  { id: 'drinks', name: 'Drinks' },
];

export const NIRMAL_MENU_ITEMS = [
  // SWEETS (Sample Demo Data)
  {
    id: 'ns-sw-1',
    tenantSlug: DEFAULT_TENANT_SLUG,
    categoryId: 'sweets',
    name: 'Kaju Katli',
    description:
      'Smooth diamond-cut cashew fudge lightly sweetened for festive gifting and family gatherings.',
    price: 240,
    unitLabel: '250g (demo)',
    prepMinutes: 5,
    dietary: ['Veg', 'Demo Item'],
    station: 'Sweet Counter',
    image: '/images/nirmal/food-showcase.jpg',
    isDemo: true,
    modifierGroups: [
      {
        id: 'mg-weight-sw1',
        name: 'Pack Weight',
        type: 'single',
        required: true,
        options: [
          { id: 'w-250', name: '250g Box', delta: 0 },
          { id: 'w-500', name: '500g Box', delta: 240 },
          { id: 'w-1000', name: '1 kg Gift Box', delta: 720 },
        ],
      },
      {
        id: 'mg-pack-sw1',
        name: 'Packaging Preference',
        type: 'single',
        required: false,
        options: [
          { id: 'pk-std', name: 'Regular Box', delta: 0 },
          { id: 'pk-gift', name: 'Festive Gift Ribbon (demo)', delta: 30 },
        ],
      },
    ],
  },
  {
    id: 'ns-sw-2',
    tenantSlug: DEFAULT_TENANT_SLUG,
    categoryId: 'sweets',
    name: 'Gulab Jamun',
    description:
      'Soft milk-solid dumplings soaked in warm cardamom-rose sugar syrup, ideal for dine-in or small plates.',
    price: 80,
    unitLabel: '2 pcs (demo)',
    prepMinutes: 6,
    dietary: ['Veg', 'Demo Item'],
    station: 'Sweet Counter',
    image: '/images/nirmal/food-showcase.jpg',
    isDemo: true,
    modifierGroups: [
      {
        id: 'mg-serving-sw2',
        name: 'Serving Style',
        type: 'single',
        required: true,
        options: [
          { id: 'srv-warm', name: 'Served Warm (Dine-in)', delta: 0 },
          { id: 'srv-pack', name: 'Packed with Extra Syrup', delta: 0 },
          { id: 'srv-box6', name: 'Pack of 6 pcs (demo)', delta: 150 },
        ],
      },
    ],
  },
  {
    id: 'ns-sw-3',
    tenantSlug: DEFAULT_TENANT_SLUG,
    categoryId: 'sweets',
    name: 'Motichoor Ladoo',
    description:
      'Fine boondi pearls bound with aromatic cardamom and gentle sweetness, a classic Indian sweet.',
    price: 120,
    unitLabel: '250g (demo)',
    prepMinutes: 5,
    dietary: ['Veg', 'Family Favorite', 'Demo Item'],
    station: 'Sweet Counter',
    image: '/images/nirmal/food-showcase.jpg',
    isDemo: true,
    modifierGroups: [
      {
        id: 'mg-weight-sw3',
        name: 'Pack Weight',
        type: 'single',
        required: true,
        options: [
          { id: 'w-250', name: '250g Pack', delta: 0 },
          { id: 'w-500', name: '500g Pack', delta: 120 },
          { id: 'w-1000', name: '1 kg Pack', delta: 360 },
        ],
      },
    ],
  },

  // NAMKEEN (Sample Demo Data)
  {
    id: 'ns-nm-1',
    tenantSlug: DEFAULT_TENANT_SLUG,
    categoryId: 'namkeen',
    name: 'Classic Mixture Namkeen',
    description:
      'Crisp savory blend of sev, peanuts, lentils, and roasted flakes for tea-time snacking.',
    price: 90,
    unitLabel: '250g (demo)',
    prepMinutes: 3,
    dietary: ['Veg', 'Quick Bite', 'Demo Item'],
    station: 'Namkeen Packing',
    image: '/images/nirmal/interior.jpg',
    isDemo: true,
    modifierGroups: [
      {
        id: 'mg-weight-nm1',
        name: 'Pack Size',
        type: 'single',
        required: true,
        options: [
          { id: 'nm-250', name: '250g Pouch', delta: 0 },
          { id: 'nm-500', name: '500g Pouch', delta: 85 },
        ],
      },
      {
        id: 'mg-spice-nm1',
        name: 'Taste Preference',
        type: 'single',
        required: true,
        options: [
          { id: 'sp-classic', name: 'Classic Mild', delta: 0 },
          { id: 'sp-chatpata', name: 'Chatpata Tangy', delta: 0 },
        ],
      },
    ],
  },
  {
    id: 'ns-nm-2',
    tenantSlug: DEFAULT_TENANT_SLUG,
    categoryId: 'namkeen',
    name: 'Khatta Meetha & Bhujia Combo',
    description:
      'Sweet-and-savory crunchy namkeen paired with crisp spiced bhujia for sharing at home.',
    price: 110,
    unitLabel: 'Combo Pack (demo)',
    prepMinutes: 3,
    dietary: ['Veg', 'Shareable', 'Demo Item'],
    station: 'Namkeen Packing',
    image: '/images/nirmal/interior.jpg',
    isDemo: true,
    modifierGroups: [
      {
        id: 'mg-combo-nm2',
        name: 'Combo Size',
        type: 'single',
        required: true,
        options: [
          { id: 'cb-reg', name: 'Standard (2 × 150g)', delta: 0 },
          { id: 'cb-fam', name: 'Family (2 × 300g)', delta: 100 },
        ],
      },
    ],
  },
  {
    id: 'ns-nm-3',
    tenantSlug: DEFAULT_TENANT_SLUG,
    categoryId: 'namkeen',
    name: 'Roasted Peanuts & Masala Chana',
    description:
      'Lightly spiced crunchy peanuts and dry-roasted chana ideal for quick evening bites.',
    price: 60,
    unitLabel: '200g (demo)',
    prepMinutes: 3,
    dietary: ['Veg', 'Demo Item'],
    station: 'Namkeen Packing',
    image: '/images/nirmal/interior.jpg',
    isDemo: true,
    modifierGroups: [
      {
        id: 'mg-spice-nm3',
        name: 'Seasoning',
        type: 'single',
        required: true,
        options: [
          { id: 's-salted', name: 'Lightly Salted', delta: 0 },
          { id: 's-masala', name: 'Desi Masala', delta: 0 },
        ],
      },
    ],
  },

  // BAKERY (Sample Demo Data)
  {
    id: 'ns-bk-1',
    tenantSlug: DEFAULT_TENANT_SLUG,
    categoryId: 'bakery',
    name: 'Cream Pastry Slice',
    description:
      'Soft sponge pastry layered with lightly whipped cream — a kids-friendly bakery favorite.',
    price: 55,
    unitLabel: '1 slice (demo)',
    prepMinutes: 4,
    dietary: ['Veg', 'Kids Friendly', 'Demo Item'],
    station: 'Bakery & Oven',
    image: '/images/nirmal/food-showcase.jpg',
    isDemo: true,
    modifierGroups: [
      {
        id: 'mg-flavour-bk1',
        name: 'Flavor Choice',
        type: 'single',
        required: true,
        options: [
          { id: 'fl-pine', name: 'Pineapple', delta: 0 },
          { id: 'fl-choc', name: 'Chocolate', delta: 10 },
          { id: 'fl-bscotch', name: 'Butterscotch', delta: 10 },
        ],
      },
    ],
  },
  {
    id: 'ns-bk-2',
    tenantSlug: DEFAULT_TENANT_SLUG,
    categoryId: 'bakery',
    name: 'Celebration Cake (Eggless)',
    description:
      'Fresh cream bakery cake sample listing for birthdays and family occasions. Actual availability and custom messages editable by staff.',
    price: 450,
    unitLabel: '500g (demo)',
    prepMinutes: 15,
    dietary: ['Eggless', 'Veg', 'Demo Item'],
    station: 'Bakery & Oven',
    image: '/images/nirmal/food-showcase.jpg',
    isDemo: true,
    modifierGroups: [
      {
        id: 'mg-weight-bk2',
        name: 'Cake Weight',
        type: 'single',
        required: true,
        options: [
          { id: 'ck-500', name: '500g (Half kg)', delta: 0 },
          { id: 'ck-1000', name: '1 kg Full Cake', delta: 400 },
        ],
      },
      {
        id: 'mg-flavour-bk2',
        name: 'Cake Flavor',
        type: 'single',
        required: true,
        options: [
          { id: 'ck-vanilla', name: 'Classic Vanilla', delta: 0 },
          { id: 'ck-bf', name: 'Black Forest', delta: 50 },
          { id: 'ck-pine', name: 'Pineapple Cream', delta: 0 },
        ],
      },
    ],
  },
  {
    id: 'ns-bk-3',
    tenantSlug: DEFAULT_TENANT_SLUG,
    categoryId: 'bakery',
    name: 'Veg Puff Patties',
    description:
      'Flaky golden baked puff pastry filled with warmly spiced potato and pea stuffing.',
    price: 30,
    unitLabel: '1 pc (demo)',
    prepMinutes: 5,
    dietary: ['Veg', 'Quick Bite', 'Demo Item'],
    station: 'Bakery & Oven',
    image: '/images/nirmal/food-showcase.jpg',
    isDemo: true,
    modifierGroups: [
      {
        id: 'mg-qty-bk3',
        name: 'Serve Option',
        type: 'single',
        required: true,
        options: [
          { id: 'pf-single', name: 'Warm with Tomato Ketchup', delta: 0 },
          { id: 'pf-chutney', name: 'With Green Chutney (demo)', delta: 10 },
        ],
      },
    ],
  },

  // FAST FOOD (Sample Demo Data)
  {
    id: 'ns-ff-1',
    tenantSlug: DEFAULT_TENANT_SLUG,
    categoryId: 'fast-food',
    name: 'Veg Chowmein / Hakka Noodles',
    description:
      'Wok-tossed noodles with crisp seasonal vegetables and mild or spicy savory seasoning.',
    price: 110,
    unitLabel: 'Half/Full (demo)',
    prepMinutes: 12,
    dietary: ['Veg', 'Small Plates', 'Demo Item'],
    station: 'Fast Food & Chaat',
    image: '/images/dish-pasta.jpg',
    isDemo: true,
    modifierGroups: [
      {
        id: 'mg-portion-ff1',
        name: 'Plate Size',
        type: 'single',
        required: true,
        options: [
          { id: 'pt-half', name: 'Half Plate', delta: 0 },
          { id: 'pt-full', name: 'Full Plate', delta: 60 },
        ],
      },
      {
        id: 'mg-spice-ff1',
        name: 'Spice Level',
        type: 'single',
        required: true,
        options: [
          { id: 'sp-mild', name: 'Kids Mild', delta: 0 },
          { id: 'sp-med', name: 'Medium', delta: 0 },
          { id: 'sp-spicy', name: 'Spicy', delta: 0 },
        ],
      },
    ],
  },
  {
    id: 'ns-ff-2',
    tenantSlug: DEFAULT_TENANT_SLUG,
    categoryId: 'fast-food',
    name: 'Crispy Veg Burger',
    description:
      'Golden vegetable patty with fresh crunch, creamy mayo, and toasted bun — built for quick family bites.',
    price: 85,
    unitLabel: '1 pc (demo)',
    prepMinutes: 10,
    dietary: ['Veg', 'Kids Friendly', 'Demo Item'],
    station: 'Fast Food & Chaat',
    image: '/images/dish-burger.jpg',
    isDemo: true,
    modifierGroups: [
      {
        id: 'mg-addons-ff2',
        name: 'Add-ons (Demo)',
        type: 'multiple',
        required: false,
        options: [
          { id: 'ad-cheese', name: 'Cheese Slice', delta: 20 },
          { id: 'ad-fries', name: 'Small Salted Fries', delta: 50 },
        ],
      },
    ],
  },
  {
    id: 'ns-ff-3',
    tenantSlug: DEFAULT_TENANT_SLUG,
    categoryId: 'fast-food',
    name: 'Samosa Chaat / Quick Plate',
    description:
      'Crisp snack plate topped with tangy chutneys, curd, sev, and light chaat spices for dine-in.',
    price: 70,
    unitLabel: '1 plate (demo)',
    prepMinutes: 8,
    dietary: ['Veg', 'Quick Bite', 'Demo Item'],
    station: 'Fast Food & Chaat',
    image: '/images/dish-bowl.jpg',
    isDemo: true,
    modifierGroups: [
      {
        id: 'mg-style-ff3',
        name: 'Chutney Preference',
        type: 'single',
        required: true,
        options: [
          { id: 'ch-both', name: 'Sweet & Green Chutney', delta: 0 },
          { id: 'ch-mild', name: 'Less Spicy', delta: 0 },
        ],
      },
    ],
  },
  // DRINKS (Sample Demo Data)
  {
    id: 'ns-dr-1',
    tenantSlug: DEFAULT_TENANT_SLUG,
    categoryId: 'drinks',
    name: 'Sweet Lassi',
    description:
      'Chilled thick yogurt drink lightly sweetened — refreshing with snacks and quick bites.',
    price: 50,
    unitLabel: '1 glass (demo)',
    prepMinutes: 4,
    dietary: ['Veg', 'Demo'],
    station: 'Drinks Counter',
    image: '/images/nirmal/food-showcase.jpg',
    isDemo: true,
    modifierGroups: [
      {
        id: 'mg-sweet-dr1',
        name: 'Sweetness',
        type: 'single',
        required: true,
        options: [
          { id: 'sw-reg', name: 'Regular', delta: 0 },
          { id: 'sw-less', name: 'Less Sugar', delta: 0 },
        ],
      },
    ],
  },
  {
    id: 'ns-dr-2',
    tenantSlug: DEFAULT_TENANT_SLUG,
    categoryId: 'drinks',
    name: 'Cold Coffee',
    description:
      'Smooth chilled coffee blended with milk and light cream — popular with kids and families.',
    price: 70,
    unitLabel: '1 glass (demo)',
    prepMinutes: 5,
    dietary: ['Veg', 'Demo'],
    station: 'Drinks Counter',
    image: '/images/nirmal/food-showcase.jpg',
    isDemo: true,
    modifierGroups: [
      {
        id: 'mg-ice-dr2',
        name: 'Serving Style',
        type: 'single',
        required: true,
        options: [
          { id: 'ic-std', name: 'Regular Chilled', delta: 0 },
          { id: 'ic-cream', name: 'With Ice Cream (demo)', delta: 20 },
        ],
      },
    ],
  },
];

export const PLATFORM_MODULES = [
  {
    title: 'Multi-Tenant SaaS Core',
    description: 'Isolated tenant schemas, custom subdomains, and restaurant-wise branding out of the box.',
    icon: 'Building2',
  },
  {
    title: 'QR Table Ordering',
    description: 'Zero-app mobile menus linked to unique table QR tokens with instant session tracking.',
    icon: 'QrCode',
  },
  {
    title: 'Kitchen Display System',
    description: 'Real-time station routing across Sweet Counter, Bakery, Fast Food & Namkeen Packing.',
    icon: 'ChefHat',
  },
  {
    title: 'Food Customization',
    description: 'Pack weights, eggless options, spice levels, add-on pricing, and kitchen notes.',
    icon: 'SlidersHorizontal',
  },
  {
    title: 'Inventory & Recipes',
    description: 'Ingredient-level stock tracking, bill-of-materials deductions, and reorder alerts.',
    icon: 'Boxes',
  },
  {
    title: 'WhatsApp & Payments Ready',
    description: 'Provider-agnostic webhook & outbox architecture prepared for backend integration.',
    icon: 'MessageSquare',
  },
];

export const NIRMAL_OWNER_ORDERS = [
  { id: 'NS-104', table: 'T-02', items: '2× Veg Chowmein (Half), 1× Gulab Jamun (Warm)', total: 300, status: 'Preparing', elapsed: 5 },
  { id: 'NS-103', table: 'T-05', items: '1× Kaju Katli (250g), 2× Cream Pastry Slice', total: 350, status: 'Ready', elapsed: 8 },
  { id: 'NS-102', table: 'T-01', items: '2× Crispy Veg Burger, 1× Samosa Chaat', total: 240, status: 'Served', elapsed: 15 },
];

export const NIRMAL_INVENTORY_DEMO = [
  { name: 'Cashew (Kaju)', stock: 'Demo tracking', reorder: 'Editable', level: 'Healthy' },
  { name: 'Sugar Syrup Base', stock: 'Demo tracking', reorder: 'Editable', level: 'Healthy' },
  { name: 'Fresh Whipping Cream', stock: 'Demo tracking', reorder: 'Editable', level: 'Low' },
  { name: 'Burger Buns', stock: 'Demo tracking', reorder: 'Editable', level: 'Low' },
];

export const NIRMAL_KDS_TICKETS = [
  {
    id: 'NS-104',
    table: 'T-02',
    station: 'Fast Food & Chaat',
    priority: 'rush',
    status: 'new',
    minutesOpen: 4,
    items: [
      { name: 'Veg Chowmein / Hakka Noodles', qty: 2, notes: '1× Kids Mild, 1× Medium' },
      { name: 'Crispy Veg Burger', qty: 1, notes: 'Add Cheese Slice' },
    ],
  },
  {
    id: 'NS-105',
    table: 'T-04',
    station: 'Sweet Counter',
    priority: 'normal',
    status: 'new',
    minutesOpen: 2,
    items: [
      { name: 'Gulab Jamun', qty: 2, notes: 'Served Warm (Dine-in)' },
      { name: 'Kaju Katli', qty: 1, notes: '250g Box • Regular' },
    ],
  },
  {
    id: 'NS-103',
    table: 'T-05',
    station: 'Bakery & Oven',
    priority: 'normal',
    status: 'preparing',
    minutesOpen: 7,
    items: [
      { name: 'Cream Pastry Slice', qty: 2, notes: '1× Chocolate, 1× Pineapple' },
      { name: 'Veg Puff Patties', qty: 2, notes: 'Warm with Ketchup' },
    ],
  },
  {
    id: 'NS-102',
    table: 'T-01',
    station: 'Namkeen Packing',
    priority: 'normal',
    status: 'ready',
    minutesOpen: 10,
    items: [
      { name: 'Classic Mixture Namkeen', qty: 1, notes: '250g Pouch • Chatpata' },
    ],
  },
];
