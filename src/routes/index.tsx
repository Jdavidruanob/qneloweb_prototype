import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { toast } from "sonner";
import googleMapsIconUrl from "../assets/Google Maps Platform.svg?url";
import {
  ArrowLeft,
  Banknote,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  CreditCard,
  Eye,
  EyeOff,
  LayoutDashboard,
  LogOut,
  Package,
  Pencil,
  Plus,
  Send,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
  Users,
  X,
  Zap,
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Mix Qanelo · Panel de Pedidos" },
      { name: "description", content: "Panel interactivo de pedidos y domicilios para Tienda Mix Qanelo en Cali." },
    ],
  }),
  component: App,
});

/* ─── Types ─── */

type Status = "Pendiente" | "Enviado" | "Entregado" | "Cancelado";
type ActiveStatus = "Pendiente" | "Enviado" | "Entregado";
type PaymentMethod = "Transferencia" | "Efectivo";
type Section = "pedidos" | "dashboard";
type DashTab = "resumen" | "usuarios";
type BotStatus = "healthy" | "sleeping" | "failing";

type Courier = {
  id: string;
  name: string;
  role: "Administrador" | "Domiciliario";
  initials: string;
  color: string;
  username?: string;
  password?: string;
};

type Order = {
  id: string;
  customer: string;
  address: string;
  items: { name: string; qty: number }[];
  total: number;
  status: Status;
  paymentMethod: PaymentMethod;
  comprobante?: string;
  createdAt: number;
  assignedTo?: string;
  timeline: { status: Status; ts: number; by?: string }[];
  isNew?: boolean;
};

/* ─── Seed data ─── */

const USERS_INIT: Courier[] = [
  { id: "admin",  name: "Administradora", role: "Administrador", initials: "AD", color: "#173882", username: "admin",  password: "admin123"  },
  { id: "carlos", name: "Carlos",          role: "Domiciliario",  initials: "CA", color: "#ef322e", username: "carlos", password: "carlos123" },
  { id: "andrea", name: "Andrea",          role: "Domiciliario",  initials: "AN", color: "#0ea5e9", username: "andrea", password: "andrea123" },
  { id: "julian", name: "Julián",          role: "Domiciliario",  initials: "JU", color: "#9333ea", username: "julian", password: "julian123" },
  { id: "miguel", name: "Miguel",          role: "Domiciliario",  initials: "MI", color: "#16a34a", username: "miguel", password: "miguel123" },
];

const NAMES = [
  "María Restrepo","Andrés Gómez","Luisa Marín","Carlos Ospina",
  "Daniela Vélez","Jhon Mosquera","Sandra Lozano","Felipe Caicedo",
  "Valentina Rivas","Ricardo Bonilla",
];

const ADDRESSES = [
  "Cra 39 #5-21, San Fernando","Calle 9 #50-30, Ciudad Jardín",
  "Cra 66 #13-44, El Refugio","Calle 70 #1-15, Los Andes",
  "Cra 100 #16-280, Pance","Calle 5 #38-25, Tequendama",
  "Cra 24 #2-44, Miraflores","Calle 13 #85-22, El Ingenio",
];

const CATALOG = [
  "Cuaderno Norma","Lapicero BIC","Resma de papel carta","Marcadores Sharpie",
  "Pegante Colbón","Pan","Manimoto","Gaseosa Postobón","Leche Colanta",
  "Arroz Diana","Aceite Premier","Papel higiénico Familia","Jabón Protex",
];

const COST_PER_ORDER = 350;

const COMPROBANTE_PLACEHOLDER = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg width="320" height="210" xmlns="http://www.w3.org/2000/svg">
  <rect width="320" height="210" fill="#f0fdf4" rx="10"/>
  <rect x="0" y="0" width="320" height="52" fill="#16a34a" rx="10"/>
  <rect x="0" y="42" width="320" height="10" fill="#16a34a"/>
  <text x="160" y="32" font-family="Arial" font-size="13" fill="white" text-anchor="middle" font-weight="bold">Bancolombia · Transferencia</text>
  <text x="24" y="80" font-family="Arial" font-size="10" fill="#6b7280">Valor transferido</text>
  <text x="296" y="80" font-family="Arial" font-size="14" fill="#111827" text-anchor="end" font-weight="bold">$25.000</text>
  <line x1="20" y1="92" x2="300" y2="92" stroke="#d1fae5" stroke-width="1"/>
  <text x="24" y="112" font-family="Arial" font-size="10" fill="#6b7280">Fecha</text>
  <text x="296" y="112" font-family="Arial" font-size="10" fill="#374151" text-anchor="end">16/07/2026 · 10:34 a.m.</text>
  <text x="24" y="134" font-family="Arial" font-size="10" fill="#6b7280">Tipo</text>
  <text x="296" y="134" font-family="Arial" font-size="10" fill="#374151" text-anchor="end">Transferencia entre cuentas</text>
  <line x1="20" y1="146" x2="300" y2="146" stroke="#d1fae5" stroke-width="1"/>
  <text x="24" y="166" font-family="Arial" font-size="10" fill="#6b7280">Estado</text>
  <rect x="230" y="154" width="70" height="20" fill="#dcfce7" rx="10"/>
  <text x="265" y="168" font-family="Arial" font-size="10" fill="#16a34a" text-anchor="middle" font-weight="bold">Aprobada</text>
  <text x="160" y="198" font-family="Arial" font-size="8" fill="#9ca3af" text-anchor="middle">Comprobante de ejemplo · Mix Qanelo</text>
</svg>
`)}`;

const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
const rnd  = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const fmtCOP  = (n: number) => "$" + n.toLocaleString("es-CO", { maximumFractionDigits: 0 });
const fmtTime = (ts: number) => new Date(ts).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" });

function makeOrder(overrides: Partial<Order> = {}): Order {
  const raw = Array.from({ length: rnd(1, 4) }).map(() => ({ name: pick(CATALOG), qty: rnd(1, 3) }));
  const byName = new Map<string, number>();
  for (const it of raw) byName.set(it.name, (byName.get(it.name) ?? 0) + it.qty);
  const items = Array.from(byName, ([name, qty]) => ({ name, qty }));
  const total = Math.round(rnd(10000, 35000) / 100) * 100;
  const paymentMethod: PaymentMethod = Math.random() > 0.5 ? "Transferencia" : "Efectivo";
  const now = Date.now();
  return {
    id: "P-" + Math.random().toString(36).slice(2, 7).toUpperCase(),
    customer: pick(NAMES), address: pick(ADDRESSES), items, total,
    status: "Pendiente", paymentMethod,
    comprobante: paymentMethod === "Transferencia" ? COMPROBANTE_PLACEHOLDER : undefined,
    createdAt: now, timeline: [{ status: "Pendiente", ts: now }], isNew: true,
    ...overrides,
  };
}

