// Pure thermodynamic, geometric, sensitivity, verification, and equation-solver engine for the helical-coil bioreactor

export const BD = {
  agua: {
    fuente: 'Incropera, agua líquida saturada (interpolación lineal)',
    estado: 'verificar',
    filas: [
      [0, 999.8, 4217, 0.561, 1.792e-3],
      [5, 1000, 4204, 0.571, 1.519e-3],
      [10, 999.7, 4192, 0.58, 1.306e-3],
      [15, 999.1, 4186, 0.589, 1.138e-3],
      [20, 998.2, 4182, 0.598, 1.002e-3],
      [25, 997.0, 4180, 0.607, 0.89e-3],
      [30, 995.7, 4178, 0.615, 0.7977e-3],
      [35, 994.0, 4178, 0.623, 0.719e-3],
      [40, 992.2, 4179, 0.631, 0.6532e-3],
      [50, 988.0, 4181, 0.644, 0.5471e-3],
      [60, 983.2, 4185, 0.654, 0.4665e-3],
    ] as number[][],
  },
  materiales: {
    fuente: 'Incropera, Tabla A.1: k(T) en W/(m·K), interpolada a la temperatura media de la pared',
    estado: 'verificar',
    ss316: { nombre: 'Acero inoxidable 316', kT: [[300, 13.4], [400, 15.2], [600, 18.3]] },
    ss304: { nombre: 'Acero inoxidable 304', kT: [[300, 14.9], [400, 16.6], [600, 19.8]] },
    cobre: { nombre: 'Cobre', kT: [[300, 401], [400, 393], [600, 379]] },
    acero: { nombre: 'Acero al carbono', kT: [[300, 60.5], [400, 56.7], [600, 48.0]] },
    otro: { nombre: 'Otro (k dada por el ejercicio)', kT: [[300, 1], [600, 1]] },
  } as Record<string, any>,
  sustratos: {
    fuente: 'Doran Tabla C.8 (glucosa, glicerol, etanol, metanol, NH₃). La sacarosa no aparece en Doran: valor de CRC/NIST',
    estado: 'verificado con Doran',
    glucosa: { nombre: 'Glucosa', C: 6, H: 12, O: 6, dHc: -2805, color: '#e8d36a' },
    sacarosa: { nombre: 'Sacarosa', C: 12, H: 22, O: 11, dHc: -5645, color: '#d9a441' },
    glicerol: { nombre: 'Glicerol', C: 3, H: 8, O: 3, dHc: -1655, color: '#7fc8b6' },
    etanol: { nombre: 'Etanol', C: 2, H: 6, O: 1, dHc: -1367, color: '#8fb8e8' },
    metanol: { nombre: 'Metanol', C: 1, H: 4, O: 1, dHc: -726, color: '#c79be0' },
    otro: { nombre: 'Otro (fórmula propia)', C: 6, H: 12, O: 6, dHc: -2805, color: '#b8b8b8' },
  } as Record<string, any>,
  biomasa: {
    fuente: 'Doran cap. 5: CH1.8O0.5N0.2, −21,2 kJ/g',
    estado: 'verificado con Doran',
    M: 24.6,
    dHcg: -21.2,
    dHcNH3: -383,
  },
  fermentacion: {
    fuente: 'Doran Ec. 5.23: −460 kJ por mol de O₂',
    estado: 'verificado con Doran',
    kJporMolO2: 460,
  },
  impulsores: {
    fuente: 'Doran Tabla 8.1 (N′P a Rei = 10⁵, régimen turbulento)',
    estado: 'verificado con Doran',
    rushton: { nombre: 'Turbina Rushton', Np: 5.0 },
    inclinadas: { nombre: 'Palas inclinadas', Np: 1.3 },
    marina: { nombre: 'Hélice marina', Np: 0.35 },
  } as Record<string, any>,
  agitacion: {
    fuente: 'Michel y Miller (1962). No está en Doran: Doran usa Pg/P0 frente a Fg (Fig. 8.32). Confirmar en otra fuente',
    estado: 'verificar',
    C: 0.706,
    m: 0.45,
    e: 0.56,
  },
  metodos: {
    manual: { nombre: 'Calor metabólico dado (kW)' },
    estequiometria: { nombre: 'Entalpía de reacción (estequiometría)' },
    o2: { nombre: '460 kJ por mol de O₂ (Doran)' },
    crecimiento: { nombre: 'Crecimiento μ·X (estequiometría)' },
  } as Record<string, { nombre: string }>,
};

export interface BioreactorParams {
  Vw: number;
  Di: number;
  Ht: number;
  De: number;
  e: number;
  Dc: number;
  N: number;
  L: number;
  p: number;
  rpm: number;
  Dimp: number;
  aire: number;
  OUR: number;
  Yxs: number;
  phi: number;
  Qotros: number;
  Rfo: number;
  Rfi: number;
  Tobj: number;
  Tin: number;
  Tout: number;
  Np: number;
  Cmm: number;
  hoC: number;
  bAl: number;
  bBe: number;
  bDe: number;
  HcXg: number;
  sC: number;
  sH: number;
  sO: number;
  sHc: number;
  mu: number;
  Xb: number;
  curv: number;
  evap: number;
  Yin: number;
  amb: number;
  Uamb: number;
  Tamb: number;
  sustrato: string;
  impulsor: string;
  material: string;
  metodo: string;
  kpar: number;
  eta: number;
  SK: number;
  dz: number;
  rhob: number;
  cpb: number;
  kb: number;
  mub: number;
  muwr: number;
  Pvol: number;
  Qman: number;
  ncir: number;
  Qdisp: number;
  T0: number;
  caudal: number;
  [key: string]: number | string;
}

export interface CampoDef {
  etiqueta: string;
  unidad: string;
  min: number;
  max: number;
  paso: number;
}

