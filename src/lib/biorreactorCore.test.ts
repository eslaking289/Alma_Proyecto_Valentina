import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VALORES_ILUSTRATIVOS,
  calcular,
  resolverDespeje,
  sincronizar,
  validar,
} from './biorreactorCore';

test('default illustrative bioreactor parameters pass validation and compute consistent balances', () => {
  const par = sincronizar({ ...VALORES_ILUSTRATIVOS }, 'N');
  const val = validar(par);
  assert.equal(val.errores.length, 0);

  const res = calcular(par);
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.ok(res.Q > 0, 'Total heat load Q must be positive');
    assert.ok(res.U > 100, 'Overall heat transfer coefficient U should be realistic');
    assert.ok(res.Nreal >= 1, 'Required turns must be >= 1');
    assert.ok(Math.abs(res.Qagua - res.Q) / res.Q < 1e-6, 'Energy balance must close');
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