function seedOrders(): Order[] {
  const now = Date.now();
  const o1 = makeOrder({
    customer: "Luisa Marín", address: "Cra 39 #5-21, San Fernando",
    items: [{ name: "Pan", qty: 4 }, { name: "Leche Colanta", qty: 1 }],
    total: 12400, status: "Pendiente", paymentMethod: "Efectivo", comprobante: undefined,
    isNew: false, createdAt: now - 1000 * 60 * 14,
    timeline: [{ status: "Pendiente", ts: now - 1000 * 60 * 14 }],
  });
  const o2 = makeOrder({
    customer: "Andrés Gómez", address: "Calle 9 #50-30, Ciudad Jardín",
    items: [{ name: "Cuaderno Norma", qty: 2 }, { name: "Lapicero BIC", qty: 3 }],
    total: 28600, status: "Enviado", paymentMethod: "Transferencia",
    comprobante: COMPROBANTE_PLACEHOLDER, assignedTo: "carlos",
    isNew: false, createdAt: now - 1000 * 60 * 28,
    timeline: [
      { status: "Pendiente", ts: now - 1000 * 60 * 28 },
      { status: "Enviado",   ts: now - 1000 * 60 * 22, by: "carlos" },
    ],
  });
  const o3 = makeOrder({
    customer: "Daniela Vélez", address: "Cra 66 #13-44, El Refugio",
    items: [{ name: "Arroz Diana", qty: 1 }, { name: "Aceite Premier", qty: 1 }],
    total: 24800, status: "Entregado", paymentMethod: "Efectivo", comprobante: undefined,
    assignedTo: "andrea", isNew: false, createdAt: now - 1000 * 60 * 55,
    timeline: [
      { status: "Pendiente", ts: now - 1000 * 60 * 55 },
      { status: "Enviado",   ts: now - 1000 * 60 * 48, by: "andrea" },
      { status: "Entregado", ts: now - 1000 * 60 * 35, by: "andrea" },
    ],
  });
  return [o3, o2, o1].map((o) => ({ ...o, isNew: false }));
}

/* ─── Reducer ─── */

type Action =
  | { type: "ADD";      order: Order }
  | { type: "ASSIGN";   id: string; courierId: string }
  | { type: "DELIVER";  id: string }
  | { type: "CANCEL";   id: string }
  | { type: "CLEAR_NEW"; id: string };

function reducer(state: Order[], action: Action): Order[] {
  switch (action.type) {
    case "ADD":      return [action.order, ...state];
    case "ASSIGN":   return state.map((o) => o.id !== action.id ? o : { ...o, status: "Enviado",   assignedTo: action.courierId, timeline: [...o.timeline, { status: "Enviado",   ts: Date.now(), by: action.courierId }] });
    case "DELIVER":  return state.map((o) => o.id !== action.id ? o : { ...o, status: "Entregado", timeline: [...o.timeline, { status: "Entregado", ts: Date.now(), by: o.assignedTo }] });
    case "CANCEL":   return state.map((o) => o.id !== action.id ? o : { ...o, status: "Cancelado", timeline: [...o.timeline, { status: "Cancelado", ts: Date.now() }] });
    case "CLEAR_NEW": return state.map((o) => o.id !== action.id ? o : { ...o, isNew: false });
  }
}

/* ─── Sound ─── */

function useDingSound() {
  const ctxRef = useRef<AudioContext | null>(null);
  return () => {
    try {
      if (!ctxRef.current) {
        const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
        if (!AC) return;
        ctxRef.current = new AC();
      }
      const ctx = ctxRef.current!;
      const now = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(880, now);
      o.frequency.exponentialRampToValueAtTime(1320, now + 0.12);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.15, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      o.connect(g).connect(ctx.destination);
      o.start(now); o.stop(now + 0.4);
    } catch { /* noop */ }
  };
}

const userById = (id?: string, users: Courier[] = USERS_INIT) => users.find((u) => u.id === id);

/* ─── Avatar ─── */

function Avatar({ user, size = 32, crown = false }: { user?: Courier; size?: number; crown?: boolean }) {
  if (!user) return null;
  // Smaller crown on large avatars, same size on small ones
  const crownSize = size <= 24
    ? Math.max(Math.round(size * 0.44), 8)
    : Math.max(Math.round(size * 0.36), 11);
  const crownTop   = size <= 24 ? -5 : -Math.round(size * 0.19);
  const crownRight = size <= 24 ? -2 : -Math.round(size * 0.06);
  return (
    <div className="relative inline-flex shrink-0">
      <div
        className="flex items-center justify-center rounded-full font-semibold text-white ring-2 ring-white"
        style={{ backgroundColor: user.color, width: size, height: size, fontSize: size * 0.42 }}
        aria-label={user.name}
      >
        {user.initials}
      </div>
      {crown && (
        <span
          className="pointer-events-none absolute select-none"
          style={{ fontSize: crownSize, top: crownTop, right: crownRight, lineHeight: 1, transform: "rotate(22deg)" }}
          role="img"
          aria-label="líder"
        >
          👑
        </span>
      )}
    </div>
  );
}

/* ─── SwipeableCard ─── */

function SwipeableCard({
  children, onSwipe, enabled,
  swipeLabel = "Marcar Entregado",
  swipeBg = "bg-success",
}: {
  children: React.ReactNode;
  onSwipe: () => void;
  enabled: boolean;
  swipeLabel?: string;
  swipeBg?: string;
}) {
  const [tx, setTx]           = useState(0);
  const [dragging, setDragging] = useState(false);
  const startX = useRef(0);
  const startY = useRef(0);
  const dir    = useRef<"h" | "v" | null>(null);
  const THRESHOLD = 88;

  return (
    <div className="relative rounded-2xl [overflow-x:clip]">
      {enabled && (
        <div className={`absolute inset-0 flex items-center rounded-2xl px-5 ${swipeBg}`}>
          <CheckCircle2 className="h-5 w-5 text-white" />
          <span className="ml-2 text-sm font-bold text-white">{swipeLabel}</span>
        </div>
      )}
      <div
        style={{ transform: `translateX(${tx}px)`, transition: dragging ? "none" : "transform 0.22s ease", willChange: "transform" }}
        onTouchStart={(e) => {
          startX.current = e.touches[0].clientX;
          startY.current = e.touches[0].clientY;
          dir.current = null;
          setDragging(true);
        }}
        onTouchMove={(e) => {
          if (!enabled) return;
          const dx = e.touches[0].clientX - startX.current;
          const dy = e.touches[0].clientY - startY.current;
          if (dir.current === null) {
            if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
            dir.current = Math.abs(dx) >= Math.abs(dy) ? "h" : "v";
          }
          if (dir.current === "v") return;
          if (dx > 0) setTx(Math.min(dx, THRESHOLD + 24));
        }}
        onTouchEnd={() => { setDragging(false); if (tx >= THRESHOLD && enabled) onSwipe(); setTx(0); }}
        onTouchCancel={() => { setDragging(false); setTx(0); }}
      >
        {children}
      </div>
    </div>
  );
}

/* ─── PaymentBadge ─── */

function PaymentBadge({ method }: { method: PaymentMethod }) {
  return method === "Transferencia" ? (
    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
      <CreditCard className="h-2.5 w-2.5" /> Transferencia
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
      <Banknote className="h-2.5 w-2.5" /> Efectivo
    </span>
  );
}

/* ─── StatusBadge ─── */

