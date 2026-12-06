export const MENU_CATEGORIES = [
  'Coffee & Hot Chocolate',
  'Tea & Fresh Drinks',
  'Shakes',
  'Pizza & Pasta',
  'Sandwiches & Mains',
  'Desserts',
] as const;

export type MenuCategory = (typeof MENU_CATEGORIES)[number];

export type FilterTab = 'All' | MenuCategory | 'Jain Friendly';

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  price: number;
  description: string;
  tastingNotes: string;
  isMostOrdered?: boolean;
  isJainFriendly: boolean;
  isSignature?: boolean;
  prepTimeMins: number;
  image: string;
}

export interface ComboDeal {
  id: string;
  name: string;
  subtitle: string;
  itemsIncluded: string[];
  regularPrice: number;
  comboPrice: number;
  isJainFriendly: boolean;
  serves: string;
  tag: string;
}

export interface CafeOrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  kind: 'item' | 'combo';
}

export type OrderStatus = 'New' | 'Preparing' | 'Ready' | 'Completed';

export interface CafeOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  orderType: 'Dine-In Pickup' | 'Takeaway' | 'Vijay Nagar Delivery';
  tableOrAddress: string;
  notes?: string;
  items: CafeOrderItem[];
  subtotal: number;
  gst: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
}

export type ReservationStatus = 'Confirmed' | 'Seated' | 'Completed' | 'Cancelled';

export interface TableReservation {
  id: string;
  reservationCode: string;
  guestName: string;
  phone: string;
  guests: number;
  date: string;
  timeSlot: string;
  seatingPreference: 'Sunlit Atrium' | 'Roastery Bar' | 'Courtyard Patio';
  dietaryNotes?: string;
  status: ReservationStatus;
  createdAt: string;
}

export const CAFE_INFO = {
  name: 'Aroma & Ember',
  tagline: 'Specialty Coffee & Wood-Fired Kitchen',
  addressLine1: 'Plot 42, Scheme No. 54, Near Meghdoot Garden',
  addressLine2: 'Vijay Nagar, Indore, Madhya Pradesh 452010',
  phone: '+91 731 498 2140',
  whatsapp: '+91 98260 48210',
  email: 'reservations@aromaandember.in',
  hoursDisplay: 'Daily · 8:00 AM – 11:30 PM IST',
  openHour: 8,
  closeHour: 23,
  closeMinute: 30,
};

