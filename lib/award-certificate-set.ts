import { getSupabaseClient } from "./supabase/client";
import { placeMySignature } from "./supabase/leave-forms";
import { currentCompanyId } from "./companies";

// A set of award certificates signed once (supabase/migrate_phase101_award_certificates.sql):
// HR freezes the list of awards and winners; the HR Manager and the Vice
// Chairperson each review it and sign once; every certificate then prints
// with both signatures.

export interface AwardWinner {
  employeeId: string;
  name: string;
  detail?: string; // e.g. "an overall score of 97.95"
  // Special awards (phase 102): HR's description and the certificate's own wording.
  description?: string;
  wording?: string;
}

// One award and its winner(s) — what the award cards show.
export interface AwardEntry {
  key: string;
  award: string;
  winners: AwardWinner[];
}

// One certificate in a set.
export interface AwardSetItem extends AwardWinner {
  award: string;
}

export interface AwardSet {
  id: string;
  title: string;
  period: string;
  awards: AwardSetItem[];
  createdAt: string;
  hrId: string | null;
  hrName: string | null;
  hrSignedAt: string | null;
  vcId: string | null;
  vcName: string | null;
  vcSignedAt: string | null;
}

type Row = Record<string, unknown>;
type Res = { data: unknown; error: { message: string } | null };
type Query = PromiseLike<Res> & { select: (c?: string) => Query; order: (c: string, o?: { ascending: boolean }) => Query };
const client = () => getSupabaseClient() as unknown as { from: (t: string) => Query; rpc: (fn: string, a?: Row) => PromiseLike<Res> };
const bucket = () => getSupabaseClient().storage.from("leave-forms");

const SETUP = "Award certificates aren't set up yet — ask HR to run the latest database update.";
const friendly = (m: string) => (/award_(certificate_sets|set_)/i.test(m) && /exist|find|not found|schema cache/i.test(m) ? SETUP : m);

const toSet = (r: Row): AwardSet => ({
  id: String(r.id),
  title: String(r.title ?? ""),
  period: String(r.period ?? ""),
  awards: ((r.awards as Row[] | null) ?? []).map((a) => ({ award: String(a.award ?? ""), employeeId: String(a.employeeId ?? ""), name: String(a.name ?? ""), detail: a.detail ? String(a.detail) : undefined, description: a.description ? String(a.description) : undefined, wording: a.wording ? String(a.wording) : undefined })),
  createdAt: String(r.created_at ?? ""),
  hrId: (r.hr_id as string | null) ?? null,
  hrName: (r.hr_name as string | null) ?? null,
  hrSignedAt: (r.hr_signed_at as string | null) ?? null,
  vcId: (r.vc_id as string | null) ?? null,
  vcName: (r.vc_name as string | null) ?? null,
  vcSignedAt: (r.vc_signed_at as string | null) ?? null,
});

// Every set (newest first); none when it can't be read (not allowed, or the
// update isn't run yet).
export async function fetchAwardSets(): Promise<AwardSet[] | null> {
  try {
    const { data, error } = await client().from("award_certificate_sets").select("*").order("created_at", { ascending: false });
    if (error) return null;
    return ((data as Row[] | null) ?? []).map(toSet);
  } catch {
    return null;
  }
}

export async function createAwardSet(input: { title: string; period: string; awards: AwardSetItem[]; vcId: string }): Promise<string> {
  const id = crypto.randomUUID();
  const { error } = await client().rpc("award_set_create", { p_id: id, p_title: input.title, p_period: input.period, p_awards: input.awards as unknown as Row, p_vc: input.vcId });
  if (error) throw new Error(friendly(error.message));
  return id;
}

// The signatory places their saved signature, then signs the whole set.
export async function signAwardSet(set: AwardSet, me: string): Promise<void> {
  const as = me === set.hrId ? "hr" : "vc";
  await placeMySignature(me, `awards/${set.id}/${as}.png`);
  const { error } = await client().rpc("award_set_sign", { p_id: set.id });
  if (error) throw new Error(friendly(error.message));
}

export async function deleteAwardSet(set: AwardSet): Promise<void> {
  const { error } = await client().rpc("award_set_delete", { p_id: set.id });
  if (error) throw new Error(friendly(error.message));
  await bucket().remove([`awards/${set.id}/hr.png`, `awards/${set.id}/vc.png`]);
}

// The signatures given so far.
export async function awardSetSignatures(set: AwardSet): Promise<{ hr: Uint8Array | null; vc: Uint8Array | null }> {
  const get = async (signed: string | null, as: string) => {
    if (!signed) return null;
    const { data } = await bucket().download(`awards/${set.id}/${as}.png`);
    return data ? new Uint8Array(await data.arrayBuffer()) : null;
  };
  const [hr, vc] = await Promise.all([get(set.hrSignedAt, "hr"), get(set.vcSignedAt, "vc")]);
  return { hr, vc };
}

// The QR verification of the set's certificate number `n` (1-based, phase 103):
// the public link and the number printed under the QR code.
export function certificateVerify(set: Pick<AwardSet, "id">, n: number): { url: string; code: string } {
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  return { url: `${origin}/verify/${set.id}/${n}?co=${currentCompanyId()}`, code: `${set.id.slice(0, 8).toUpperCase()}-${n}` };
}

export interface CertificateCheck {
  name: string;
  award: string;
  period: string;
  title: string;
  hrName: string | null;
  hrSignedAt: string | null;
  vcName: string | null;
  vcTitle: string | null;
  vcSignedAt: string | null;
  solo: boolean;
  valid: boolean;
}

// Public check of a certificate (no sign-in needed); null when there's no such certificate.
export async function verifyCertificate(setId: string, n: number): Promise<CertificateCheck | null> {
  const { data, error } = await (getSupabaseClient() as unknown as { rpc: (fn: string, a: Row) => PromiseLike<{ data: unknown; error: { message: string } | null }> }).rpc("award_certificate_verify", { p_set: setId, p_n: n });
  if (error) throw new Error(error.message);
  if (!data) return null;
  const d = data as Row;
  return {
    name: String(d.name ?? ""),
    award: String(d.award ?? ""),
    period: String(d.period ?? ""),
    title: String(d.title ?? ""),
    hrName: (d.hrName as string | null) ?? null,
    hrSignedAt: (d.hrSignedAt as string | null) ?? null,
    vcName: (d.vcName as string | null) ?? null,
    vcTitle: (d.vcTitle as string | null) ?? null,
    vcSignedAt: (d.vcSignedAt as string | null) ?? null,
    solo: d.solo === true,
    valid: !!d.valid,
  };
}