function StatusBadge({ status }: { status: Status }) {
  const map: Record<Status, { bg: string; fg: string; Icon: any }> = {
    Pendiente: { bg: "bg-[color:var(--taupe)]/15", fg: "text-[color:var(--taupe)]", Icon: Package },
    Enviado:   { bg: "bg-navy/10",                  fg: "text-navy",                  Icon: Truck },
    Entregado: { bg: "bg-success/15",               fg: "text-success",               Icon: CheckCircle2 },
    Cancelado: { bg: "bg-destructive/10",           fg: "text-destructive",           Icon: X },
  };
  const m = map[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${m.bg} ${m.fg}`}>
      <m.Icon className="h-3.5 w-3.5" /> {status}
    </span>
  );
}

/* ─── Logo ─── */

function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-red text-white shadow-md">
        <ShoppingBag className="h-5 w-5" strokeWidth={2.5} />
      </div>
      <div className="leading-tight">
        <div className="text-lg font-extrabold tracking-tight text-white">
          Mix <span className="text-peach">Qanelo</span>
        </div>
      </div>
    </div>
  );
}

/* ─── UserSwitcher ─── */

function UserSwitcher({ current, users, onChange, topCourierId, onLogout }: {
  current: Courier; users: Courier[]; onChange: (u: Courier) => void; topCourierId: string | null; onLogout: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex h-11 items-center gap-2.5 rounded-full bg-white/10 px-2 pr-3 text-white transition hover:bg-white/15"
      >
        <Avatar user={current} size={32} crown={current.id === topCourierId} />
        <div className="hidden text-left leading-tight sm:block">
          <div className="text-sm font-semibold">{current.name}</div>
          <div className="text-[10px] text-white/60">{current.role}</div>
        </div>
        <ChevronDown className="h-4 w-4 opacity-80" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} aria-hidden />
          <div className="absolute right-0 z-40 mt-2 w-64 overflow-hidden rounded-2xl border border-border bg-white shadow-xl animate-slide-in-top">
            <div className="border-b border-border px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Cambiar usuario (demo)
            </div>
            {users.map((u) => (
              <button
                key={u.id}
                onClick={() => { onChange(u); setOpen(false); }}
                className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-secondary ${u.id === current.id ? "bg-secondary" : ""}`}
              >
                <Avatar user={u} size={32} crown={u.id === topCourierId} />
                <div className="flex-1">
                  <div className="text-sm font-semibold text-foreground">{u.name}</div>
                  <div className="text-xs text-muted-foreground">{u.role}</div>
                </div>
                {u.id === current.id && <Check className="h-4 w-4 text-navy" />}
              </button>
            ))}
            <div className="border-t border-border">
              <button
                onClick={() => { onLogout(); setOpen(false); }}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-semibold text-destructive transition hover:bg-destructive/5"
              >
                <LogOut className="h-4 w-4" /> Cerrar sesión
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/* ─── Metric ─── */

function Metric({ label, value, caption, highlight, Icon }: {
  label: string; value: string; caption?: string; highlight?: boolean; Icon: any;
}) {
  return (
    <div className={`min-w-[200px] flex-1 rounded-2xl border p-4 shadow-sm ${highlight ? "border-brand-red/30 bg-gradient-to-br from-white to-brand-red/5" : "border-border bg-white"}`}>
      <div className="flex items-center justify-between">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</div>
        <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${highlight ? "bg-brand-red/10 text-brand-red" : "bg-navy/10 text-navy"}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className={`mt-2 text-2xl font-extrabold tracking-tight md:text-3xl ${highlight ? "text-brand-red" : "text-foreground"}`}>{value}</div>
      {caption && <div className="mt-1 text-[11px] font-medium text-muted-foreground">{caption}</div>}
    </div>
  );
}

/* ─── SegmentedFilter ─── */