export const MENU_ITEMS: MenuItem[] = [
  // ========================
  // COFFEE & HOT CHOCOLATE
  // ========================
  {
    id: 'classic-cappuccino',
    name: 'Classic Cappuccino',
    category: 'Coffee & Hot Chocolate',
    price: 240,
    description:
      'Freshly brewed hot espresso mixed with creamy steamed milk and soft foam on top.',
    tastingNotes: 'Warm · Milky · Balanced coffee',
    isMostOrdered: true,
    isJainFriendly: true,
    isSignature: true,
    prepTimeMins: 5,
    image: '/src/assets/images/real_cappuccino_coffee_1796559958631.jpg',
  },
  {
    id: 'classic-espresso',
    name: 'Classic Double Espresso',
    category: 'Coffee & Hot Chocolate',
    price: 190,
    description:
      'Strong double shot of freshly ground black coffee. Quick, bold, and energizing.',
    tastingNotes: 'Strong · Pure coffee · Rich crema',
    isJainFriendly: true,
    prepTimeMins: 4,
    image: '/src/assets/images/real_black_coffee_1796560023532.jpg',
  },
  {
    id: 'classic-americano',
    name: 'Hot Americano (Black Coffee)',
    category: 'Coffee & Hot Chocolate',
    price: 210,
    description:
      'Smooth double espresso poured into hot water for a light, easy-to-drink black coffee.',
    tastingNotes: 'Light body · Smooth · Zero sugar',
    isJainFriendly: true,
    prepTimeMins: 4,
    image: '/src/assets/images/real_black_coffee_1796560023532.jpg',
  },
  {
    id: 'classic-cafe-latte',
    name: 'Classic Cafe Latte',
    category: 'Coffee & Hot Chocolate',
    price: 250,
    description:
      'Mild espresso with plenty of warm steamed milk and a thin layer of soft milk foam.',
    tastingNotes: 'Mild · Extra creamy · Comforting',
    isJainFriendly: true,
    prepTimeMins: 5,
    image: '/src/assets/images/real_cappuccino_coffee_1796559958631.jpg',
  },
  {
    id: 'roasted-hazelnut-cortado',
    name: 'Roasted Hazelnut Latte',
    category: 'Coffee & Hot Chocolate',
    price: 275,
    description:
      'Hot espresso mixed with creamy steamed milk and sweet roasted hazelnut flavor.',
    tastingNotes: 'Nutty · Lightly sweet · Creamy',
    isJainFriendly: true,
    prepTimeMins: 5,
    image: '/src/assets/images/dish_hazelnut_latte_1796460605984.jpg',
  },
  {
    id: 'chikmagalur-pour-over',
    name: 'Hand-Brewed Pour-Over Coffee',
    category: 'Coffee & Hot Chocolate',
    price: 260,
    description:
      'Fresh black coffee brewed slowly by hand with South Indian beans. Clean taste with zero bitterness.',
    tastingNotes: 'Smooth · Light roast · Clean finish',
    isJainFriendly: true,
    prepTimeMins: 7,
    image: '/src/assets/images/cafe_roastery_pour_over_1796456417414.jpg',
  },
  {
    id: 'classic-cold-coffee',
    name: 'Classic Cafe Cold Coffee',
    category: 'Coffee & Hot Chocolate',
    price: 260,
    description:
      'Chilled coffee shaken with cold milk, ice cubes, and light sugar. Smooth and refreshing.',
    tastingNotes: 'Chilled · Frothy · Everyday favorite',
    isJainFriendly: true,
    prepTimeMins: 5,
    image: '/src/assets/images/real_cold_coffee_1796560006916.jpg',
  },
  {
    id: 'vietnamese-iced-coffee',
    name: 'Vietnamese Iced Coffee',
    category: 'Coffee & Hot Chocolate',
    price: 285,
    description:
      'Strong chilled coffee stirred with sweet condensed milk over lots of ice.',
    tastingNotes: 'Strong · Rich & sweet · Extra chilled',
    isJainFriendly: true,
    prepTimeMins: 5,
    image: '/src/assets/images/real_cold_coffee_1796560006916.jpg',
  },
  {
    id: 'smoked-saffron-espresso-tonic',
    name: 'Iced Orange Espresso Tonic',
    category: 'Coffee & Hot Chocolate',
    price: 310,
    description:
      'Chilled double espresso poured over fizzy tonic water with fresh orange slice and ice.',
    tastingNotes: 'Fizzy · Citrusy · Refreshing',
    isJainFriendly: true,
    prepTimeMins: 6,
    image: '/src/assets/images/dish_smoked_espresso_tonic_1796456417810.jpg',
  },
  {
    id: 'belgian-hot-chocolate',
    name: 'Classic Belgian Hot Chocolate',
    category: 'Coffee & Hot Chocolate',
    price: 295,
    description:
      'Thick, warm milk melted with real dark chocolate. Smooth, cozy, and not overly sweet.',
    tastingNotes: 'Rich cocoa · Velvety · Cozy',
    isJainFriendly: true,
    prepTimeMins: 6,
    image: '/src/assets/images/real_hot_chocolate_1796559958854.jpg',
  },
  {
    id: 'hazelnut-hot-chocolate',
    name: 'Hazelnut Hot Chocolate',
    category: 'Coffee & Hot Chocolate',
    price: 320,
    description:
      'Warm melted dark chocolate milk blended with roasted hazelnut syrup and cocoa dust.',
    tastingNotes: 'Nutty chocolate · Thick · Warm',
    isJainFriendly: true,
    prepTimeMins: 6,
    image: '/src/assets/images/real_hot_chocolate_1796559958854.jpg',
  },

  // ========================
  // TEA & FRESH DRINKS
  // ========================
  {
    id: 'kadak-masala-chai',
    name: 'Kadak Masala Chai',
    category: 'Tea & Fresh Drinks',
    price: 150,
    description:
      'Freshly boiled Indian milk tea made with crushed ginger, cardamom, cloves, and strong Assam tea.',
    tastingNotes: 'Spiced · Strong · Homestyle',
    isJainFriendly: false,
    prepTimeMins: 6,
    image: '/src/assets/images/real_masala_chai_1796559960255.jpg',
  },
  {
    id: 'cardamom-chai',
    name: 'Cardamom Milk Tea (Jain)',
    category: 'Tea & Fresh Drinks',
    price: 150,
    description:
      'Hot, comforting milk tea brewed with green cardamom pods and no ginger. Strictly Jain friendly.',
    tastingNotes: 'Fragrant · Creamy · Classic',
    isJainFriendly: true,
    prepTimeMins: 6,
    image: '/src/assets/images/real_masala_chai_1796559960255.jpg',
  },
  {
    id: 'kashmiri-kahwa-matcha',
    name: 'Iced Matcha Green Tea Latte',
    category: 'Tea & Fresh Drinks',
    price: 340,
    description:
      'Japanese green tea whisked smooth and served cold over chilled milk and ice cubes.',
    tastingNotes: 'Green tea · Smooth · Lightly sweet',
    isJainFriendly: true,
    prepTimeMins: 6,
    image: '/src/assets/images/dish_iced_matcha_latte_1796460607183.jpg',
  },
  {
    id: 'fresh-lemon-mint-cooler',
    name: 'Fresh Lemon Mint Cooler',
    category: 'Tea & Fresh Drinks',
    price: 190,
    description:
      'Chilled sparkling drink made with fresh lime juice, crushed mint leaves, and ice.',
    tastingNotes: 'Tangy · Minty · Very refreshing',
    isJainFriendly: true,
    prepTimeMins: 4,
    image: '/src/assets/images/real_fresh_cooler_1796559960036.jpg',
  },
  {
    id: 'peach-iced-tea',
    name: 'Fresh Peach Iced Tea',
    category: 'Tea & Fresh Drinks',
    price: 210,
    description:
      'Cold brewed black tea lightly sweetened with juicy peach flavor and fresh lemon slices.',
    tastingNotes: 'Fruity · Crisp · Chilled',
    isJainFriendly: true,
    prepTimeMins: 5,
    image: '/src/assets/images/real_fresh_cooler_1796559960036.jpg',
  },
  {
    id: 'watermelon-mint-cooler',
    name: 'Fresh Watermelon Mint Cooler',
    category: 'Tea & Fresh Drinks',
    price: 220,
    description:
      'Cold pressed fresh watermelon juice topped with mint leaves and a squeeze of lime.',
    tastingNotes: 'Natural fruit · Cool · Hydrating',
    isJainFriendly: true,
    prepTimeMins: 5,
    image: '/src/assets/images/real_fresh_cooler_1796559960036.jpg',
  },

  // ========================
  // SHAKES
  // ========================
  {
    id: 'belgian-chocolate-shake',
    name: 'Classic Chocolate Milkshake',
    category: 'Shakes',
    price: 290,
    description:
      'Thick cold shake blended with rich chocolate ice cream, cold milk, and cocoa drizzle.',
    tastingNotes: 'Thick · Chocolaty · Chilled',
    isJainFriendly: true,
    prepTimeMins: 5,
    image: '/src/assets/images/real_chocolate_shake_1796559960386.jpg',
  },
  {
    id: 'oreo-crumble-shake',
    name: 'Oreo Cookie Shake',
    category: 'Shakes',
    price: 310,
    description:
      'Creamy vanilla and chocolate milkshake blended with crunchy crushed Oreo cookies.',
    tastingNotes: 'Crunchy bits · Creamy · Sweet',
    isJainFriendly: true,
    prepTimeMins: 5,
    image: '/src/assets/images/real_chocolate_shake_1796559960386.jpg',
  },
  {
    id: 'strawberry-cream-shake',
    name: 'Fresh Strawberry Milkshake',
    category: 'Shakes',
    price: 295,
    description:
      'Smooth cold milkshake made with real strawberries, vanilla ice cream, and fresh cream.',
    tastingNotes: 'Fruity · Smooth · Fresh berry',
    isJainFriendly: true,
    prepTimeMins: 5,
    image: '/src/assets/images/real_strawberry_shake_1796560024235.jpg',
  },

  // ========================
  // PIZZA & PASTA
  // ========================
  {
    id: 'classic-margherita-pizza',
    name: 'Classic Cheese Margherita Pizza',
    category: 'Pizza & Pasta',
    price: 440,
    description:
      'Freshly baked thin crust pizza topped with tangy tomato sauce, melted mozzarella cheese, and basil.',
    tastingNotes: 'Cheesy · Crispy crust · Classic',
    isMostOrdered: true,
    isJainFriendly: false,
    isSignature: true,
    prepTimeMins: 16,
    image: '/src/assets/images/real_margherita_pizza_1796560008013.jpg',
  },
  {
    id: 'farm-fresh-veggie-pizza',
    name: 'Farm Fresh Veggie Pizza',
    category: 'Pizza & Pasta',
    price: 495,
    description:
      'Oven-baked pizza loaded with bell peppers, sweet corn, black olives, onions, and mozzarella.',
    tastingNotes: 'Loaded veggies · Melted cheese · Crisp',
    isJainFriendly: false,
    prepTimeMins: 18,
    image: '/src/assets/images/real_margherita_pizza_1796560008013.jpg',
  },
  {
    id: 'jain-paneer-cheese-pizza',
    name: 'Jain Paneer & Corn Cheese Pizza',
    category: 'Pizza & Pasta',
    price: 485,
    description:
      'Prepared strictly Jain (no onion, no garlic). Soft paneer cubes, sweet corn, capsicum, and melted cheese.',
    tastingNotes: '100% Jain · Cheesy · Crisp base',
    isJainFriendly: true,
    prepTimeMins: 17,
    image: '/src/assets/images/real_margherita_pizza_1796560008013.jpg',
  },
  {
    id: 'burrata-harissa-flatbread',
    name: 'Burrata & Roasted Tomato Flatbread',
    category: 'Pizza & Pasta',
    price: 560,
    description:
      'Crispy oven-baked flatbread topped with creamy burrata cheese, sweet cherry tomatoes, and basil.',
    tastingNotes: 'Crispy crust · Creamy cheese · Mild spice',
    isJainFriendly: false,
    prepTimeMins: 18,
    image: '/src/assets/images/dish_burrata_harissa_flatbread_1796456418960.jpg',
  },
  {
    id: 'creamy-alfredo-pasta',
    name: 'Creamy White Sauce Alfredo Pasta',
    category: 'Pizza & Pasta',
    price: 420,
    description:
      'Penne pasta cooked in rich creamy cheese sauce with bell peppers, sweet corn, and herbs. Jain option ready.',
    tastingNotes: 'Rich white sauce · Cheesy · Mild',
    isMostOrdered: true,
    isJainFriendly: true,
    isSignature: true,
    prepTimeMins: 15,
    image: '/src/assets/images/real_alfredo_pasta_1796560007589.jpg',
  },
  {
    id: 'spicy-arrabbiata-pasta',
    name: 'Spicy Red Sauce Arrabbiata Pasta',
    category: 'Pizza & Pasta',
    price: 410,
    description:
      'Penne pasta tossed in spicy tomato chili sauce with herbs, olives, and melted cheese on top.',
    tastingNotes: 'Tangy tomato · Spicy · Cheesy',
    isJainFriendly: false,
    prepTimeMins: 15,
    image: '/src/assets/images/real_arrabbiata_pasta_1796560023921.jpg',
  },
  {
    id: 'pink-sauce-pasta',
    name: 'Creamy Pink Sauce Penne Pasta',
    category: 'Pizza & Pasta',
    price: 435,
    description:
      'Penne pasta tossed in a smooth mix of tangy red tomato sauce and creamy white cheese sauce.',
    tastingNotes: 'Creamy & tangy · Balanced · Filling',
    isJainFriendly: false,
    prepTimeMins: 15,
    image: '/src/assets/images/real_arrabbiata_pasta_1796560023921.jpg',
  },

  // ========================
  // SANDWICHES & MAINS
  // ========================
  {
    id: 'classic-cheese-veg-sandwich',
    name: 'Classic Cheese & Veggie Grilled Sandwich',
    category: 'Sandwiches & Mains',
    price: 280,
    description:
      'Butter-toasted bread filled with melted cheddar cheese, bell peppers, and mint chutney. Served with chips.',
    tastingNotes: 'Crispy toast · Melted cheese · With chips',
    isJainFriendly: true,
    prepTimeMins: 10,
    image: '/src/assets/images/real_grilled_sandwich_1796560008436.jpg',
  },
  {
    id: 'paneer-tikka-club-sandwich',
    name: 'Paneer Tikka Club Sandwich',
    category: 'Sandwiches & Mains',
    price: 340,
    description:
      'Triple-layer grilled sandwich packed with spiced paneer cubes, crunchy veggies, and cheese. Served with chips.',
    tastingNotes: 'Hearty · Spiced paneer · Filling',
    isJainFriendly: false,
    prepTimeMins: 12,
    image: '/src/assets/images/real_grilled_sandwich_1796560008436.jpg',
  },
  {
    id: 'truffle-mushroom-brioche',
    name: 'Mushroom & Cheese Toast',
    category: 'Sandwiches & Mains',
    price: 485,
    description:
      'Thick toasted butter bread topped with pan-cooked mushrooms, soft fresh cheese, and mild herbs.',
    tastingNotes: 'Savory · Soft toast · Creamy cheese',
    isJainFriendly: false,
    prepTimeMins: 14,
    image: '/src/assets/images/dish_truffle_mushroom_brioche_1796456417406.jpg',
  },
  {
    id: 'jain-paneer-quinoa-bowl',
    name: 'Grilled Paneer & Quinoa Bowl',
    category: 'Sandwiches & Mains',
    price: 465,
    description:
      'Prepared strictly Jain (no onion, no garlic). Soft grilled paneer cubes over warm quinoa, peppers, and basil.',
    tastingNotes: 'High protein · Fresh herbs · Light meal',
    isJainFriendly: true,
    prepTimeMins: 15,
    image: '/src/assets/images/dish_paneer_quinoa_bowl_1796460607610.jpg',
  },
  {
    id: 'avocado-pomegranate-tartine',
    name: 'Avocado & Pomegranate Toast',
    category: 'Sandwiches & Mains',
    price: 445,
    description:
      'Prepared strictly Jain (no onion, no garlic). Crispy toasted bread with mashed avocado, feta cheese, and pomegranate.',
    tastingNotes: 'Fresh · Creamy · Light crunch',
    isJainFriendly: true,
    prepTimeMins: 11,
    image: '/src/assets/images/dish_avocado_sourdough_toast_1796460607381.jpg',
  },
  {
    id: 'jain-tomato-basil-veloute',
    name: 'Roasted Tomato & Basil Soup',
    category: 'Sandwiches & Mains',
    price: 360,
    description:
      'Prepared strictly Jain (no onion, no garlic). Warm creamy tomato basil soup served with crispy toasted bread.',
    tastingNotes: 'Warm · Smooth tomato · Crispy bread',
    isJainFriendly: true,
    prepTimeMins: 12,
    image: '/src/assets/images/dish_tomato_basil_soup_1796460607121.jpg',
  },

  // ========================
  // DESSERTS
  // ========================
  {
    id: 'warm-fudge-brownie',
    name: 'Warm Brownie with Ice Cream',
    category: 'Desserts',
    price: 310,
    description:
      'Soft chocolate walnut brownie served warm with a scoop of vanilla ice cream and melted chocolate drizzle.',
    tastingNotes: 'Warm & cold · Fudgy · Crowd favorite',
    isMostOrdered: true,
    isJainFriendly: true,
    isSignature: true,
    prepTimeMins: 7,
    image: '/src/assets/images/real_fudge_brownie_1796560007097.jpg',
  },
  {
    id: 'pistachio-kunafa-tiramisu',
    name: 'Pistachio Kunafa Tiramisu',
    category: 'Desserts',
    price: 440,
    description:
      'Coffee-soaked cake layered with sweet whipped cream, crispy pastry strands, and crushed pistachios.',
    tastingNotes: 'Crunchy top · Creamy · Rich coffee',
    isJainFriendly: true,
    prepTimeMins: 8,
    image: '/src/assets/images/dish_pistachio_kunafa_tiramisu_1796456419045.jpg',
  },
  {
    id: 'burnt-basque-saffron-cheesecake',
    name: 'Burnt Basque Cheesecake',
    category: 'Desserts',
    price: 410,
    description:
      'Soft, creamy baked cheesecake with a lightly caramelized top and dark chocolate sauce on the side.',
    tastingNotes: 'Creamy center · Rich chocolate · Mild sweet',
    isJainFriendly: true,
    prepTimeMins: 7,
    image: '/src/assets/images/dish_basque_cheesecake_1796460608951.jpg',
  },
];

