import {
  BD,
  CAMPOS,
  METAS,
  NO_DESPEJABLES,
  VALORES_ILUSTRATIVOS,
  calcular,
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
  { id: 'proc', titulo: 'Proceso', claves: ['rpm', 'Dimp', 'aire', 'OUR', 'Yxs', 'phi', 'Qotros', 'Pvol', 'Qman'] },
  { id: 'caldo', titulo: 'Propiedades del caldo (opcional; en 0 se usa agua de la base de datos)', claves: ['rhob', 'cpb', 'kb', 'mub', 'muwr'] },
  { id: 'term', titulo: 'Condiciones térmicas', claves: ['Tobj', 'Tin', 'Tout', 'Rfo', 'Rfi'] },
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
  aire: 'Qg = vvm·Vw/60000 · Pg = 0,706·(P0²·N·Dimp³/Qg^0,56)^0,45',
  OUR: 'ṅO₂ = OUR·Vw/3600 · Qmet = YQ/O₂·ṅO₂',
  Yxs: 'y = Yxs·Msust/Mbiom · ΔH = ΔHc(sust) + n·ΔHc(NH₃) − y·M·ΔHc(biom)',
  phi: 'Qagit = φ·Pg',
  Qotros: 'Q = Qmet + Qagit + Qotros',
  rhob: 'Re = ρ·N·Dimp²/μ',
  cpb: 'Pr = cp·μ/k',
  kb: 'ho = Nu·k/Di',
  mub: 'Re = ρ·N·Dimp²/μ · Pr = cp·μ/k',
  muwr: 'Nu = 0,9·Re^0,62·Pr^0,33·(μ/μw)^0,14',
  Pvol: 'Qagit = φ·Pvol·Vw',
  Qman: 'Q = Qmet + Qagit + Qotros',
  ncir: 'ṁc = ṁ/ncir · v = 4ṁc/(ρπdi²)',
  Qdisp: 'R = ṁdisp/ṁreq · Tsal,disp = Tent + Q/(ṁdisp·cp)',
  eta: 'Pb = ΔP·(ṁ/ρ)/η',
  SK: 'ΔPloc = ΣK·ρv²/2',
  dz: 'ΔPz = ρ·g·Δz',
  Tobj: 'ΔT1 = Tc − Tsal · ΔT2 = Tc − Tent · ΔTlm',
  Tin: 'ṁ = Q/[cp·(Tsal − Tent)] · ΔTlm',
  Tout: 'ṁ = Q/[cp·(Tsal − Tent)] · ΔTlm',
  Rfo: '1/Uo = … + Rf,o + (De/di)·Rf,i · Rf = 1/hf',
  Rfi: '1/Uo = … + Rf,o + (De/di)·Rf,i · Rf = 1/hf (Doran 9.25)',
};

const FSEL: Record<string, string> = {
  sustrato: 'ΔHc, C, H, O → balance elemental y ΔH',
  impulsor: 'Np → P0 = Np·ρ·N³·Dimp⁵',
  material: 'k(T) → Rpared = De·ln(De/di)/(2k)',
  metodo: 'Qmet = YQ/O₂·ṅO₂ (YQ/O₂ = −ΔH/a o 460 kJ/mol)',
};

const META_POR_DEFECTO: Record<string, string> = {
  Vw: 'Qmet', Di: 'ho', De: 'vel', e: 'U', kpar: 'U', Dc: 'Nteo', p: 'Nteo',
  rpm: 'Pagit', Dimp: 'Pagit', aire: 'Pagit', OUR: 'Q', Yxs: 'Qmet', phi: 'Qagit',
  Qotros: 'Q', Pvol: 'Qagit', Qman: 'Q', rhob: 'Rei', cpb: 'caudal', kb: 'ho',
  mub: 'Rei', muwr: 'ho', ncir: 'vel', Qdisp: 'caudal', eta: 'Pbomba', SK: 'dPtot',
  dz: 'dPtot', Tobj: 'Areq', Tin: 'caudal', Tout: 'caudal', Rfo: 'U', Rfi: 'U', Ht: 'Q',
};