export const VALORES_ILUSTRATIVOS: BioreactorParams = {
  Vw: 50,
  Di: 40,
  Ht: 60,
  De: 12.7,
  e: 1.65,
  Dc: 22,
  N: 8,
  L: 0,
  p: 3,
  rpm: 300,
  Dimp: 13.3,
  aire: 1,
  OUR: 100,
  Yxs: 0.5,
  phi: 1,
  Qotros: 0,
  Rfo: 3.5,
  Rfi: 1.76,
  Tobj: 30,
  Tin: 10,
  Tout: 15,
  Np: 0,
  Cmm: 0,
  hoC: 0.9,
  bAl: 1.8,
  bBe: 0.5,
  bDe: 0.2,
  HcXg: 21.2,
  sC: 6,
  sH: 12,
  sO: 6,
  sHc: 2805,
  mu: 0.2,
  Xb: 20,
  curv: 1,
  evap: 0,
  Yin: 0.005,
  amb: 0,
  Uamb: 5,
  Tamb: 25,
  sustrato: 'glucosa',
  impulsor: 'rushton',
  material: 'ss316',
  metodo: 'estequiometria',
  kpar: 17,
  eta: 0.6,
  SK: 3,
  dz: 0.5,
  rhob: 0,
  cpb: 0,
  kb: 0,
  mub: 0,
  muwr: 0,
  Pvol: 0,
  Qman: 0,
  ncir: 1,
  Qdisp: 0,
  T0: 35,
  caudal: 5,
};

export const CAMPOS: Record<string, CampoDef> = {
  Vw: { etiqueta: 'Volumen de trabajo', unidad: 'L', min: 1, max: 300000, paso: 1 },
  Di: { etiqueta: 'Diámetro interno del tanque', unidad: 'cm', min: 15, max: 800, paso: 0.5 },
  Ht: { etiqueta: 'Altura del tanque', unidad: 'cm', min: 25, max: 2000, paso: 0.5 },
  De: { etiqueta: 'Diámetro exterior de la tubería', unidad: 'mm', min: 3, max: 200, paso: 0.1 },
  e: { etiqueta: 'Espesor de pared de la tubería', unidad: 'mm', min: 0.3, max: 30, paso: 0.05 },
  Dc: { etiqueta: 'Diámetro de la hélice', unidad: 'cm', min: 5, max: 800, paso: 0.5 },
  L: { etiqueta: 'Longitud del serpentín', unidad: 'm', min: 0.1, max: 5000, paso: 0.05 },
  N: { etiqueta: 'Número de vueltas', unidad: 'vueltas', min: 1, max: 400, paso: 0.25 },
  p: { etiqueta: 'Paso entre vueltas', unidad: 'cm', min: 0.5, max: 100, paso: 0.1 },
  rpm: { etiqueta: 'Velocidad de agitación', unidad: 'rpm', min: 20, max: 1000, paso: 5 },
  aire: { etiqueta: 'Aireación', unidad: 'vvm', min: 0.05, max: 3, paso: 0.05 },
  OUR: { etiqueta: 'Consumo de oxígeno (OUR)', unidad: 'mmol/(L·h)', min: 1, max: 500, paso: 1 },
  Yxs: { etiqueta: 'Rendimiento biomasa/sustrato', unidad: 'g/g', min: 0.05, max: 1, paso: 0.01 },
  Dimp: { etiqueta: 'Diámetro del impulsor', unidad: 'cm', min: 3, max: 400, paso: 0.1 },
  phi: { etiqueta: 'Fracción de agitación que se vuelve calor (φ)', unidad: '0–1', min: 0, max: 1, paso: 0.05 },
  Qotros: { etiqueta: 'Otras cargas de calor', unidad: 'W', min: 0, max: 50000000, paso: 1 },
  Rfo: { etiqueta: 'Ensuciamiento exterior (caldo)', unidad: '×10⁻⁴ m²·K/W', min: 0, max: 50, paso: 0.1 },
  Rfi: { etiqueta: 'Ensuciamiento interior (agua)', unidad: '×10⁻⁴ m²·K/W', min: 0, max: 50, paso: 0.1 },
  rhob: { etiqueta: 'Densidad del caldo ρ', unidad: 'kg/m³', min: 0, max: 2000, paso: 1 },
  cpb: { etiqueta: 'Calor específico del caldo cp', unidad: 'kJ/(kg·K)', min: 0, max: 10, paso: 0.01 },
  kb: { etiqueta: 'Conductividad del caldo k', unidad: 'W/(m·K)', min: 0, max: 2, paso: 0.01 },
  mub: { etiqueta: 'Viscosidad del caldo μ', unidad: 'Pa·s', min: 0, max: 5, paso: 0.001 },
  muwr: { etiqueta: 'Relación μw/μ (0 = estimar)', unidad: '–', min: 0, max: 10, paso: 0.01 },
  Pvol: { etiqueta: 'Potencia de agitación dada (0 = calcular)', unidad: 'W/m³', min: 0, max: 20000, paso: 1 },
  Qman: { etiqueta: 'Calor metabólico dado (método manual)', unidad: 'kW', min: 0, max: 50000, paso: 1 },
  ncir: { etiqueta: 'Circuitos de agua en paralelo', unidad: '–', min: 1, max: 100, paso: 1 },
  Qdisp: { etiqueta: 'Caudal de agua disponible (0 = no evaluar)', unidad: 'm³/h', min: 0, max: 5000, paso: 0.1 },
  kpar: { etiqueta: 'Conductividad de la pared (solo material "Otro")', unidad: 'W/(m·K)', min: 0.1, max: 500, paso: 0.1 },
  eta: { etiqueta: 'Eficiencia de la bomba (η)', unidad: '0–1', min: 0.1, max: 1, paso: 0.01 },
  SK: { etiqueta: 'Pérdidas locales ΣK (codos, válvulas, entrada/salida)', unidad: '–', min: 0, max: 100, paso: 0.1 },
  dz: { etiqueta: 'Elevación neta del circuito (Δz)', unidad: 'm', min: -20, max: 20, paso: 0.1 },
  Np: { etiqueta: 'Número de potencia N_p (0 = usar el del impulsor)', unidad: '–', min: 0, max: 20, paso: 0.01 },
  Cmm: { etiqueta: 'Constante de Michel–Miller C (0 = curva Pg/P0 de Doran, Fig. 8.32)', unidad: '–', min: 0, max: 2, paso: 0.001 },
  hoC: { etiqueta: 'Constante C de h exterior (Nu = C·Re^0.62·Pr^0.33)', unidad: '–', min: 0.1, max: 3, paso: 0.001 },
  bAl: { etiqueta: 'Biomasa CHαOβNδ: α', unidad: '–', min: 0.5, max: 3, paso: 0.01 },
  bBe: { etiqueta: 'Biomasa: β', unidad: '–', min: 0, max: 2, paso: 0.01 },
  bDe: { etiqueta: 'Biomasa: δ', unidad: '–', min: 0, max: 1, paso: 0.01 },
  HcXg: { etiqueta: 'Calor de combustión de la biomasa', unidad: 'kJ/g', min: 5, max: 30, paso: 0.1 },
  sC: { etiqueta: 'Sustrato propio: átomos de C', unidad: '–', min: 1, max: 60, paso: 1 },
  sH: { etiqueta: 'Sustrato propio: átomos de H', unidad: '–', min: 0, max: 200, paso: 1 },
  sO: { etiqueta: 'Sustrato propio: átomos de O', unidad: '–', min: 0, max: 60, paso: 1 },
  sHc: { etiqueta: 'Sustrato propio: calor de combustión', unidad: 'kJ/mol', min: 50, max: 40000, paso: 1 },
  mu: { etiqueta: 'Crecimiento específico μ (método μ·X)', unidad: 'h⁻¹', min: 0.001, max: 1.5, paso: 0.01 },
  Xb: { etiqueta: 'Biomasa X (método μ·X)', unidad: 'g/L', min: 0.1, max: 200, paso: 0.1 },
  curv: { etiqueta: 'Corrección por curvatura de la hélice (1 = sí, 0 = no)', unidad: '–', min: 0, max: 1, paso: 1 },
  evap: { etiqueta: 'Incluir calor de evaporación (1 = sí, 0 = no)', unidad: '–', min: 0, max: 1, paso: 1 },
  Yin: { etiqueta: 'Humedad del aire de entrada', unidad: 'kg/kg', min: 0, max: 0.05, paso: 0.001 },
  amb: { etiqueta: 'Incluir intercambio con el ambiente (1 = sí, 0 = no)', unidad: '–', min: 0, max: 1, paso: 1 },
  Uamb: { etiqueta: 'U con el ambiente', unidad: 'W/(m²·K)', min: 0, max: 50, paso: 0.1 },
  Tamb: { etiqueta: 'Temperatura ambiente', unidad: '°C', min: -10, max: 50, paso: 0.5 },
  Tobj: { etiqueta: 'Temperatura de operación del cultivo', unidad: '°C', min: 10, max: 60, paso: 0.5 },
  Tin: { etiqueta: 'Temperatura de entrada del agua', unidad: '°C', min: 0, max: 40, paso: 0.5 },
  Tout: { etiqueta: 'Temperatura de salida del agua', unidad: '°C', min: 1, max: 55, paso: 0.5 },
};

