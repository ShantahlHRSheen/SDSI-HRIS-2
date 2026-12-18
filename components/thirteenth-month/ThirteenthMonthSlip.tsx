import { withShownNames } from "@/lib/demo-mode";
import { currentCompany } from "@/lib/companies";
import { COMPANY_INFO } from "@/lib/bir";
import { MONTH_NAMES, type ThirteenthMonthSlipData } from "@/lib/thirteenth-month";
import type { VoucherSignatureSet } from "@/components/vouchers/VoucherSheet";

// The printed "13TH MONTH PAY AND LEAVE CREDITS" slip, laid out like the
// company's own sheet. Plain inline styles so it prints the same everywhere.

const GREEN = "#0b7d0b";
const LIGHT_GREEN = "#b6d7a8";
const PINK = "#f4cccc";
const YELLOW = "#ffff00";
const line = "1px solid #333";
const exact = { WebkitPrintColorAdjust: "exact", printColorAdjust: "exact" } as const;

const money = (n: number) => n.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const blankIfZero = (n: number) => (n ? money(n) : "");
const days = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));
const signedOn = (iso: string) => new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Manila", year: "numeric", month: "short", day: "numeric" }).format(new Date(iso));

// Three signatories (Prepared, Checked, Released), or four with a second
// Checked by (phase 111).
const SLIP_KEYS = ["prepared", "checked", "released"] as const;
const SLIP_KEYS_4 = ["prepared", "checked", "checked2", "released"] as const;
const signatoryList = () => {
  const list = currentCompany().thirteenthMonthSignatories ?? currentCompany().payslipSignatories;
  const keys = list.length >= 4 ? SLIP_KEYS_4 : SLIP_KEYS;
  return withShownNames(list.slice(0, keys.length).map((s, i) => ({ ...s, role: `${s.role}:`, key: keys[i] })));
};
export const THIRTEENTH_MONTH_SIGNATORIES = signatoryList();