function SegmentedFilter<T extends string>({ value, onChange, options }: {
  value: T; onChange: (v: T) => void;
  options: { value: T; label: string; count?: number }[];
}) {
  return (
    <div className="flex gap-1 rounded-full border border-border bg-white p-1">
      {options.map((o) => {
        const active = value === o.value;
        return (
          <button
            key={o.value}
            onClick={() => onChange(o.value)}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition ${active ? "bg-navy text-white shadow" : "text-muted-foreground hover:text-foreground"}`}
          >
            {o.label}
            {typeof o.count === "number" && (
              <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${active ? "bg-white/20 text-white" : "bg-secondary text-foreground"}`}>
                {o.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ─── OrderCard ─── */

function OrderCard({ order, selected, onClick, users, topCourierId }: {
  order: Order; selected?: boolean; onClick: () => void; users: Courier[]; topCourierId: string | null;
}) {
  const courier = userById(order.assignedTo, users);
  const summary = order.items.map((i) => `${i.qty}x ${i.name}`).join(", ");
  return (
    <button
      onClick={onClick}
      className={`relative w-full rounded-2xl border bg-white p-3.5 text-left shadow-sm transition hover:shadow-md ${selected ? "border-navy ring-2 ring-navy/20" : "border-border hover:border-taupe"} ${order.isNew ? "animate-slide-in-top" : ""}`}
    >
      {order.isNew && (
        <span className="absolute -top-2 left-3 inline-flex items-center gap-1 rounded-full bg-[color:var(--alert-orange)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-md animate-pulse-ring">
          <Sparkles className="h-3 w-3" /> Nuevo
        </span>
      )}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-bold text-foreground">{order.address}</div>
          <div className="mt-0.5 truncate text-xs text-muted-foreground">{order.customer}</div>
          <div className="mt-1.5 line-clamp-2 text-xs text-foreground/80">{summary}</div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <div className="text-sm font-extrabold text-foreground">{fmtCOP(order.total)}</div>
          <PaymentBadge method={order.paymentMethod} />
        </div>
      </div>
      <div className="mt-2.5 flex items-center justify-between">
        <div className="text-[10px] font-medium text-muted-foreground">{fmtTime(order.createdAt)}</div>
        {courier ? (
          <div className="flex items-center gap-1.5">
            <Avatar user={courier} size={20} crown={courier.id === topCourierId} />
            <span className="text-[11px] font-semibold text-foreground">{courier.name}</span>
          </div>
        ) : (
          <span className="text-[10px] font-semibold text-[color:var(--taupe)]">Sin asignar</span>
        )}
      </div>
    </button>
  );
}

/* ─── CourierPicker ─── */

function CourierPicker({ onPick, users, topCourierId }: {
  onPick: (id: string) => void; users: Courier[]; topCourierId: string | null;
}) {
  const couriers = users.filter((u) => u.role !== "Administrador");
  return (
    <div className="rounded-2xl border border-border bg-secondary/40 p-3">
      <div className="mb-2.5 text-xs font-semibold text-foreground">Asignar domiciliario</div>
      <div className="grid grid-cols-4 gap-2">
        {couriers.map((c) => (
          <button
            key={c.id}
            onClick={() => onPick(c.id)}
            className="flex flex-col items-center gap-1.5 rounded-xl border border-border bg-white p-2 transition hover:border-navy hover:shadow"
          >
            <Avatar user={c} size={36} crown={c.id === topCourierId} />
            <div className="text-center text-xs font-semibold leading-tight">{c.name}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ─── MapsButton — Google Maps inspired ─── */

const GMAP_BORDER_HOVER: React.CSSProperties = {
  border: "1.5px solid transparent",
  backgroundImage:
    "linear-gradient(#ffffff, #ffffff), linear-gradient(135deg, rgba(66,133,244,0.5) 0%, rgba(234,67,53,0.5) 33%, rgba(251,188,4,0.5) 66%, rgba(52,168,83,0.5) 100%)",
  backgroundOrigin: "border-box",
  backgroundClip: "padding-box, border-box",
};
const GMAP_BORDER_DEFAULT: React.CSSProperties = {
  border: "1.5px solid var(--border)",
};

function MapsButton({ address }: { address: string }) {
  const [hov, setHov] = useState(false);
  return (
    <a
      href={`https://www.google.com/maps/search/${encodeURIComponent(address)}`}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-2.5 rounded-xl bg-white px-3 py-2.5 shadow-sm transition-shadow hover:shadow-md"
      style={hov ? GMAP_BORDER_HOVER : GMAP_BORDER_DEFAULT}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
    >
      {/* Logo oficial Google Maps Platform */}
      <img src={googleMapsIconUrl} width={16} height={16} alt="" aria-hidden="true" className="shrink-0" />
      <span className="text-sm font-semibold text-foreground">Ver en Google Maps</span>
      {/* 4 puntos en los colores de Google */}
      <div className="ml-auto flex items-center gap-0.5 pl-1">
        <div className="h-2 w-2 rounded-full bg-[#4285F4]" />
        <div className="h-2 w-2 rounded-full bg-[#EA4335]" />
        <div className="h-2 w-2 rounded-full bg-[#FBBC04]" />
        <div className="h-2 w-2 rounded-full bg-[#34A853]" />
      </div>
    </a>
  );
}

/* ─── ComprobanteModal ─── */

function ComprobanteModal({ order, onClose }: { order: Order; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-2xl animate-slide-in-top"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-foreground">{order.address}</div>
            <div className="text-xs text-muted-foreground">{order.customer} · {order.id}</div>
          </div>
          <button
            onClick={onClose}
            className="ml-3 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-4">
          <img src={order.comprobante} alt="Comprobante de pago" className="w-full rounded-xl border border-emerald-200" />
          <div className="mt-3 flex items-center justify-between">
            <div className="text-base font-extrabold text-foreground">{fmtCOP(order.total)}</div>
            <div className="text-xs text-muted-foreground">{fmtTime(order.createdAt)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── OrderDetail ─── */

function OrderDetail({ order, currentUser, onAssign, onDeliver, onCancel, onBack, isMobile, users, topCourierId }: {
  order: Order;
  currentUser: Courier;
  onAssign: (id: string, courierId: string) => void;
  onDeliver: (id: string) => void;
  onCancel: (id: string) => void;
  onBack?: () => void;
  isMobile?: boolean;
  users: Courier[];
  topCourierId: string | null;
}) {
  const courier     = userById(order.assignedTo, users);
  const isAdmin     = currentUser.role === "Administrador";
  const isDelivered = order.status === "Entregado";
  const isCancelled = order.status === "Cancelado";
  const isActive    = !isDelivered && !isCancelled;

  const stages: Status[] = ["Pendiente", "Enviado", "Entregado"];
  const stageIdx         = stages.indexOf(order.status);
  const stageMeta = (s: Status) => order.timeline.find((t) => t.status === s);

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-border bg-white px-4 py-4 md:px-6">
        {isMobile && (
          <button onClick={onBack} className="-ml-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-secondary">
            <ArrowLeft className="h-5 w-5" />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-extrabold tracking-tight text-foreground md:text-xl">{order.address}</h2>
            <span className="font-mono text-xs text-muted-foreground">{order.id}</span>
          </div>
          <div className="mt-0.5 text-sm text-muted-foreground">{order.customer}</div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <StatusBadge status={order.status} />
          <PaymentBadge method={order.paymentMethod} />
        </div>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 md:px-6">

        {/* Maps — only when active */}
        {!isDelivered && <MapsButton address={order.address} />}

        {/* ── Active actions ── */}
        {isActive && (
          <section className="space-y-2.5">
            {order.status === "Pendiente" && (
              isAdmin
                ? <CourierPicker users={users} onPick={(id) => onAssign(order.id, id)} topCourierId={topCourierId} />
                : (
                  <button
                    onClick={() => onAssign(order.id, currentUser.id)}
                    className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-navy px-4 text-base font-bold text-white shadow-md transition hover:bg-navy/90 active:scale-[0.99]"
                  >
                    <Send className="h-5 w-5" /> Asignarme este pedido
                  </button>
                )
            )}
            {order.status === "Enviado" && (
              <button
                onClick={() => onDeliver(order.id)}
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-success px-4 text-base font-bold text-white shadow-md transition hover:bg-success/90 active:scale-[0.99]"
              >
                <CheckCircle2 className="h-5 w-5" /> Marcar como Entregado
              </button>
            )}
          </section>
        )}

        {/* Delivered banner */}
        {isDelivered && (
          <div className="flex items-center gap-3 rounded-2xl border border-success/30 bg-success/10 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-success text-white"><Check className="h-5 w-5" /></div>
            <div>
              <div className="text-sm font-extrabold text-success">Pedido entregado</div>
              <div className="text-xs text-foreground/70">Cliente notificado por WhatsApp.</div>
            </div>
          </div>
        )}

        {/* Cancelled banner */}
        {isCancelled && (
          <div className="flex items-center gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-destructive text-white"><X className="h-5 w-5" /></div>
            <div>
              <div className="text-sm font-extrabold text-destructive">Pedido cancelado</div>
              <div className="text-xs text-foreground/70">Este pedido fue cancelado.</div>
            </div>
          </div>
        )}

        {/* Products */}
        <section className="rounded-2xl border border-border bg-white p-4 shadow-sm">
          <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Productos</div>
          <ul className="divide-y divide-border">
            {order.items.map((it, i) => (
              <li key={i} className="flex items-center gap-3 py-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-xs font-bold text-foreground">{it.qty}x</div>
                <div className="text-sm font-medium text-foreground">{it.name}</div>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total</div>
            <div className="text-2xl font-extrabold tracking-tight text-foreground">{fmtCOP(order.total)}</div>
          </div>
        </section>

        {/* Assigned courier */}
        {courier && (
          <section className="flex items-center gap-3 rounded-2xl border border-border bg-white p-4 shadow-sm">
            <Avatar user={courier} size={44} crown={courier.id === topCourierId} />
            <div className="flex-1">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Domiciliario asignado</div>
              <div className="text-base font-bold text-foreground">{courier.name}</div>
            </div>
            <Truck className="h-5 w-5 text-navy" />
          </section>
        )}

        {/* Timeline — only delivered, before comprobante */}
        {isDelivered && (
          <section className="rounded-2xl border border-border bg-white p-4 shadow-sm">
            <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Línea de tiempo</div>
            <ol className="space-y-3">
              {stages.map((s, i) => {
                const meta = stageMeta(s);
                const done = i <= stageIdx;
                const who  = userById(meta?.by, users);
                return (
                  <li key={s} className="flex items-start gap-3">
                    <div className="flex flex-col items-center">
                      <div className={`flex h-7 w-7 items-center justify-center rounded-full border-2 ${done ? s === "Entregado" ? "border-success bg-success text-white" : "border-navy bg-navy text-white" : "border-border bg-white text-muted-foreground"}`}>
                        {s === "Entregado" && done ? <Check className="h-4 w-4" /> : s === "Enviado" && done ? <Truck className="h-3.5 w-3.5" /> : <Package className="h-3.5 w-3.5" />}
                      </div>
                      {i < stages.length - 1 && <div className={`mt-0.5 h-8 w-0.5 ${i < stageIdx ? "bg-navy" : "bg-border"}`} />}
                    </div>
                    <div className="flex-1 pb-1">
                      <div className="flex items-center justify-between">
                        <div className={`text-sm font-semibold ${done ? "text-foreground" : "text-muted-foreground"}`}>{s}</div>
                        {meta && <div className="text-xs text-muted-foreground">{fmtTime(meta.ts)}</div>}
                      </div>
                      {who && (
                        <div className="mt-1 flex items-center gap-1.5">
                          <Avatar user={who} size={18} crown={who.id === topCourierId} />
                          <span className="text-xs text-muted-foreground">{who.name}</span>
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        {/* Comprobante — last, only delivered + transfer */}
        {isDelivered && order.paymentMethod === "Transferencia" && order.comprobante && (
          <section className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-sm">
            <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-emerald-700">Comprobante de transferencia</div>
            <img src={order.comprobante} alt="Comprobante" className="w-full rounded-xl border border-emerald-200" />
          </section>
        )}

        {/* Cancel — last, only active */}
        {isActive && (
          <button
            onClick={() => onCancel(order.id)}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-destructive/30 bg-destructive/5 px-4 text-sm font-semibold text-destructive transition hover:bg-destructive/10"
          >
            <X className="h-4 w-4" /> Cancelar pedido
          </button>
        )}
      </div>
    </div>
  );
}

/* ─── Bottom Nav ─── */

function BottomNav({ section, onChange }: { section: Section; onChange: (s: Section) => void }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-white/95 backdrop-blur lg:hidden">
      <div className="flex">
        {(["pedidos", "dashboard"] as Section[]).map((s) => {
          const active = section === s;
          const Icon   = s === "pedidos" ? ClipboardList : LayoutDashboard;
          const label  = s === "pedidos" ? "Pedidos" : "Dashboard";
          return (
            <button
              key={s}
              onClick={() => onChange(s)}
              className={`flex flex-1 flex-col items-center gap-1 py-3 text-[11px] font-semibold transition ${active ? "text-navy" : "text-muted-foreground"}`}
            >
              <Icon className={`h-5 w-5 ${active ? "text-navy" : "text-muted-foreground"}`} />
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ─── Dashboard Section ─── */

const COMPROBANTES_PAGE = 10;

function DashboardSection({ orders, users, topCourierId, botStatus, onBotStatusChange, isAdmin }: {
  orders: Order[]; users: Courier[]; topCourierId: string | null;
  botStatus: BotStatus; onBotStatusChange: (s: BotStatus) => void; isAdmin: boolean;
}) {
  const [openComprobante, setOpenComprobante] = useState<Order | null>(null);
  const [showAllComp, setShowAllComp] = useState(false);

  const activeOrders    = orders.filter((o) => o.status !== "Cancelado");
  const cancelledOrders = orders.filter((o) => o.status === "Cancelado");
  const deliveredOrders = orders.filter((o) => o.status === "Entregado");
  const transferOrders  = activeOrders.filter((o) => o.paymentMethod === "Transferencia");
  const cashOrders      = activeOrders.filter((o) => o.paymentMethod === "Efectivo");
  const ventas          = activeOrders.reduce((s, o) => s + o.total, 0);
  const sistema         = activeOrders.length * COST_PER_ORDER;
  const deliveryRate    = activeOrders.length > 0 ? Math.round((deliveredOrders.length / activeOrders.length) * 100) : 0;

  const couriers  = users.filter((u) => u.role !== "Administrador");
  const byCourier = couriers
    .map((c) => ({ courier: c, count: activeOrders.filter((o) => o.assignedTo === c.id).length }))
    .sort((a, b) => b.count - a.count);
  const maxCount  = Math.max(...byCourier.map((x) => x.count), 1);

  const comprobantes = transferOrders.filter((o) => o.comprobante);

  return (
    <div className="space-y-8">
      {/* Estado del Bot */}
      {isAdmin && (
        <section>
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted-foreground">Estado del Bot</h2>
          <div className="rounded-2xl border border-border bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
              <Bot className="h-4 w-4" />
              <span>El bot actualiza este estado vía <code className="rounded bg-secondary px-1 text-xs">?bot=healthy|sleeping|failing</code> en la URL, o manualmente aquí.</span>
            </div>
            <div className="flex gap-2">
              {([
                { s: "healthy",  label: "Activo",      base: "border-success/40 text-success   hover:bg-success/10",   active: "bg-success   text-white border-success"   },
                { s: "sleeping", label: "Inactivo",     base: "border-border    text-muted-foreground hover:bg-secondary", active: "bg-gray-500  text-white border-gray-500"  },
                { s: "failing",  label: "Con fallas",   base: "border-destructive/40 text-destructive hover:bg-destructive/10", active: "bg-destructive text-white border-destructive" },
              ] as { s: BotStatus; label: string; base: string; active: string }[]).map(({ s, label, base, active }) => (
                <button
                  key={s}
                  onClick={() => onBotStatusChange(s)}
                  className={`flex-1 rounded-xl border py-2.5 text-xs font-bold transition ${botStatus === s ? active : base}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Taxímetro */}
      <section>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted-foreground">El Taxímetro</h2>
        <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:px-0 md:pb-0">
          <div className="snap-start"><Metric label="Pedidos Hoy"       value={String(activeOrders.length)} Icon={Package} /></div>
          <div className="snap-start"><Metric label="Ventas Brutas"     value={fmtCOP(ventas)}              Icon={ShoppingBag} /></div>
          <div className="snap-start"><Metric label="Costo del Sistema" value={fmtCOP(sistema)} caption={`+${fmtCOP(COST_PER_ORDER)} por pedido`} highlight Icon={Zap} /></div>
        </div>
      </section>

      {/* Stats */}
      <section>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted-foreground">Estadísticas del día</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <div className="rounded-2xl border border-border bg-white p-4 shadow-sm">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Entregados</div>
            <div className="mt-1 text-2xl font-extrabold text-success">{deliveredOrders.length}</div>
            <div className="mt-0.5 text-[11px] text-muted-foreground">{deliveryRate}% tasa éxito</div>
          </div>
          <div className="rounded-2xl border border-border bg-white p-4 shadow-sm">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Cancelados</div>
            <div className="mt-1 text-2xl font-extrabold text-destructive">{cancelledOrders.length}</div>
            <div className="mt-0.5 text-[11px] text-muted-foreground">de {orders.length} totales</div>
          </div>
          <div className="rounded-2xl border border-border bg-white p-4 shadow-sm">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Transferencias</div>
            <div className="mt-1 text-2xl font-extrabold text-emerald-600">{transferOrders.length}</div>
            <div className="mt-0.5 text-[11px] text-muted-foreground">{fmtCOP(transferOrders.reduce((s, o) => s + o.total, 0))}</div>
          </div>
          <div className="rounded-2xl border border-border bg-white p-4 shadow-sm">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Efectivo</div>
            <div className="mt-1 text-2xl font-extrabold text-amber-600">{cashOrders.length}</div>
            <div className="mt-0.5 text-[11px] text-muted-foreground">{fmtCOP(cashOrders.reduce((s, o) => s + o.total, 0))}</div>
          </div>
        </div>
      </section>

      {/* By courier */}
      <section>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted-foreground">Pedidos por domiciliario</h2>
        <div className="rounded-2xl border border-border bg-white p-4 shadow-sm space-y-3">
          {byCourier.map(({ courier, count }) => (
            <div key={courier.id} className="flex items-center gap-3">
              <Avatar user={courier} size={32} crown={courier.id === topCourierId} />
              <div className="flex-1">
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-sm font-semibold text-foreground">{courier.name}</span>
                  <span className="text-xs font-bold text-foreground">{count}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                  <div className="h-2 rounded-full bg-navy transition-all duration-500" style={{ width: `${(count / maxCount) * 100}%` }} />
                </div>
              </div>
            </div>
          ))}
          {byCourier.every((x) => x.count === 0) && (
            <p className="py-4 text-center text-sm text-muted-foreground">Sin pedidos asignados aún</p>
          )}
        </div>
      </section>

      {/* Comprobantes — lista con paginación, abre modal */}
      <section>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted-foreground">
          Comprobantes del día
          {comprobantes.length > 0 && (
            <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">{comprobantes.length}</span>
          )}
        </h2>
        {comprobantes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-secondary/40 p-8 text-center">
            <CreditCard className="mx-auto h-8 w-8 text-muted-foreground" />
            <div className="mt-2 text-sm font-semibold text-foreground">Sin comprobantes</div>
            <div className="text-xs text-muted-foreground">Los comprobantes de transferencia aparecerán aquí.</div>
          </div>
        ) : (() => {
          const visible = showAllComp ? comprobantes : comprobantes.slice(0, COMPROBANTES_PAGE);
          const hidden  = comprobantes.length - visible.length;
          return (
            <div className="space-y-2">
              {visible.map((o) => (
                <button
                  key={o.id}
                  onClick={() => setOpenComprobante(o)}
                  className="flex w-full items-center gap-3 rounded-2xl border border-emerald-200 bg-white p-3.5 text-left shadow-sm transition hover:border-emerald-400 hover:shadow-md"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100">
                    <CreditCard className="h-5 w-5 text-emerald-600" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-foreground">{o.address}</div>
                    <div className="text-xs text-muted-foreground">{o.customer} · {o.id}</div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-sm font-bold text-foreground">{fmtCOP(o.total)}</div>
                    <div className="text-[10px] text-muted-foreground">{fmtTime(o.createdAt)}</div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </button>
              ))}
              {!showAllComp && hidden > 0 && (
                <button
                  onClick={() => setShowAllComp(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-emerald-300 py-3 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50"
                >
                  <ChevronDown className="h-4 w-4" />
                  Ver {hidden} comprobante{hidden !== 1 ? "s" : ""} más
                </button>
              )}
              {showAllComp && comprobantes.length > COMPROBANTES_PAGE && (
                <button
                  onClick={() => setShowAllComp(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-border py-3 text-sm font-semibold text-muted-foreground transition hover:bg-secondary"
                >
                  <ChevronDown className="h-4 w-4 rotate-180" /> Mostrar solo los últimos {COMPROBANTES_PAGE}
                </button>
              )}
            </div>
          );
        })()}
      </section>

      {/* Cancelled */}
      {cancelledOrders.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted-foreground">Pedidos cancelados</h2>
          <div className="space-y-2">
            {cancelledOrders.map((o) => (
              <div key={o.id} className="flex items-center gap-3 rounded-2xl border border-destructive/20 bg-white p-3 shadow-sm">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive"><X className="h-4 w-4" /></div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-foreground">{o.address}</div>
                  <div className="text-xs text-muted-foreground">{o.customer} · {o.id} · {fmtTime(o.createdAt)}</div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-sm font-bold text-foreground">{fmtCOP(o.total)}</div>
                  <PaymentBadge method={o.paymentMethod} />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {openComprobante && <ComprobanteModal order={openComprobante} onClose={() => setOpenComprobante(null)} />}
    </div>
  );
}

/* ─── Users Section ─── */

const AVATAR_COLORS = ["#ef322e","#0ea5e9","#9333ea","#16a34a","#f59e0b","#ec4899","#14b8a6"];
const ROLES: Courier["role"][] = ["Domiciliario", "Administrador"];

function UsersSection({ users, currentUser, onUpdate, topCourierId }: {
  users: Courier[]; currentUser: Courier; onUpdate: (u: Courier[]) => void; topCourierId: string | null;
}) {
  const isAdmin = currentUser.role === "Administrador";
  const [showForm, setShowForm]   = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showPass, setShowPass]   = useState<Record<string, boolean>>({});
  const [form, setForm] = useState({ name: "", role: "Domiciliario" as Courier["role"], username: "", password: "", color: AVATAR_COLORS[0] });

  const reset = () => { setForm({ name: "", role: "Domiciliario", username: "", password: "", color: AVATAR_COLORS[0] }); setEditingId(null); setShowForm(false); };

  const save = () => {
    if (!form.name.trim() || !form.username.trim() || !form.password.trim()) return;
    if (editingId) {
      onUpdate(users.map((u) => u.id === editingId ? { ...u, ...form, initials: form.name.slice(0, 2).toUpperCase() } : u));
    } else {
      onUpdate([...users, {
        id: form.username.toLowerCase().replace(/\s+/g, "_") + "_" + Date.now(),
        name: form.name.trim(), role: form.role,
        initials: form.name.slice(0, 2).toUpperCase(),
        color: form.color, username: form.username.trim(), password: form.password,
      }]);
    }
    reset();
  };

  const edit = (u: Courier) => { setForm({ name: u.name, role: u.role, username: u.username ?? "", password: u.password ?? "", color: u.color }); setEditingId(u.id); setShowForm(true); };

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <Users className="h-10 w-10 text-muted-foreground" />
        <div className="mt-3 text-sm font-semibold text-foreground">Acceso restringido</div>
        <div className="mt-1 text-xs text-muted-foreground">Solo el administrador puede gestionar usuarios.</div>
      </div>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Gestión de usuarios</h2>
        {!showForm && (
          <button onClick={() => setShowForm(true)} className="flex items-center gap-1.5 rounded-xl bg-navy px-3 py-2 text-xs font-bold text-white shadow transition hover:bg-navy/90">
            <Plus className="h-3.5 w-3.5" /> Nuevo usuario
          </button>
        )}
      </div>

      {showForm && (
        <div className="rounded-2xl border border-border bg-white p-4 shadow-sm space-y-3">
          <div className="text-sm font-bold text-foreground">{editingId ? "Editar usuario" : "Nuevo usuario"}</div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "Nombre",     key: "name",     type: "text",     placeholder: "Carlos Pérez" },
              { label: "Usuario",    key: "username", type: "text",     placeholder: "carlos123" },
              { label: "Contraseña", key: "password", type: "password", placeholder: "••••••••" },
            ].map(({ label, key, type, placeholder }) => (
              <div key={key}>
                <label className="mb-1 block text-xs font-semibold text-muted-foreground">{label}</label>
                <input
                  type={type}
                  value={(form as any)[key]}
                  onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                  className="w-full rounded-xl border border-border px-3 py-2 text-sm focus:border-navy focus:outline-none"
                  placeholder={placeholder}
                />
              </div>
            ))}
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">Rol</label>
              <select
                value={form.role}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as Courier["role"] }))}
                className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm focus:border-navy focus:outline-none"
              >
                {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-2 block text-xs font-semibold text-muted-foreground">Color</label>
            <div className="flex gap-2">
              {AVATAR_COLORS.map((c) => (
                <button key={c} onClick={() => setForm((f) => ({ ...f, color: c }))}
                  className={`h-7 w-7 rounded-full transition ${form.color === c ? "ring-2 ring-navy ring-offset-2" : ""}`}
                  style={{ backgroundColor: c }} />
              ))}
            </div>
          </div>
          <div className="flex gap-2 pt-1">
            <button onClick={save} className="flex-1 rounded-xl bg-navy py-2.5 text-sm font-bold text-white transition hover:bg-navy/90">
              {editingId ? "Guardar cambios" : "Crear usuario"}
            </button>
            <button onClick={reset} className="flex-1 rounded-xl border border-border py-2.5 text-sm font-semibold transition hover:bg-secondary">
              Cancelar
            </button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {users.map((u) => (
          <div key={u.id} className="flex items-center gap-3 rounded-2xl border border-border bg-white p-3 shadow-sm">
            <Avatar user={u} size={40} crown={u.id === topCourierId} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <div className="text-sm font-bold text-foreground">{u.name}</div>
                <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">{u.role}</span>
              </div>
              {u.username && (
                <div className="mt-0.5 flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">@{u.username}</span>
                  {u.password && (
                    <div className="flex items-center gap-1">
                      <span className="font-mono text-xs text-muted-foreground">{showPass[u.id] ? u.password : "••••••••"}</span>
                      <button onClick={() => setShowPass((p) => ({ ...p, [u.id]: !p[u.id] }))} className="text-muted-foreground hover:text-foreground">
                        {showPass[u.id] ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="flex items-center gap-1">
              <button onClick={() => edit(u)} className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-secondary hover:text-foreground">
                <Pencil className="h-3.5 w-3.5" />
              </button>
              {u.id !== "admin" && (
                <button onClick={() => onUpdate(users.filter((x) => x.id !== u.id))} className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ─── BotStatusBadge ─── */

const BOT_CFG: Record<BotStatus, { label: string; dot: string }> = {
  healthy:  { label: "Bot activo",     dot: "bg-success" },
  sleeping: { label: "Bot inactivo",   dot: "bg-gray-400" },
  failing:  { label: "Bot con fallas", dot: "bg-destructive animate-pulse-ring" },
};

function BotStatusBadge({ status }: { status: BotStatus }) {
  const { label, dot } = BOT_CFG[status];
  return (
    <div className="hidden items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white sm:flex">
      <Bot className="h-3.5 w-3.5" />
      <span>{label}</span>
      <span className={`ml-1 h-2 w-2 rounded-full ${dot}`} />
    </div>
  );
}

/* ─── LoginScreen ─── */

function LoginScreen({ onLogin, users }: { onLogin: (u: Courier) => void; users: Courier[] }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError]       = useState("");
  const [showPass, setShowPass] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const user = users.find((u) => u.username === username.trim() && u.password === password);
    if (user) onLogin(user);
    else setError("Usuario o contraseña incorrectos");
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-2">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-navy shadow-lg">
            <ShoppingBag className="h-7 w-7 text-white" strokeWidth={2.5} />
          </div>
          <div className="text-center">
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
              Mix <span className="text-navy">Qanelo</span>
            </h1>
            <p className="text-sm text-muted-foreground">Panel de pedidos</p>
          </div>
        </div>

        <div className="rounded-3xl border border-border bg-white p-6 shadow-xl">
          <h2 className="mb-5 text-base font-bold text-foreground">Iniciar sesión</h2>
          <form onSubmit={submit} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">Usuario</label>
              <input
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => { setUsername(e.target.value); setError(""); }}
                className="w-full rounded-xl border border-border px-3 py-2.5 text-sm focus:border-navy focus:outline-none"
                placeholder="nombre de usuario"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">Contraseña</label>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(""); }}
                  className="w-full rounded-xl border border-border px-3 py-2.5 pr-10 text-sm focus:border-navy focus:outline-none"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            {error && <p className="text-xs font-semibold text-destructive">{error}</p>}
            <button
              type="submit"
              className="mt-2 w-full rounded-xl bg-navy py-3 text-sm font-bold text-white shadow-md transition hover:bg-navy/90 active:scale-[0.99]"
            >
              Entrar
            </button>
          </form>
        </div>

        <p className="mt-4 text-center text-[11px] text-muted-foreground">
          Demo · admin / admin123 · carlos / carlos123
        </p>
      </div>
    </div>
  );
}

/* ─── Main App ─── */

function App() {
  const [loggedIn, setLoggedIn] = useState(() => {
    const id = sessionStorage.getItem("qnelo_user");
    return !!id && USERS_INIT.some((u) => u.id === id);
  });
  const [botStatus, setBotStatus] = useState<BotStatus>(() => {
    return (localStorage.getItem("qnelo_bot") as BotStatus | null) ?? "sleeping";
  });

  const [orders, dispatch]    = useReducer(reducer, undefined, seedOrders);
  const [users, setUsers]     = useState<Courier[]>(USERS_INIT);
  const [currentUser, setCurrentUser] = useState<Courier>(() => {
    const id = sessionStorage.getItem("qnelo_user");
    return USERS_INIT.find((u) => u.id === id) ?? USERS_INIT[0];
  });
  const [section, setSection]   = useState<Section>("pedidos");
  const [dashTab, setDashTab]   = useState<DashTab>("resumen");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter]     = useState<ActiveStatus>("Pendiente");
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [auto, setAuto]         = useState(false);
  const ding = useDingSound();

  const isAdmin = currentUser.role === "Administrador";

  const activeOrders = useMemo(() => orders.filter((o) => o.status !== "Cancelado"), [orders]);

  const filtered = useMemo(() => {
    const byStatus = activeOrders.filter((o) => o.status === filter);
    if (!isAdmin && filter === "Enviado") return byStatus.filter((o) => o.assignedTo === currentUser.id);
    return byStatus;
  }, [activeOrders, filter, isAdmin, currentUser.id]);

  const counts = useMemo(() => ({
    Pendiente: activeOrders.filter((o) => o.status === "Pendiente").length,
    Enviado:   activeOrders.filter((o) => o.status === "Enviado").length,
    Entregado: activeOrders.filter((o) => o.status === "Entregado").length,
  }), [activeOrders]);

  const topCourierId = useMemo<string | null>(() => {
    const couriers = users.filter((u) => u.role !== "Administrador");
    const cts = couriers.map((c) => ({ id: c.id, n: activeOrders.filter((o) => o.assignedTo === c.id).length }));
    const max = Math.max(...cts.map((x) => x.n));
    if (max === 0) return null;
    return cts.find((x) => x.n === max)?.id ?? null;
  }, [activeOrders, users]);

  const selected = orders.find((o) => o.id === selectedId) ?? null;

  const notify = (to: string, text: string) =>
    toast(`📲 ${to}`, {
      description: text,
      duration: 2400,
      style: {
        background: "#e9fbe6",
        color: "#0a3d20",
        border: "1.5px solid rgba(37,211,102,0.30)",
        borderRadius: "14px",
        boxShadow: "0 4px 20px rgba(37,211,102,0.13)",
        fontSize: "13px",
        maxWidth: "300px",
      },
    });

  const handleNewOrder = () => {
    const o = makeOrder();
    dispatch({ type: "ADD", order: o });
    ding();
    setTimeout(() => dispatch({ type: "CLEAR_NEW", id: o.id }), 4000);
  };

  const handleAssign = (id: string, courierId: string) => {
    const order   = orders.find((o) => o.id === id);
    const courier = users.find((u) => u.id === courierId);
    dispatch({ type: "ASSIGN", id, courierId });
    if (order && courier) notify(order.customer, `En camino con ${courier.name} 🛵`);
  };

  const handleDeliver = (id: string) => {
    const order = orders.find((o) => o.id === id);
    dispatch({ type: "DELIVER", id });
    if (order) notify(order.customer, `Pedido entregado ✅`);
  };

  const handleCancel = (id: string) => {
    dispatch({ type: "CANCEL", id });
    if (selectedId === id) { setSelectedId(null); setMobileDetailOpen(false); }
  };

  useEffect(() => {
    if (!auto) return;
    const t = setInterval(handleNewOrder, 8000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto]);

  useEffect(() => {
    if (!selectedId && filtered.length > 0 && window.innerWidth >= 1024) setSelectedId(filtered[0].id);
  }, [filtered, selectedId]);

  useEffect(() => {
    const updated = users.find((u) => u.id === currentUser.id);
    if (updated) setCurrentUser(updated);
  }, [users]);

  // Bot: lee ?bot=healthy|sleeping|failing de la URL al cargar
  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get("bot") as BotStatus | null;
    if (p && (["healthy", "sleeping", "failing"] as BotStatus[]).includes(p)) {
      localStorage.setItem("qnelo_bot", p);
      setBotStatus(p);
      const u = new URL(window.location.href);
      u.searchParams.delete("bot");
      window.history.replaceState({}, "", u);
    }
  }, []);

  // Bot: polling cada 30s + al volver a la pestaña
  useEffect(() => {
    const poll = () => {
      const s = localStorage.getItem("qnelo_bot") as BotStatus | null;
      if (s) setBotStatus(s);
    };
    const t = setInterval(poll, 30_000);
    window.addEventListener("focus", poll);
    return () => { clearInterval(t); window.removeEventListener("focus", poll); };
  }, []);

  const handleLogin = (user: Courier) => {
    sessionStorage.setItem("qnelo_user", user.id);
    setCurrentUser(user);
    setLoggedIn(true);
  };

  const handleLogout = () => {
    sessionStorage.removeItem("qnelo_user");
    setLoggedIn(false);
  };

  const handleBotStatus = (s: BotStatus) => {
    localStorage.setItem("qnelo_bot", s);
    setBotStatus(s);
  };

  if (!loggedIn) return <LoginScreen onLogin={handleLogin} users={users} />;

  const openOrder = (id: string) => {
    setSelectedId(id);
    if (window.innerWidth < 1024) setMobileDetailOpen(true);
  };

  const filterOptions = [
    { value: "Pendiente" as ActiveStatus, label: "Pendientes", count: counts.Pendiente },
    { value: "Enviado"   as ActiveStatus, label: "Enviados",   count: counts.Enviado   },
    { value: "Entregado" as ActiveStatus, label: "Entregados", count: counts.Entregado },
  ];

  const detailProps = { currentUser, onAssign: handleAssign, onDeliver: handleDeliver, onCancel: handleCancel, users, topCourierId };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-navy shadow-lg">
        <div className="mx-auto flex max-w-[1500px] items-center gap-3 px-4 py-3 md:px-6">
          <Logo />
          <div className="ml-5 hidden items-center gap-1 rounded-full bg-white/10 p-1 lg:flex">
            <button onClick={() => setSection("pedidos")} className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition ${section === "pedidos" ? "bg-white text-navy shadow" : "text-white/70 hover:text-white"}`}>
              <ClipboardList className="h-4 w-4" /> Pedidos
            </button>
            <button onClick={() => setSection("dashboard")} className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition ${section === "dashboard" ? "bg-white text-navy shadow" : "text-white/70 hover:text-white"}`}>
              <LayoutDashboard className="h-4 w-4" /> Dashboard
            </button>
          </div>
          <div className="flex-1" />
          <div className="flex items-center gap-2">
            <BotStatusBadge status={botStatus} />
            <UserSwitcher current={currentUser} users={users} onChange={setCurrentUser} topCourierId={topCourierId} onLogout={handleLogout} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1500px] px-4 py-4 pb-44 md:px-6 md:pt-6 lg:py-6">

        {/* ══ Pedidos ══ */}
        {section === "pedidos" && (
          <>
            {/* Desktop */}
            <div className="hidden gap-5 lg:grid lg:grid-cols-[minmax(360px,38%)_1fr]">
              <section className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-sm" style={{ maxHeight: "calc(100vh - 116px)" }}>
                <button onClick={handleNewOrder} className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-brand-red px-4 text-base font-bold text-white shadow-lg transition hover:bg-brand-red/90 active:scale-[0.99]">
                  <Plus className="h-5 w-5" /> Simular Nuevo Pedido
                </button>
                <label className="flex cursor-pointer items-center justify-between rounded-xl bg-secondary px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-brand-red" />
                    <span className="text-xs font-semibold">Auto-pedidos (8s)</span>
                  </div>
                  <button onClick={() => setAuto((a) => !a)} role="switch" aria-checked={auto}
                    className={`relative h-6 w-11 rounded-full transition ${auto ? "bg-brand-red" : "bg-taupe/50"}`}>
                    <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${auto ? "left-[22px]" : "left-0.5"}`} />
                  </button>
                </label>
                <SegmentedFilter value={filter} onChange={setFilter} options={filterOptions} />
                <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
                  {filtered.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-border bg-secondary/40 p-8 text-center">
                      <Package className="mx-auto h-8 w-8 text-muted-foreground" />
                      <div className="mt-2 text-sm font-semibold text-foreground">No hay pedidos</div>
                      <div className="text-xs text-muted-foreground">Simula uno para empezar.</div>
                    </div>
                  ) : filtered.map((o) => (
                    <OrderCard key={o.id} order={o} selected={o.id === selectedId} onClick={() => openOrder(o.id)} users={users} topCourierId={topCourierId} />
                  ))}
                </div>
              </section>

              <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm" style={{ maxHeight: "calc(100vh - 116px)" }}>
                {selected ? (
                  <OrderDetail order={selected} {...detailProps} />
                ) : (
                  <div className="flex h-full min-h-[400px] flex-col items-center justify-center px-6 text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary text-navy"><Package className="h-8 w-8" /></div>
                    <h3 className="mt-4 text-lg font-extrabold text-foreground">Selecciona un pedido</h3>
                    <p className="mt-1 max-w-sm text-sm text-muted-foreground">Elige un pedido para ver el detalle y las acciones disponibles.</p>
                  </div>
                )}
              </section>
            </div>

            {/* Mobile */}
            <div className="lg:hidden">
              <div className="mb-3"><SegmentedFilter value={filter} onChange={setFilter} options={filterOptions} /></div>
              <label className="mb-3 flex cursor-pointer items-center justify-between rounded-xl bg-secondary px-3 py-2.5">
                <div className="flex items-center gap-2">
                  <Zap className="h-4 w-4 text-brand-red" />
                  <span className="text-xs font-semibold">Auto-pedidos (8s)</span>
                </div>
                <button onClick={() => setAuto((a) => !a)} role="switch" aria-checked={auto}
                  className={`relative h-6 w-11 rounded-full transition ${auto ? "bg-brand-red" : "bg-taupe/50"}`}>
                  <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${auto ? "left-[22px]" : "left-0.5"}`} />
                </button>
              </label>

              <div className="space-y-2.5">
                {filtered.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-border bg-secondary/40 p-8 text-center">
                    <Package className="mx-auto h-8 w-8 text-muted-foreground" />
                    <div className="mt-2 text-sm font-semibold text-foreground">Sin pedidos en {filter}</div>
                  </div>
                ) : filtered.map((o) => {
                  const swipeEnabled =
                    o.status === "Enviado" ||
                    (o.status === "Pendiente" && !isAdmin);
                  return (
                    <SwipeableCard
                      key={o.id}
                      enabled={swipeEnabled}
                      onSwipe={() => {
                        if (o.status === "Enviado") handleDeliver(o.id);
                        else handleAssign(o.id, currentUser.id);
                      }}
                      swipeLabel={o.status === "Enviado" ? "Marcar Entregado" : "Asignarme"}
                      swipeBg={o.status === "Enviado" ? "bg-success" : "bg-navy"}
                    >
                      <OrderCard order={o} selected={o.id === selectedId} onClick={() => openOrder(o.id)} users={users} topCourierId={topCourierId} />
                    </SwipeableCard>
                  );
                })}
              </div>

              {/* Sticky CTA above bottom nav */}
              <div className="fixed inset-x-0 bottom-14 z-20 border-t border-border bg-background/95 px-4 py-3 backdrop-blur">
                <button onClick={handleNewOrder} className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-brand-red px-4 text-base font-bold text-white shadow-lg transition active:scale-[0.99]">
                  <Plus className="h-5 w-5" /> Simular Nuevo Pedido
                </button>
              </div>

              {/* Full-screen detail */}
              {mobileDetailOpen && selected && (
                <div className="fixed inset-0 z-40 flex flex-col bg-background animate-slide-in-top">
                  <OrderDetail order={selected} {...detailProps} onBack={() => setMobileDetailOpen(false)} isMobile />
                </div>
              )}
            </div>
          </>
        )}

        {/* ══ Dashboard ══ */}
        {section === "dashboard" && (
          <div className="space-y-8">
            <div className="flex w-fit gap-1 rounded-full border border-border bg-white p-1">
              {(["resumen", "usuarios"] as DashTab[]).map((t) => (
                <button key={t} onClick={() => setDashTab(t)}
                  className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition ${dashTab === t ? "bg-navy text-white shadow" : "text-muted-foreground hover:text-foreground"}`}>
                  {t === "resumen" ? <><LayoutDashboard className="h-4 w-4" /> Resumen</> : <><Users className="h-4 w-4" /> Usuarios</>}
                </button>
              ))}
            </div>
            {dashTab === "resumen"  && <DashboardSection orders={orders} users={users} topCourierId={topCourierId} botStatus={botStatus} onBotStatusChange={handleBotStatus} isAdmin={isAdmin} />}
            {dashTab === "usuarios" && <UsersSection users={users} currentUser={currentUser} onUpdate={setUsers} topCourierId={topCourierId} />}
          </div>
        )}
      </main>

      <BottomNav section={section} onChange={setSection} />
    </div>
  );
}
