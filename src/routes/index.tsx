import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  Package,
  Plus,
  Send,
  ShoppingBag,
  Sparkles,
  Truck,
  Users,
  Zap,
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Mix Qanelo · Panel de Pedidos" },
      {
        name: "description",
        content:
          "Panel interactivo de pedidos y domicilios para Tienda Mix Qanelo en Cali. Asigna domiciliarios, notifica por WhatsApp y controla el taxímetro del sistema.",
      },
      { property: "og:title", content: "Mix Qanelo · Panel de Pedidos" },
      {
        property: "og:description",
        content: "Gestiona pedidos, domiciliarios y notificaciones de WhatsApp en tiempo real.",
      },
    ],
  }),
  component: Dashboard,
});

/* ------------------------- Types & seed data ------------------------- */

type Status = "Pendiente" | "Enviado" | "En Portería";

type Courier = {
  id: string;
  name: string;
  role: "Administradora" | "Domiciliario" | "Domiciliaria";
  initials: string;
  color: string;
};

type Order = {
  id: string;
  customer: string;
  address: string;
  items: { name: string; qty: number }[];
  total: number;
  status: Status;
  createdAt: number;
  assignedTo?: string; // courier id
  timeline: { status: Status; ts: number; by?: string }[];
  isNew?: boolean;
};

const USERS: Courier[] = [
  { id: "admin", name: "Administradora", role: "Administradora", initials: "AD", color: "#173882" },
  { id: "carlos", name: "Carlos", role: "Domiciliario", initials: "CA", color: "#ef322e" },
  { id: "andrea", name: "Andrea", role: "Domiciliaria", initials: "AN", color: "#0ea5e9" },
  { id: "julian", name: "Julián", role: "Domiciliario", initials: "JU", color: "#9333ea" },
];

const COURIERS = USERS.filter((u) => u.role !== "Administradora");

const NAMES = [
  "María Restrepo",
  "Andrés Gómez",
  "Luisa Marín",
  "Carlos Ospina",
  "Daniela Vélez",
  "Jhon Mosquera",
  "Sandra Lozano",
  "Felipe Caicedo",
  "Valentina Rivas",
  "Ricardo Bonilla",
];

const ADDRESSES = [
  "Cra 39 #5-21, San Fernando",
  "Calle 9 #50-30, Ciudad Jardín",
  "Cra 66 #13-44, El Refugio",
  "Calle 70 #1-15, Los Andes",
  "Cra 100 #16-280, Pance",
  "Calle 5 #38-25, Tequendama",
  "Cra 24 #2-44, Miraflores",
  "Calle 13 #85-22, El Ingenio",
];

const CATALOG = [
  "Cuaderno Norma",
  "Lapicero BIC",
  "Resma de papel carta",
  "Marcadores Sharpie",
  "Pegante Colbón",
  "Pan",
  "Manimoto",
  "Gaseosa Postobón",
  "Leche Colanta",
  "Arroz Diana",
  "Aceite Premier",
  "Papel higiénico Familia",
  "Jabón Protex",
];

const COST_PER_ORDER = 350;

const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
const rnd = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

const fmtCOP = (n: number) =>
  "$" + n.toLocaleString("es-CO", { maximumFractionDigits: 0 });

const fmtTime = (ts: number) =>
  new Date(ts).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" });

function makeOrder(overrides: Partial<Order> = {}): Order {
  const itemCount = rnd(1, 4);
  const items = Array.from({ length: itemCount }).map(() => ({
    name: pick(CATALOG),
    qty: rnd(1, 3),
  }));
  // Deduplicate by name (sum qty)
  const byName = new Map<string, number>();
  for (const it of items) byName.set(it.name, (byName.get(it.name) ?? 0) + it.qty);
  const finalItems = Array.from(byName, ([name, qty]) => ({ name, qty }));
  const total = Math.round(rnd(10000, 35000) / 100) * 100;
  const now = Date.now();
  return {
    id: "P-" + Math.random().toString(36).slice(2, 7).toUpperCase(),
    customer: pick(NAMES),
    address: pick(ADDRESSES),
    items: finalItems,
    total,
    status: "Pendiente",
    createdAt: now,
    timeline: [{ status: "Pendiente", ts: now }],
    isNew: true,
    ...overrides,
  };
}