export function propAgua(T: number) {
  const f = BD.agua.filas;
  T = Math.min(f[f.length - 1][0], Math.max(f[0][0], T));
  let i = 0;
  while (i < f.length - 2 && T > f[i + 1][0]) i++;
  const a = f[i], b = f[i + 1], t = (T - a[0]) / (b[0] - a[0]);
  const l = (j: number) => a[j] + (b[j] - a[j]) * t;
  const cp = l(2), k = l(3), mu = l(4);
  return { rho: l(1), cp, k, mu, Pr: (mu * cp) / k };
}

export function kPared(mat: string, Tc: number, kdada: number): number {
  if (mat === 'otro') return kdada;
  const t = BD.materiales[mat].kT as number[][];
  const T = Tc + 273.15;
  let i = 0;
  while (i < t.length - 2 && T > t[i + 1][0]) i++;
  const a = t[i], b = t[i + 1];
  return a[1] + ((b[1] - a[1]) * (T - a[0])) / (b[0] - a[0]);
}

export function SUST(p: BioreactorParams) {
  return p.sustrato === 'otro'
    ? { ...BD.sustratos.otro, C: p.sC, H: p.sH, O: p.sO, dHc: -p.sHc }
    : BD.sustratos[p.sustrato];
}

export function estequiometria(par: BioreactorParams) {
  const s = SUST(par);
  const B = BD.biomasa;
  const al = par.bAl, be = par.bBe, de = par.bDe;
  const Ms = 12.011 * s.C + 1.008 * s.H + 15.999 * s.O;
  const Mx = 12.011 + 1.008 * al + 15.999 * be + 14.007 * de;
  const y = (par.Yxs * Ms) / Mx;
  const n = de * y;
  const d = s.C - y;
  const e = (s.H + 3 * n - al * y) / 2;
  const a = (be * y + 2 * d + e - s.O) / 2;
  const dH = s.dHc + n * B.dHcNH3 + y * Mx * par.HcXg;
  return { y, n, d, e, a, dH, Mx, kJmolO2: -dH / a, ok: d >= 0 && e >= 0 && a > 0 };
}

export function longitudHelice(N: number, Dc: number, p: number): number {
  return N * Math.sqrt((Math.PI * Dc) ** 2 + p ** 2);
}

export function vueltasDesdeLongitud(L: number, Dc: number, p: number): number {
  return L / Math.sqrt((Math.PI * Dc) ** 2 + p ** 2);
}

export function areaSerpentin(De: number, L: number): number {
  return Math.PI * De * L;
}

export function dtMediaLog(dT1: number, dT2: number): number {
  if (!(dT1 > 0) || !(dT2 > 0)) return NaN;
  if (Math.abs(dT1 - dT2) < 1e-9 * Math.max(dT1, dT2)) return dT1;
  return (dT1 - dT2) / Math.log(dT1 / dT2);
}

export function sincronizar(par: BioreactorParams, editado: 'L' | 'N'): BioreactorParams {
  const q = { ...par };
  const Dc = q.Dc / 100;
  const p = q.p / 100;
  if (editado === 'L') q.N = vueltasDesdeLongitud(q.L, Dc, p);
  else q.L = longitudHelice(q.N, Dc, p);
  return q;
}

const esNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export function geometria(par: BioreactorParams) {
  const Di = par.Di / 100;
  const Ht = par.Ht / 100;
  const De = par.De / 1000;
  const Dc = par.Dc / 100;
  const p = par.p / 100;
  const Vw = par.Vw / 1000;
  const Hl = (4 * Vw) / (Math.PI * Di * Di);
  const Dimp = par.Dimp / 100;
  const Wb = Di / 10;
  const Rc = Dc / 2;
  const Rr = Rc + 1.8 * De;
  const z0 = Math.max(0.08 * Di, De);
  const altura = par.N * p;
  return { Di, Ht, De, Dc, p, Vw, Hl, Dimp, Wb, Rc, Rr, z0, altura, zTop: z0 + altura, holgura: 0.01 };
}

export function validar(par: BioreactorParams, sinGeom?: boolean) {
  const errores: { campo: string; msg: string }[] = [];
  const avisos: { campo: string; msg: string }[] = [];
  const err = (campo: string, msg: string) => errores.push({ campo, msg });
  const avi = (campo: string, msg: string) => avisos.push({ campo, msg });

  for (const [id, c] of Object.entries(CAMPOS)) {
    const v = par[id];
    if (!esNum(v)) err(id, `${c.etiqueta}: escribe un número.`);
    else if (v < c.min || v > c.max) err(id, `${c.etiqueta}: usa un valor entre ${c.min} y ${c.max} ${c.unidad}.`);
  }
  if (errores.length) return { errores, avisos, geo: null };

  const g = geometria(par);
  const gerr = sinGeom ? () => {} : err;
  const mm = (m: number) => (m * 1000).toFixed(1);
  const cm = (m: number) => (m * 100).toFixed(1);

  if (g.Hl > g.Ht) gerr('Vw', `El volumen no cabe: llenaría ${cm(g.Hl)} cm y el tanque mide ${cm(g.Ht)} cm.`);
  else if (g.Hl / g.Ht > 0.8) avi('Vw', 'El nivel supera el 80 % de la altura: queda poco espacio de cabeza.');
  if (g.Dc <= g.De) gerr('Dc', 'El diámetro de la hélice debe ser mayor que el de la tubería.');
  if (g.p < g.De) gerr('p', `El paso (${cm(g.p)} cm) es menor que el diámetro exterior (${mm(g.De)} mm): las vueltas se solapan.`);
  else if (g.p < 1.5 * g.De) avi('p', 'Paso menor que 1,5 veces el diámetro exterior: poco espacio de circulación entre espiras.');

  const dcMin = g.Dimp + g.De + 2 * g.holgura;
  const dcMax = 2 * (g.Di / 2 - g.Wb - g.holgura - 2.3 * g.De);
  if (g.Dc < dcMin) gerr('Dc', `La hélice toca el impulsor (diámetro = ${cm(g.Dimp)} cm). Usa un diámetro de hélice mayor que ${cm(dcMin)} cm.`);
  if (g.Dc > dcMax) gerr('Dc', `La hélice (con su tramo de entrada) choca con los deflectores. Usa un diámetro de hélice menor que ${cm(dcMax)} cm.`);
  if (g.zTop + g.De / 2 > g.Hl) gerr('N', `El serpentín mide ${cm(g.zTop + g.De / 2)} cm de alto y el nivel es ${cm(g.Hl)} cm: queda fuera del medio.`);

  if (par.Dimp > 0.7 * par.Di) err('Dimp', `El impulsor es demasiado grande: usa un diámetro menor que 0,7·Di (${(0.7 * par.Di).toFixed(1)} cm).`);
  const bp = [par.rhob, par.cpb, par.kb, par.mub].filter((x) => x > 0).length;
  if (bp > 0 && bp < 4) err('mub', 'Propiedades del caldo incompletas: escribe ρ, cp, k y μ, o deja las cuatro en 0 para usar agua de la base de datos.');
  if (par.metodo === 'manual' && !(par.Qman > 0)) err('Qman', 'El método manual necesita el calor metabólico en kW (mayor que 0).');
  if (par.metodo !== 'manual' && !estequiometria(par).ok) err('Yxs', 'El rendimiento es demasiado alto para este sustrato: el balance de carbono no cierra.');
  if (par.e * 2 >= par.De) err('e', 'El espesor es demasiado grande: no queda diámetro interior.');
  if (par.Tin >= par.Tout) err('Tout', 'El agua se calienta al pasar: la salida debe ser mayor que la entrada.');
  if (par.Tout >= par.Tobj) err('Tout', 'La salida del agua debe ser menor que la temperatura del cultivo.');
  return { errores, avisos, geo: g };
}

const fPet = (Re: number) => 1 / Math.pow(0.79 * Math.log(Re) - 1.64, 2);
function fDarcy(Re: number) {
  if (Re <= 2300) return 64 / Re;
  if (Re >= 4000) return fPet(Re);
  const f1 = 64 / 2300, f2 = fPet(4000);
  return f1 + ((f2 - f1) * (Re - 2300)) / 1700;
}
const nuG = (Re: number, Pr: number) => {
  const f = fPet(Re);
  return ((f / 8) * (Re - 1000) * Pr) / (1 + 12.7 * Math.sqrt(f / 8) * (Math.pow(Pr, 2 / 3) - 1));
};
function nuInterno(Re: number, Pr: number) {
  if (Re < 2300) return 3.66;
  if (Re < 3000) {
    const w = (Re - 2300) / 700;
    return (1 - w) * 3.66 + w * nuG(3000, Pr);
  }
  return nuG(Re, Pr);
}

export const PG_P0_RUSHTON: [number, number][] = [
  [0, 1], [0.005, 0.97], [0.01, 0.93], [0.015, 0.9], [0.02, 0.86],
  [0.025, 0.78], [0.03, 0.69], [0.035, 0.64], [0.045, 0.6], [0.06, 0.56],
  [0.075, 0.53], [0.09, 0.51], [0.105, 0.5], [0.125, 0.5],
];

