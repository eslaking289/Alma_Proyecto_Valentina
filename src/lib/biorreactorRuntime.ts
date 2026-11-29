import {
  BD,
  CAMPOS,
  METAS,
  NO_DESPEJABLES,
  PRESETS,
  PUB,
  SENS_KEYS,
  SUST,
  VALORES_ILUSTRATIVOS,
  calcular,
  doranPar,
  resolverDespeje,
  sincronizar,
  validar,
  type BioreactorParams,
} from './biorreactorCore';

const SUB_COLORS: Record<string, string> = {
  glucosa: '#f5a524',
  glicerol: '#d9a45b',
  etanol: '#5db7ff',
  metanol: '#b58cff',
  sacarosa: '#f2d36b',
  amoniaco: '#6be0a0',
  otro: '#b8b8b8',
};

const NOMBRES_FLAT: Record<string, string> = {
  coil: 'Serpentín',
  cin: 'Entrada de agua',
  cout: 'Salida de agua',
  support: 'Soportes',
  impeller: 'Impulsor',
  shaft: 'Eje',
  baffle: 'Deflectores',
  medium: 'Medio',
  shell: 'Tanque',
  lid: 'Tapa',
  motor: 'Motor',
  tprobe: 'Sonda T',
  phprobe: 'Sonda pH',
  inlet: 'Entrada de aire',
  outlet: 'Salida de gas',
  drain: 'Drenaje',
};

const GRUPOS = [
  { id: 'geo', titulo: 'Geometría', claves: ['Vw', 'Di', 'Ht', 'De', 'e', 'kpar', 'Dc', 'N', 'L', 'p'] },
  {
    id: 'proc',
    titulo: 'Proceso',
    claves: ['rpm', 'Dimp', 'Np', 'Cmm', 'aire', 'OUR', 'mu', 'Xb', 'Yxs', 'phi', 'Qotros', 'Pvol', 'Qman'],
  },
  {
    id: 'bio',
    titulo: 'Estequiometría: biomasa y sustrato propio',
    claves: ['bAl', 'bBe', 'bDe', 'HcXg', 'sC', 'sH', 'sO', 'sHc'],
  },
  {
    id: 'caldo',
    titulo: 'Propiedades del caldo (opcional; en 0 se usa agua de la base de datos)',
    claves: ['rhob', 'cpb', 'kb', 'mub', 'muwr'],
  },
  { id: 'term', titulo: 'Condiciones térmicas', claves: ['Tobj', 'Tin', 'Tout', 'Rfo', 'Rfi', 'hoC', 'curv'] },
  { id: 'extra', titulo: 'Evaporación y ambiente (opcional)', claves: ['evap', 'Yin', 'amb', 'Uamb', 'Tamb'] },
  { id: 'hid', titulo: 'Hidráulica y bombeo', claves: ['eta', 'SK', 'dz', 'ncir', 'Qdisp'] },
];

const FORMULAS: Record<string, string> = {
  Vw: 'h = 4·Vw/(π·Di²) · ṅO₂ = OUR·Vw/3600',
  Di: 'ho = Nu·k/Di · h = 4·Vw/(π·Di²)',
  Ht: 'h (nivel) ≤ Ht',
  kpar: 'Rpared = De·ln(De/di)/(2k) (solo si el material es Otro)',
  De: 'di = De − 2e · Ao = π·De·L',
  e: 'di = De − 2e · Rpared = De·ln(De/di)/(2k)',
  Dc: 'Lvuelta = √[(π·Dc)² + p²] · De = Re·√(di/Dc)',
  N: 'L = N·Lvuelta',
  L: 'N = L/Lvuelta',
  p: 'p ≥ De · H = (N−1)·p + De',
  rpm: 'P0 = Np·ρ·N³·Dimp⁵ · Re = ρ·N·Dimp²/μ',
  Dimp: 'P0 = Np·ρ·N³·Dimp⁵ · Dimp < 0,7·Di',
  Np: 'P0 = Np·ρ·N³·Dimp⁵ (0 usa el Np del impulsor)',
  Cmm: 'Pg = C·(P0²·N·Dimp³/Qg^0,56)^0,45 o curva Pg/P0 (Doran)',
  aire: 'Qg = vvm·Vw/60000 · Flg = Qg/(N·Dimp³)',
  OUR: 'ṅO₂ = OUR·Vw/3600 · Qmet = YQ/O₂·ṅO₂',
  mu: 'ṅO₂ = (Vw·μ·X/Mx)·(a/y) (método μ·X)',
  Xb: 'ṅO₂ = (Vw·μ·X/Mx)·(a/y) (método μ·X)',
  Yxs: 'y = Yxs·Msust/Mbiom · ΔH = ΔHc(sust) + n·ΔHc(NH₃) − y·M·ΔHc(biom)',
  phi: 'Qagit = φ·Pg',
  Qotros: 'Q = Qmet + Qagit + Qotros − Qevap − Qamb',
  rhob: 'Re = ρ·N·Dimp²/μ',
  cpb: 'Pr = cp·μ/k',
  kb: 'ho = Nu·k/Di',
  mub: 'Re = ρ·N·Dimp²/μ · Pr = cp·μ/k',
  muwr: 'Nu = C·Re^0,62·Pr^0,33·(μ/μw)^0,14',
  Pvol: 'Qagit = φ·Pvol·Vw',
  Qman: 'Q = Qmet + Qagit + Qotros − Qevap − Qamb',
  ncir: 'ṁc = ṁ/ncir · v = 4ṁc/(ρπdi²)',
  Qdisp: 'R = ṁdisp/ṁreq · Tsal,disp = Tent + Q/(ṁdisp·cp)',
  eta: 'Pb = ΔP·(ṁ/ρ)/η',
  SK: 'ΔPloc = ΣK·ρv²/2',
  dz: 'ΔPz = ρ·g·Δz',
  Tobj: 'ΔT1 = Tc − Tsal · ΔT2 = Tc − Tent · ΔTlm',
  Tin: 'ṁ = Q/[cp·(Tsal − Tent)] · ΔTlm',
  Tout: 'ṁ = Q/[cp·(Tsal − Tent)] · ΔTlm',
  Rfo: '1/Uo = … + Rf,o + (De/di)·Rf,i · Rf = 1/hf',
  Rfi: '1/Uo = … + Rf,o + (De/di)·Rf,i · Rf = 1/hf (Doran 9.25; 2,5 kW/m²K → 4 ×10⁻⁴)',
  hoC: 'Nu = C·Re^0,62·Pr^0,33·(μ/μw)^0,14',
  curv: 'hi·(1 + 3,5·di/Dc) · f·[Re·(di/Dc)²]^0,05',
  evap: 'Qevap = Qg·ρgas·(Ysat − Yin)·λ',
  amb: 'Qamb = Uamb·Aparedes·(Tc − Tamb)',
};

const FSEL: Record<string, string> = {
  sustrato: 'ΔHc, C, H, O → balance elemental y ΔH',
  impulsor: 'Np → P0 = Np·ρ·N³·Dimp⁵',
  material: 'k(T) → Rpared = De·ln(De/di)/(2k)',
  metodo: 'Qmet = YQ/O₂·ṅO₂ (YQ/O₂ = −ΔH/a o 460 kJ/mol)',
};

const META_POR_DEFECTO: Record<string, string> = {
  Np: 'Pagit',
  Cmm: 'Pagit',
  hoC: 'ho',
  bAl: 'Qmet',
  bBe: 'Qmet',
  bDe: 'Qmet',
  HcXg: 'Qmet',
  sC: 'Qmet',
  sH: 'Qmet',
  sO: 'Qmet',
  sHc: 'Qmet',
  mu: 'Qmet',
  Xb: 'Qmet',
  curv: 'hi',
  evap: 'Q',
  Yin: 'Q',
  amb: 'Q',
  Uamb: 'Q',
  Tamb: 'Q',
  Vw: 'Qmet',
  Di: 'ho',
  De: 'vel',
  e: 'U',
  kpar: 'U',
  Dc: 'Nteo',
  p: 'Nteo',
  rpm: 'Pagit',
  Dimp: 'Pagit',
  aire: 'Pagit',
  OUR: 'Q',
  Yxs: 'Qmet',
  phi: 'Qagit',
  Qotros: 'Q',
  Pvol: 'Qagit',
  Qman: 'Q',
  rhob: 'Rei',
  cpb: 'caudal',
  kb: 'ho',
  mub: 'Rei',
  muwr: 'ho',
  ncir: 'vel',
  Qdisp: 'caudal',
  eta: 'Pbomba',
  SK: 'dPtot',
  dz: 'dPtot',
  Tobj: 'Areq',
  Tin: 'caudal',
  Tout: 'caudal',
  Rfo: 'U',
  Rfi: 'U',
  Ht: 'Q',
};