function seedOrders(): Order[] {
  const now = Date.now();
  const o1 = makeOrder({
    customer: "Luisa Marín",
    address: "Cra 39 #5-21, San Fernando",
    items: [
      { name: "Pan", qty: 4 },
      { name: "Leche Colanta", qty: 1 },
    ],
    total: 12400,
    status: "Pendiente",
    isNew: false,
    createdAt: now - 1000 * 60 * 14,
    timeline: [{ status: "Pendiente", ts: now - 1000 * 60 * 14 }],
  });
  const o2 = makeOrder({
    customer: "Andrés Gómez",
    address: "Calle 9 #50-30, Ciudad Jardín",
    items: [
      { name: "Cuaderno Norma", qty: 2 },
      { name: "Lapicero BIC", qty: 3 },
      { name: "Marcadores Sharpie", qty: 1 },
    ],
    total: 28600,
    status: "Enviado",
    assignedTo: "carlos",
    isNew: false,
    createdAt: now - 1000 * 60 * 28,
    timeline: [
      { status: "Pendiente", ts: now - 1000 * 60 * 28 },
      { status: "Enviado", ts: now - 1000 * 60 * 22, by: "carlos" },
    ],
  });
  const o3 = makeOrder({
    customer: "Daniela Vélez",
    address: "Cra 66 #13-44, El Refugio",
    items: [
      { name: "Arroz Diana", qty: 1 },
      { name: "Aceite Premier", qty: 1 },
      { name: "Papel higiénico Familia", qty: 1 },
    ],
    total: 24800,
    status: "En Portería",
    assignedTo: "andrea",
    isNew: false,
    createdAt: now - 1000 * 60 * 55,
    timeline: [
      { status: "Pendiente", ts: now - 1000 * 60 * 55 },
      { status: "Enviado", ts: now - 1000 * 60 * 48, by: "andrea" },
      { status: "En Portería", ts: now - 1000 * 60 * 35, by: "andrea" },
    ],
  });
  return [o3, o2, o1].map((o) => ({ ...o, isNew: false }));
}

/* ------------------------- Reducer ------------------------- */

type Action =
  | { type: "ADD"; order: Order }
  | { type: "ASSIGN"; id: string; courierId: string }
  | { type: "DELIVER"; id: string }
  | { type: "CLEAR_NEW"; id: string };

function reducer(state: Order[], action: Action): Order[] {
  switch (action.type) {
    case "ADD":
      return [action.order, ...state];
    case "ASSIGN":
      return state.map((o) =>
        o.id === action.id
          ? {
              ...o,
              status: "Enviado",
              assignedTo: action.courierId,
              timeline: [
                ...o.timeline,
                { status: "Enviado", ts: Date.now(), by: action.courierId },
              ],
            }
          : o,
      );
    case "DELIVER":
      return state.map((o) =>
        o.id === action.id
          ? {
              ...o,
              status: "En Portería",
              timeline: [
                ...o.timeline,
                { status: "En Portería", ts: Date.now(), by: o.assignedTo },
              ],
            }
          : o,
      );
    case "CLEAR_NEW":
      return state.map((o) => (o.id === action.id ? { ...o, isNew: false } : o));
  }
}

/* ------------------------- Sound ------------------------- */

