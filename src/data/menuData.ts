export type MenuCategory =
  | 'Coffee & Brews'
  | 'Artisan Mains'
  | 'Desserts';

export type FilterTab =
  | 'All'
  | 'Coffee & Brews'
  | 'Artisan Mains'
  | 'Desserts'
  | 'Jain Friendly';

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
  {
    id: 'truffle-mushroom-brioche',
    name: 'Truffle Mushroom Toast',
    category: 'Artisan Mains',
    price: 485,
    description:
      'Thick toasted butter bread topped with pan-roasted mushrooms, soft fresh cheese, and mild truffle oil.',
    tastingNotes: 'Savory · Soft toast · Creamy cheese',
    isMostOrdered: true,
    isJainFriendly: false,
    isSignature: true,
    prepTimeMins: 16,
    image: '/src/assets/images/dish_truffle_mushroom_brioche_1796456417406.jpg',
  },
  {
    id: 'smoked-saffron-espresso-tonic',
    name: 'Iced Orange Espresso Tonic',
    category: 'Coffee & Brews',
    price: 310,
    description:
      'Chilled double espresso poured over fizzy citrus tonic water with fresh orange peel, saffron, and ice.',
    tastingNotes: 'Refreshing · Citrusy · Bold coffee',
    isMostOrdered: true,
    isJainFriendly: true,
    isSignature: true,
    prepTimeMins: 6,
    image: '/src/assets/images/dish_smoked_espresso_tonic_1796456417810.jpg',
  },
  {
    id: 'burrata-harissa-flatbread',
    name: 'Burrata & Roasted Tomato Flatbread',
    category: 'Artisan Mains',
    price: 560,
    description:
      'Crispy oven-baked flatbread topped with creamy fresh burrata cheese, sweet cherry tomatoes, mild chili sauce, and basil.',
    tastingNotes: 'Crispy crust · Creamy cheese · Mild spice',
    isMostOrdered: true,
    isJainFriendly: false,
    isSignature: true,
    prepTimeMins: 18,
    image: '/src/assets/images/dish_burrata_harissa_flatbread_1796456418960.jpg',
  },
  {
    id: 'pistachio-kunafa-tiramisu',
    name: 'Pistachio Kunafa Tiramisu',
    category: 'Desserts',
    price: 440,
    description:
      'Classic coffee-soaked cake layered with sweet whipped cream, crunchy golden pastry strands, and crushed pistachios.',
    tastingNotes: 'Crunchy top · Creamy · Rich coffee',
    isMostOrdered: true,
    isJainFriendly: true,
    isSignature: true,
    prepTimeMins: 8,
    image: '/src/assets/images/dish_pistachio_kunafa_tiramisu_1796456419045.jpg',
  },
  {
    id: 'chikmagalur-pour-over',
    name: 'Hand-Brewed Pour-Over Black Coffee',
    category: 'Coffee & Brews',
    price: 260,
    description:
      'Smooth, freshly brewed black coffee made slowly by hand using light-roasted South Indian beans. Clean taste with zero bitterness.',
    tastingNotes: 'Smooth · Light roast · Clean finish',
    isJainFriendly: true,
    prepTimeMins: 7,
    image: '/src/assets/images/cafe_roastery_pour_over_1796456417414.jpg',
  },
  {
    id: 'roasted-hazelnut-cortado',
    name: 'Roasted Hazelnut Latte',
    category: 'Coffee & Brews',
    price: 275,
    description:
      'Warm espresso mixed with creamy steamed milk and sweet roasted hazelnut flavor.',
    tastingNotes: 'Nutty · Creamy · Comforting',
    isJainFriendly: true,
    prepTimeMins: 5,
    image: '/src/assets/images/dish_hazelnut_latte_1796460605984.jpg',
  },
  {
    id: 'kashmiri-kahwa-matcha',
    name: 'Iced Matcha Green Tea Latte',
    category: 'Coffee & Brews',
    price: 340,
    description:
      'Cold Japanese green tea whisked smooth and poured over chilled oat milk and ice cubes.',
    tastingNotes: 'Earthy green tea · Creamy · Lightly sweet',
    isJainFriendly: true,
    prepTimeMins: 6,
    image: '/src/assets/images/dish_iced_matcha_latte_1796460607183.jpg',
  },
  {
    id: 'jain-paneer-quinoa-bowl',
    name: 'Grilled Paneer & Quinoa Bowl',
    category: 'Artisan Mains',
    price: 465,
    description:
      'Prepared strictly Jain (no onion, no garlic). Soft grilled paneer cubes over warm quinoa, bell peppers, and fresh basil dressing.',
    tastingNotes: 'High protein · Fresh herbs · Filling',
    isJainFriendly: true,
    prepTimeMins: 15,
    image: '/src/assets/images/dish_paneer_quinoa_bowl_1796460607610.jpg',
  },
  {
    id: 'avocado-pomegranate-tartine',
    name: 'Avocado & Pomegranate Toast',
    category: 'Artisan Mains',
    price: 445,
    description:
      'Prepared strictly Jain (no onion, no garlic). Crispy toasted bread topped with creamy mashed avocado, soft feta cheese, and sweet pomegranate seeds.',
    tastingNotes: 'Fresh · Creamy · Light crunch',
    isJainFriendly: true,
    prepTimeMins: 11,
    image: '/src/assets/images/dish_avocado_sourdough_toast_1796460607381.jpg',
  },
  {
    id: 'jain-tomato-basil-veloute',
    name: 'Roasted Tomato & Basil Soup',
    category: 'Artisan Mains',
    price: 360,
    description:
      'Prepared strictly Jain (no onion, no garlic). Warm creamy soup made from roasted tomatoes and fresh basil, served with two crispy toasted bread slices.',
    tastingNotes: 'Warm · Smooth tomato · Crispy bread',
    isJainFriendly: true,
    prepTimeMins: 12,
    image: '/src/assets/images/dish_tomato_basil_soup_1796460607121.jpg',
  },
  {
    id: 'burnt-basque-saffron-cheesecake',
    name: 'Burnt Basque Cheesecake',
    category: 'Desserts',
    price: 410,
    description:
      'Soft, creamy baked cheesecake with a lightly caramelized top and rich dark chocolate sauce on the side.',
    tastingNotes: 'Creamy center · Rich chocolate · Not too sweet',
    isJainFriendly: true,
    prepTimeMins: 7,
    image: '/src/assets/images/dish_basque_cheesecake_1796460608951.jpg',
  },
];