export function razonPg(Flg: number): number {
  const t = PG_P0_RUSHTON;
  if (Flg <= 0) return 1;
  for (let i = 1; i < t.length; i++) {
    if (Flg <= t[i][0]) {
      return t[i - 1][1] + ((t[i][1] - t[i - 1][1]) * (Flg - t[i - 1][0])) / (t[i][0] - t[i - 1][0]);
    }
  }
  return t[t.length - 1][1];
}

export function calcular(par: BioreactorParams, opt?: { sinGeom?: boolean }) {
  const v = validar(par, opt && opt.sinGeom);
  if (v.errores.length || !v.geo) return { ok: false as const, errores: v.errores, avisos: v.avisos };
  const g = v.geo, warn: string[] = [];
  const est = estequiometria(par);
  const molC = ((par.Vw / 1000) * (par.mu / 3600) * par.Xb * 1000) / est.Mx;
  const mol = par.metodo === 'crecimiento' ? (molC * est.a) / est.y : (par.OUR * par.Vw) / 1000 / 3600;
  const Qo2 = mol * BD.fermentacion.kJporMolO2 * 1000;
  const Qest = mol * est.kJmolO2 * 1000;
  const Qmet = par.metodo === 'manual' ? par.Qman * 1000 : par.metodo === 'o2' ? Qo2 : Qest;

  const usaB = par.rhob > 0 && par.cpb > 0 && par.kb > 0 && par.mub > 0;
  const caldo = usaB
    ? { rho: par.rhob, cp: par.cpb * 1000, k: par.kb, mu: par.mub, Pr: (par.mub * par.cpb * 1000) / par.kb }
    : propAgua(par.Tobj);
  const Ni = par.rpm / 60;
  const Np = par.Np > 0 ? par.Np : BD.impulsores[par.impulsor].Np;
  const ReA = (caldo.rho * Ni * g.Dimp ** 2) / caldo.mu;
  const P0 = Np * caldo.rho * Ni ** 3 * g.Dimp ** 5;
  const Qg = (par.aire * par.Vw) / 1000 / 60;
  const M = BD.agitacion;
  const Fr = (Ni * Ni * g.Dimp) / 9.80665;
  const Flg = Qg / (Ni * g.Dimp ** 3);
  const Flfl = 30 * Math.pow(g.Dimp / g.Di, 3.5) * Fr;
  const razPg = razonPg(Flg);
  const Pg = par.Cmm > 0 ? par.Cmm * Math.pow((P0 * P0 * Ni * g.Dimp ** 3) / Math.pow(Qg, M.e), M.m) : P0 * razPg;
  const Pagit = par.Pvol > 0 ? (par.Pvol * par.Vw) / 1000 : Pg;
  const Qagit = par.phi * Pagit;
  const Qotros = par.Qotros;
  let Qevap = 0;
  let Qamb = 0;
  if (par.evap) {
    const T = par.Tobj;
    const ps = 133.322 * Math.pow(10, 8.07131 - 1730.63 / (T + 233.426));
    const Ys = (0.622 * ps) / (101325 - ps);
    const rg = (101325 * 0.02897) / (8.314 * (T + 273.15));
    Qevap = Qg * rg * Math.max(Ys - par.Yin, 0) * (2.501e6 - 2370 * T);
  }
  if (par.amb) {
    Qamb = par.Uamb * (Math.PI * g.Di * g.Hl + (Math.PI * g.Di * g.Di) / 4) * (par.Tobj - par.Tamb);
  }
  const Q = Qmet + Qagit + Qotros - Qevap - Qamb;
  if (!(Q > 0)) {
    return {
      ok: false as const,
      errores: [{ campo: 'Qotros', msg: 'La carga térmica neta es ≤ 0: no hace falta enfriar con estos datos.' }],
      avisos: v.avisos,
    };
  }
  const masa = (caldo.rho * par.Vw) / 1000;
  const dTdt = (Q / (masa * caldo.cp)) * 3600;

  const w = propAgua((par.Tin + par.Tout) / 2);
  const mdot = Q / (w.cp * (par.Tout - par.Tin));
  const caudalLmin = (mdot / w.rho) * 1000 * 60;
  const di = g.De - (2 * par.e) / 1000;
  const Af = (Math.PI * di * di) / 4;
  const mc = mdot / par.ncir;
  const vel = mc / (w.rho * Af);
  const Rei = (4 * mc) / (Math.PI * di * w.mu);
  const f0 = fDarcy(Rei);
  const Ito = par.curv > 0.5 && Rei >= 2300 && Rei * (di / g.Dc) ** 2 > 0.034 ? Math.pow(Rei * (di / g.Dc) ** 2, 0.05) : 1;
  const f = f0 * Ito;

  const dT1 = par.Tobj - par.Tout;
  const dT2 = par.Tobj - par.Tin;
  const dtlm = dtMediaLog(dT1, dT2);
  const Nui = nuInterno(Rei, w.Pr);
  const cf = par.curv > 0.5 ? 1 + (3.5 * di) / g.Dc : 1;
  const hi = ((Nui * w.k) / di) * cf;
  const Dean = Rei * Math.sqrt(di / g.Dc);
  const Rfo = par.Rfo * 1e-4;
  const Rfi = par.Rfi * 1e-4;
  const Nub = par.hoC * Math.pow(ReA, 0.62) * Math.pow(caldo.Pr, 0.33);

  let kp = kPared(par.material, (par.Tobj + (par.Tin + par.Tout) / 2) / 2, par.kpar);
  let visc = 1, Twe = par.Tobj, Twi = par.Tobj, Nuo = 0, ho = 0, Rint = 0, Rpar = 0, Rext = 0, Rtot = 0, U = 0;
  for (let it = 0; it < 6; it++) {
    Nuo = Nub * visc;
    ho = (Nuo * caldo.k) / g.Di;
    Rint = g.De / (di * hi);
    Rpar = (g.De * Math.log(g.De / di)) / (2 * kp);
    Rext = 1 / ho;
    Rtot = Rint + Rpar + Rext + Rfo + (g.De / di) * Rfi;
    U = 1 / Rtot;
    const flujo = U * dtlm;
    Twe = par.Tobj - flujo * (Rext + Rfo);
    Twi = Twe - flujo * Rpar;
    kp = kPared(par.material, (Twe + Twi) / 2, par.kpar);
    visc = par.muwr > 0 ? Math.pow(1 / par.muwr, 0.14) : usaB ? 1 : Math.pow(caldo.mu / propAgua(Twe).mu, 0.14);
  }

  const Areq = Q / (U * dtlm);
  const Lreq = Areq / (Math.PI * g.De);
  const Lvuelta = Math.sqrt((Math.PI * g.Dc) ** 2 + g.p ** 2);
  const Nteo = Lreq / Lvuelta;
  const Nreal = Math.ceil(Nteo - 1e-9);
  const Linst = Nreal * Lvuelta;
  const Ainst = Math.PI * g.De * Linst;
  const Qcap = U * Ainst * dtlm;
  const S = Qcap / Q;
  const dPfric = (f * (Linst / par.ncir / di) * w.rho * vel * vel) / 2;
  const qd = (w.rho * vel * vel) / 2;
  const dPloc = par.SK * qd;
  const dPel = w.rho * 9.80665 * par.dz;
  const dPtot = dPfric + dPloc + dPel;
  const Pbomba = (dPtot * (mdot / w.rho)) / par.eta;

  const verif = [];
  const mCont = w.rho * vel * Af * par.ncir;
  const Qagua = mdot * w.cp * (par.Tout - par.Tin);
  const dOpt = Math.sqrt((4 * mc) / (w.rho * Math.PI * 1.5));
  verif.push({
    ok: Math.abs(mCont - mdot) / mdot < 1e-6,
    t: 'Continuidad: ρ·v·A reproduce el gasto másico',
    v: `${(mCont * 1000).toPrecision(4)} g/s vs ${(mdot * 1000).toPrecision(4)} g/s`,
    msg: 'El caudal no es congruente con la velocidad (continuidad).',
  });
  verif.push({
    ok: Math.abs(Qagua - Q) / Q < 1e-6,
    t: 'Balance de energía del agua: ṁ·cp·ΔT = Q',
    v: `${Qagua.toPrecision(5)} W vs ${Q.toPrecision(5)} W`,
    msg: 'El agua no retira la carga de calor calculada.',
  });
  verif.push({
    ok: vel >= 0.5 && vel <= 2.5,
    t: 'Velocidad del agua entre 0,5 y 2,5 m/s',
    v: `${vel.toFixed(2)} m/s`,
    msg: `Velocidad del agua incongruente con el caudal: ${vel.toFixed(2)} m/s (rango 0,5–2,5). Para ≈1,5 m/s el diámetro interior sería ≈ ${(dOpt * 1000).toFixed(1)} mm, o aumenta los circuitos en paralelo (hoy ${par.ncir}).`,
  });
  if (par.Qdisp > 0) {
    const md = (par.Qdisp / 3600) * w.rho;
    const Rfl = md / mdot;
    const Tsd = par.Tin + Q / (md * w.cp);
    verif.push({
      ok: Rfl >= 1,
      t: 'Caudal disponible ≥ requerido (R = ṁdisp/ṁreq)',
      v: `R = ${Rfl.toFixed(2)} · Tsal,disp = ${Tsd.toFixed(1)} °C`,
      msg: `El caudal disponible (${par.Qdisp} m³/h) es menor que el requerido (${((mdot / w.rho) * 3600).toFixed(1)} m³/h): el agua saldría a ${Tsd.toFixed(1)} °C.`,
    });
  }
  verif.push({
    ok: dPtot > 0,
    t: 'ΔP total positivo (el circuito requiere bomba)',
    v: `${(dPtot / 1000).toFixed(2)} kPa`,
    msg: 'ΔP total ≤ 0: la elevación Δz compensa las pérdidas; revisa Δz y ΣK.',
  });
  verif.push({
    ok: Qcap >= Q * (1 - 1e-9),
    t: 'Capacidad instalada ≥ carga (S ≥ 1)',
    v: `S = ${S.toFixed(3)}`,
    msg: 'El serpentín instalado no cubre la carga.',
  });
  verif.push({
    ok: Twe > par.Tin && Twe < par.Tobj,
    t: 'Temperatura de pared entre el agua y el caldo',
    v: `${Twe.toFixed(1)} °C`,
    msg: 'Temperatura de pared fuera del intervalo físico: revisa las temperaturas.',
  });

  const Hserp = (Math.ceil(Nteo / par.ncir - 1e-9) - 1) * g.p + g.De;
  const L = longitudHelice(par.N, g.Dc, g.p);
  const A = areaSerpentin(g.De, L);

  if (vel < 0.5 || vel > 2.5) warn.push(`La velocidad del agua (${vel.toFixed(2)} m/s) está fuera de 0,5–2,5 m/s: cambia el diámetro interior o reparte el caudal en circuitos en paralelo.`);
  if (Rei < 3000 || w.Pr < 0.5 || w.Pr > 2000) warn.push(`Re del agua = ${Math.round(Rei)}: Gnielinski se usa fuera de su rango (Re 3000–5×10⁶); el resultado es orientativo.`);
  if (ReA < 1e4) warn.push(`Re de agitación = ${Math.round(ReA)}: menor que 10 000, el régimen no es turbulento y Np y la correlación de h exterior pueden no aplicar.`);
  if (Hserp + 2 * g.De > g.Hl) warn.push(`El serpentín necesario (${(Hserp * 100).toFixed(1)} cm de alto más holguras) no cabe en el nivel de líquido (${(g.Hl * 100).toFixed(1)} cm): aumenta Dc, el paso o usa tubería más gruesa.`);
  const QV = Q / 1000 / (par.Vw / 1000);
  const OURm = (mol / (par.Vw / 1000)) * 3600;
  if (QV > 20) warn.push(`Carga térmica de ${QV.toFixed(1)} kW/m³: muy superior a lo habitual (hasta ≈20 kW/m³). Revisa μ, X u OUR.`);
  if (par.metodo !== 'manual' && OURm > 200) warn.push(`OUR = ${Math.round(OURm)} mmol/(L·h): difícil de abastecer en un tanque agitado con aire. Revisa la transferencia de O₂ (kLa).`);
  if (par.Cmm <= 0 && par.impulsor !== 'rushton') warn.push('Pg/P0 se tomó de la curva de la turbina Rushton (Doran, Fig. 8.32): con otro impulsor es aproximado.');
  if (par.Cmm <= 0 && Flg > Flfl) warn.push(`Flg = ${Flg.toFixed(3)} supera el de inundación (${Flfl.toFixed(3)}, Ec. 8.3): el impulsor se inunda. Sube las rpm o baja la aireación.`);
  if (par.ncir > 1) {
    const sp = (2 * par.ncir - 1) * g.De;
    const av = (g.Di - g.Dimp) / 2 - g.Wb;
    if (sp > av) warn.push(`${par.ncir} circuitos concéntricos necesitan ≈${(sp * 100).toFixed(1)} cm radiales (un diámetro de holgura entre ellos) y hay ≈${(av * 100).toFixed(1)} cm entre impulsor y deflectores.`);
  }

  return {
    ok: true as const,
    avisos: v.avisos,
    warn,
    geo: g,
    est,
    razPg,
    Flg,
    Flfl,
    QV,
    OURm,
    mol,
    Qo2,
    Qest,
    Qmet,
    ReA,
    P0,
    Pg,
    Qg,
    Qagit,
    Qotros,
    Qevap,
    Qamb,
    Q,
    masa,
    dTdt,
    mdot,
    caudalLmin,
    di,
    Af,
    vel,
    Rei,
    f,
    f0,
    Ito,
    cf,
    dPfric,
    Nui,
    hi,
    Dean,
    Nuo,
    ho,
    kp,
    Rfo,
    Rfi,
    Rext,
    Rpar,
    Rint,
    Rtot,
    U,
    dT1,
    dT2,
    dtlm,
    Areq,
    Lreq,
    Lvuelta,
    Nteo,
    Nreal,
    Nreq: Nreal,
    Linst,
    Ainst,
    Qcap,
    S,
    Hserp,
    L,
    A,
    suficiente: A >= Areq,
    w,
    caldo,
    mc,
    usaB,
    Pagit,
    qd,
    dPloc,
    dPel,
    dPtot,
    Pbomba,
    verif,
    Twe,
    Twi,
    visc,
    mCont,
    Qagua,
  };
}

