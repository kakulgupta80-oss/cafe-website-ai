import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';
import {
  MENU_ITEMS,
  COMBO_DEALS,
  type CafeOrder,
  type TableReservation,
  type OrderStatus,
  type ReservationStatus,
} from './src/data/menuData.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

interface PersistedStore {
  orders: CafeOrder[];
  reservations: TableReservation[];
}

function getInitialStore(): PersistedStore {
  const now = Date.now();
  return {
    orders: [
      {
        id: 'ord-seed-1',
        orderNumber: 'AE-1041',
        customerName: 'Ananya Joshi',
        phone: '+91 98261 55109',
        orderType: 'Dine-In Pickup',
        tableOrAddress: 'Table 04 · Sunlit Atrium',
        notes: 'Extra crisp flatbread crust',
        items: [
          {
            id: 'burrata-harissa-flatbread',
            name: 'Burrata & Roasted Tomato Flatbread',
            price: 560,
            quantity: 1,
            kind: 'item',
          },
          {
            id: 'smoked-saffron-espresso-tonic',
            name: 'Iced Orange Espresso Tonic',
            price: 310,
            quantity: 2,
            kind: 'item',
          },
        ],
        subtotal: 1180,
        gst: 59,
        total: 1239,
        status: 'Preparing',
        createdAt: new Date(now - 14 * 60 * 1000).toISOString(),
      },
      {
        id: 'ord-seed-2',
        orderNumber: 'AE-1042',
        customerName: 'Rohan Mehta',
        phone: '+91 99770 28412',
        orderType: 'Takeaway',
        tableOrAddress: 'Roastery Counter Pickup',
        notes: 'Strictly Jain preparation',
        items: [
          {
            id: 'combo-jain-comfort-trio',
            name: 'Complete Jain Meal Combo',
            price: 945,
            quantity: 1,
            kind: 'combo',
          },
        ],
        subtotal: 945,
        gst: 47,
        total: 992,
        status: 'Ready',
        createdAt: new Date(now - 28 * 60 * 1000).toISOString(),
      },
    ],
    reservations: [
      {
        id: 'res-seed-1',
        reservationCode: 'RES-301',
        guestName: 'Meera & Kabir Sethi',
        phone: '+91 98930 11245',
        guests: 4,
        date: new Date().toISOString().slice(0, 10),
        timeSlot: '7:30 PM',
        seatingPreference: 'Sunlit Atrium',
        dietaryNotes: '2 Jain meals requested',
        status: 'Confirmed',
        createdAt: new Date(now - 45 * 60 * 1000).toISOString(),
      },
      {
        id: 'res-seed-2',
        reservationCode: 'RES-302',
        guestName: 'Devansh Patni',
        phone: '+91 94250 77832',
        guests: 2,
        date: new Date().toISOString().slice(0, 10),
        timeSlot: '8:30 PM',
        seatingPreference: 'Courtyard Patio',
        dietaryNotes: 'Anniversary table',
        status: 'Seated',
        createdAt: new Date(now - 90 * 60 * 1000).toISOString(),
      },
    ],
  };
}

function readStore(): PersistedStore {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      const initial = getInitialStore();
      fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf-8');
      return initial;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as PersistedStore;
    return {
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      reservations: Array.isArray(parsed.reservations) ? parsed.reservations : [],
    };
  } catch {
    return getInitialStore();
  }
}

function writeStore(store: PersistedStore): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf-8');
}

const sseClients = new Set<express.Response>();

