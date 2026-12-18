import { getSupabaseClient } from "./supabase/client";
import { currentCompanyId } from "./companies";

// Exchange gift draw — "bunutan" (supabase/migrate_phase105_gift_exchange.sql).
// The pairs are made once, at random, when HR opens it; each participant
// draws once and sees only their own giftee. Nobody, not even HR, sees the
// pairs.

export interface GiftView {
  id: string;
  title: string;
  note: string | null;
  createdAt: string;
  me: string;
  drawn: boolean;
  giftee: string | null;
  total: number;
  drawnNames: string[]; // names already drawn (not by whom)
  names: string[]; // every participant
}

export interface GiftAdmin {
  id: string;
  title: string;
  note: string | null;
  createdAt: string;
  revealedAt: string | null;
  participants: { name: string; employeeId: string | null; token: string | null; drawn: boolean }[];
  // Who drew whom — only after HR reveals it (phase 106).
  pairs: { santa: string; giftee: string | null; drawn: boolean }[] | null;
}

type Row = Record<string, unknown>;
type Res = { data: unknown; error: { message: string } | null };
const rpc = (fn: string, args?: Row) => (getSupabaseClient() as unknown as { rpc: (f: string, a?: Row) => PromiseLike<Res> }).rpc(fn, args);

const SETUP = "The exchange gift draw isn't set up yet — ask HR to run the latest database update.";
const friendly = (m: string) => (/gift_exchange/i.test(m) && /exist|find|not found|schema cache/i.test(m) ? SETUP : m);

const toView = (r: Row): GiftView => ({
  id: String(r.id),
  title: String(r.title ?? ""),
  note: (r.note as string | null) ?? null,
  createdAt: String(r.createdAt ?? ""),
  me: String(r.me ?? ""),
  drawn: r.drawn === true,
  giftee: (r.giftee as string | null) ?? null,
  total: Number(r.total ?? 0),
  drawnNames: ((r.drawnNames as string[] | null) ?? []).map(String),
  names: ((r.names as string[] | null) ?? []).map(String),
});

async function call<T>(fn: string, args: Row | undefined, map: (d: unknown) => T): Promise<T> {
  const { data, error } = await rpc(fn, args);
  if (error) throw new Error(friendly(error.message));
  return map(data);
}

// The signed-in employee's bunutan; null when it isn't set up.
export async function fetchMyGiftExchanges(): Promise<GiftView[] | null> {
  try {
    return await call("gift_exchange_mine", undefined, (d) => ((d as Row[] | null) ?? []).map(toView));
  } catch {
    return null;
  }
}

export const drawGift = (exchangeId: string) => call("gift_exchange_draw", { p_exchange: exchangeId }, (d) => toView(d as Row));

// Through a private link (no sign-in).
export const fetchGiftByToken = (token: string) => call("gift_exchange_token_view", { p_token: token }, (d) => (d ? toView(d as Row) : null));
export const drawGiftByToken = (token: string) => call("gift_exchange_token_draw", { p_token: token }, (d) => toView(d as Row));

// HR.
export async function fetchGiftAdmin(): Promise<GiftAdmin[] | null> {
  try {
    return await call("gift_exchange_admin", undefined, (d) =>
      ((d as Row[] | null) ?? []).map((r) => ({
        id: String(r.id),
        title: String(r.title ?? ""),
        note: (r.note as string | null) ?? null,
        createdAt: String(r.createdAt ?? ""),
        revealedAt: (r.revealedAt as string | null) ?? null,
        pairs: r.pairs ? (r.pairs as Row[]).map((x) => ({ santa: String(x.santa ?? ""), giftee: (x.giftee as string | null) ?? null, drawn: x.drawn === true })) : null,
        participants: ((r.participants as Row[] | null) ?? []).map((p) => ({ name: String(p.name ?? ""), employeeId: (p.employeeId as string | null) ?? null, token: (p.token as string | null) ?? null, drawn: p.drawn === true })),
      })),
    );
  } catch {
    return null;
  }
}

export async function createGiftExchange(title: string, note: string, people: ({ employeeId: string } | { name: string })[]): Promise<void> {
  await call("gift_exchange_create", { p_id: crypto.randomUUID(), p_title: title, p_note: note, p_people: people as unknown as Row }, () => null);
}

export const revealGiftExchange = (id: string) => call("gift_exchange_reveal", { p_id: id }, () => null);

export const deleteGiftExchange = (id: string) => call("gift_exchange_delete", { p_id: id }, () => null);

// The private link for someone outside the HRIS.
export const giftLink = (token: string) => `${typeof window === "undefined" ? "" : window.location.origin}/bunutan/${token}?co=${currentCompanyId()}`;