export type CalcSuccess = Extract<ReturnType<typeof calcular>, { ok: true }>;

export const PUB: [string, string, string, number, (r: CalcSuccess) => number][] = [
  ['Q', 'Carga térmica Q', 'kW', 593.9, (r) => r.Q / 1000],
  ['A', 'Área requerida A', 'm²', 136, (r) => r.Areq],
  ['U', 'Coeficiente global U₀', 'W/(m²·K)', 458, (r) => r.U],
  ['L', 'Longitud de tubo L', 'm', 773, (r) => r.Lreq],
  ['mw', 'Flujo de agua', 'kg/s', 13.89, (r) => r.mdot],
];

export function doranPar(): BioreactorParams {
  const Np = 5.16, V = 100.53, P0 = Np * 1000 * Math.pow(50 / 60, 3) * Math.pow(1.9, 5);
  return sincronizar(
    {
      ...VALORES_ILUSTRATIVOS,
      Vw: V * 1000,
      Di: 400,
      Ht: 800,
      De: 56,
      e: 7,
      Dc: 320,
      p: 15.6,
      N: 1,
      L: 0,
      rpm: 50,
      Dimp: 190,
      Np,
      Pvol: P0 / V,
      phi: 1,
      OUR: 40.48,
      metodo: 'o2',
      rhob: 1000,
      cpb: 4,
      kb: 0.62,
      mub: 0.05,
      muwr: 1.15,
      Tobj: 29,
      Tin: 14,
      Tout: 24.18,
      Rfi: 4,
      Rfo: 0,
      material: 'otro',
      kpar: 17,
      hoC: 0.9,
      ncir: 1,
      curv: 1,
    },
    'N'
  );
}