function broadcastStore(event: string, payload: unknown): void {
  const data = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of sseClients) {
    client.write(data);
  }
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // SSE stream for live Owner View updates
  app.get('/api/admin/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const store = readStore();
    res.write(`event: sync\ndata: ${JSON.stringify(store)}\n\n`);
    sseClients.add(res);

    const heartbeat = setInterval(() => {
      res.write(': keep-alive\n\n');
    }, 25000);

    req.on('close', () => {
      clearInterval(heartbeat);
      sseClients.delete(res);
    });
  });

  // Orders API
  app.get('/api/orders', (_req, res) => {
    const store = readStore();
    res.json({ orders: store.orders });
  });

  app.post('/api/orders', (req, res) => {
    const body = req.body as {
      customerName?: string;
      phone?: string;
      orderType?: CafeOrder['orderType'];
      tableOrAddress?: string;
      notes?: string;
      items?: Array<{ id: string; quantity: number; kind?: 'item' | 'combo' }>;
    };

    const customerName = String(body.customerName ?? '').trim();
    const phone = String(body.phone ?? '').trim();
    const tableOrAddress = String(body.tableOrAddress ?? '').trim();
    const orderType = body.orderType ?? 'Dine-In Pickup';

    if (!customerName || !phone || !Array.isArray(body.items) || body.items.length === 0) {
      res.status(400).json({ error: 'Name, phone number, and at least one menu item are required.' });
      return;
    }

    const validatedItems = body.items
      .map((entry) => {
        const qty = Math.max(1, Math.min(25, Math.floor(Number(entry.quantity) || 1)));
        const menuItem = MENU_ITEMS.find((m) => m.id === entry.id);
        if (menuItem) {
          return {
            id: menuItem.id,
            name: menuItem.name,
            price: menuItem.price,
            quantity: qty,
            kind: 'item' as const,
          };
        }
        const combo = COMBO_DEALS.find((c) => c.id === entry.id);
        if (combo) {
          return {
            id: combo.id,
            name: combo.name,
            price: combo.comboPrice,
            quantity: qty,
            kind: 'combo' as const,
          };
        }
        return null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    if (validatedItems.length === 0) {
      res.status(400).json({ error: 'No valid menu items found in order.' });
      return;
    }

    const subtotal = validatedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const gst = Math.round(subtotal * 0.05);
    const total = subtotal + gst;

    const store = readStore();
    const nextNum = 1043 + store.orders.length;
    const newOrder: CafeOrder = {
      id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      orderNumber: `AE-${nextNum}`,
      customerName,
      phone,
      orderType,
      tableOrAddress: tableOrAddress || 'Roastery Counter Pickup',
      notes: String(body.notes ?? '').trim() || undefined,
      items: validatedItems,
      subtotal,
      gst,
      total,
      status: 'New',
      createdAt: new Date().toISOString(),
    };

    store.orders = [newOrder, ...store.orders];
    writeStore(store);
    broadcastStore('sync', store);
    res.status(201).json({ order: newOrder });
  });

  app.patch('/api/orders/:id', (req, res) => {
    const { id } = req.params;
    const { status } = req.body as { status?: OrderStatus };
    const validStatuses: OrderStatus[] = ['New', 'Preparing', 'Ready', 'Completed'];
    if (!status || !validStatuses.includes(status)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }

    const store = readStore();
    const idx = store.orders.findIndex((o) => o.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    store.orders[idx] = { ...store.orders[idx], status };
    writeStore(store);
    broadcastStore('sync', store);
    res.json({ order: store.orders[idx] });
  });

  // Reservations API
  app.get('/api/reservations', (_req, res) => {
    const store = readStore();
    res.json({ reservations: store.reservations });
  });

  app.post('/api/reservations', (req, res) => {
    const body = req.body as {
      guestName?: string;
      phone?: string;
      guests?: number;
      date?: string;
      timeSlot?: string;
      seatingPreference?: TableReservation['seatingPreference'];
      dietaryNotes?: string;
    };

    const guestName = String(body.guestName ?? '').trim();
    const phone = String(body.phone ?? '').trim();
    const date = String(body.date ?? '').trim();
    const timeSlot = String(body.timeSlot ?? '').trim();
    const guests = Math.max(1, Math.min(16, Math.floor(Number(body.guests) || 2)));

    if (!guestName || !phone || !date || !timeSlot) {
      res.status(400).json({ error: 'Guest name, phone, date, and time slot are required.' });
      return;
    }

    const store = readStore();
    const nextCode = 303 + store.reservations.length;
    const newReservation: TableReservation = {
      id: `res-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      reservationCode: `RES-${nextCode}`,
      guestName,
      phone,
      guests,
      date,
      timeSlot,
      seatingPreference: body.seatingPreference ?? 'Sunlit Atrium',
      dietaryNotes: String(body.dietaryNotes ?? '').trim() || undefined,
      status: 'Confirmed',
      createdAt: new Date().toISOString(),
    };

    store.reservations = [newReservation, ...store.reservations];
    writeStore(store);
    broadcastStore('sync', store);
    res.status(201).json({ reservation: newReservation });
  });

  app.patch('/api/reservations/:id', (req, res) => {
    const { id } = req.params;
    const { status } = req.body as { status?: ReservationStatus };
    const validStatuses: ReservationStatus[] = ['Confirmed', 'Seated', 'Completed', 'Cancelled'];
    if (!status || !validStatuses.includes(status)) {
      res.status(400).json({ error: 'Invalid reservation status.' });
      return;
    }

    const store = readStore();
    const idx = store.reservations.findIndex((r) => r.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Reservation not found.' });
      return;
    }

    store.reservations[idx] = { ...store.reservations[idx], status };
    writeStore(store);
    broadcastStore('sync', store);
    res.json({ reservation: store.reservations[idx] });
  });

  // Gemini AI Barista Concierge API
  app.post('/api/concierge', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'AI Barista Concierge requires a configured Gemini API key in Settings > Secrets.',
        });
        return;
      }

      const body = req.body as {
        prompt?: string;
        dietary?: string;
        budgetInr?: number | string;
      };
      const userPrompt = String(body.prompt ?? '').trim();
      const dietary = String(body.dietary ?? '').trim();
      const budgetNum = Number(body.budgetInr);

      if (!userPrompt && !dietary && !budgetNum) {
        res.status(400).json({ error: 'Tell our barista your mood, dietary preference, or budget in ₹.' });
        return;
      }

      const catalogSummary = [
        ...MENU_ITEMS.map((m) => ({
          id: m.id,
          type: 'item',
          name: m.name,
          category: m.category,
          priceInr: m.price,
          jainFriendly: m.isJainFriendly,
          notes: `${m.description} (${m.tastingNotes})`,
        })),
        ...COMBO_DEALS.map((c) => ({
          id: c.id,
          type: 'combo',
          name: c.name,
          category: 'Curated Combo',
          priceInr: c.comboPrice,
          jainFriendly: c.isJainFriendly,
          notes: `${c.subtitle}. Includes: ${c.itemsIncluded.join(' + ')}`,
        })),
      ];

      const fullQuery = [
        userPrompt ? `Guest request / mood: "${userPrompt}"` : '',
        dietary ? `Dietary preference: ${dietary}` : '',
        Number.isFinite(budgetNum) && budgetNum > 0 ? `Maximum total budget: ₹${budgetNum}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: fullQuery,
        config: {
          systemInstruction: `You are the Head Barista & Culinary Concierge at Aroma & Ember, a specialty coffee roastery and wood-fired kitchen in Vijay Nagar, Indore.
Given the guest's mood, dietary needs, and ₹ budget, select 2 to 3 complementary items (or 1 combo + 1 item) strictly from the catalog below.
Rules:
1. Only return exact "id" values from the provided catalog.
2. If dietary preference mentions "Jain", ONLY recommend items where jainFriendly is true.
3. If a maximum budget in ₹ is provided, keep the combined sum of recommended prices at or below that budget (unless the budget is below the cheapest item, in which case pick the single closest item and explain warmly).
4. Write a warm, refined, human 2-sentence baristaNote explaining the pairing without hype or buzzwords.
Catalog JSON:
${JSON.stringify(catalogSummary)}`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              baristaNote: {
                type: Type.STRING,
                description: 'A warm 2-sentence pairing note from the Head Barista.',
              },
              recommendations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: {
                      type: Type.STRING,
                      description: 'Exact menu item or combo id from the catalog.',
                    },
                    reason: {
                      type: Type.STRING,
                      description: 'Short 1-sentence reason this fits the guest mood or pairing.',
                    },
                  },
                },
              },
            },
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as {
        baristaNote?: string;
        recommendations?: Array<{ id: string; reason: string }>;
      };

      const validRecommendations = (parsed.recommendations ?? [])
        .map((rec) => {
          const item = MENU_ITEMS.find((m) => m.id === rec.id);
          if (item) {
            return {
              id: item.id,
              kind: 'item' as const,
              name: item.name,
              category: item.category,
              price: item.price,
              isJainFriendly: item.isJainFriendly,
              reason: rec.reason,
            };
          }
          const combo = COMBO_DEALS.find((c) => c.id === rec.id);
          if (combo) {
            return {
              id: combo.id,
              kind: 'combo' as const,
              name: combo.name,
              category: 'Curated Combo',
              price: combo.comboPrice,
              isJainFriendly: combo.isJainFriendly,
              reason: rec.reason,
            };
          }
          return null;
        })
        .filter((r): r is NonNullable<typeof r> => r !== null);

      const totalPrice = validRecommendations.reduce((sum, r) => sum + r.price, 0);

      res.json({
        baristaNote:
          parsed.baristaNote ||
          'Here is a balanced pairing crafted from our roastery and wood-fired kitchen.',
        recommendations: validRecommendations,
        totalPrice,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unable to reach the AI Barista Concierge right now.';
      console.error('Concierge API error:', err);
      res.status(500).json({ error: message });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const publicDir = path.resolve(process.cwd(), 'public');
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(publicDir)) {
      app.use(express.static(publicDir));
    }
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Aroma & Ember server listening on http://localhost:${PORT}`);
  });
}

startServer();
