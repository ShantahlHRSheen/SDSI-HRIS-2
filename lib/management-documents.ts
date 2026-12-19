import { getSupabaseClient } from "./supabase/client";
import { placeMySignature } from "./supabase/leave-forms";
import { currentCompany } from "./companies";

// Management Documents (supabase/migrate_phase115_management_documents.sql):
// computations HR prepares for upper management to review and sign —
// Prepared by (HR) → Checked by → Approved by. Seen by HR and, once sent,
// upper management and the CFO. The figures are a fixed copy (data).

export type MdStatus = "hr" | "check" | "approve" | "done";
export type MdStep = "prepare" | "check" | "approve";

// Salary increase computation (one branch, one wage order).
export interface WageIncreaseRow {
  no: string;
  name: string;
  position: string;
  payType: "Daily" | "Monthly";
  classification: string;
  oldDaily: number;
  oldMonthly: number;
  // Null: the employee has a monthly allowance only.
  dailyAllowance: number | null;
  monthlyAllowance: number;
  oldTotal: number;
  mandatory: number;
  distortion: number;
  // A further daily increase the company gives on top (e.g. the Accounting
  // increase). Missing on older documents: 0.
  accountingIncrease?: number;
  newDaily: number;
  newMonthly: number;
  newTotal: number;
  salaryIncrease: number;
  oldMsc: number;
  oldSssEe: number;
  oldSssEr: number;
  oldPhEe: number;
  oldPhEr: number;
  newMsc: number;
  newSssEe: number;
  newSssEr: number;
  newPhEe: number;
  newPhEr: number;
  sssErIncrease: number;
  phErIncrease: number;
  erIncrease: number;
  eeIncrease: number;
  overallIncrease: number;
}

export interface WageIncreaseData {
  branch: string;
  wageOrder: string;
  effective: string;
  toConfirm?: boolean;
  inputs: { oldMinimum: number; newMinimum: number; increase: number; monthlyFactor: string; allowanceDays: number };
  rows: WageIncreaseRow[];
  totals: Partial<Record<keyof WageIncreaseRow, number>>;
  summary: {
    employees: number;
    minimumWage: number;
    aboveMinimum: number;
    fixedRate: number;
    oldTotalSalary: number;
    newTotalSalary: number;
    salaryIncrease: number;
    oldEr: number;
    newEr: number;
    erIncrease: number;
    oldEe: number;
    newEe: number;
    eeIncrease: number;
    overallIncrease: number;
  };
  notes: string[];
  // Printed under each signatory's name.
  titles?: Partial<Record<MdStep, string>>;
}

export interface ManagementDocument {
  id: string;
  kind: "wage_increase";
  title: string;
  status: MdStatus;
  data: WageIncreaseData;
  createdAt: string;
  prepareName: string | null;
  prepareAt: string | null;
  checkId: string | null;
  checkName: string | null;
  checkAt: string | null;
  approveId: string | null;
  approveName: string | null;
  approveAt: string | null;
  returnedNote: string | null;
  returnedBy: string | null;
  returnedAt: string | null;
}

// Only SDSI uses Management Documents for now.
export const managementDocumentsOn = () => currentCompany().id === "sdsi";

export const STEP_LABEL: Record<MdStep, string> = { prepare: "Prepared by", check: "Checked by", approve: "Approved by" };

// The step waiting for this employee, if any (HR's own step is "prepare").
export function mdMyStep(d: ManagementDocument, me: string | undefined, isHr: boolean): MdStep | null {
  if (d.status === "hr") return isHr ? "prepare" : null;
  if (d.status === "check" && me && d.checkId === me) return "check";
  if (d.status === "approve" && me && d.approveId === me) return "approve";
  return null;
}

export const mdSignedAt = (d: ManagementDocument): Record<MdStep, string | null> => ({ prepare: d.prepareAt, check: d.checkAt, approve: d.approveAt });