export const PRESETS: { n: string; p: Partial<BioreactorParams> }[] = [
  {
    n: 'Piloto 5 m³ · E. coli en glucosa (método μ·X)',
    p: {
      sustrato: 'glucosa',
      metodo: 'crecimiento',
      Vw: 5000,
      Di: 160,
      Ht: 300,
      De: 48.3,
      e: 2.75,
      Dc: 100,
      p: 6,
      N: 30,
      rpm: 250,
      Dimp: 55,
      aire: 1,
      mu: 0.2,
      Xb: 18,
      Yxs: 0.45,
      bAl: 1.77,
      bBe: 0.49,
      bDe: 0.24,
      Tobj: 37,
      Tin: 10,
      Tout: 20,
      ncir: 3,
    },
  },
  {
    n: 'Industrial 20 m³ · levadura en sacarosa (5 circuitos)',
    p: {
      sustrato: 'sacarosa',
      metodo: 'crecimiento',
      Vw: 20000,
      Di: 280,
      Ht: 400,
      De: 48.3,
      e: 2.75,
      Dc: 190,
      p: 8,
      N: 25,
      rpm: 150,
      Dimp: 100,
      aire: 0.8,
      mu: 0.2,
      Xb: 20,
      Yxs: 0.5,
      bAl: 1.83,
      bBe: 0.56,
      bDe: 0.17,
      Tobj: 30,
      Tin: 12,
      Tout: 22,
      ncir: 5,
    },
  },
  {
    n: 'Sustrato propio (fórmula y ΔHc definidos por ti) con evaporación y ambiente',
    p: {
      sustrato: 'otro',
      sC: 6,
      sH: 12,
      sO: 6,
      sHc: 2805,
      metodo: 'estequiometria',
      OUR: 80,
      evap: 1,
      amb: 1,
      Vw: 5000,
      Di: 160,
      Ht: 300,
      De: 48.3,
      e: 2.75,
      Dc: 100,
      p: 6,
      N: 30,
      rpm: 250,
      Dimp: 55,
      aire: 1,
      Tobj: 37,
      Tin: 10,
      Tout: 20,
      ncir: 1,
    },
  },
];