function useDingSound() {
  const ctxRef = useRef<AudioContext | null>(null);
  return () => {
    try {
      if (!ctxRef.current) {
        const AC =
          (window as any).AudioContext || (window as any).webkitAudioContext;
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
      o.start(now);
      o.stop(now + 0.4);
    } catch {
      /* noop */
    }
  };
}

/* ------------------------- UI bits ------------------------- */

const userById = (id?: string) => USERS.find((u) => u.id === id);

function Avatar({ user, size = 32 }: { user?: Courier; size?: number }) {
  if (!user) return null;
  return (
    <div
      className="flex items-center justify-center rounded-full font-semibold text-white shadow-sm ring-2 ring-white"
      style={{
        backgroundColor: user.color,
        width: size,
        height: size,
        fontSize: size * 0.42,
      }}
      aria-label={user.name}
    >
      {user.initials}
    </div>
  );
}

function StatusBadge({ status }: { status: Status }) {
  const map: Record<Status, { bg: string; fg: string; label: string; Icon: any }> = {
    Pendiente: {
      bg: "bg-[color:var(--taupe)]/15",
      fg: "text-[color:var(--taupe)]",
      label: "Pendiente",
      Icon: Package,
    },
    Enviado: {
      bg: "bg-navy/10",
      fg: "text-navy",
      label: "Enviado",
      Icon: Truck,
    },
    "En Portería": {
      bg: "bg-success/15",
      fg: "text-success",
      label: "En Portería",
      Icon: CheckCircle2,
    },
  };
  const m = map[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${m.bg} ${m.fg}`}
    >
      <m.Icon className="h-3.5 w-3.5" />
      {m.label}
    </span>
  );
}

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

function UserSwitcher({
  current,
  onChange,
}: {
  current: Courier;
  onChange: (u: Courier) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex h-11 items-center gap-2.5 rounded-full bg-white/10 px-2 pr-3 text-white transition hover:bg-white/15"
      >
        <Avatar user={current} size={32} />
        <div className="hidden text-left leading-tight sm:block">
          <div className="text-sm font-semibold">{current.name}</div>
          <div className="text-[10px] text-white/60">{current.role}</div>
        </div>
        <ChevronDown className="h-4 w-4 opacity-80" />
      </button>
      {open && (
        <>
          <div
            className="fixed inset-0 z-30"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <div className="absolute right-0 z-40 mt-2 w-64 overflow-hidden rounded-2xl border border-border bg-white shadow-xl animate-slide-in-top">
            <div className="border-b border-border px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Cambiar usuario (demo)
            </div>
            {USERS.map((u) => (
              <button
                key={u.id}
                onClick={() => {
                  onChange(u);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-secondary ${
                  u.id === current.id ? "bg-secondary" : ""
                }`}
              >
                <Avatar user={u} size={32} />
                <div className="flex-1">
                  <div className="text-sm font-semibold text-foreground">
                    {u.name}
                  </div>
                  <div className="text-xs text-muted-foreground">{u.role}</div>
                </div>
                {u.id === current.id && (
                  <Check className="h-4 w-4 text-navy" />
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function Metric({
  label,
  value,
  caption,
  highlight,
  Icon,
}: {
  label: string;
  value: string;
  caption?: string;
  highlight?: boolean;
  Icon: any;
}) {
  return (
    <div
      className={`min-w-[220px] flex-1 rounded-2xl border p-4 shadow-sm transition ${
        highlight
          ? "border-brand-red/30 bg-gradient-to-br from-white to-brand-red/5"
          : "border-border bg-white"
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </div>
        <div
          className={`flex h-8 w-8 items-center justify-center rounded-lg ${
            highlight ? "bg-brand-red/10 text-brand-red" : "bg-navy/10 text-navy"
          }`}
        >
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div
        className={`mt-2 text-2xl font-extrabold tracking-tight md:text-3xl ${
          highlight ? "text-brand-red" : "text-foreground"
        }`}
      >
        {value}
      </div>
      {caption && (
        <div className="mt-1 text-[11px] font-medium text-muted-foreground">
          {caption}
        </div>
      )}
    </div>
  );
}

function SegmentedFilter<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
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
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition ${
              active
                ? "bg-navy text-white shadow"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <span>{o.label}</span>
            {typeof o.count === "number" && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  active ? "bg-white/20 text-white" : "bg-secondary text-foreground"
                }`}
              >
                {o.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function OrderCard({
  order,
  selected,
  onClick,
}: {
  order: Order;
  selected?: boolean;
  onClick: () => void;
}) {
  const courier = userById(order.assignedTo);
  const summary = order.items
    .map((i) => `${i.qty}x ${i.name}`)
    .join(", ");
  return (
    <button
      onClick={onClick}
      className={`relative w-full rounded-2xl border bg-white p-3.5 text-left shadow-sm transition hover:shadow-md ${
        selected
          ? "border-navy ring-2 ring-navy/20"
          : "border-border hover:border-taupe"
      } ${order.isNew ? "animate-slide-in-top" : ""}`}
    >
      {order.isNew && (
        <span className="absolute -top-2 left-3 inline-flex items-center gap-1 rounded-full bg-[color:var(--alert-orange)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-md animate-pulse-ring">
          <Sparkles className="h-3 w-3" /> Nuevo
        </span>
      )}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <div className="truncate text-sm font-bold text-foreground">
              {order.customer}
            </div>
            <span className="text-[10px] font-mono text-muted-foreground">
              {order.id}
            </span>
          </div>
          <div className="mt-0.5 truncate text-xs text-muted-foreground">
            {order.address}
          </div>
          <div className="mt-1.5 line-clamp-2 text-xs text-foreground/80">
            {summary}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <div className="text-sm font-extrabold text-foreground">
            {fmtCOP(order.total)}
          </div>
          <StatusBadge status={order.status} />
        </div>
      </div>
      <div className="mt-2.5 flex items-center justify-between">
        <div className="text-[10px] font-medium text-muted-foreground">
          {fmtTime(order.createdAt)}
        </div>
        {courier ? (
          <div className="flex items-center gap-1.5">
            <Avatar user={courier} size={20} />
            <span className="text-[11px] font-semibold text-foreground">
              {courier.name}
            </span>
          </div>
        ) : (
          <span className="text-[10px] font-semibold text-[color:var(--taupe)]">
            Sin asignar
          </span>
        )}
      </div>
    </button>
  );
}

function CourierPicker({ onPick }: { onPick: (id: string) => void }) {
  return (
    <div className="rounded-2xl border border-border bg-secondary/40 p-3">
      <div className="mb-2 text-xs font-semibold text-foreground">
        Asignar domiciliario
      </div>
      <div className="grid grid-cols-3 gap-2">
        {COURIERS.map((c) => (
          <button
            key={c.id}
            onClick={() => onPick(c.id)}
            className="flex flex-col items-center gap-1.5 rounded-xl border border-border bg-white p-2.5 transition hover:border-navy hover:shadow"
          >
            <Avatar user={c} size={36} />
            <div className="text-xs font-semibold">{c.name}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

function OrderDetail({
  order,
  currentUser,
  onAssign,
  onDeliver,
  onBack,
  isMobile,
}: {
  order: Order;
  currentUser: Courier;
  onAssign: (id: string, courierId: string) => void;
  onDeliver: (id: string) => void;
  onBack?: () => void;
  isMobile?: boolean;
}) {
  const [picking, setPicking] = useState(false);
  const courier = userById(order.assignedTo);
  const isAdmin = currentUser.role === "Administradora";

  const stages: Status[] = ["Pendiente", "Enviado", "En Portería"];
  const stageIdx = stages.indexOf(order.status);

  const stageMeta = (s: Status) =>
    order.timeline.find((t) => t.status === s);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-3 border-b border-border bg-white px-4 py-4 md:px-6">
        {isMobile && (
          <button
            onClick={onBack}
            className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full text-foreground hover:bg-secondary"
            aria-label="Volver"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
        )}
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-extrabold tracking-tight text-foreground">
              {order.customer}
            </h2>
            <span className="text-xs font-mono text-muted-foreground">
              {order.id}
            </span>
          </div>
          <div className="mt-0.5 text-sm text-muted-foreground">
            {order.address}
          </div>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5 md:px-6">
        {/* Items */}
        <section className="rounded-2xl border border-border bg-white p-4 shadow-sm">
          <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Productos
          </div>
          <ul className="divide-y divide-border">
            {order.items.map((it, i) => (
              <li key={i} className="flex items-center justify-between py-2.5">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary text-xs font-bold text-foreground">
                    {it.qty}x
                  </div>
                  <div className="text-sm font-medium text-foreground">
                    {it.name}
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Total
            </div>
            <div className="text-2xl font-extrabold tracking-tight text-foreground">
              {fmtCOP(order.total)}
            </div>
          </div>
        </section>

        {/* Timeline */}
        <section className="rounded-2xl border border-border bg-white p-4 shadow-sm">
          <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Línea de tiempo
          </div>
          <ol className="space-y-3">
            {stages.map((s, i) => {
              const meta = stageMeta(s);
              const done = i <= stageIdx;
              const courierForStep = userById(meta?.by);
              return (
                <li key={s} className="flex items-start gap-3">
                  <div className="flex flex-col items-center">
                    <div
                      className={`flex h-7 w-7 items-center justify-center rounded-full border-2 ${
                        done
                          ? s === "En Portería"
                            ? "border-success bg-success text-white"
                            : "border-navy bg-navy text-white"
                          : "border-border bg-white text-muted-foreground"
                      }`}
                    >
                      {s === "En Portería" && done ? (
                        <Check className="h-4 w-4" />
                      ) : s === "Enviado" && done ? (
                        <Truck className="h-3.5 w-3.5" />
                      ) : (
                        <Package className="h-3.5 w-3.5" />
                      )}
                    </div>
                    {i < stages.length - 1 && (
                      <div
                        className={`mt-0.5 h-8 w-0.5 ${
                          i < stageIdx ? "bg-navy" : "bg-border"
                        }`}
                      />
                    )}
                  </div>
                  <div className="flex-1 pb-1">
                    <div className="flex items-center justify-between">
                      <div
                        className={`text-sm font-semibold ${
                          done ? "text-foreground" : "text-muted-foreground"
                        }`}
                      >
                        {s}
                      </div>
                      {meta && (
                        <div className="text-xs text-muted-foreground">
                          {fmtTime(meta.ts)}
                        </div>
                      )}
                    </div>
                    {courierForStep && (
                      <div className="mt-1 flex items-center gap-1.5">
                        <Avatar user={courierForStep} size={18} />
                        <span className="text-xs text-muted-foreground">
                          {courierForStep.name}
                        </span>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        {/* Courier */}
        {courier && (
          <section className="flex items-center gap-3 rounded-2xl border border-border bg-white p-4 shadow-sm">
            <Avatar user={courier} size={44} />
            <div className="flex-1">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Domiciliario asignado
              </div>
              <div className="text-base font-bold text-foreground">
                {courier.name}
              </div>
            </div>
            <Truck className="h-5 w-5 text-navy" />
          </section>
        )}

        {/* Actions */}
        {order.status !== "En Portería" && (
          <section className="space-y-3">
            {order.status === "Pendiente" && (
              <>
                {isAdmin ? (
                  picking ? (
                    <CourierPicker
                      onPick={(id) => {
                        setPicking(false);
                        onAssign(order.id, id);
                      }}
                    />
                  ) : (
                    <button
                      onClick={() => setPicking(true)}
                      className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-navy px-4 text-base font-bold text-white shadow-md transition hover:bg-navy/90 active:scale-[0.99]"
                    >
                      <Users className="h-5 w-5" />
                      Asignar domiciliario
                    </button>
                  )
                ) : (
                  <button
                    onClick={() => onAssign(order.id, currentUser.id)}
                    className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-navy px-4 text-base font-bold text-white shadow-md transition hover:bg-navy/90 active:scale-[0.99]"
                  >
                    <Send className="h-5 w-5" />
                    Asignarme este pedido
                  </button>
                )}
              </>
            )}
            {order.status === "Enviado" && (
              <button
                onClick={() => onDeliver(order.id)}
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-success px-4 text-base font-bold text-white shadow-md transition hover:bg-success/90 active:scale-[0.99]"
              >
                <CheckCircle2 className="h-5 w-5" />
                Marcar En Portería
              </button>
            )}
          </section>
        )}

        {order.status === "En Portería" && (
          <section className="flex items-center gap-3 rounded-2xl border border-success/30 bg-success/10 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-success text-white">
              <Check className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-success">
                Entregado en portería
              </div>
              <div className="text-xs text-foreground/70">
                Cliente notificado por WhatsApp.
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

/* ------------------------- Main ------------------------- */

function Dashboard() {
  const [orders, dispatch] = useReducer(reducer, undefined, seedOrders);
  const [currentUser, setCurrentUser] = useState<Courier>(USERS[0]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"Todos" | Status>("Todos");
  const [mobileFilter, setMobileFilter] = useState<Status>("Pendiente");
  const [auto, setAuto] = useState(false);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const ding = useDingSound();

  const filtered = useMemo(() => {
    if (filter === "Todos") return orders;
    return orders.filter((o) => o.status === filter);
  }, [orders, filter]);

  const mobileList = useMemo(
    () => orders.filter((o) => o.status === mobileFilter),
    [orders, mobileFilter],
  );

  const counts = useMemo(
    () => ({
      Todos: orders.length,
      Pendiente: orders.filter((o) => o.status === "Pendiente").length,
      Enviado: orders.filter((o) => o.status === "Enviado").length,
      "En Portería": orders.filter((o) => o.status === "En Portería").length,
    }),
    [orders],
  );

  const selected = orders.find((o) => o.id === selectedId) ?? null;

  const totalsToday = orders.length;
  const ventas = orders.reduce((s, o) => s + o.total, 0);
  const sistema = orders.length * COST_PER_ORDER;

  // Simulate WhatsApp notification
  const notifyWhatsApp = (to: string, text: string) => {
    toast.success(`📲 WhatsApp enviado a ${to}`, {
      description: text,
      duration: 4500,
      style: {
        background: "#dcf8c6",
        color: "#0b3d2e",
        border: "1px solid #25d36655",
      },
    });
  };

  const handleNewOrder = () => {
    const o = makeOrder();
    dispatch({ type: "ADD", order: o });
    ding();
    setTimeout(() => dispatch({ type: "CLEAR_NEW", id: o.id }), 4000);
    toast(`🛎️ Nuevo pedido de ${o.customer}`, {
      description: `${fmtCOP(o.total)} · ${o.address}`,
      duration: 3000,
    });
  };

  const handleAssign = (id: string, courierId: string) => {
    const order = orders.find((o) => o.id === id);
    const courier = userById(courierId);
    dispatch({ type: "ASSIGN", id, courierId });
    if (order && courier) {
      notifyWhatsApp(
        order.customer,
        `Tu pedido va en camino con ${courier.name} 🛵`,
      );
    }
  };

  const handleDeliver = (id: string) => {
    const order = orders.find((o) => o.id === id);
    dispatch({ type: "DELIVER", id });
    if (order) {
      notifyWhatsApp(order.customer, `Tu pedido llegó a portería ✅`);
    }
  };

  // Auto-pilot
  useEffect(() => {
    if (!auto) return;
    const t = setInterval(handleNewOrder, 8000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto]);

  // Auto-select on desktop
  useEffect(() => {
    if (!selectedId && filtered.length > 0 && window.innerWidth >= 1024) {
      setSelectedId(filtered[0].id);
    }
  }, [filtered, selectedId]);

  const openOrder = (id: string) => {
    setSelectedId(id);
    if (window.innerWidth < 1024) setMobileDetailOpen(true);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-navy shadow-lg">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-3 px-4 py-3 md:px-6">
          <Logo />
          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white sm:flex">
              <Bell className="h-3.5 w-3.5" />
              <span>En vivo</span>
              <span className="ml-1 inline-block h-2 w-2 animate-pulse rounded-full bg-[color:var(--alert-orange)]" />
            </div>
            <UserSwitcher current={currentUser} onChange={setCurrentUser} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1500px] px-4 py-4 md:px-6 md:py-6">
        {/* Taxímetro */}
        <section className="mb-5">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              El Taxímetro
            </h2>
            <span className="text-[11px] text-muted-foreground">
              Reinicia al recargar
            </span>
          </div>
          <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:px-0 md:pb-0">
            <div className="snap-start">
              <Metric
                label="Pedidos Hoy"
                value={String(totalsToday)}
                Icon={Package}
              />
            </div>
            <div className="snap-start">
              <Metric
                label="Ventas Brutas"
                value={fmtCOP(ventas)}
                Icon={ShoppingBag}
              />
            </div>
            <div className="snap-start">
              <Metric
                label="Costo del Sistema"
                value={fmtCOP(sistema)}
                caption={`+${fmtCOP(COST_PER_ORDER)} por pedido`}
                highlight
                Icon={Zap}
              />
            </div>
          </div>
        </section>

        {/* Desktop layout */}
        <div className="hidden gap-5 lg:grid lg:grid-cols-[minmax(360px,38%)_1fr]">
          {/* Inbox pane */}
          <section className="flex max-h-[calc(100vh-260px)] flex-col gap-3 rounded-3xl border border-border bg-card p-4 shadow-sm">
            <button
              onClick={handleNewOrder}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-brand-red px-4 text-base font-bold text-white shadow-lg transition hover:bg-brand-red/90 active:scale-[0.99]"
            >
              <Plus className="h-5 w-5" />
              Simular Nuevo Pedido (WhatsApp)
            </button>

            <label className="flex items-center justify-between rounded-xl bg-secondary px-3 py-2.5">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-brand-red" />
                <span className="text-xs font-semibold text-foreground">
                  Auto-pedidos (cada 8s)
                </span>
              </div>
              <button
                onClick={() => setAuto((a) => !a)}
                role="switch"
                aria-checked={auto}
                className={`relative h-6 w-11 rounded-full transition ${
                  auto ? "bg-brand-red" : "bg-taupe/50"
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                    auto ? "left-[22px]" : "left-0.5"
                  }`}
                />
              </button>
            </label>

            <SegmentedFilter
              value={filter}
              onChange={setFilter}
              options={[
                { value: "Todos", label: "Todos", count: counts.Todos },
                { value: "Pendiente", label: "Pendientes", count: counts.Pendiente },
                { value: "Enviado", label: "Enviado", count: counts.Enviado },
                { value: "En Portería", label: "En Portería", count: counts["En Portería"] },
              ]}
            />

            <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
              {filtered.length === 0 && (
                <div className="rounded-2xl border border-dashed border-border bg-secondary/40 p-8 text-center">
                  <Package className="mx-auto h-8 w-8 text-muted-foreground" />
                  <div className="mt-2 text-sm font-semibold text-foreground">
                    No hay pedidos
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Simula uno para empezar.
                  </div>
                </div>
              )}
              {filtered.map((o) => (
                <OrderCard
                  key={o.id}
                  order={o}
                  selected={o.id === selectedId}
                  onClick={() => openOrder(o.id)}
                />
              ))}
            </div>

          </section>

          {/* Detail pane */}
          <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
            {selected ? (
              <OrderDetail
                order={selected}
                currentUser={currentUser}
                onAssign={handleAssign}
                onDeliver={handleDeliver}
              />
            ) : (
              <div className="flex h-full min-h-[400px] flex-col items-center justify-center px-6 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary text-navy">
                  <Package className="h-8 w-8" />
                </div>
                <h3 className="mt-4 text-lg font-extrabold text-foreground">
                  Selecciona un pedido
                </h3>
                <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                  Selecciona un pedido para ver el detalle, la línea de tiempo
                  y las acciones disponibles.
                </p>
              </div>
            )}
          </section>
        </div>

        {/* Mobile layout */}
        <div className="lg:hidden">
          <div className="mb-3">
            <SegmentedFilter
              value={mobileFilter}
              onChange={setMobileFilter}
              options={[
                { value: "Pendiente", label: "Pendientes", count: counts.Pendiente },
                { value: "Enviado", label: "Enviado", count: counts.Enviado },
                { value: "En Portería", label: "En Portería", count: counts["En Portería"] },
              ]}
            />
          </div>

          <label className="mb-3 flex items-center justify-between rounded-xl bg-secondary px-3 py-2.5">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-brand-red" />
              <span className="text-xs font-semibold text-foreground">
                Auto-pedidos (cada 8s)
              </span>
            </div>
            <button
              onClick={() => setAuto((a) => !a)}
              role="switch"
              aria-checked={auto}
              className={`relative h-6 w-11 rounded-full transition ${
                auto ? "bg-brand-red" : "bg-taupe/50"
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                  auto ? "left-[22px]" : "left-0.5"
                }`}
              />
            </button>
          </label>

          <div className="space-y-2.5 pb-28">
            {mobileList.length === 0 && (
              <div className="rounded-2xl border border-dashed border-border bg-secondary/40 p-8 text-center">
                <Package className="mx-auto h-8 w-8 text-muted-foreground" />
                <div className="mt-2 text-sm font-semibold text-foreground">
                  Sin pedidos en {mobileFilter}
                </div>
              </div>
            )}
            {mobileList.map((o) => (
              <OrderCard
                key={o.id}
                order={o}
                selected={o.id === selectedId}
                onClick={() => openOrder(o.id)}
              />
            ))}

            </div>

          {/* Sticky CTA */}
          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 px-4 py-3 backdrop-blur">
            <button
              onClick={handleNewOrder}
              className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-brand-red px-4 text-base font-bold text-white shadow-lg transition active:scale-[0.99]"
            >
              <Plus className="h-5 w-5" />
              Simular Nuevo Pedido (WhatsApp)
            </button>
          </div>

          {/* Mobile detail full-screen */}
          {mobileDetailOpen && selected && (
            <div className="fixed inset-0 z-40 flex flex-col bg-background animate-slide-in-top">
              <OrderDetail
                order={selected}
                currentUser={currentUser}
                onAssign={handleAssign}
                onDeliver={handleDeliver}
                onBack={() => setMobileDetailOpen(false)}
                isMobile
              />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