type Row = Record<string, unknown>;
type Query = PromiseLike<{ data: unknown; error: { message: string } | null }> & {
  select: (c?: string) => Query;
  delete: () => Query;
  eq: (c: string, v: string) => Query;
  order: (c: string, o?: { ascending: boolean }) => Query;
};
type Client = { from: (t: string) => Query; rpc: (fn: string, a?: Row) => PromiseLike<{ error: { message: string } | null }> };
const client = () => getSupabaseClient() as unknown as Client;
const bucket = () => getSupabaseClient().storage.from("leave-forms");

const SETUP = "Management Documents isn't set up yet — ask HR to run the latest database update.";
const friendly = (msg: string) => (/(management_documents|md_)/i.test(msg) && /exist|find|not found|schema cache/i.test(msg) ? SETUP : msg);
const s = (v: unknown) => (v as string | null) ?? null;

const toDoc = (r: Row): ManagementDocument => ({
  id: String(r.id),
  kind: "wage_increase",
  title: String(r.title ?? ""),
  status: (r.status as MdStatus) ?? "hr",
  data: r.data as WageIncreaseData,
  createdAt: String(r.created_at ?? ""),
  prepareName: s(r.prepare_name),
  prepareAt: s(r.prepare_at),
  checkId: s(r.check_id),
  checkName: s(r.check_name),
  checkAt: s(r.check_at),
  approveId: s(r.approve_id),
  approveName: s(r.approve_name),
  approveAt: s(r.approve_at),
  returnedNote: s(r.returned_note),
  returnedBy: s(r.returned_by),
  returnedAt: s(r.returned_at),
});

// The documents this user may see (the database filters them).
export async function fetchManagementDocuments(): Promise<ManagementDocument[]> {
  const { data, error } = await client().from("management_documents").select("*").order("created_at", { ascending: false });
  if (error) throw new Error(friendly(error.message));
  return (data as Row[]).map(toDoc);
}

const rpc = async (fn: string, args: Row) => {
  const { error } = await client().rpc(fn, args);
  if (error) throw new Error(friendly(error.message));
};

const sigPath = (id: string, step: MdStep) => `md/${id}/${step}.png`;

// HR signs "Prepared by" with their saved signature and sends it on.
export async function sendManagementDocument(id: string, me: string): Promise<void> {
  await placeMySignature(me, sigPath(id, "prepare"));
  await rpc("md_send", { p_id: id });
}
export async function signManagementDocument(id: string, me: string, step: Exclude<MdStep, "prepare">): Promise<void> {
  await placeMySignature(me, sigPath(id, step));
  await rpc("md_sign", { p_id: id });
}
export const returnManagementDocument = (id: string, note: string) => rpc("md_return", { p_id: id, p_note: note });

// Viewing links (1 hour) for the signatures on a document, by step. A step
// counts only while it's signed (a returned document starts over).
export async function mdSignatureUrls(d: ManagementDocument): Promise<Partial<Record<MdStep, string>>> {
  const at = mdSignedAt(d);
  const out: Partial<Record<MdStep, string>> = {};
  await Promise.all(
    (Object.keys(at) as MdStep[])
      .filter((k) => at[k])
      .map(async (k) => {
        const { data } = await bucket().createSignedUrl(sigPath(d.id, k), 3600);
        if (data?.signedUrl) out[k] = `${data.signedUrl}&v=${encodeURIComponent(at[k] ?? "")}`;
      }),
  );
  return out;
}

// HR edits the title and figures while it's with HR (phase 116).
export const saveManagementDocument = (id: string, title: string, data: WageIncreaseData) => rpc("md_save", { p_id: id, p_title: title, p_data: data as unknown as Row });
// HR takes back a sent document to edit it; it has to be signed again.
export const recallManagementDocument = (id: string) => rpc("md_recall", { p_id: id });

// The order employees are shown and exported in: highest to lowest new total
// monthly salary (basic + allowance), then by name.
export const byNewTotal = (rows: WageIncreaseRow[]): WageIncreaseRow[] =>
  [...rows].sort((a, b) => b.newTotal - a.newTotal || a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