export const SENS_KEYS = ['rpm', 'OUR', 'mu', 'Xb', 'Tin', 'De', 'Dc', 'Uamb'] as const;

export const METAS: { id: string; et: string; u: string; f: (c: CalcSuccess) => number }[] = [
  { id: 'Q', et: 'Carga total de calor Q', u: 'kW', f: (c) => c.Q / 1000 },
  { id: 'Qmet', et: 'Calor metabólico', u: 'kW', f: (c) => c.Qmet / 1000 },
  { id: 'Qagit', et: 'Calor de agitación', u: 'kW', f: (c) => c.Qagit / 1000 },
  { id: 'Pagit', et: 'Potencia de agitación', u: 'kW', f: (c) => c.Pagit / 1000 },
  { id: 'caudal', et: 'Caudal de agua requerido', u: 'm³/h', f: (c) => (c.mdot / c.w.rho) * 3600 },
  { id: 'vel', et: 'Velocidad del agua en el tubo', u: 'm/s', f: (c) => c.vel },
  { id: 'Rei', et: 'Re del agua', u: '–', f: (c) => c.Rei },
  { id: 'hi', et: 'h interior (agua)', u: 'W/(m²·K)', f: (c) => c.hi },
  { id: 'ho', et: 'h exterior (caldo)', u: 'W/(m²·K)', f: (c) => c.ho },
  { id: 'U', et: 'Coeficiente global U', u: 'W/(m²·K)', f: (c) => c.U },
  { id: 'dtlm', et: 'ΔT media logarítmica', u: 'K', f: (c) => c.dtlm },
  { id: 'Twe', et: 'Temperatura de pared exterior', u: '°C', f: (c) => c.Twe },
  { id: 'Areq', et: 'Área requerida', u: 'm²', f: (c) => c.Areq },
  { id: 'Lreq', et: 'Longitud de tubo requerida', u: 'm', f: (c) => c.Lreq },
  { id: 'Nteo', et: 'Vueltas teóricas', u: '–', f: (c) => c.Nteo },
  { id: 'dPtot', et: 'Caída de presión total', u: 'kPa', f: (c) => c.dPtot / 1000 },
  { id: 'Pbomba', et: 'Potencia hidráulica de bomba', u: 'W', f: (c) => c.Pbomba },
  { id: 'dTdt', et: 'Calentamiento si falla el enfriamiento', u: 'K/h', f: (c) => c.dTdt },
];

export const NO_DESPEJABLES = ['L', 'N'];

export function resolverDespeje(
  par: BioreactorParams,
  k: string,
  metaId: string,
  target: number,
  lo: number,
  hi: number
) {
  const m = METAS.find((x) => x.id === metaId);
  const C = CAMPOS[k];
  if (!m || !C) return { ok: false as const, msg: 'Elige una variable y una meta.' };
  if (!Number.isFinite(target)) return { ok: false as const, msg: 'Escribe el valor de la meta como número.' };
  lo = Number.isFinite(lo) ? lo : C.min;
  hi = Number.isFinite(hi) ? hi : C.max;
  if (!(lo < hi)) return { ok: false as const, msg: 'El límite inferior debe ser menor que el superior.' };
  const ev = (x: number) => {
    const r = calcular({ ...par, [k]: x }, { sinGeom: true });
    return r.ok ? m.f(r) : NaN;
  };
  const lo2 = lo <= 0 ? Math.max(hi * 1e-6, (C.paso || 1e-3) / 10) : lo;
  const geo = lo2 > 0 && hi / lo2 > 20;
  const n = 160;
  const pts: number[] = [];
  for (let i = 0; i <= n; i++) pts.push(geo ? lo2 * Math.pow(hi / lo2, i / n) : lo2 + ((hi - lo2) * i) / n);
  const val = pts.map(ev);
  const fin = val.filter(Number.isFinite);
  if (!fin.length) {
    const r = calcular({ ...par, [k]: Math.min(hi, Math.max(lo2, Number(par[k]))) }, { sinGeom: true });
    return {
      ok: false as const,
      msg: 'Con estos datos el cálculo no es válido en todo el intervalo.' + (!r.ok && r.errores.length ? ' ' + r.errores[0].msg : ''),
    };
  }
  if (Math.max(...fin) - Math.min(...fin) < 1e-12 * Math.max(1, Math.abs(fin[0]))) {
    return {
      ok: false as const,
      msg: `${C.etiqueta} no afecta a "${m.et}" con la configuración actual (por ejemplo, un dato opcional desactivado).`,
    };
  }
  const raices: [number, number][] = [];
  let prev = -1;
  for (let i = 0; i <= n; i++) {
    if (!Number.isFinite(val[i])) continue;
    const d = val[i] - target;
    if (d === 0) raices.push([pts[i], pts[i]]);
    else if (prev >= 0 && (val[prev] - target) * d < 0) raices.push([pts[prev], pts[i]]);
    prev = i;
  }
  if (!raices.length) {
    return {
      ok: false as const,
      msg: `Ninguna ${C.etiqueta.toLowerCase()} entre ${lo2.toPrecision(4)} y ${hi} ${C.unidad} da ${target} ${m.u}. Con ese intervalo, "${m.et}" va de ${Math.min(...fin).toPrecision(4)} a ${Math.max(...fin).toPrecision(4)} ${m.u}.`,
    };
  }
  let [a, b] = raices[0];
  if (a !== b) {
    for (let i = 0; i < 100; i++) {
      const mid = (a + b) / 2;
      const fm = ev(mid) - target;
      const fa = ev(a) - target;
      if (!Number.isFinite(fm)) {
        b = mid;
        continue;
      }
      if (fa * fm <= 0) b = mid;
      else a = mid;
    }
  }
  let x = (a + b) / 2;
  let redondeo = false;
  if (k === 'ncir') {
    x = Math.ceil(x - 1e-9);
    redondeo = true;
  }
  const comprobado = ev(x);
  return {
    ok: true as const,
    x,
    comprobado,
    redondeo,
    meta: m,
    campo: C,
    soluciones: raices.length,
    otras: raices.slice(1).map((r) => (r[0] + r[1]) / 2),
  };
}
