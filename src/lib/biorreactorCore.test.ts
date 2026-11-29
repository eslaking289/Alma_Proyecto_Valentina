import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRESETS,
  PUB,
  VALORES_ILUSTRATIVOS,
  calcular,
  doranPar,
  resolverDespeje,
  sincronizar,
  validar,
} from './biorreactorCore';

test('default illustrative v8.3 bioreactor parameters pass validation and close balances', () => {
  const par = sincronizar({ ...VALORES_ILUSTRATIVOS }, 'N');
  const val = validar(par);
  assert.equal(val.errores.length, 0);

  const res = calcular(par);
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.ok(res.Q > 0, 'Total heat load Q must be positive');
    assert.ok(res.U > 100, 'Overall heat transfer coefficient U should be realistic');
    assert.ok(res.Nreal >= 1, 'Required turns must be >= 1');
    assert.ok(res.Ito >= 1, 'Ito curvature factor must be >= 1');
    assert.ok(res.cf > 1, 'Jeschke curvature correction must be > 1 when curv=1');
    assert.ok(Math.abs(res.Qagua - res.Q) / res.Q < 1e-6, 'Energy balance must close');
  }
});

test('growth method (mu*X), custom substrate, and custom biomass compute consistent heat load', () => {
  const base = sincronizar(
    {
      ...VALORES_ILUSTRATIVOS,
      metodo: 'crecimiento',
      sustrato: 'otro',
      sC: 6,
      sH: 12,
      sO: 6,
      sHc: 2805,
      mu: 0.25,
      Xb: 22,
      bAl: 1.77,
      bBe: 0.49,
      bDe: 0.24,
      HcXg: 21.2,
    },
    'N'
  );
  const res = calcular(base);
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.ok(res.Qmet > 0, 'Metabolic heat in mu*X mode must be positive');
    assert.ok(Math.abs(res.Qagua - res.Q) / res.Q < 1e-6);
  }
});

test('Michel-Miller (Cmm > 0), evaporation, and ambient heat exchange modify net load', () => {
  const doranCurve = calcular(sincronizar({ ...VALORES_ILUSTRATIVOS, Cmm: 0 }, 'N'));
  const michelMiller = calcular(sincronizar({ ...VALORES_ILUSTRATIVOS, Cmm: 0.706 }, 'N'));
  assert.equal(doranCurve.ok, true);
  assert.equal(michelMiller.ok, true);
  if (doranCurve.ok && michelMiller.ok) {
    assert.notEqual(doranCurve.Pg, michelMiller.Pg);
  }

  const withExtras = calcular(
    sincronizar({ ...VALORES_ILUSTRATIVOS, evap: 1, Yin: 0.005, amb: 1, Uamb: 5, Tamb: 20 }, 'N')
  );
  assert.equal(withExtras.ok, true);
  if (doranCurve.ok && withExtras.ok) {
    assert.ok(withExtras.Qevap > 0);
    assert.ok(withExtras.Qamb > 0);
    assert.ok(withExtras.Q < doranCurve.Q);
  }
});

test('Doran Problem 9.13 verification matches published benchmark closely', () => {
  const r = calcular(doranPar(), { sinGeom: true });
  assert.equal(r.ok, true);
  if (r.ok) {
    for (const [, , , pub, fn] of PUB) {
      const calcVal = fn(r);
      const relDiff = Math.abs(calcVal - pub) / pub;
      assert.ok(relDiff < 0.15, `Doran benchmark expected within 15%, got ${(relDiff * 100).toFixed(2)}%`);
    }
  }
});

test('all v8.3 presets validate and compute successfully', () => {
  for (const preset of PRESETS) {
    const par = sincronizar({ ...VALORES_ILUSTRATIVOS, ...preset.p, L: 0 }, 'N');
    const res = calcular(par);
    assert.equal(res.ok, true, `Preset "${preset.n}" must calculate cleanly`);
  }
});

test('invalid temperature ordering triggers validation error', () => {
  const bad = sincronizar({ ...VALORES_ILUSTRATIVOS, Tin: 20, Tout: 15 }, 'N');
  const val = validar(bad);
  assert.ok(val.errores.some((e) => e.campo === 'Tout'));
});

test('resolverDespeje solves target OUR for desired total heat load Q', () => {
  const par = sincronizar({ ...VALORES_ILUSTRATIVOS }, 'N');
  const solved = resolverDespeje(par, 'OUR', 'Q', 1.0, 1, 500);
  assert.equal(solved.ok, true);
  if (solved.ok) {
    assert.ok(Math.abs(solved.comprobado - 1.0) < 1e-3);
  }
});