// `estimateAsOf`: an employee's estimate for the year so far (My Payslips) —
// only the 13th month part, marked as an estimate, with no signatures.
export function ThirteenthMonthSlip({ row, signatures = {}, estimateAsOf }: { row: ThirteenthMonthSlipData; signatures?: VoucherSignatureSet; estimateAsOf?: string }) {
  const cell: React.CSSProperties = { border: line, padding: "1px 4px", fontSize: "8pt", height: "15px", verticalAlign: "bottom" };
  const num: React.CSSProperties = { ...cell, textAlign: "right" };
  const bar = (text: string) => (
    <tr>
      <td colSpan={6} style={{ ...exact, background: GREEN, color: "#fff", textAlign: "center", fontWeight: 700, fontSize: "8.5pt", padding: "1px 0", border: line }}>
        {text}
      </td>
    </tr>
  );
  const name = row.name;
  // SDSI: no Last Salary / SSS / PhilHealth / Pag-IBIG on the slip.
  const NO_DEDUCTIONS = !!currentCompany().thirteenthMonthNoDeductions;
  const slot = (key: "prepared" | "checked" | "checked2" | "released") =>
    key === "prepared" ? (signatures.prepared ? { url: signatures.prepared, at: undefined as string | undefined } : undefined) : signatures[key];

  return (
    <div style={{ fontFamily: "Arial, Helvetica, sans-serif", color: "#111", border: line, padding: "14px 0 18px", fontSize: "8pt" }}>
      <div style={{ textAlign: "center", fontSize: "9pt", lineHeight: 1.5, marginBottom: "8px" }}>
        <div>{COMPANY_INFO.name.toUpperCase()}</div>
        <div>{estimateAsOf ? "ESTIMATED 13TH MONTH PAY" : "13TH MONTH PAY AND LEAVE CREDITS"}</div>
        {row.initial && <div style={{ fontSize: "8pt", fontWeight: 700, color: "#b45309" }}>INITIAL COMPUTATION — NOT YET RELEASED</div>}
        {estimateAsOf && <div style={{ fontSize: "8pt" }}>From released payslips up to {estimateAsOf}</div>}
      </div>
      <table style={{ borderCollapse: "collapse", margin: "0 0 2px 0", fontSize: "8pt" }}>
        <tbody>
          <tr>
            <td style={{ padding: "1px 4px", width: "72px" }}>Name:</td>
            <td style={{ padding: "1px 4px" }}>{name}</td>
          </tr>
          <tr>
            <td style={{ padding: "1px 4px" }}>Designation:</td>
            <td style={{ padding: "1px 4px" }}>{row.designation}</td>
          </tr>
        </tbody>
      </table>
      <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
        <colgroup>
          <col style={{ width: "13%" }} />
          <col style={{ width: "25%" }} />
          <col style={{ width: "13%" }} />
          <col style={{ width: "12.5%" }} />
          <col style={{ width: "12.5%" }} />
          <col style={{ width: "24%" }} />
        </colgroup>
        <tbody>
          {bar("13TH MONTH PAY")}
          <tr>
            {["Month", "Basic (1st Cutoff)", "Lates / Absences / Undertime", "Basic (2nd Cutoff)", "Lates / Absences / Undertime", "NET Monthly"].map((h, i) => (
              <td key={i} style={{ ...cell, height: "auto", textAlign: i === 1 ? "right" : "left" }}>
                {h}
              </td>
            ))}
          </tr>
          {row.months.map((m, i) => (
            <tr key={i}>
              <td style={cell}>{MONTH_NAMES[i]}</td>
              <td style={num}>{blankIfZero(m.b1)}</td>
              <td style={num}>{m.b1 || m.l1 ? money(m.l1) : ""}</td>
              <td style={num}>{blankIfZero(m.b2)}</td>
              <td style={num}>{m.b2 || m.l2 ? money(m.l2) : ""}</td>
              <td style={num}>{money(m.net)}</td>
            </tr>
          ))}
          <tr>
            <td style={cell}>Gross Basic Pay</td>
            <td style={cell} colSpan={4} />
            <td style={num}>{money(row.grossBasic)}</td>
          </tr>
          <tr>
            <td style={cell}>13th Month</td>
            <td style={cell} colSpan={4} />
            <td style={{ ...num, ...exact, background: LIGHT_GREEN }}>{money(row.thirteenthMonth)}</td>
          </tr>
          {!estimateAsOf && (
            <>
          {bar("SERVICE INCENTIVE LEAVE CREDITS (+)")}
          <tr>
            <td style={{ ...cell, textAlign: "center" }} colSpan={3}>
              VACATION LEAVE
            </td>
            <td style={{ ...cell, textAlign: "center" }}>Daily Rate</td>
            <td style={{ ...cell, textAlign: "center" }} colSpan={2}>
              Monetized VL
            </td>
          </tr>
          <tr>
            <td style={num} colSpan={3}>
              {days(row.vlDays)}
            </td>
            <td style={num}>{money(row.dailyRate)}</td>
            <td style={{ ...cell, ...exact, background: LIGHT_GREEN, textAlign: "center" }} colSpan={2}>
              {money(row.monetizedVl)}
            </td>
          </tr>
          {!NO_DEDUCTIONS && (
          <>
          {bar("LAST SALARY (add)")}
          <tr>
            <td style={{ ...cell, ...exact, background: LIGHT_GREEN, textAlign: "center" }} colSpan={6}>
              {money(row.lastSalary)}
            </td>
          </tr>
          {bar("SSS, PHILHEALTH, AND PAGIBIG")}
          <tr>
            <td style={{ ...cell, textAlign: "center" }} colSpan={2}>
              SSS
            </td>
            <td style={{ ...cell, textAlign: "center" }} colSpan={2}>
              PHIC
            </td>
            <td style={{ ...cell, textAlign: "center" }} colSpan={2}>
              HDMF
            </td>
          </tr>
          <tr>
            <td style={num} colSpan={2}>
              {money(row.sss)}
            </td>
            <td style={num} colSpan={2}>
              {money(row.philhealth)}
            </td>
            <td style={num} colSpan={2}>
              {money(row.hdmf)}
            </td>
          </tr>
          <tr>
            <td style={{ ...cell, ...exact, background: PINK, textAlign: "center" }} colSpan={6}>
              {money(row.deductions)}
            </td>
          </tr>
          </>
          )}
          {bar("TOTAL")}
          <tr>
            <td style={{ ...cell, ...exact, background: YELLOW, textAlign: "center", fontWeight: 700 }} colSpan={6}>
              {money(row.total)}
            </td>
          </tr>
            </>
          )}
        </tbody>
      </table>

      {estimateAsOf ? (
        <div style={{ ...exact, margin: "14px 10px 0", padding: "6px 8px", border: "1px dashed #b45309", background: "#fffbeb", color: "#78350f", fontSize: "8pt", lineHeight: 1.5, textAlign: "center" }}>
          <b>ESTIMATE ONLY — NOT AN OFFICIAL SLIP.</b> Based on the payslips released so far this year; it grows with each payslip. The final 13th month pay, with leave
          credits and any deductions, is on the official slip released by HR.
        </div>
      ) : row.initial ? (
        <div style={{ ...exact, margin: "14px 10px 0", padding: "6px 8px", border: "1px dashed #b45309", background: "#fffbeb", color: "#78350f", fontSize: "8pt", lineHeight: 1.5, textAlign: "center" }}>
          <b>INITIAL COMPUTATION — NOT YET RELEASED.</b>{" "}This is HR&rsquo;s initial computation of your 13th month pay and leave credits, shared for your
          information. It may still change; the official slip, checked and signed, is released by HR.
        </div>
      ) : (
      <>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${THIRTEENTH_MONTH_SIGNATORIES.length}, 1fr)`, marginTop: "22px", textAlign: "center", fontSize: "8pt", breakInside: "avoid" }}>
        {THIRTEENTH_MONTH_SIGNATORIES.map((s) => {
          const sig = slot(s.key);
          return (
            <div key={s.key}>
              <div>{s.role}</div>
              <div style={{ height: "30px", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
                {sig?.url && (
                  // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL from Supabase Storage
                  <img src={sig.url} alt="Signature" style={{ maxHeight: "44px", maxWidth: "130px", marginBottom: "-12px", ...exact }} />
                )}
              </div>
              <div>{s.name}</div>
              <div>{s.title}</div>
              {sig?.at && <div style={{ fontSize: "6.5pt", color: "#444" }}>{signedOn(sig.at)}</div>}
            </div>
          );
        })}
      </div>
      <div style={{ textAlign: "center", fontSize: "8pt", marginTop: "18px", lineHeight: 1.6, breakInside: "avoid" }}>
        <div>Received by:</div>
        <div style={{ height: "14px" }} />
        <div>{name}</div>
        <div>Employee</div>
        <div style={{ marginTop: "6px", marginLeft: "-60px" }}>
          Date:<span style={{ display: "inline-block", width: "190px", borderBottom: "1px solid #111", marginLeft: "2px" }} />
        </div>
      </div>
      </>
      )}
    </div>
  );
}

// Page 2 of the slip: the employee's VL used per cut-off and the balance per
// half year (HR's VL record, phase 109). Nothing when there's no record.
export function ThirteenthMonthVlPage({ row }: { row: ThirteenthMonthSlipData }) {
  const vl = row.vlRecord;
  if (!vl) return null;
  const cell: React.CSSProperties = { border: line, padding: "1px 4px", fontSize: "8pt", height: "15px", verticalAlign: "bottom" };
  const num: React.CSSProperties = { ...cell, textAlign: "right" };
  const head: React.CSSProperties = { ...cell, height: "auto", textAlign: "center", fontWeight: 700 };
  const bar = (text: string, span: number) => (
    <tr>
      <td colSpan={span} style={{ ...exact, background: GREEN, color: "#fff", textAlign: "center", fontWeight: 700, fontSize: "8.5pt", padding: "1px 0", border: line }}>
        {text}
      </td>
    </tr>
  );
  const d = (n: number) => (n ? days(n) : "");
  const halves: [string, (typeof vl)["h1"]][] = [
    ["January – June", vl.h1],
    ["July – December", vl.h2],
  ];
  return (
    <div style={{ fontFamily: "Arial, Helvetica, sans-serif", color: "#111", border: line, padding: "14px 0 18px", fontSize: "8pt" }}>
      <div style={{ textAlign: "center", fontSize: "9pt", lineHeight: 1.5, marginBottom: "8px" }}>
        <div>{COMPANY_INFO.name.toUpperCase()}</div>
        <div>VACATION LEAVE — USED AND BALANCE</div>
        {row.initial && <div style={{ fontSize: "8pt", fontWeight: 700, color: "#b45309" }}>INITIAL COMPUTATION — NOT YET RELEASED</div>}
      </div>
      <table style={{ borderCollapse: "collapse", margin: "0 0 2px 0", fontSize: "8pt" }}>
        <tbody>
          <tr>
            <td style={{ padding: "1px 4px", width: "72px" }}>Name:</td>
            <td style={{ padding: "1px 4px" }}>{row.name}</td>
          </tr>
          <tr>
            <td style={{ padding: "1px 4px" }}>Designation:</td>
            <td style={{ padding: "1px 4px" }}>{row.designation}</td>
          </tr>
        </tbody>
      </table>
      <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
        <tbody>
          {bar("VACATION LEAVE USED (DAYS)", 4)}
          <tr>
            {["Month", "1st Cutoff (1–15)", "2nd Cutoff (16–end)", "Total"].map((h) => (
              <td key={h} style={head}>
                {h}
              </td>
            ))}
          </tr>
          {vl.cut.map(([a, b], i) => (
            <tr key={i}>
              <td style={cell}>{MONTH_NAMES[i]}</td>
              <td style={num}>{d(a)}</td>
              <td style={num}>{d(b)}</td>
              <td style={num}>{d(a + b)}</td>
            </tr>
          ))}
          <tr>
            <td style={{ ...cell, fontWeight: 700 }} colSpan={3}>
              Total VL used
            </td>
            <td style={{ ...num, fontWeight: 700 }}>{days(vl.h1.used + vl.h2.used)}</td>
          </tr>
        </tbody>
      </table>
      <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed", marginTop: "10px" }}>
        <tbody>
          {bar("VACATION LEAVE BALANCE (DAYS)", 4)}
          <tr>
            {["Period", "Credits", "Used", "Balance"].map((h) => (
              <td key={h} style={head}>
                {h}
              </td>
            ))}
          </tr>
          {halves.map(([label, h]) => (
            <tr key={label}>
              <td style={cell}>{label}</td>
              <td style={num}>{days(h.credits)}</td>
              <td style={num}>{days(h.used)}</td>
              <td style={{ ...num, color: h.balance < 0 ? "#b91c1c" : undefined }}>{days(h.balance)}</td>
            </tr>
          ))}
          <tr>
            <td style={{ ...cell, fontWeight: 700 }} colSpan={3}>
              Remaining VL (whole year)
            </td>
            <td style={{ ...num, ...exact, background: LIGHT_GREEN, fontWeight: 700 }}>{days(vl.remaining)}</td>
          </tr>
        </tbody>
      </table>
      <div style={{ margin: "10px 10px 0", fontSize: "7.5pt", color: "#444", lineHeight: 1.5 }}>
        Credits: 2.5 days of VL per half year (none before 1 year of service). Leave used is from the payroll (January–September) and from approved and
        pending leave applications (October–December, including leave filed for December 16–31). The monetized VL on page 1 is {days(row.vlDays)}{" "}
        day{row.vlDays === 1 ? "" : "s"}.
      </div>
    </div>
  );
}