const COMPONENTES: Record<string, { nombre: string }> = {
  shell: { nombre: 'Cuerpo del tanque' },
  lid: { nombre: 'Tapa superior' },
  motor: { nombre: 'Motor y reductor' },
  shaft: { nombre: 'Eje de agitación' },
  impeller: { nombre: 'Impulsores' },
  baffle: { nombre: 'Deflectores' },
  medium: { nombre: 'Medio de cultivo' },
  tprobe: { nombre: 'Sensor de temperatura' },
  phprobe: { nombre: 'Sensor de pH' },
  inlet: { nombre: 'Entrada de aire / medio' },
  outlet: { nombre: 'Salida de gas' },
  drain: { nombre: 'Drenaje de fondo' },
  coil: { nombre: 'Serpentín helicoidal' },
  cin: { nombre: 'Entrada del refrigerante' },
  cout: { nombre: 'Salida del refrigerante' },
  support: { nombre: 'Soportes del serpentín' },
};

export function initBiorreactorApp(root: HTMLElement): () => void {
  const $ = <T extends Element = Element>(s: string, r: ParentNode = root) => r.querySelector<T>(s);
  const $$ = <T extends Element = Element>(s: string, r: ParentNode = root) =>
    Array.from(r.querySelectorAll<T>(s));

  const nf = (n: number, d = 2) =>
    Number.isFinite(n)
      ? n.toLocaleString('es-MX', { minimumFractionDigits: d, maximumFractionDigits: d })
      : '—';
  const fmtFlat = (v: number, d = 1) =>
    Number.isFinite(v) ? v.toLocaleString('es-MX', { maximumFractionDigits: d }) : '—';
  const s3 = (x: number) => (Number.isFinite(x) ? String(+Number(x).toPrecision(4)) : '—');
  const fmtIn = (v: number, k: string) =>
    Number.isFinite(v) ? String(Math.round(v * (k === 'N' ? 100 : 1000)) / (k === 'N' ? 100 : 1000)) : '';

  const state = {
    par: sincronizar({ ...VALORES_ILUSTRATIVOS, L: 0 }, 'N'),
    anchor: 'N' as 'N' | 'L',
    view: 'cut',
    labels: true,
    sel: null as string | null,
    paused: false,
    goodPar: sincronizar({ ...VALORES_ILUSTRATIVOS, L: 0 }, 'N'),
    invalid: false,
    calcSubtab: 'calc' as 'calc' | 'sens' | 'ver',
    sensK: 'rpm' as (typeof SENS_KEYS)[number],
  };

  let pend = 0;
  const shown = { bad: new Set<string>(), warn: new Set<string>() };

  function notify(kind: 'bad' | 'warn', list: string[]) {
    const box = document.querySelector('#toasts');
    if (!box) return;
    list.forEach((m) => {
      if (shown[kind].has(m)) return;
      const t = document.createElement('div');
      t.className = 'toast';
      t.dataset.k = kind;
      t.textContent = (kind === 'bad' ? 'Error: ' : 'Aviso: ') + m;
      t.addEventListener('click', () => t.remove());
      box.appendChild(t);
      window.setTimeout(() => t.remove(), kind === 'bad' ? 9000 : 12000);
      while (box.children.length > 4) box.firstChild?.remove();
    });
    shown[kind] = new Set(list);
  }

  function flash(kind: 'bad' | 'warn', msg: string) {
    const box = document.querySelector('#toasts');
    if (!box) return;
    const t = document.createElement('div');
    t.className = 'toast';
    t.dataset.k = kind;
    t.textContent = (kind === 'bad' ? 'Error: ' : 'Aviso: ') + msg;
    t.addEventListener('click', () => t.remove());
    box.appendChild(t);
    window.setTimeout(() => t.remove(), 9000);
  }

  function markSelection() {
    $$('[data-part].sel').forEach((e) => e.classList.remove('sel'));
    if (state.sel) {
      $$(`[data-part="${state.sel}"]`).forEach((e) => e.classList.add('sel'));
    }
    const r = $('[data-readout]');
    if (r) {
      if (state.sel && COMPONENTES[state.sel]) {
        r.textContent = COMPONENTES[state.sel].nombre;
      } else {
        const c = calcular(state.goodPar);
        r.textContent = c.ok
          ? `Ø${nf(state.goodPar.Di, 1)}×${nf(state.goodPar.Ht, 1)} cm · ${nf(state.goodPar.Vw, 0)} L · ${nf(state.goodPar.rpm, 0)} rpm · Q ${nf(c.Q, 0)} W`
          : 'revisa los parámetros';
      }
    }
  }

  function drawFlat() {
    const svg = $<SVGSVGElement>('#flat');
    if (!svg) return;
    const p = state.goodPar;
    const Di = p.Di;
    const Ht = p.Ht;
    const k = Math.min(220 / Di, 320 / Ht);
    const W = Di * k;
    const H = Ht * k;
    const cx = 190;
    const x0 = cx - W / 2;
    const y0 = 76;
    const yb = y0 + H;
    const xr = x0 + W;
    const hl = Math.min(Ht * 0.92, (p.Vw * 1000) / ((Math.PI / 4) * Di * Di)) * k;
    const yl = yb - hl;
    const R = Math.max(6, Math.min((p.Dc / 2) * k, W / 2 - 12));
    const sw = Math.min(5.5, Math.max(2.5, p.De * 0.1 * k));
    const tn = Math.max(1, p.N);
    const ct = Math.min(tn * p.p * k, hl * 0.84);
    const ys = yb - 14;
    const n = Math.ceil(tn * 28);
    const out = xr + 18;
    let d = '';
    for (let i = 0; i <= n; i++) {
      const th = (2 * Math.PI * tn * i) / n;
      d += (i ? 'L' : 'M') + (cx + R * Math.cos(th)).toFixed(1) + ' ' + (ys - (ct * i) / n).toFixed(1);
    }
    const xs = cx + R;
    const ye = ys - ct;
    const xe = cx + R * Math.cos(2 * Math.PI * tn);
    const L: [string, number, number][] = [];
    const ins: string[] = [];
    const ext: string[] = [];
    const a = x0 + W * 0.15;
    const b = x0 + W * 0.85;
    const bw = Math.max(3, W * 0.05);
    const w = Math.max(16, p.Dimp * k);
    const dx = x0 + W * 0.25;

    ins.push(`<rect class="liq" data-part="medium" x="${x0}" y="${yl}" width="${W}" height="${hl}"/>`);
    L.push(['medium', xr, yl + hl * 0.15]);
    ins.push(
      `<rect class="sl" data-part="baffle" x="${x0 + 2}" y="${y0 + 12}" width="${bw}" height="${H - 14}"/><rect class="sl" data-part="baffle" x="${xr - 2 - bw}" y="${y0 + 12}" width="${bw}" height="${H - 14}"/>`
    );
    L.push(['baffle', xr - bw / 2 - 2, y0 + H * 0.3]);
    ins.push(
      `<path class="ln" data-part="support" style="stroke-width:3" d="${[0.25, 0.55, 0.85]
        .map((f) => `M${xs} ${ys - ct * f}H${xr - 2}`)
        .join('')}"/>`
    );
    L.push(['support', xr - 6, ys - ct * 0.55]);
    ins.push(`<path class="coil" data-part="coil" style="stroke-width:${sw}" d="${d}"/><path class="fl" d="${d}"/>`);
    L.push(['coil', xs, ys - ct * 0.4]);
    ins.push(`<path class="ln" data-part="shaft" style="stroke-width:3.5" d="M${cx} ${y0 - 30}V${yb - 24}"/>`);
    L.push(['shaft', cx, y0 - 40]);
    [yb - hl * 0.17, yb - hl * 0.55].forEach((y) =>
      ins.push(
        `<g data-part="impeller"><rect class="sl" x="${cx - w / 2}" y="${y - 3}" width="${w}" height="6"/><path class="ln" d="M${cx - w / 2} ${y - 9}V${y + 9}M${cx + w / 2} ${y - 9}V${y + 9}"/></g>`
      )
    );
    L.push(['impeller', cx + w / 2, yb - hl * 0.55]);
    ins.push(
      `<path class="ln" data-part="inlet" style="stroke-width:3" d="M${a} ${y0 - 40}V${yb - 10}H${cx - 10}M${a - 5} ${y0 - 33}l5 6l5 -6"/>`
    );
    L.push(['inlet', a, y0 + H * 0.35]);
    ins.push(
      `<path class="ln" data-part="tprobe" style="stroke-width:3" d="M${x0 + W * 0.3} ${y0 - 14}V${yl + hl * 0.45}"/><path class="ln" data-part="phprobe" style="stroke-width:3" d="M${x0 + W * 0.4} ${y0 - 14}V${yl + hl * 0.3}"/>`
    );
    L.push(['tprobe', x0 + W * 0.3, yl + hl * 0.2], ['phprobe', x0 + W * 0.4, yl + hl * 0.15]);
    ext.push(
      `<path class="coil" data-part="cin" style="stroke-width:${sw * 0.8}" d="M${xs} ${ys}V${yb - 7}H${out}"/><path class="fl" d="M${xs} ${ys}V${yb - 7}H${out}"/>`
    );
    L.push(['cin', xr + 8, yb - 7]);
    ext.push(
      `<path class="coil" data-part="cout" style="stroke-width:${sw * 0.8}" d="M${xe} ${ye}V${y0 - 18}H${out}"/><path class="fl" d="M${xe} ${ye}V${y0 - 18}H${out}"/>`
    );
    L.push(['cout', xr + 8, y0 - 18]);
    ext.push(
      `<path class="ln" data-part="outlet" style="stroke-width:3" d="M${b} ${y0 - 7}V${y0 - 34}M${b - 5} ${y0 - 28}l5 -6l5 6"/>`
    );
    L.push(['outlet', b, y0 - 30]);
    ext.push(
      `<path class="ln" data-part="drain" style="stroke-width:4" d="M${dx} ${yb}V${yb + 22}"/><circle class="sl" data-part="drain" cx="${dx}" cy="${yb + 28}" r="6"/>`
    );
    L.push(['drain', dx, yb + 16]);
    const top = `<rect class="sl" data-part="lid" x="${x0 - 5}" y="${y0 - 7}" width="${W + 10}" height="7" rx="2"/><rect class="sl" data-part="motor" x="${cx - 20}" y="${y0 - 52}" width="40" height="22" rx="3"/>`;
    L.push(['lid', xr + 5, y0 - 3], ['motor', cx + 20, y0 - 42]);
    const shell = `<rect class="shell" data-part="shell" x="${x0}" y="${y0}" width="${W}" height="${H}" rx="3"/>`;
    L.push(['shell', xr, y0 + H * 0.5]);

    const lx = xr + 38;
    let prev = y0 - 60;
    let lab = '';
    L.sort((m, q) => m[2] - q[2]).forEach(([id, ax, ay]) => {
      const ly = Math.max(prev + 16, ay);
      prev = ly;
      lab += `<path class="ld" d="M${ax} ${ay}L${lx - 5} ${ly - 3}"/><circle cx="${ax}" cy="${ay}" r="1.6" fill="var(--anatomy-mid)"/><text class="lb" data-part="${id}" x="${lx}" y="${ly}">${NOMBRES_FLAT[id]}</text>`;
    });
    svg.style.setProperty('--sub', SUB_COLORS[p.sustrato] || '#f5a524');
    svg.innerHTML = `<g class="in">${ins.join('')}</g>${ext.join('')}${shell}${top}<g class="lbs">${lab}</g>`;
    markSelection();
  }

  function renderKpis() {
    const kpiEl = $('#kpis');
    if (!kpiEl) return;
    const r = calcular(state.goodPar);
    const ok = r.ok;
    const g = (v: number) => (ok ? fmtFlat(v, v < 10 ? 2 : 0) : '—');
    const items: [string, string, string][] = [
      ['Calor a retirar', ok ? g(r.Q) : '—', 'W'],
      ['Longitud del tubo', ok ? g(r.L) : '—', 'm'],
      ['Área instalada', ok ? g(r.A) : '—', 'm²'],
      ['U global', ok ? g(r.U) : '—', 'W/m²K'],
      ['Velocidad del agua', ok ? g(r.vel) : '—', 'm/s'],
      ['Verificación', ok ? (r.A >= r.Areq ? 'Cumple' : 'Revisar') : '—', 'área vs. requerida'],
    ];
    const v = ok && r.Areq ? Math.min(100, (r.A / r.Areq) * 100) : 0;
    const h = items.map(
      (t, i) => `<div class="kpi" data-i="${i + 1}"${i === 5 ? ` style="--v:${v.toFixed(0)}%"` : ''}><span>${t[0]}</span><b>${t[1]}</b><i>${t[2]}</i></div>`
    );
    kpiEl.innerHTML = h[0] + `<div class="kl">${h.slice(1).join('')}</div>`;
  }

  function renderCalc() {
    const box = $('#calc');
    if (!box) return;
    if (state.invalid) {
      const v = validar(state.par);
      box.innerHTML = `<p class="hint">Los cálculos se muestran cuando todos los valores son válidos.</p><ul class="errs">${v.errores.map((e) => `<li>${e.msg}</li>`).join('')}</ul>`;
      return;
    }
    const c = calcular(state.goodPar);
    if (!c.ok) {
      box.innerHTML = `<p class="hint">No fue posible calcular con esta configuración.</p><ul class="errs">${c.errores.map((e) => `<li>${e.msg}</li>`).join('')}</ul>`;
      return;
    }
    const g = c.geo;
    const e = c.est;
    const P = state.goodPar;
    const sus = SUST(P);
    const B = BD.biomasa;
    const s = (x: number) => {
      const t = Number(x).toPrecision(4);
      return t.includes('e') ? t : String(parseFloat(t));
    };
    const R = (k: string, f: string, sub: string, v: string) =>
      `<div class="row"><span class="k">${k}</span><code class="f">${f}<span class="sub">${sub}</span></code><span class="v">${v}</span></div>`;
    const Ms = 12.011 * sus.C + 1.008 * sus.H + 15.999 * sus.O;
    const Ni = P.rpm / 60;
    const Np = P.Np > 0 ? P.Np : BD.impulsores[P.impulsor].Np;
    const base = (c.P0 * c.P0 * Ni * g.Dimp ** 3) / Math.pow(c.Qg, BD.agitacion.e);
    const kO2 = P.metodo === 'o2' ? BD.fermentacion.kJporMolO2 : e.kJmolO2;
    const dTw = P.Tout - P.Tin;
    const w = c.w;
    const cd = c.caldo;
    const nuSub =
      c.Rei >= 3000
        ? `(${s(c.f)}/8)×(${s(c.Rei)} − 1000)×${s(w.Pr)} ÷ [1 + 12,7×√(${s(c.f)}/8)×((${s(w.Pr)})^(2/3) − 1)]`
        : c.Rei < 2300
        ? 'Re < 2300: flujo laminar, Nu = 3,66'
        : '2300 ≤ Re < 3000: mezcla lineal entre 3,66 y Gnielinski(3000)';

    notify('warn', c.verif.filter((x) => !x.ok && x.msg).map((x) => x.msg));
    const pr = (x: number) => nf((x / c.Rtot) * 100, 0) + ' %';

    box.innerHTML = `
      <div class="res">
        <div><span>Calor a retirar</span><b>${s(c.Q)} W</b></div>
        <div><span>Caudal de agua</span><b>${s(c.caudalLmin)} L/min</b></div>
        <div><span>Velocidad en el tubo</span><b>${s(c.vel)} m/s</b></div>
        <div><span>Coeficiente global U</span><b>${s(c.U)} W/(m²·K)</b></div>
        <div><span>Área requerida</span><b>${s(c.Areq)} m²</b></div>
        <div><span>Longitud de tubo</span><b>${s(c.Lreq)} m</b></div>
        <div><span>Vueltas (enteras)</span><b>${c.Nreal}</b></div>
        <div><span>Suficiencia S</span><b>${s(c.S)}</b></div>
      </div>
      <p class="hint">Cada fila muestra la fórmula, la sustitución término a término y el resultado. ΔH negativo = reacción exotérmica; el calor liberado es −ΔH.</p>
      <section><h4>1. Calor metabólico</h4>
        ${R(
          'Oxígeno consumido',
          P.metodo === 'crecimiento' ? 'ṅO₂ = (Vw·μ·X/M_X)·a/y' : 'ṅO₂ = OUR·Vw/3600',
          P.metodo === 'crecimiento'
            ? `${P.Vw / 1000} × ${P.mu}/3600 × ${P.Xb} × 1000 ÷ ${s(e.Mx)} × ${s(e.a)}/${s(e.y)}`
            : `${P.OUR} × ${P.Vw} ÷ 1000 ÷ 3600`,
          `${s(c.mol)} mol/s`
        )}
        ${R('Biomasa formada', 'y = Yxs·Msust/Mbiom', `${P.Yxs} × ${s(Ms)} ÷ ${s(e.Mx)}`, `${s(e.y)} mol`)}
        ${R('CO₂ liberado', 'd = C − y', `${sus.C} − ${s(e.y)}`, `${s(e.d)} mol`)}
        ${R('NH₃ consumido', 'n = δ·y', `${P.bDe} × ${s(e.y)}`, `${s(e.n)} mol`)}
        ${R('H₂O formada', 'e = (H + 3n − αy)/2', `(${sus.H} + 3×${s(e.n)} − ${P.bAl}×${s(e.y)}) ÷ 2`, `${s(e.e)} mol`)}
        ${R('O₂ consumido', 'a = (βy + 2d + e − O)/2', `(${P.bBe}×${s(e.y)} + 2×${s(e.d)} + ${s(e.e)} − ${sus.O}) ÷ 2`, `${s(e.a)} mol`)}
        ${R(
          'Entalpía de reacción',
          'ΔH = ΔHc(sust) + n·ΔHc(NH₃) − y·M·ΔHc(biom)',
          `(${sus.dHc}) + ${s(e.n)}×(${B.dHcNH3}) − ${s(e.y)}×${s(e.Mx)}×(${-P.HcXg})`,
          `${s(e.dH)} kJ/mol`
        )}
        ${R('Calor por mol de O₂', 'YQ/O₂ = −ΔH / a', `−(${s(e.dH)}) ÷ ${s(e.a)}`, `${s(e.kJmolO2)} kJ/mol (Doran: ${BD.fermentacion.kJporMolO2})`)}
        ${R('Calor metabólico', 'Qmet = YQ/O₂·ṅO₂·1000', P.metodo === 'manual' ? `valor dado: ${P.Qman} kW` : `${s(kO2)} × ${s(c.mol)} × 1000`, `${s(c.Qmet)} W`)}
      </section>
      <section><h4>2. Agitación y carga total</h4>
        ${R('Re de agitación', 'Re = ρ·N·Dimp²/μ', `${s(cd.rho)} × ${s(Ni)} × (${s(g.Dimp)})² ÷ ${s(cd.mu)}`, s(c.ReA))}
        ${R('Potencia sin aire', 'P0 = Np·ρ·N³·Dimp⁵', `${Np} × ${s(cd.rho)} × (${s(Ni)})³ × (${s(g.Dimp)})⁵`, `${s(c.P0)} W`)}
        ${R('Caudal de aire', 'Qg = vvm·Vw/1000/60', `${P.aire} × ${P.Vw} ÷ 1000 ÷ 60`, `${s(c.Qg)} m³/s`)}
        ${
          P.Cmm > 0
            ? R('Base de Michel-Miller', 'P0²·N·Dimp³ / Qg^0,56', `(${s(c.P0)})² × ${s(Ni)} × (${s(g.Dimp)})³ ÷ (${s(c.Qg)})^0,56`, s(base)) +
              R('Potencia con aire', 'Pg = C·(base)^0,45', `${P.Cmm} × (${s(base)})^0,45`, `${s(c.Pg)} W`)
            : R('Flg y Pg/P0 (Doran, Fig. 8.32)', 'Flg = Qg/(N·Dimp³); Pg = (Pg/P0)·P0', `Flg = ${s(c.Flg)}; Pg/P0 = ${s(c.razPg)}`, `${s(c.Pg)} W`)
        }
        ${R('Calor de agitación', 'Qagit = φ·P', `${P.phi} × ${s(c.Pagit)}${P.Pvol > 0 ? ' (dada)' : ''}`, `${s(c.Qagit)} W`)}
        ${P.evap ? R('Calor de evaporación', 'Qevap = Qg·ρgas·(Ysat − Yin)·λ', `Qg = ${s(c.Qg)} m³/s, Yin = ${P.Yin}`, `${s(c.Qevap)} W`) : ''}
        ${P.amb ? R('Intercambio con el ambiente', 'Qamb = Uamb·Aparedes·(Tc − Tamb)', `${P.Uamb} × A × (${P.Tobj} − ${P.Tamb})`, `${s(c.Qamb)} W (positivo = pérdida)`) : ''}
        ${R('Carga total de diseño', 'Q = Qmet + Qagit + Qotros − Qevap − Qamb', `${s(c.Qmet)} + ${s(c.Qagit)} + ${s(c.Qotros)} − ${s(c.Qevap)} − ${s(c.Qamb)}`, `${s(c.Q)} W`)}
        ${R('Calentamiento si falla el enfriamiento', 'dT/dt = Q/(M·cp)·3600', `${s(c.Q)} ÷ (${s(c.masa)} × ${s(cd.cp)}) × 3600`, `${s(c.dTdt)} K/h`)}
      </section>
      <section><h4>3. Agua de enfriamiento: caudal y velocidad</h4>
        ${R('Gasto másico', 'ṁ = Q/(cp·ΔTw)', `${s(c.Q)} ÷ (${s(w.cp)} × ${s(dTw)})`, `${s(c.mdot)} kg/s`)}
        ${R('Caudal volumétrico', 'Qv = ṁ/ρ·60000', `${s(c.mdot)} ÷ ${s(w.rho)} × 60000`, `${s(c.caudalLmin)} L/min`)}
        ${R('Diámetro interior', 'di = De − 2e', `${P.De} − 2×${P.e}`, `${s(c.di * 1000)} mm`)}
        ${R('Velocidad', 'v = 4ṁ/(ρ·π·di²)', `4 × ${s(c.mdot)} ÷ (${s(w.rho)} × π × (${s(c.di)})²)`, `${s(c.vel)} m/s (rango 0,5–2,5)`)}
        ${R('Re del agua', 'Re = 4ṁ/(π·di·μ)', `4 × ${s(c.mdot)} ÷ (π × ${s(c.di)} × ${s(w.mu)})`, s(c.Rei))}
        ${R('Pr del agua', 'Pr = μ·cp/k', `${s(w.mu)} × ${s(w.cp)} ÷ ${s(w.k)}`, s(w.Pr))}
        ${R(
          'Factor de fricción',
          c.Rei >= 4000 ? 'f = [0,79·ln(Re) − 1,64]⁻²' : c.Rei <= 2300 ? 'f = 64/Re' : 'interpolación 64/2300 → f(4000)',
          c.Rei >= 4000 ? `[0,79 × ln(${s(c.Rei)}) − 1,64]⁻²` : c.Rei <= 2300 ? `64 ÷ ${s(c.Rei)}` : 'lineal entre ambos',
          s(c.f0)
        )}
        ${R(
          'Factor de fricción en hélice',
          'f = f₀·[Re(di/Dc)²]^0,05 (Ito)',
          c.Ito > 1 ? `${s(c.f0)} × ${s(c.Ito)}` : 'sin corrección (curvatura desactivada o Re bajo)',
          s(c.f)
        )}
        ${R('Caída de presión por fricción', 'ΔP = f·(L/di)·ρ·v²/2', `${s(c.f)} × (${s(c.Linst)} ÷ ${s(c.di)}) × ${s(w.rho)} × (${s(c.vel)})² ÷ 2`, `${s(c.dPfric / 1000)} kPa`)}
        ${R('Pérdidas locales', 'ΔPloc = ΣK·ρv²/2', `${P.SK} × ${s(w.rho)} × (${s(c.vel)})² ÷ 2`, `${s(c.dPloc / 1000)} kPa`)}
        ${R('Elevación', 'ΔPz = ρ·g·Δz', `${s(w.rho)} × 9,80665 × ${P.dz}`, `${s(c.dPel / 1000)} kPa`)}
        ${R('ΔP total', 'ΔPfric + ΔPloc + ΔPz', `${s(c.dPfric / 1000)} + ${s(c.dPloc / 1000)} + ${s(c.dPel / 1000)}`, `${s(c.dPtot / 1000)} kPa`)}
        ${R('Potencia hidráulica de bomba', 'Pb = ΔP·(ṁ/ρ)/η', `${s(c.dPtot)} × (${s(c.mdot)} ÷ ${s(w.rho)}) ÷ ${P.eta}`, `${s(c.Pbomba)} W`)}
      </section>
      <section><h4>4. Coeficientes de transferencia</h4>
        ${R('Nu interior', 'Gnielinski (tubo recto)', nuSub, s(c.Nui))}
        ${R('h interior', 'hi = Nu·k/di·(1 + 3,5·di/Dc)', `${s(c.Nui)} × ${s(w.k)} ÷ ${s(c.di)} × ${s(c.cf)}`, `${s(c.hi)} W/(m²·K)`)}
        ${R('Número de Dean (indicador)', 'De = Re·√(di/Dc)', `${s(c.Rei)} × √(${s(c.di)} ÷ ${s(g.Dc)})`, s(c.Dean))}
        ${R('Temperatura de pared (iterada)', 'Twe = Tc − U·ΔTlm·(Rext+Rf,o)', `${P.Tobj} − ${s(c.U)} × ${s(c.dtlm)} × (${s(c.Rext + c.Rfo)})`, `${s(c.Twe)} °C exterior · ${s(c.Twi)} °C interior`)}
        ${R('Nu exterior (caldo)', 'C·Re^0,62·Pr^0,33·(μ/μw)^0,14', `${P.hoC} × (${s(c.ReA)})^0,62 × (${s(cd.Pr)})^0,33 × ${s(c.visc)}`, s(c.Nuo))}
        ${R('h exterior', 'ho = Nu·k/DT', `${s(c.Nuo)} × ${s(cd.k)} ÷ ${s(g.Di)}`, `${s(c.ho)} W/(m²·K)`)}
        ${R('R interior', 'De/(di·hi)', `${s(g.De)} ÷ (${s(c.di)} × ${s(c.hi)})`, `${s(c.Rint)} m²·K/W (${pr(c.Rint)})`)}
        ${R(
          `R pared (${BD.materiales[P.material].nombre}, k a ${s((c.Twe + c.Twi) / 2)} °C = ${s(c.kp)})`,
          'De·ln(De/di)/(2k)',
          `${s(g.De)} × ln(${s(g.De)} ÷ ${s(c.di)}) ÷ (2 × ${s(c.kp)})`,
          `${s(c.Rpar)} m²·K/W (${pr(c.Rpar)})`
        )}
        ${R('R exterior', '1/ho', `1 ÷ ${s(c.ho)}`, `${s(c.Rext)} m²·K/W (${pr(c.Rext)})`)}
        ${R('Coeficiente global', '1/Uo = suma de resistencias', `1 ÷ (${s(c.Rint)} + ${s(c.Rpar)} + ${s(c.Rext)} + ${s(c.Rfo + (g.De / c.di) * c.Rfi)} ensuciamiento)`, `${s(c.U)} W/(m²·K)`)}
      </section>
      <section><h4>5. Diseño del serpentín</h4>
        ${R('Diferencias en extremos', 'ΔT1 = Tc − Tsal; ΔT2 = Tc − Tent', `${P.Tobj} − ${P.Tout};  ${P.Tobj} − ${P.Tin}`, `${s(c.dT1)} K y ${s(c.dT2)} K`)}
        ${R('Media logarítmica', 'ΔTlm = (ΔT2 − ΔT1)/ln(ΔT2/ΔT1)', `(${s(c.dT2)} − ${s(c.dT1)}) ÷ ln(${s(c.dT2)} ÷ ${s(c.dT1)})`, `${s(c.dtlm)} K`)}
        ${R('Área requerida', 'Ao = Q/(Uo·ΔTlm)', `${s(c.Q)} ÷ (${s(c.U)} × ${s(c.dtlm)})`, `${s(c.Areq)} m²`)}
        ${R('Longitud requerida', 'L = Ao/(π·De)', `${s(c.Areq)} ÷ (π × ${s(g.De)})`, `${s(c.Lreq)} m`)}
        ${R('Longitud de una vuelta', '√[(π·Dc)² + p²]', `√[(π × ${s(g.Dc)})² + (${s(g.p)})²]`, `${s(c.Lvuelta)} m`)}
        ${R('Vueltas teóricas y reales', 'N = L/Lvuelta; Nreal = ⌈N⌉', `${s(c.Lreq)} ÷ ${s(c.Lvuelta)}`, `${s(c.Nteo)} → ${c.Nreal}`)}
        ${R('Longitud y área instaladas', 'Linst = Nreal·Lvuelta; Ainst = π·De·Linst', `${c.Nreal} × ${s(c.Lvuelta)};  π × ${s(g.De)} × ${s(c.Linst)}`, `${s(c.Linst)} m · ${s(c.Ainst)} m²`)}
        ${R('Capacidad y suficiencia', 'Qcap = Uo·Ainst·ΔTlm; S = Qcap/Q', `${s(c.U)} × ${s(c.Ainst)} × ${s(c.dtlm)};  ÷ ${s(c.Q)}`, `${s(c.Qcap)} W · S = ${s(c.S)}`)}
        ${R('Altura del serpentín', 'H = (Nreal − 1)·p + De', `(${c.Nreal} − 1) × ${s(g.p)} + ${s(g.De)}`, `${s(c.Hserp * 100)} cm (nivel ${s(g.Hl * 100)} cm)`)}
        ${R('Serpentín actual del panel', 'A = π·De·L', `π × ${s(g.De)} × ${s(c.L)}`, `${s(c.A)} m²`)}
        <p class="status" data-s="${c.suficiente && !c.warn.length ? 'coherente' : c.suficiente ? 'revisar' : 'inconsistente'}">${c.suficiente ? 'El serpentín actual alcanza el área requerida.' : 'El serpentín actual es insuficiente.'}</p>
        <button class="btn" id="btnApply" type="button" style="margin-top:10px">Usar las vueltas calculadas</button>
        ${c.warn.length ? `<ul class="errs">${c.warn.map((m) => `<li>${m}</li>`).join('')}</ul>` : ''}
      </section>
      <section><h4>6. Verificaciones de congruencia</h4>
        <ul class="chk">${c.verif.map((x) => `<li data-ok="${x.ok}"><b>${x.ok ? '✓' : '✗'}</b> ${x.t} <span>${x.v}</span></li>`).join('')}</ul>
      </section>
      <details><summary>Base de datos local (sin internet)</summary>
        <p class="hint">${BD.agua.fuente}. Columnas: T °C · ρ kg/m³ · cp J/(kg·K) · k W/(m·K) · μ Pa·s</p>
        <div class="dbt">${BD.agua.filas.map((r) => `<code>${r[0]} · ${r[1]} · ${r[2]} · ${r[3]} · ${r[4]}</code>`).join('')}</div>
        <p class="hint">${BD.materiales.fuente}</p>
        <div class="dbt">${['ss316', 'ss304', 'cobre', 'acero'].map((m) => `<code>${BD.materiales[m].nombre}: ${(BD.materiales[m].kT as number[][]).map((x) => `${x[0]} K → ${x[1]}`).join(' · ')}</code>`).join('')}</div>
      </details>
      <details open><summary>Supuestos y fuentes</summary><ul class="sup">
        <li>Estado estacionario: el serpentín retira Qmet + Qagit + Qotros. El caldo se trata como agua a la temperatura del cultivo, mezclado; μw se evalúa a la temperatura de pared iterada y k de la pared depende de esa temperatura.</li>
        <li>Correlaciones del lado del agua de tubo recto (Gnielinski); la curvatura de la hélice se corrige con 1 + 3,5·di/Dc (Jeschke) y la fricción con Ito cuando «curvatura» = 1.</li>
        <li>h exterior: Nu = 0,9·Re^0,62·Pr^0,33 con Re del impulsor, Doran Ec. 9.36 (±20 % sin aire; Doran advierte que no se desarrolló para fermentadores).</li>
        <li>Bombeo: potencia hidráulica estimada, no sustituye la curva de la bomba. Se omiten: cinética de Monod y OTR, balance transitorio completo, evaporación y pérdidas al ambiente son opcionales.</li>
        <li>Fuentes locales: agua (${BD.agua.fuente}); materiales (${BD.materiales.fuente}); sustratos (${BD.sustratos.fuente}); impulsores (${BD.impulsores.fuente}); agitación con aire (${BD.agitacion.fuente}).</li>
      </ul></details>`;

    $('#btnApply')?.addEventListener('click', () => {
      setParametros({ N: Math.min(400, Math.max(1, c.Nreal)) });
    });
  }

  function sensRange() {
    const k = state.sensK;
    const p = state.goodPar;
    const c = Number(p[k]) || 0;
    let lo = c * 0.5;
    let hi = c * 1.5;
    if (k === 'Tin') {
      lo = c - 8;
      hi = Math.min(c + 8, p.Tout - 0.5);
    } else if (c === 0) {
      lo = CAMPOS[k].min;
      hi = Math.min(CAMPOS[k].max, CAMPOS[k].min + 20);
    }
    const sK = $<HTMLSelectElement>('#sK');
    const sMin = $<HTMLInputElement>('#sMin');
    const sMax = $<HTMLInputElement>('#sMax');
    if (sK) sK.value = k;
    if (sMin) sMin.value = String(+lo.toPrecision(4));
    if (sMax) sMax.value = String(+hi.toPrecision(4));
  }

  function drawSens() {
    const k = state.sensK;
    const sMin = $<HTMLInputElement>('#sMin');
    const sMax = $<HTMLInputElement>('#sMax');
    const ch = $('#sChart');
    if (!sMin || !sMax || !ch) return;
    const lo = parseFloat(sMin.value.replace(',', '.'));
    const hi = parseFloat(sMax.value.replace(',', '.'));
    if (!(hi > lo)) {
      ch.innerHTML = '<p class="hint">Escribe un rango válido (máx > mín).</p>';
      return;
    }
    const xs: number[] = [];
    const A: number[] = [];
    const U: number[] = [];
    for (let i = 0; i <= 24; i++) {
      const x = lo + ((hi - lo) * i) / 24;
      const r = calcular({ ...state.goodPar, [k]: x }, { sinGeom: true });
      xs.push(x);
      A.push(r.ok ? r.Areq : NaN);
      U.push(r.ok ? r.U : NaN);
    }
    if (!A.some(Number.isFinite)) {
      ch.innerHTML = '<p class="hint">Sin resultados válidos en ese rango.</p>';
      return;
    }
    const W = 520;
    const H = 260;
    const m = { l: 56, r: 56, t: 14, b: 40 };
    const pw = W - m.l - m.r;
    const ph = H - m.t - m.b;
    const ext = (a: number[]): [number, number] => {
      const v = a.filter(Number.isFinite);
      let l = Math.min(...v);
      let h = Math.max(...v);
      if (h - l < 1e-9 * Math.abs(h || 1)) {
        l -= 1;
        h += 1;
      }
      const d = (h - l) * 0.08;
      return [l - d, h + d];
    };
    const [a0, a1] = ext(A);
    const [u0, u1] = ext(U);
    const X = (v: number) => m.l + ((v - lo) / (hi - lo)) * pw;
    const YA = (v: number) => m.t + ph - ((v - a0) / (a1 - a0)) * ph;
    const YU = (v: number) => m.t + ph - ((v - u0) / (u1 - u0)) * ph;
    const path = (a: number[], Y: (v: number) => number, col: string) => {
      let d = '';
      let on = false;
      a.forEach((v, i) => {
        if (!Number.isFinite(v)) {
          on = false;
          return;
        }
        d += (on ? 'L' : 'M') + X(xs[i]).toFixed(1) + ' ' + Y(v).toFixed(1);
        on = true;
      });
      return `<path d="${d}" fill="none" stroke="${col}" stroke-width="2.2"/>`;
    };
    let g = '';
    for (let i = 0; i <= 5; i++) {
      const y = m.t + (ph * i) / 5;
      g += `<line x1="${m.l}" x2="${m.l + pw}" y1="${y}" y2="${y}" stroke="currentColor" opacity=".15"/>
        <text x="${m.l - 6}" y="${y + 4}" text-anchor="end" font-size="11" fill="currentColor">${s3(a1 - ((a1 - a0) * i) / 5)}</text>
        <text x="${m.l + pw + 6}" y="${y + 4}" font-size="11" fill="currentColor" opacity=".75">${s3(u1 - ((u1 - u0) * i) / 5)}</text>
        <text x="${m.l + (pw * i) / 5}" y="${H - m.b + 16}" text-anchor="middle" font-size="11" fill="currentColor">${s3(lo + ((hi - lo) * i) / 5)}</text>`;
    }
    ch.innerHTML = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" role="img" aria-label="Gráfica de sensibilidad de ${CAMPOS[k].etiqueta}">${g}${path(A, YA, 'var(--anatomy-blue,#2f80ed)')}${path(U, YU, 'var(--anatomy-red,#e5533d)')}<text x="${m.l + pw / 2}" y="${H - 4}" text-anchor="middle" font-size="12" fill="currentColor">${CAMPOS[k].etiqueta} (${CAMPOS[k].unidad})</text></svg>
      <p class="hint"><b style="color:var(--anatomy-blue,#2f80ed)">━</b> Área requerida (m², eje izq.) · <b style="color:var(--anatomy-red,#e5533d)">━</b> U (W/m²·K, eje der.). Los huecos son combinaciones inválidas.</p>`;
  }

  function renderSens() {
    const box = $('#sens');
    if (!box) return;
    if (!box.firstChild) {
      box.innerHTML = `<p class="hint">Efecto de una variable sobre el área requerida y U. Las demás se mantienen en los valores del panel Parámetros.</p>
        <div class="vrow">
          <label for="sK" class="sr-only">Variable de sensibilidad</label>
          <select id="sK">${SENS_KEYS.map((k) => `<option value="${k}">${CAMPOS[k].etiqueta} (${CAMPOS[k].unidad})</option>`).join('')}</select>
          <span class="vrange">
            <label for="sMin">mín</label>
            <input id="sMin" type="text" inputmode="decimal" size="7">
            <label for="sMax">máx</label>
            <input id="sMax" type="text" inputmode="decimal" size="7">
          </span>
        </div>
        <div id="sChart"></div>`;
      const sK = $<HTMLSelectElement>('#sK');
      const sMin = $<HTMLInputElement>('#sMin');
      const sMax = $<HTMLInputElement>('#sMax');
      if (sK) {
        sK.addEventListener('change', () => {
          state.sensK = sK.value as (typeof SENS_KEYS)[number];
          sensRange();
          drawSens();
        });
      }
      sMin?.addEventListener('input', drawSens);
      sMax?.addEventListener('input', drawSens);
      sensRange();
    }
    drawSens();
  }

  function renderVer() {
    const box = $('#ver');
    if (!box) return;
    const r = calcular(doranPar(), { sinGeom: true });
    const rows = PUB.map(([, et, u, pub, f]) => {
      const v = r.ok ? f(r) : NaN;
      const d = ((v - pub) / pub) * 100;
      const col =
        Math.abs(d) < 10
          ? 'var(--anatomy-green,#2fa36b)'
          : Math.abs(d) < 25
          ? '#d9a441'
          : 'var(--anatomy-red,#e5533d)';
      return `<tr><td>${et} (${u})</td><td>${pub}</td><td>${s3(v)}</td><td style="color:${col};font-weight:600">${Number.isFinite(d) ? (d > 0 ? '+' : '') + d.toFixed(1) + ' %' : '—'}</td></tr>`;
    }).join('');
    box.innerHTML = `<h4>Verificación: Problema 9.13 (Doran, 2013)</h4>
      <p class="hint">Se calcula siempre con los datos del enunciado, sin tocar tus parámetros. Diferencias por tablas de agua, constantes de h exterior y correlaciones son esperables.</p>
      <table class="vt"><thead><tr><th>Magnitud</th><th>Publicado</th><th>Calculado</th><th>Diferencia</th></tr></thead><tbody>${rows}</tbody></table>
      <h4 style="margin-top:16px">Casos precargados</h4>
      <div class="vrow">
        <label for="pK" class="sr-only">Caso precargado</label>
        <select id="pK">${PRESETS.map((p, i) => `<option value="${i}">${p.n}</option>`).join('')}</select>
        <button class="btn" id="btnPre" type="button">Cargar en el panel</button>
      </div>`;
    $('#btnPre')?.addEventListener('click', () => {
      const sel = $<HTMLSelectElement>('#pK');
      const idx = sel ? Number(sel.value) : 0;
      const preset = PRESETS[idx] || PRESETS[0];
      setParametros({ ...VALORES_ILUSTRATIVOS, ...preset.p, L: 0 });
      setCalcSubtab('calc');
    });
  }

  function setCalcSubtab(t: 'calc' | 'sens' | 'ver') {
    state.calcSubtab = t;
    $$<HTMLButtonElement>('[data-subtab]').forEach((b) =>
      b.setAttribute('aria-pressed', b.dataset.subtab === t ? 'true' : 'false')
    );
    const calcEl = $<HTMLElement>('#calc');
    const sensEl = $<HTMLElement>('#sens');
    const verEl = $<HTMLElement>('#ver');
    if (calcEl) calcEl.hidden = t !== 'calc';
    if (sensEl) sensEl.hidden = t !== 'sens';
    if (verEl) verEl.hidden = t !== 'ver';
    if (t === 'sens') renderSens();
    if (t === 'ver') renderVer();
  }

  function applyParams() {
    state.par.T0 = state.par.Tobj + 5;
    const v = validar(state.par);
    $$('.err').forEach((e) => (e.textContent = ''));
    $$('.field').forEach((f) => f.classList.remove('bad', 'warn'));
    const mark = (list: { campo: string; msg: string }[], cls: string) =>
      list.forEach((e) => {
        const el = $(`#e-${e.campo}`);
        if (el && !el.textContent) {
          el.textContent = e.msg;
          (el as HTMLElement).dataset.kind = cls;
        }
        $(`.field[data-k="${e.campo}"]`)?.classList.add(cls);
      });
    mark(v.avisos, 'warn');
    mark(v.errores, 'bad');
    notify('bad', v.errores.map((e) => e.msg));
    const banner = $<HTMLElement>('#banner');
    if (v.errores.length) {
      if (banner) {
        banner.hidden = false;
        banner.textContent = `Hay ${v.errores.length} ${v.errores.length === 1 ? 'valor' : 'valores'} por corregir. La ilustración conserva la última configuración válida y los cálculos esperan.`;
      }
      state.invalid = true;
    } else {
      if (banner) banner.hidden = true;
      state.invalid = false;
      state.goodPar = { ...state.par };
      drawFlat();
      renderKpis();
    }
    renderCalc();
    if (state.calcSubtab === 'sens') renderSens();
    if (state.calcSubtab === 'ver') renderVer();
  }

  function schedule() {
    if (!pend) {
      pend = requestAnimationFrame(() => {
        pend = 0;
        applyParams();
      });
    }
  }

  function onType(k: string, raw: string) {
    const v = Number(String(raw).trim().replace(',', '.'));
    const par: BioreactorParams = { ...state.par, [k]: raw === '' ? NaN : v };
    if (k === 'L') state.anchor = 'L';
    else if (k === 'N') state.anchor = 'N';
    if (Number.isFinite(par.Dc) && Number.isFinite(par.p) && par.Dc > 0 && par.p > 0) {
      if (k === 'L' || (state.anchor === 'L' && k !== 'N')) {
        if (Number.isFinite(par.L)) par.N = sincronizar(par, 'L').N;
      } else if (Number.isFinite(par.N)) {
        par.L = sincronizar(par, 'N').L;
      }
    }
    state.par = par;
    for (const o of ['N', 'L'] as const) {
      if (o !== k) {
        const inp = $<HTMLInputElement>(`#n-${o}`);
        if (inp && Number.isFinite(par[o])) inp.value = fmtIn(par[o] as number, o);
      }
    }
    schedule();
  }

  function buildForm() {
    const form = $('#form');
    if (!form) return;
    const sel = (k: string, et: string, o: Record<string, any>) =>
      `<div class="field"><label for="s-${k}">${et}</label>${FSEL[k] ? `<code class="pf">${FSEL[k]}</code>` : ''}<div class="inp"><select id="s-${k}" data-s="${k}">${Object.entries(o)
        .filter(([id]) => id !== 'fuente' && id !== 'estado')
        .map(([id, x]) => `<option value="${id}"${state.par[k] === id ? ' selected' : ''}>${x.nombre}</option>`)
        .join('')}</select></div></div>`;

    form.innerHTML =
      GRUPOS.map(
        (g) =>
          `<fieldset><legend>${g.titulo}</legend>${g.claves
            .map((k) => {
              const c = CAMPOS[k];
              const note =
                k === 'L'
                  ? `<span class="note">Se calcula con L = N·√[(π·Dc)² + p²]. También puedes escribirla y se ajustan las vueltas.</span>`
                  : k === 'Vw'
                  ? `<span class="note">Volumen de trabajo; el nivel de líquido sale de Vw y Di.</span>`
                  : '';
              return `<div class="field" data-k="${k}"><label for="n-${k}">${c.etiqueta}</label>${FORMULAS[k] ? `<code class="pf">${FORMULAS[k]}</code>` : ''}<div class="inp"><input id="n-${k}" type="text" inputmode="decimal" autocomplete="off" value="${fmtIn(state.par[k] as number, k)}" data-k="${k}"><span class="u">${c.unidad}</span>${NO_DESPEJABLES.includes(k) ? '' : `<button class="dsp" type="button" data-d="${k}" aria-expanded="false" title="Despejar este dato a partir de un resultado conocido">⇄ despejar</button>`}</div>${note}<div class="err" id="e-${k}" role="alert"></div><div class="dpanel" id="dp-${k}" hidden></div></div>`;
            })
            .join('')}</fieldset>`
      ).join('') +
      `<fieldset><legend>Materiales y método</legend>${sel('sustrato', 'Sustrato', BD.sustratos)}${sel('impulsor', 'Tipo de impulsor', BD.impulsores)}${sel('material', 'Material de la pared', BD.materiales)}${sel('metodo', 'Método de calor metabólico', BD.metodos)}</fieldset>` +
      '<button class="btn" id="btnCalc" type="button">Ver cálculos detallados</button>';

    $$<HTMLInputElement>('#form input[type=text]').forEach((i) =>
      i.addEventListener('input', () => onType(i.dataset.k || '', i.value))
    );
  }

  function abrirDespeje(k: string) {
    const box = $<HTMLElement>(`#dp-${k}`);
    const btn = $<HTMLButtonElement>(`.dsp[data-d="${k}"]`);
    if (!box || !btn) return;
    if (!box.hidden) {
      box.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
      return;
    }
    const m0 = META_POR_DEFECTO[k] || 'Q';
    box.innerHTML = `<p class="hint">Escribe el resultado que debe cumplirse y se calcula ${CAMPOS[k].etiqueta.toLowerCase()} con los demás datos.</p>
      <label>Resultado que debe cumplirse<select class="dmeta">${METAS.map((m) => `<option value="${m.id}"${m.id === m0 ? ' selected' : ''}>${m.et} (${m.u})</option>`).join('')}</select></label>
      <div class="inp"><input class="dval" type="text" inputmode="decimal" autocomplete="off" placeholder="valor"><span class="u dunit"></span></div>
      <details><summary>Intervalo de búsqueda (opcional)</summary><div class="inp"><input class="dlo" type="text" inputmode="decimal" placeholder="${CAMPOS[k].min}"><input class="dhi" type="text" inputmode="decimal" placeholder="${CAMPOS[k].max}"></div></details>
      <button class="btn dgo" type="button" data-d="${k}">Despejar</button><div class="dout" role="status"></div>`;
    const metaSel = box.querySelector<HTMLSelectElement>('.dmeta');
    const unitEl = box.querySelector<HTMLElement>('.dunit');
    const updateUnit = () => {
      if (metaSel && unitEl) unitEl.textContent = METAS.find((m) => m.id === metaSel.value)?.u || '';
    };
    metaSel?.addEventListener('change', updateUnit);
    updateUnit();
    box.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    box.querySelector<HTMLInputElement>('.dval')?.focus();
  }

  function correrDespeje(k: string) {
    const box = $<HTMLElement>(`#dp-${k}`);
    if (!box) return;
    const out = box.querySelector<HTMLElement>('.dout');
    if (!out) return;
    const num = (sel: string) => {
      const inp = box.querySelector<HTMLInputElement>(sel);
      const t = (inp?.value || '').trim().replace(',', '.');
      return t === '' ? NaN : Number(t);
    };
    const metaVal = box.querySelector<HTMLSelectElement>('.dmeta')?.value || 'Q';
    const r = resolverDespeje(state.par, k, metaVal, num('.dval'), num('.dlo'), num('.dhi'));
    if (!r.ok) {
      out.innerHTML = `<p class="status" data-s="inconsistente">${r.msg}</p>`;
      flash('bad', r.msg);
      return;
    }
    const f = (v: number) => String(parseFloat(Number(v).toPrecision(5)));
    out.innerHTML = `<p class="status" data-s="coherente">${r.campo.etiqueta} = <b>${f(r.x)} ${r.campo.unidad}</b> (comprobación: ${f(r.comprobado)} ${r.meta.u}).</p>
      ${r.redondeo ? `<p class="hint">Se redondeó hacia arriba a un número entero.</p>` : ''}
      ${r.soluciones > 1 ? `<p class="hint">Hay ${r.soluciones} soluciones; se muestra la menor.</p>` : ''}
      <button class="btn duse" type="button" data-d="${k}" data-v="${Number(f(r.x))}">Usar este valor</button>`;
  }

  function setParametros(obj: Partial<BioreactorParams>) {
    const merged: BioreactorParams = { ...state.par };
    for (const [key, value] of Object.entries(obj)) {
      if (value !== undefined) merged[key] = value;
    }
    state.par = sincronizar(merged, obj && 'L' in obj && !('N' in obj) ? 'L' : 'N');
    buildForm();
    applyParams();
  }

  buildForm();
  applyParams();
  setCalcSubtab('calc');

  const formEl = $('#form');
  const onFormChange = (ev: Event) => {
    const x = (ev.target as Element)?.closest('select[data-s]') as HTMLSelectElement | null;
    if (x && x.dataset.s) {
      state.par[x.dataset.s] = x.value;
      schedule();
    }
  };
  const onFormClick = (ev: Event) => {
    const target = ev.target as Element;
    if (target.closest('#btnCalc')) {
      setCalcSubtab('calc');
      $('#calc')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    const b = target.closest('button[data-d]') as HTMLButtonElement | null;
    if (!b) return;
    const k = b.dataset.d || '';
    if (b.classList.contains('dsp')) abrirDespeje(k);
    else if (b.classList.contains('dgo')) correrDespeje(k);
    else if (b.classList.contains('duse')) setParametros({ [k]: Number(b.dataset.v) });
  };
  const onFormKeydown = (ev: Event) => {
    const ke = ev as KeyboardEvent;
    const target = ke.target as Element;
    if (ke.key === 'Enter' && target.matches('.dval,.dlo,.dhi')) {
      ke.preventDefault();
      const dp = target.closest('.dpanel');
      if (dp) correrDespeje(dp.id.slice(3));
    }
  };

  formEl?.addEventListener('change', onFormChange);
  formEl?.addEventListener('click', onFormClick);
  formEl?.addEventListener('keydown', onFormKeydown);

  const subtabButtons = $$<HTMLButtonElement>('[data-subtab]');
  const onSubtabClick = (ev: Event) => {
    const b = ev.currentTarget as HTMLButtonElement;
    const t = (b.dataset.subtab as 'calc' | 'sens' | 'ver') || 'calc';
    setCalcSubtab(t);
  };
  subtabButtons.forEach((b) => b.addEventListener('click', onSubtabClick));

  const viewButtons = $$<HTMLButtonElement>('[data-view]');
  const onViewClick = (ev: Event) => {
    const b = ev.currentTarget as HTMLButtonElement;
    const v = b.dataset.view || 'cut';
    state.view = v;
    viewButtons.forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    const flat = $('#flat');
    if (flat) (flat as HTMLElement).dataset.view = v;
  };
  viewButtons.forEach((b) => b.addEventListener('click', onViewClick));

  const btnLabels = $('#btnLabels');
  const onLabelsClick = () => {
    state.labels = !state.labels;
    btnLabels?.setAttribute('aria-pressed', String(state.labels));
    $('#flat')?.classList.toggle('nolab', !state.labels);
  };
  btnLabels?.addEventListener('click', onLabelsClick);

  const btnPause = $('#btnPause');
  const onPauseClick = () => {
    state.paused = !state.paused;
    btnPause?.setAttribute('aria-pressed', String(state.paused));
    if (btnPause) btnPause.textContent = state.paused ? 'Reanudar' : 'Pausar';
    $('#flat')?.classList.toggle('paused', state.paused);
  };
  btnPause?.addEventListener('click', onPauseClick);

  const btnReset = $('#btnReset');
  const onResetClick = () => {
    state.par = sincronizar({ ...VALORES_ILUSTRATIVOS, L: 0 }, 'N');
    state.anchor = 'N';
    buildForm();
    applyParams();
  };
  btnReset?.addEventListener('click', onResetClick);

  const flatSvg = $('#flat');
  const onFlatClick = (ev: Event) => {
    const t = (ev.target as Element)?.closest('[data-part]') as HTMLElement | null;
    if (!t) return;
    const id = t.dataset.part || null;
    state.sel = id === state.sel ? null : id;
    markSelection();
  };
  flatSvg?.addEventListener('click', onFlatClick);

  (window as unknown as { BiorreactorApp?: unknown }).BiorreactorApp = {
    getParametros: () => ({ ...state.goodPar }),
    setParametros,
    resultados: () => calcular(state.goodPar),
  };

  return () => {
    if (pend) cancelAnimationFrame(pend);
    formEl?.removeEventListener('change', onFormChange);
    formEl?.removeEventListener('click', onFormClick);
    formEl?.removeEventListener('keydown', onFormKeydown);
    subtabButtons.forEach((b) => b.removeEventListener('click', onSubtabClick));
    viewButtons.forEach((b) => b.removeEventListener('click', onViewClick));
    btnLabels?.removeEventListener('click', onLabelsClick);
    btnPause?.removeEventListener('click', onPauseClick);
    btnReset?.removeEventListener('click', onResetClick);
    flatSvg?.removeEventListener('click', onFlatClick);
  };
}