export const COMBO_DEALS: ComboDeal[] = [
  {
    id: 'combo-morning-roastery',
    name: 'Morning Work & Coffee Combo',
    subtitle: 'Freshly brewed black coffee paired with healthy avocado toast',
    itemsIncluded: [
      'Hand-Brewed Pour-Over Black Coffee',
      'Avocado & Pomegranate Toast',
    ],
    regularPrice: 705,
    comboPrice: 590,
    isJainFriendly: true,
    serves: 'Serves 1',
    tag: 'Morning Favorite',
  },
  {
    id: 'combo-ember-lunch-duo',
    name: 'Flatbread & Iced Coffee Combo',
    subtitle: 'Our bestselling cheese flatbread with a refreshing iced espresso tonic',
    itemsIncluded: [
      'Burrata & Roasted Tomato Flatbread',
      'Iced Orange Espresso Tonic',
    ],
    regularPrice: 870,
    comboPrice: 740,
    isJainFriendly: false,
    serves: 'Serves 1–2',
    tag: 'Bestseller Combo',
  },
  {
    id: 'combo-jain-comfort-trio',
    name: 'Complete Jain Meal Combo',
    subtitle: 'Full no-onion, no-garlic meal from warm main to coffee and dessert',
    itemsIncluded: [
      'Grilled Paneer & Quinoa Bowl',
      'Roasted Hazelnut Latte',
      'Burnt Basque Cheesecake',
    ],
    regularPrice: 1150,
    comboPrice: 945,
    isJainFriendly: true,
    serves: 'Serves 1–2',
    tag: '100% Jain Friendly',
  },
  {
    id: 'combo-twilight-dessert-for-two',
    name: 'Evening Coffee & Dessert for Two',
    subtitle: 'Share our famous pistachio tiramisu with two warm hazelnut lattes',
    itemsIncluded: [
      'Pistachio Kunafa Tiramisu',
      '2x Roasted Hazelnut Latte',
    ],
    regularPrice: 990,
    comboPrice: 830,
    isJainFriendly: true,
    serves: 'Serves 2',
    tag: 'Evening Table',
  },
];

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}
