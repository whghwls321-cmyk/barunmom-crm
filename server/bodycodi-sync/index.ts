// ⚠️ 꺼 둠(12/29): 바디코디 서버가 403으로 자동 수집 금지라고 답함. 바디코디의 공식 허락 없이는 배포하지 말 것.
// 바른몸 CRM: 바디코디 → CRM 24시간 자동 연동 (Supabase Edge Function, 10분마다 pg_cron이 부름)
// 바디코디는 읽기만 한다. CRM에는 오늘 이후 예약, 새 이용권·결제만 넣고, 지난 기록은 고치지 않는다.
// 횟수 차이는 고치지 않고 botlog/bc_sync 에 적기만 한다(대표 12/28). 회원 이름은 로그에 찍지 않는다.
const BC = "https://crm.bodycodi.com";
const DB = Deno.env.get("SUPABASE_URL")! + "/rest/v1/";
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const SALES_FROM = "2026-12-29"; // 이 날짜 이후 바디코디에서 판 이용권만 CRM에 새로 넣음
type J = Record<string, any>;

// ---------- CRM 저장소 ----------
const dbH = { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" };
async function docs(col: string, q = ""): Promise<Record<string, J>> {
  const out: Record<string, J> = {};
  for (let off = 0;; off += 1000) {
    const r = await fetch(`${DB}docs?select=id,data&col=eq.${col}&order=id&limit=1000&offset=${off}${q}`, { headers: dbH });
    if (!r.ok) throw new Error("CRM 읽기 실패 " + col + " " + r.status);
    const a = await r.json(); for (const x of a) out[x.id] = x.data;
    if (a.length < 1000) return out;
  }
}
async function put(col: string, id: string, data: J, onlyNew = false) {
  const r = await fetch(`${DB}docs?on_conflict=col,id`, { method: "POST", headers: { ...dbH, Prefer: `resolution=${onlyNew ? "ignore" : "merge"}-duplicates,return=minimal` }, body: JSON.stringify([{ col, id, data }]) });
  if (!r.ok) throw new Error("CRM 저장 실패 " + col + " " + r.status + " " + (await r.text()).slice(0, 120));
}
async function botOk(req: Request) {
  const t = req.headers.get("x-bot-token") || ""; if (t.length < 32) return false;
  const h = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const r = await fetch(`${DB}bot_keys?select=id&hash=eq.${h}`, { headers: dbH });
  return r.ok && (await r.json()).length === 1;
}

// ---------- 바디코디 (읽기) ----------
class LoginError extends Error {}
class Body {
  jar = new Map<string, string>();
  async req(path: string, form?: J) {
    const r = await fetch(BC + path, {
      method: form ? "POST" : "GET", redirect: "manual",
      headers: { Accept: "application/json", "X-Requested-With": "XMLHttpRequest", Cookie: [...this.jar].map(([k, v]) => k + "=" + v).join("; "),
        ...(form ? { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" } : {}) },
      body: form ? new URLSearchParams(form as Record<string, string>) : undefined,
    });
    for (const c of r.headers.getSetCookie()) { const m = c.match(/^([^=]+)=([^;]*)/); if (m) this.jar.set(m[1], m[2]); }
    return r;
  }
  async json(path: string, form?: J) {
    const r = await this.req(path, form); const t = await r.text();
    try { return JSON.parse(t); } catch { throw new Error(`바디코디 응답 이상 ${path.split("?")[0]} ${r.status}`); }
  }
  async login() {
    // 저장 화면에서 이름 칸에 이메일, 값 칸에 비밀번호를 넣은 경우도 그대로 씀
    const alt = Object.entries(Deno.env.toObject()).find(([k]) => /^[^@\s]+@[^@\s]+\.[a-z]+$/i.test(k));
    const id = Deno.env.get("BODYCODI_ID") || alt?.[0], pw = Deno.env.get("BODYCODI_PW") || alt?.[1];
    if (!id || !pw) throw new LoginError("바디코디 로그인 정보가 아직 저장되지 않음");
    await (await this.req("/")).body?.cancel();
    const r = await this.req("/common/login", { email: id.trim(), loginPwd: pw.trim(), headOfficeYn: "N" });
    const t = await r.text(); let j: J = {}; try { j = JSON.parse(t); } catch { /* 로그인 응답이 화면일 수 있음 */ }
    const chk = await this.req("/manager/reservation/search", { fromDate: kst().d, toDate: kst().d });
    const ct = await chk.text(); let ok = false; try { ok = Array.isArray(JSON.parse(ct).reservationList); } catch { /* 로그인 안 됨 */ }
    if (!ok) throw new LoginError(`바디코디 로그인 안 됨 (${r.status}, ${String(j.message ?? j.msg ?? j.resultMsg ?? j.result ?? Object.keys(j).join(",")).slice(0, 80)})`);
  }
}

// ---------- 공통 ----------
function kst(ms = Date.now()) { const s = new Date(ms + 9 * 36e5).toISOString(); return { d: s.slice(0, 10), m: +s.slice(11, 13) * 60 + +s.slice(14, 16), hm: s.slice(11, 16) }; }
const addDay = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const tmin = (t: string) => { const [h, m] = String(t || "0:0").split(":").map(Number); return h * 60 + (m || 0); };
const dig = (s: unknown) => String(s ?? "").replace(/\D/g, "");
const nmk = (s: unknown) => String(s ?? "").replace(/\s+/g, "");
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function when(s: string): { d: string; t: string } | null {
  const p = (n: number | string) => String(n).padStart(2, "0"); s = String(s).replace(/[\u202f\u00a0]/g, " ");
  let m = s.match(/^([A-Z][a-z]{2}) (\d+), (\d{4}),? (\d+):(\d+)(?::\d+)? ([AP])M/);
  if (m) return { d: `${m[3]}-${p(MON.indexOf(m[1]) + 1)}-${p(m[2])}`, t: `${p(+m[4] % 12 + (m[6] === "P" ? 12 : 0))}:${m[5]}` };
  m = s.match(/^(\d{4})\D+(\d+)\D+(\d+)\D+?(오전|오후)?\s*(\d+):(\d+)/);
  if (m) return { d: `${m[1]}-${p(m[2])}-${p(m[3])}`, t: `${p(m[4] ? +m[5] % 12 + (m[4] === "오후" ? 12 : 0) : m[5])}:${m[6]}` };
  return null;
}
const durOf = (n: string) => +(String(n).match(/0*(\d{2,3})\s*분/)?.[1] || 50);

// 이용권 사용 횟수(앱 derive/pinfo와 같은 규칙)
export function usage(sched: Record<string, J>, T: string, NM: number) {
  const used: Record<string, number> = {}, resv: Record<string, number> = {};
  for (const [day, doc] of Object.entries(sched)) for (const it of doc.items || []) {
    if (it.cx) continue;
    for (const b of it.bk || []) {
      if (!b.p) continue; let st = b.st;
      if (st === "예약" && (day < T || (day === T && tmin(it.time) + (+it.dur || 50) <= NM))) st = "출석";
      const k = it.type === "group" ? Math.max(0, +(it.ded ?? 1) || 0) : 1;
      if (["출석", "결석", "자동결석"].includes(st)) used[b.p] = (used[b.p] || 0) + k; else if (st === "예약") resv[b.p] = (resv[b.p] || 0) + k;
    }
  }
  return { used, resv };
}

// 예약 합치기: 순수 계산만(시험용으로 따로 뺌)
export function mergeSched(rows: J[], S: Record<string, J>, M: Record<string, J>, P: Record<string, J>, staff: Record<string, J>, gc: Record<string, J>, T: string, NM: number, all: Record<string, J>) {
  const { used, resv } = usage(all, T, NM); const out: Record<string, J[]> = {}; const log: J[] = [], warn: J[] = [];
  const byPhone: Record<string, string[]> = {}, byName: Record<string, string[]> = {};
  for (const [k, m] of Object.entries(M)) if (!m.deleted) { const p = dig(m.phone); if (p.length > 9) (byPhone[p] ??= []).push(k); (byName[nmk(m.name)] ??= []).push(k); }
  const find = (r: J) => { const a = byPhone[dig(r.mobile)] || []; const b = a.filter((k) => nmk(M[k].name) === nmk(r.name)); if (b.length === 1) return b[0]; if (a.length === 1) return a[0]; const c = byName[nmk(r.name)] || []; return c.length === 1 ? c[0] : null; };
  const own = (b: J, mid: string) => b.m === mid || (b.p && (P[b.p]?.mid === mid || (P[b.p]?.fam || []).includes(mid)));
  const stf = (n: string) => Object.entries(staff).find(([, s]) => s.active !== false && s.name && String(n).includes(s.name))?.[0] || "";
  const pick = (mid: string, r: J, dur: number) => Object.entries(P).filter(([id, p]) => p.kind === "count" && !p.refunded && (p.mid === mid || (p.fam || []).includes(mid)) && (p.end || "9") >= T && +p.total - (used[id] || 0) - (+p.pre || 0) - (resv[id] || 0) > 0)
    .sort((a, b) => (+(b[1].total == r.use_number) - +(a[1].total == r.use_number)) || (+(b[1].dur == dur) - +(a[1].dur == dur)) || String(a[1].end).localeCompare(String(b[1].end)))[0]?.[0] || null;
  const taken = new Set<J>();
  const items = (d: string) => out[d] ??= structuredClone(S[d]?.items || []); const changed = new Set<string>();
  const list = rows.map((r) => ({ r, w: when(r.start_date) })).filter((x) => x.w && x.w.d >= T && x.r.schedule_type === "appointment");
  // 번호로 이미 연결된 것부터, 그다음 시간이 가까운 것
  const hit = (r: J, w: { d: string; t: string }, mid: string | null) => {
    const seq = String(r.seq_schedule); const its = items(w.d); let best: [J, J] | null = null, bd = 61;
    for (const it of its) for (const b of it.bk || []) if (String(b.bcs || "") === seq) return [it, b] as [J, J];
    if (mid) for (const it of its) if (it.type === "pt") for (const b of it.bk || []) if (!b.bcs && !taken.has(b) && own(b, mid)) { const x = Math.abs(tmin(it.time) - tmin(w.t)); if (x < bd) { bd = x; best = [it, b]; } }
    return best;
  };
  const linked = new Set<string>(); for (const d in S) for (const it of S[d].items || []) for (const b of it.bk || []) if (b.bcs) linked.add(String(b.bcs));
  list.sort((a, b) => +linked.has(String(b.r.seq_schedule)) - +linked.has(String(a.r.seq_schedule)));
  for (const { r, w } of list) {
    const { d, t } = w!; const mid = find(r), seq = String(r.seq_schedule), s = r.schedule_state, dur = durOf(r.product_name);
    const h = hit(r, w!, mid);
    if (!h) {
      if (s !== "R" && s !== "E") continue;
      if (!mid) { warn.push({ k: "회원 못 찾음", d, t, n: r.name }); continue; }
      const p = pick(mid, r, dur); if (p) resv[p] = (resv[p] || 0) + 1;
      items(d).push({ id: "bc" + seq, type: "pt", name: "", time: t, dur, staff: stf(r.coach_name) || P[p || ""]?.trainer || "", room: "", cap: 1, memo: "", bcn: 1,
        bk: [{ id: "bb" + seq, m: mid, p, st: s === "E" ? "출석" : "예약", at: Date.now(), bcs: seq, bc: 1, bst: s === "E" ? "출석" : "예약" }] });
      changed.add(d); log.push({ k: "추가", d, t, n: r.name }); continue;
    }
    const [it, b] = h; taken.add(b);
    if (!b.bcs) { b.bcs = seq; changed.add(d); }
    const ev = (gc["gcal_" + d]?.events || []).find((e: J) => e.e === (it.gid || it.gidl)); const google = !!ev && !ev.x;
    if (b.man || (b.bst != null && b.bst !== b.st && !b.bcx && !b.gcx && b.st !== "예약")) continue; // 직원이 CRM에서 직접 고친 건 그대로 둠
    if (s === "E" && b.st === "예약") { b.st = b.bst = "출석"; changed.add(d); log.push({ k: "출석", d, t, n: r.name }); }
    else if (s === "C" && b.st === "예약") {
      if (google) warn.push({ k: "바디코디는 취소, 구글 캘린더엔 있음", d, t: it.time, n: r.name });
      else { b.st = b.bst = "취소"; b.bcx = 1; b.cxAt = Date.now(); changed.add(d); log.push({ k: "취소", d, t, n: r.name }); }
    } else if (s === "R" && b.st === "취소") {
      if (b.bcx) { b.st = b.bst = "예약"; b.bcx = 0; changed.add(d); log.push({ k: "되살림", d, t, n: r.name }); }
      else warn.push({ k: "CRM은 취소, 바디코디엔 예약", d, t, n: r.name });
    } else if (s === "A" && b.st === "출석") warn.push({ k: "바디코디는 결석, CRM은 출석", d, t, n: r.name });
    if (s === "R" && b.st === "예약" && it.time !== t) {
      if (!ev && (it.bk || []).length === 1) { it.time = t; changed.add(d); log.push({ k: "시간 변경", d, t, n: r.name }); }
      else if (ev) warn.push({ k: `시간 다름(구글·CRM ${it.time})`, d, t, n: r.name });
    }
  }
  // CRM에는 있는데 바디코디에는 없는 예약(이용권 쓰는 것만, 7일 안)
  const seen = new Set(list.map((x) => String(x.r.seq_schedule)));
  for (let d = T; d <= addDay(T, 6); d = addDay(d, 1)) for (const it of (out[d] || S[d]?.items || [])) if (it.type === "pt" && !it.cx) for (const b of it.bk || [])
    if (b.st === "예약" && b.p && !(b.bcs && seen.has(String(b.bcs)))) warn.push({ k: "바디코디에 없음", d, t: it.time, n: M[b.m]?.name || "" });
  return { out: Object.fromEntries([...changed].map((d) => [d, out[d]])), log, warn };
}

const KIND: J = { NEW: "신규", CHURN: "만료 후 재등록", INUSE: "만료 전 재등록" };
const PAYM: J = { CASH: "현금", CARD: "카드", TRANSFER: "계좌이체" };
// 새로 팔린 이용권(바디코디) → CRM 이용권·결제. 이미 같은 등록이 있으면 넣지 않음
export function mergeSales(orders: J[], M: Record<string, J>, P: Record<string, J>, Y: Record<string, J>, staff: Record<string, J>, now = Date.now()) {
  const add: J[] = [], warn: J[] = [];
  for (const o of orders) {
    const date = String(o.orderDate).slice(0, 10); if (date < SALES_FROM || o.orderType !== "PASS") continue;
    const seq = String(o.seqOrderInfo), pid = "bs" + seq + "_0"; // 앱의 바디코디 연동과 같은 번호
    if (o.orderState !== "COMPLETED") { if (P[pid] && !P[pid].refunded) warn.push({ k: "바디코디에서 취소·환불된 이용권", d: date, n: o.member?.name || M["b" + o.seqMember]?.name || "" }); continue; }
    if (P[pid] || Object.entries(Y).some(([k, y]) => k === "bsync_" + seq || String(y.from || "").endsWith(" " + seq))) continue;
    if (now - Date.parse(String(o.orderDatetime).slice(0, 19) + "+09:00") < 15 * 6e4) continue; // 등록 중일 수 있어 15분 기다림
    const x = (o.pricing || [])[0]?.passes?.[0]; const mid = "b" + o.seqMember;
    if (!M[mid] || M[mid].deleted || (o.pricing || []).length !== 1 || (o.pricing[0].passes || []).length !== 1 || !(+x.useNumber > 0)) { warn.push({ k: "새 이용권 확인 필요(자동으로 못 넣음)", d: date, n: M[mid]?.name || o.orderName }); continue; }
    const near = (v: string) => v && Math.abs(Date.parse(v) - Date.parse(date)) <= 3 * 864e5;
    const same = Object.values(P).some((p) => p.mid === mid && +p.total === +x.useNumber && +p.price === +o.salePrice && (near(p.saleDate) || near(p.start) || (p.at && Math.abs(p.at - now) < 3 * 864e5)))
      || Object.values(Y).some((y) => y.mid === mid && +y.amount === +o.paymentAmount && y.type !== "환불" && near(y.date));
    if (same) continue;
    const st = Object.entries(staff).find(([, s]) => s.name && s.name === o.coach?.coachName)?.[0] || "";
    const p: J = { mid, name: o.orderName, kind: "count", use: "lesson", dur: +x.serviceTime || durOf(o.orderName), total: +x.useNumber, pre: 0, start: x.useStartDate, end: x.useEndDate, price: +o.salePrice, list: +o.price, disc: +o.discountAmount || 0, point: +o.usePoint || 0, unpaid: +o.receivables || 0,
      trainer: st, seller: st, fam: [], holds: [], at: now, saleDate: date, saleNo: o.seqOrderInfo, by: "바디코디 자동", log: [{ t: "바디코디에서 자동으로 가져옴", at: date, by: "" }] };
    const pay: J = { mid, pid, mname: M[mid].name, item: o.orderName, amount: +o.paymentAmount, list: +o.price, disc: +o.discountAmount || 0, date, type: KIND[o.orderClassification] || "기타", method: PAYM[(o.payments || [])[0]?.paymentType] || "", staff: st, at: now, from: "바디코디 " + o.seqOrderInfo, note: "" };
    add.push({ pid, pass: p, payId: "bsync_" + seq, pay });
  }
  return { add, warn };
}

// 이용권 남은 횟수 비교(회원·총횟수별). 고치지 않고 차이만 적음
export function passDiff(orders: J[], M: Record<string, J>, P: Record<string, J>, all: Record<string, J>, T: string, NM: number) {
  const { used } = usage(all, T, NM); const A: Record<string, number[]> = {}, B: Record<string, number[]> = {};
  for (const [id, p] of Object.entries(P)) { if (p.kind !== "count" || p.refunded || (p.end || "") < T) continue; const r = +p.total - (used[id] || 0) - (+p.pre || 0); if (r > 0) (A[p.mid + "|" + p.total] ??= []).push(r); }
  for (const o of orders) if (o.orderState === "COMPLETED") for (const x of o.passInfos || []) if (x.serviceType === "APPOINTMENT" && x.status === "AVAILABLE" && +x.remainNumber > 0 && (x.useEndDate || "9") >= T) (B["b" + x.seqMember + "|" + x.useNumber] ??= []).push(+x.remainNumber);
  return [...new Set([...Object.keys(A), ...Object.keys(B)])].map((k) => ({ k, a: (A[k] || []).sort((x, y) => x - y), b: (B[k] || []).sort((x, y) => x - y) }))
    .filter((x) => x.a.join() !== x.b.join()).map((x) => ({ m: x.k.split("|")[0], n: M[x.k.split("|")[0]]?.name || "", total: +x.k.split("|")[1], crm: x.a, bc: x.b }));
}

async function run(dry: boolean, prev: J) {
  const { d: T, m: NM } = kst(); const to = addDay(T, 14);
  const bc = new Body(); await bc.login();
  const rows: J[] = (await bc.json("/manager/reservation/search", { fromDate: T, toDate: to })).reservationList || [];
  const orders: J[] = await bc.json(`/summary/sales/report/orders?fromDate=2024-12-01&toDate=${T}`);
  if (!Array.isArray(orders)) throw new Error("바디코디 판매 자료 형식이 바뀜");
  const [M, P, Y, staff, all, gc] = await Promise.all([docs("members"), docs("passes"), docs("pays"), docs("staff"), docs("sched"), docs("botlog", "&id=like.gcal_2*")]);
  const sales = mergeSales(orders, M, P, Y, staff);
  if (!dry) for (const s of sales.add) { await put("passes", s.pid, s.pass, true); await put("pays", s.payId, s.pay, true); }
  for (const s of sales.add) P[s.pid] = s.pass;
  const S = Object.fromEntries(Object.entries(all).filter(([d]) => d >= T && d <= to));
  const r = mergeSched(rows, S, M, P, staff, gc, T, NM, all);
  const n = Object.keys(r.out).length; if (n > 15) throw new Error("바뀌는 날짜가 너무 많아 멈춤 " + n);
  if (!dry) for (const [d, items] of Object.entries(r.out)) {
    const cur = (await docs("sched", "&id=eq." + d))[d]; // 그 사이 누가 고쳤으면 이번엔 건너뛰고 10분 뒤 다시
    if (JSON.stringify(cur || null) !== JSON.stringify(S[d] || null)) { r.warn.push({ k: "편집 중이라 다음에 반영", d }); continue; }
    await put("sched", d, { ...(cur || {}), items });
  }
  const diff = passDiff(orders, M, P, { ...all, ...Object.fromEntries(Object.entries(r.out).map(([d, items]) => [d, { items }])) }, T, NM);
  const log = [...sales.add.map((s) => ({ k: "이용권 등록", d: s.pay.date, n: s.pay.mname, i: s.pay.item })), ...r.log].map((x) => ({ ...x, at: Date.now() }));
  return { ok: true, at: Date.now(), fails: 0, rows: rows.length, days: n, log: [...(prev.log || []), ...log].slice(-60), now: log, warn: [...sales.warn, ...r.warn], diff };
}

if (import.meta.main) Deno.serve(async (req) => {
  const bot = await botOk(req).catch(() => false); const body: J = await req.json().catch(() => ({})); const dry = bot && !!body.dry;
  const prev: J = (await docs("botlog", "&id=eq.bc_sync").catch(() => ({} as Record<string, J>)))["bc_sync"] || {}; const last = Math.max(prev.at || 0, prev.tried || 0);
  if (!bot && Date.now() - last < 4 * 6e4) return Response.json({ skip: "방금 실행함" });
  // 비밀번호가 틀리면 계정이 잠기지 않게 3번 뒤로는 6시간에 한 번만 시도
  if (!bot && (prev.fails || 0) >= 3 && prev.login && Date.now() - last < 6 * 36e5) return Response.json({ skip: "로그인 실패로 쉬는 중" });
  try {
    const r = await run(dry, prev); if (!dry) await put("botlog", "bc_sync", r);
    return Response.json(bot ? r : { ok: true, rows: r.rows, changed: r.now.length });
  } catch (e) {
    const msg = String((e as Error).message || e).slice(0, 200), login = e instanceof LoginError;
    if (!dry) await put("botlog", "bc_sync", { ...prev, ok: false, tried: Date.now(), err: msg, login, fails: (prev.fails || 0) + 1 }).catch(() => {});
    return Response.json({ ok: false, err: bot ? msg : "실패" }, { status: 500 });
  }
});
