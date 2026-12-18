import { getSupabaseClient } from "./supabase/client";

// Special awards HR adds by hand (supabase/migrate_phase102_special_awards.sql).

export interface SpecialAward {
  id: string;
  employeeId: string;
  employeeName: string;
  award: string;
  description: string;
  wording: string;
  period: string;
  createdAt: string;
}

type Row = Record<string, unknown>;
type Res = { data: unknown; error: { message: string } | null };
type Query = PromiseLike<Res> & {
  select: (c?: string) => Query;
  order: (c: string, o?: { ascending: boolean }) => Query;
  upsert: (r: Row) => Query;
  delete: () => Query;
  eq: (c: string, v: string) => Query;
};
const client = () => getSupabaseClient() as unknown as { from: (t: string) => Query };

const SETUP = "Special awards aren't set up yet — ask HR to run the latest database update.";
const friendly = (m: string) => (/special_awards/i.test(m) && /exist|find|not found|schema cache/i.test(m) ? SETUP : m);

// Every special award; null when they can't be read (not allowed, or the
// update isn't run yet).
export async function fetchSpecialAwards(): Promise<SpecialAward[] | null> {
  try {
    const { data, error } = await client().from("special_awards").select("*").order("created_at", { ascending: true });
    if (error) return null;
    return ((data as Row[] | null) ?? []).map((r) => ({
      id: String(r.id),
      employeeId: String(r.employee_id),
      employeeName: String(r.employee_name ?? ""),
      award: String(r.award ?? ""),
      description: String(r.description ?? ""),
      wording: String(r.wording ?? ""),
      period: String(r.period ?? ""),
      createdAt: String(r.created_at ?? ""),
    }));
  } catch {
    return null;
  }
}

export async function saveSpecialAward(a: Omit<SpecialAward, "createdAt" | "id"> & { id?: string }, by: string | null): Promise<void> {
  const { error } = await client()
    .from("special_awards")
    .upsert({
      id: a.id || crypto.randomUUID(),
      employee_id: a.employeeId,
      employee_name: a.employeeName.trim().slice(0, 150),
      award: a.award.trim().slice(0, 120),
      description: a.description.trim().slice(0, 300),
      wording: a.wording.trim().slice(0, 1500),
      period: a.period.trim().slice(0, 60),
      created_by: by,
      updated_at: new Date().toISOString(),
    });
  if (error) throw new Error(friendly(error.message));
}

export async function deleteSpecialAward(id: string): Promise<void> {
  const { error } = await client().from("special_awards").delete().eq("id", id);
  if (error) throw new Error(friendly(error.message));
}