const COMPONENTES: Record<string, { nombre: string; funcion: string; descripcion: string; material: string; importancia: string; params: string[] }> = {
  shell: {
    nombre: 'Cuerpo del tanque',
    funcion: 'Contener el medio de cultivo y resistir la presión de operación y de esterilización.',
    descripcion: 'Cilindro vertical de pared lisa y fondo plano con acabado interior pulido.',
    material: 'Acero inoxidable 316L.',
    importancia: 'Su diámetro y su altura fijan el volumen disponible y el espacio para el serpentín.',
    params: ['Di', 'Ht', 'Vw'],
  },
  lid: {
    nombre: 'Tapa superior',
    funcion: 'Cerrar el tanque y servir de apoyo al motor, sensores y conexiones del serpentín.',
    descripcion: 'Placa circular embridada con junta y tornillos perimetrales.',
    material: 'Acero inoxidable 316L.',
    importancia: 'Mantiene la barrera aséptica y sostiene el serpentín.',
    params: ['Di'],
  },
  motor: {
    nombre: 'Motor y reductor',
    funcion: 'Hacer girar el eje de agitación a la velocidad de proceso.',
    descripcion: 'Motor eléctrico con reductor montado sobre la tapa.',
    material: 'Carcasa metálica con protección sanitaria.',
    importancia: 'La agitación acerca el calor del medio a la pared del serpentín.',
    params: [],
  },
  shaft: {
    nombre: 'Eje de agitación',
    funcion: 'Transmitir el par del motor a los impulsores.',
    descripcion: 'Barra cilíndrica que atraviesa la tapa por el sello mecánico.',
    material: 'Acero inoxidable 316L.',
    importancia: 'Su diámetro y longitud determinan la estabilidad mecánica.',
    params: ['Ht'],
  },
  impeller: {
    nombre: 'Impulsores (turbina Rushton)',
    funcion: 'Mezclar el medio y generar flujo radial que reparte calor y nutrientes.',
    descripcion: 'Disco con seis palas planas verticales.',
    material: 'Acero inoxidable 316L.',
    importancia: 'El serpentín debe quedar fuera del barrido de las palas.',
    params: ['Di'],
  },
  baffle: {
    nombre: 'Deflectores',
    funcion: 'Evitar el vórtice central y convertir el giro en mezcla vertical.',
    descripcion: 'Cuatro placas verticales pegadas a la pared a 90°.',
    material: 'Acero inoxidable 316L.',
    importancia: 'Limitan el diámetro máximo de la hélice.',
    params: ['Di'],
  },
  medium: {
    nombre: 'Medio de cultivo',
    funcion: 'Alojar a las células y aportar nutrientes. Fuente del calor a retirar.',
    descripcion: 'Líquido acuoso mezclado uniformemente.',
    material: 'Líquido acuoso con sales y fuente de carbono.',
    importancia: 'Su masa y salto térmico fijan la energía a retirar.',
    params: ['Vw', 'Tobj'],
  },
  tprobe: {
    nombre: 'Sensor de temperatura',
    funcion: 'Medir la temperatura del cultivo para controlar el refrigerante.',
    descripcion: 'Sonda Pt100 dentro de una vaina sanitaria.',
    material: 'Acero inoxidable 316L.',
    importancia: 'El lazo de control depende de esta lectura.',
    params: ['Tobj'],
  },
  phprobe: {
    nombre: 'Sensor de pH',
    funcion: 'Medir el pH del medio de cultivo.',
    descripcion: 'Electrodo combinado esterilizable.',
    material: 'Vidrio o polímero sanitario.',
    importancia: 'El pH condiciona el crecimiento microbiano.',
    params: [],
  },
  inlet: {
    nombre: 'Entrada de aire / medio',
    funcion: 'Suministrar aireación o medio fresco al tanque.',
    descripcion: 'Boquilla sanitaria hacia la zona inferior de agitación.',
    material: 'Acero inoxidable 316L.',
    importancia: 'Aporta el oxígeno necesario para la fermentación aeróbica.',
    params: ['Vw'],
  },
  outlet: {
    nombre: 'Salida de gas',
    funcion: 'Evacuar los gases de escape del biorreactor.',
    descripcion: 'Puerto superior con filtro estéril.',
    material: 'Acero inoxidable 316L.',
    importancia: 'Mantiene la presión y esterilidad del espacio de cabeza.',
    params: ['Vw'],
  },
  drain: {
    nombre: 'Drenaje de fondo',
    funcion: 'Vaciar el tanque al terminar el lote o durante la limpieza.',
    descripcion: 'Válvula sanitaria montada a ras del fondo.',
    material: 'Acero inoxidable 316L y PTFE.',
    importancia: 'Evita zonas muertas en la descarga.',
    params: [],
  },
  coil: {
    nombre: 'Serpentín helicoidal',
    funcion: 'Transferir calor entre el medio de cultivo y el refrigerante.',
    descripcion: 'Tubería enrollada en hélice alrededor del eje.',
    material: 'Acero inoxidable 316L u otro material seleccionado.',
    importancia: 'Su superficie y coeficiente U definen la capacidad de enfriamiento.',
    params: ['De', 'Dc', 'N', 'p', 'L'],
  },
  cin: {
    nombre: 'Entrada del refrigerante',
    funcion: 'Recibir agua fría desde el sistema de enfriamiento.',
    descripcion: 'Acometida hacia el extremo inferior del serpentín.',
    material: 'Acero inoxidable 316L.',
    importancia: 'Fija la temperatura mínima disponible para el intercambio.',
    params: ['Tin'],
  },
  cout: {
    nombre: 'Salida del refrigerante',
    funcion: 'Devolver el refrigerante calentado al circuito de enfriamiento.',
    descripcion: 'Salida desde la espira superior hacia la tapa.',
    material: 'Acero inoxidable 316L.',
    importancia: 'Define el salto térmico del agua y el caudal requerido.',
    params: ['Tout'],
  },
  support: {
    nombre: 'Soportes del serpentín',
    funcion: 'Sujetar la hélice para evitar vibraciones.',
    descripcion: 'Varillas verticales con abrazaderas sobre las espiras.',
    material: 'Acero inoxidable 316L.',
    importancia: 'Protegen las soldaduras y mantienen la holgura radial.',
    params: ['N', 'p'],
  },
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
  const clampn = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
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
    ins.push(`<rect class="sl" data-part="baffle" x="${x0 + 2}" y="${y0 + 12}" width="${bw}" height="${H - 14}"/><rect class="sl" data-part="baffle" x="${xr - 2 - bw}" y="${y0 + 12}" width="${bw}" height="${H - 14}"/>`);
    L.push(['baffle', xr - bw / 2 - 2, y0 + H * 0.3]);
    ins.push(`<path class="ln" data-part="support" style="stroke-width:3" d="${[0.25, 0.55, 0.85].map((f) => `M${xs} ${ys - ct * f}H${xr - 2}`).join('')}"/>`);
    L.push(['support', xr - 6, ys - ct * 0.55]);
    ins.push(`<path class="coil" data-part="coil" style="stroke-width:${sw}" d="${d}"/><path class="fl" d="${d}"/>`);
    L.push(['coil', xs, ys - ct * 0.4]);
    ins.push(`<path class="ln" data-part="shaft" style="stroke-width:3.5" d="M${cx} ${y0 - 30}V${yb - 24}"/>`);
    L.push(['shaft', cx, y0 - 40]);
    [yb - hl * 0.17, yb - hl * 0.55].forEach((y) =>
      ins.push(`<g data-part="impeller"><rect class="sl" x="${cx - w / 2}" y="${y - 3}" width="${w}" height="6"/><path class="ln" d="M${cx - w / 2} ${y - 9}V${y + 9}M${cx + w / 2} ${y - 9}V${y + 9}"/></g>`)
    );
    L.push(['impeller', cx + w / 2, yb - hl * 0.55]);
    ins.push(`<path class="ln" data-part="inlet" style="stroke-width:3" d="M${a} ${y0 - 40}V${yb - 10}H${cx - 10}M${a - 5} ${y0 - 33}l5 6l5 -6"/>`);
    L.push(['inlet', a, y0 + H * 0.35]);
    ins.push(`<path class="ln" data-part="tprobe" style="stroke-width:3" d="M${x0 + W * 0.3} ${y0 - 14}V${yl + hl * 0.45}"/><path class="ln" data-part="phprobe" style="stroke-width:3" d="M${x0 + W * 0.4} ${y0 - 14}V${yl + hl * 0.3}"/>`);
    L.push(['tprobe', x0 + W * 0.3, yl + hl * 0.2], ['phprobe', x0 + W * 0.4, yl + hl * 0.15]);
    ext.push(`<path class="coil" data-part="cin" style="stroke-width:${sw * 0.8}" d="M${xs} ${ys}V${yb - 7}H${out}"/><path class="fl" d="M${xs} ${ys}V${yb - 7}H${out}"/>`);
    L.push(['cin', xr + 8, yb - 7]);
    ext.push(`<path class="coil" data-part="cout" style="stroke-width:${sw * 0.8}" d="M${xe} ${ye}V${y0 - 18}H${out}"/><path class="fl" d="M${xe} ${ye}V${y0 - 18}H${out}"/>`);
    L.push(['cout', xr + 8, y0 - 18]);
    ext.push(`<path class="ln" data-part="outlet" style="stroke-width:3" d="M${b} ${y0 - 7}V${y0 - 34}M${b - 5} ${y0 - 28}l5 -6l5 6"/>`);
    L.push(['outlet', b, y0 - 30]);
    ext.push(`<path class="ln" data-part="drain" style="stroke-width:4" d="M${dx} ${yb}V${yb + 22}"/><circle class="sl" data-part="drain" cx="${dx}" cy="${yb + 28}" r="6"/>`);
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
    if (!c.ok) return;
    const g = c.geo;
    const e = c.est;
    const P = state.goodPar;
    const sus = BD.sustratos[P.sustrato];
    const B = BD.biomasa;
    const s = (x: number) => {
      const t = Number(x).toPrecision(4);
      return t.includes('e') ? t : String(parseFloat(t));
    };
    const R = (k: string, f: string, sub: string, v: string) =>
      `<div class="row"><span class="k">${k}</span><code class="f">${f}<span class="sub">${sub}</span></code><span class="v">${v}</span></div>`;
    const Ms = 12.011 * sus.C + 1.008 * sus.H + 15.999 * sus.O;
    const Ni = P.rpm / 60;
    const Np = BD.impulsores[P.impulsor].Np;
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
      <p class="hint">Cada fila muestra la fórmula, la sustitución término a término y el resultado.</p>
      <section><h4>1. Calor metabólico</h4>
        ${R('Oxígeno consumido', 'ṅO₂ = OUR·Vw/3600', `${P.OUR} × ${P.Vw} ÷ 1000 ÷ 3600`, `${s(c.mol)} mol/s`)}
        ${R('Biomasa formada', 'y = Yxs·Msust/Mbiom', `${P.Yxs} × ${s(Ms)} ÷ ${B.M}`, `${s(e.y)} mol`)}
        ${R('CO₂ liberado', 'd = C − y', `${sus.C} − ${s(e.y)}`, `${s(e.d)} mol`)}
        ${R('NH₃ consumido', 'n = 0,2·y', `0,2 × ${s(e.y)}`, `${s(e.n)} mol`)}
        ${R('H₂O formada', 'e = (H + 3n − 1,8y)/2', `(${sus.H} + 3×${s(e.n)} − 1,8×${s(e.y)}) ÷ 2`, `${s(e.e)} mol`)}
        ${R('O₂ consumido', 'a = (0,5y + 2d + e − O)/2', `(0,5×${s(e.y)} + 2×${s(e.d)} + ${s(e.e)} − ${sus.O}) ÷ 2`, `${s(e.a)} mol`)}
        ${R('Entalpía de reacción', 'ΔH = ΔHc(sust) + n·ΔHc(NH₃) − y·M·ΔHc(biom)', `(${sus.dHc}) + ${s(e.n)}×(${B.dHcNH3}) − ${s(e.y)}×${B.M}×(${B.dHcg})`, `${s(e.dH)} kJ/mol`)}
        ${R('Calor por mol de O₂', 'YQ/O₂ = −ΔH / a', `−(${s(e.dH)}) ÷ ${s(e.a)}`, `${s(e.kJmolO2)} kJ/mol`)}
        ${R('Calor metabólico', 'Qmet = YQ/O₂·ṅO₂·1000', P.metodo === 'manual' ? `valor dado: ${P.Qman} kW` : `${s(kO2)} × ${s(c.mol)} × 1000`, `${s(c.Qmet)} W`)}
      </section>
      <section><h4>2. Agitación y carga total</h4>
        ${R('Re de agitación', 'Re = ρ·N·Dimp²/μ', `${s(cd.rho)} × ${s(Ni)} × (${s(g.Dimp)})² ÷ ${s(cd.mu)}`, s(c.ReA))}
        ${R('Potencia sin aire', 'P0 = Np·ρ·N³·Dimp⁵', `${Np} × ${s(cd.rho)} × (${s(Ni)})³ × (${s(g.Dimp)})⁵`, `${s(c.P0)} W`)}
        ${R('Caudal de aire', 'Qg = vvm·Vw/1000/60', `${P.aire} × ${P.Vw} ÷ 1000 ÷ 60`, `${s(c.Qg)} m³/s`)}
        ${R('Potencia con aire', 'Pg = 0,706·(base)^0,45', `0,706 × (${s(base)})^0,45`, `${s(c.Pg)} W`)}
        ${R('Calor de agitación', 'Qagit = φ·P', `${P.phi} × ${s(c.Pagit)}${P.Pvol > 0 ? ' (dada)' : ''}`, `${s(c.Qagit)} W`)}
        ${R('Carga total de diseño', 'Q = Qmet + Qagit + Qotros', `${s(c.Qmet)} + ${s(c.Qagit)} + ${s(c.Qotros)}`, `${s(c.Q)} W`)}
        ${R('Calentamiento si falla el enfriamiento', 'dT/dt = Q/(M·cp)·3600', `${s(c.Q)} ÷ (${s(c.masa)} × ${s(cd.cp)}) × 3600`, `${s(c.dTdt)} K/h`)}
      </section>
      <section><h4>3. Agua de enfriamiento: caudal y velocidad</h4>
        ${R('Gasto másico', 'ṁ = Q/(cp·ΔTw)', `${s(c.Q)} ÷ (${s(w.cp)} × ${s(dTw)})`, `${s(c.mdot)} kg/s`)}
        ${R('Caudal volumétrico', 'Qv = ṁ/ρ·60000', `${s(c.mdot)} ÷ ${s(w.rho)} × 60000`, `${s(c.caudalLmin)} L/min`)}
        ${R('Diámetro interior', 'di = De − 2e', `${P.De} − 2×${P.e}`, `${s(c.di * 1000)} mm`)}
        ${R('Velocidad', 'v = 4ṁ/(ρ·π·di²)', `4 × ${s(c.mdot)} ÷ (${s(w.rho)} × π × (${s(c.di)})²)`, `${s(c.vel)} m/s`)}
        ${R('Re del agua', 'Re = 4ṁ/(π·di·μ)', `4 × ${s(c.mdot)} ÷ (π × ${s(c.di)} × ${s(w.mu)})`, s(c.Rei))}
        ${R('ΔP total', 'ΔPfric + ΔPloc + ΔPz', `${s(c.dPfric / 1000)} + ${s(c.dPloc / 1000)} + ${s(c.dPel / 1000)}`, `${s(c.dPtot / 1000)} kPa`)}
        ${R('Potencia hidráulica de bomba', 'Pb = ΔP·(ṁ/ρ)/η', `${s(c.dPtot)} × (${s(c.mdot)} ÷ ${s(w.rho)}) ÷ ${P.eta}`, `${s(c.Pbomba)} W`)}
      </section>
      <section><h4>4. Coeficientes de transferencia</h4>
        ${R('Nu interior', 'Gnielinski (tubo recto)', nuSub, s(c.Nui))}
        ${R('h interior', 'hi = Nu·k/di', `${s(c.Nui)} × ${s(w.k)} ÷ ${s(c.di)}`, `${s(c.hi)} W/(m²·K)`)}
        ${R('h exterior', 'ho = Nu·k/DT', `${s(c.Nuo)} × ${s(cd.k)} ÷ ${s(g.Di)}`, `${s(c.ho)} W/(m²·K)`)}
        ${R('R interior', 'De/(di·hi)', `${s(g.De)} ÷ (${s(c.di)} × ${s(c.hi)})`, `${s(c.Rint)} m²·K/W (${pr(c.Rint)})`)}
        ${R('R pared', 'De·ln(De/di)/(2k)', `${s(g.De)} × ln(${s(g.De)} ÷ ${s(c.di)}) ÷ (2 × ${s(c.kp)})`, `${s(c.Rpar)} m²·K/W (${pr(c.Rpar)})`)}
        ${R('R exterior', '1/ho', `1 ÷ ${s(c.ho)}`, `${s(c.Rext)} m²·K/W (${pr(c.Rext)})`)}
        ${R('Coeficiente global', '1/Uo = suma de resistencias', `1 ÷ ${s(c.Rtot)}`, `${s(c.U)} W/(m²·K)`)}
      </section>
      <section><h4>5. Diseño del serpentín</h4>
        ${R('Media logarítmica', 'ΔTlm = (ΔT2 − ΔT1)/ln(ΔT2/ΔT1)', `(${s(c.dT2)} − ${s(c.dT1)}) ÷ ln(${s(c.dT2)} ÷ ${s(c.dT1)})`, `${s(c.dtlm)} K`)}
        ${R('Área requerida', 'Ao = Q/(Uo·ΔTlm)', `${s(c.Q)} ÷ (${s(c.U)} × ${s(c.dtlm)})`, `${s(c.Areq)} m²`)}
        ${R('Vueltas teóricas y reales', 'N = L/Lvuelta; Nreal = ⌈N⌉', `${s(c.Lreq)} ÷ ${s(c.Lvuelta)}`, `${s(c.Nteo)} → ${c.Nreal}`)}
        ${R('Longitud y área instaladas', 'Linst = Nreal·Lvuelta; Ainst = π·De·Linst', `${c.Nreal} × ${s(c.Lvuelta)}`, `${s(c.Linst)} m · ${s(c.Ainst)} m²`)}
        ${R('Capacidad y suficiencia', 'Qcap = Uo·Ainst·ΔTlm; S = Qcap/Q', `${s(c.Qcap)} ÷ ${s(c.Q)}`, `S = ${s(c.S)}`)}
        <p class="status" data-s="${c.suficiente && !c.warn.length ? 'coherente' : c.suficiente ? 'revisar' : 'inconsistente'}">${c.suficiente ? 'El serpentín actual alcanza el área requerida.' : 'El serpentín actual es insuficiente.'}</p>
        <button class="btn" id="btnApply" type="button" style="margin-top:10px">Usar las vueltas calculadas</button>
        ${c.warn.length ? `<ul class="errs">${c.warn.map((m) => `<li>${m}</li>`).join('')}</ul>` : ''}
      </section>
      <section><h4>6. Verificaciones de congruencia</h4>
        <ul class="chk">${c.verif.map((x) => `<li data-ok="${x.ok}"><b>${x.ok ? '✓' : '✗'}</b> ${x.t} <span>${x.v}</span></li>`).join('')}</ul>
      </section>`;

    $('#btnApply')?.addEventListener('click', () => {
      setParametros({ N: Math.min(400, Math.max(1, c.Nreal)) });
    });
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
    state.par = sincronizar(
      merged,
      obj && 'L' in obj && !('N' in obj) ? 'L' : 'N'
    );
    buildForm();
    applyParams();
  }

  buildForm();
  applyParams();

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
    viewButtons.forEach((b) => b.removeEventListener('click', onViewClick));
    btnLabels?.removeEventListener('click', onLabelsClick);
    btnPause?.removeEventListener('click', onPauseClick);
    btnReset?.removeEventListener('click', onResetClick);
    flatSvg?.removeEventListener('click', onFlatClick);
  };
}