export const COMBO_DEALS: ComboDeal[] = [
  {
    id: 'combo-morning-roastery',
    name: 'Work & Coffee Combo',
    subtitle: 'Grilled cheese veggie sandwich paired with a classic cold coffee or cappuccino',
    itemsIncluded: [
      'Classic Cheese & Veggie Grilled Sandwich',
      'Classic Cafe Cold Coffee',
    ],
    regularPrice: 540,
    comboPrice: 455,
    isJainFriendly: true,
    serves: 'Serves 1',
    tag: 'Workday Favorite',
  },
  {
    id: 'combo-ember-lunch-duo',
    name: 'Pizza & Cooler Combo',
    subtitle: 'Fresh margherita pizza paired with a chilled lemon mint cooler',
    itemsIncluded: [
      'Classic Cheese Margherita Pizza',
      'Fresh Lemon Mint Cooler',
    ],
    regularPrice: 630,
    comboPrice: 535,
    isJainFriendly: false,
    serves: 'Serves 1–2',
    tag: 'Bestseller Combo',
  },
  {
    id: 'combo-jain-comfort-trio',
    name: 'Complete Jain Meal Combo',
    subtitle: 'Full no-onion, no-garlic meal from white sauce pasta to hazelnut latte and brownie',
    itemsIncluded: [
      'Creamy White Sauce Alfredo Pasta',
      'Roasted Hazelnut Latte',
      'Warm Brownie with Ice Cream',
    ],
    regularPrice: 1005,
    comboPrice: 845,
    isJainFriendly: true,
    serves: 'Serves 1–2',
    tag: '100% Jain Friendly',
  },
  {
    id: 'combo-twilight-dessert-for-two',
    name: 'Evening Hot Chocolate & Brownie Duo',
    subtitle: 'Share a warm brownie with ice cream and two Belgian hot chocolates',
    itemsIncluded: [
      'Warm Brownie with Ice Cream',
      '2x Classic Belgian Hot Chocolate',
    ],
    regularPrice: 900,
    comboPrice: 760,
    isJainFriendly: true,
    serves: 'Serves 2',
    tag: 'Evening Table',
  },
];

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}
