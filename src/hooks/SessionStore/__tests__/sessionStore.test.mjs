import test from 'node:test';
import assert from 'node:assert/strict';
import { crearSessionStore } from '../crearSessionStore.js';
import { reemplazarPorNumero } from '../listas.js';

const SEMILLA = [{ numero: '1' }];
function storageFalso() {
  const datos = {};
  return { datos, getItem: (k) => datos[k] ?? null, setItem: (k, v) => { datos[k] = v; } };
}

test('arranca con la semilla, guarda y otra instancia (recarga) lee lo guardado', () => {
  const storage = storageFalso();
  const s = crearSessionStore({ clave: 'k', semilla: SEMILLA, storage });
  assert.equal(s.instantanea(), SEMILLA);
  s.actualizar((l) => [{ numero: '2' }, ...l]);
  assert.deepEqual(s.instantanea().map((x) => x.numero), ['2', '1']);
  assert.equal(s.semilla(), SEMILLA);
  assert.equal(SEMILLA.length, 1);
  const otra = crearSessionStore({ clave: 'k', semilla: SEMILLA, storage });
  assert.deepEqual(otra.instantanea(), s.instantanea());
});

test('avisa a los suscritos solo si la lista cambió', () => {
  const s = crearSessionStore({ clave: 'k', semilla: SEMILLA });
  let avisos = 0;
  const quitar = s.suscribir(() => { avisos += 1; });
  s.actualizar((l) => l);
  assert.equal(avisos, 0);
  s.actualizar((l) => [...l]);
  assert.equal(avisos, 1);
  quitar();
  s.actualizar((l) => [...l]);
  assert.equal(avisos, 1);
});

test('contenido ilegible o que no es una lista: vuelve a la semilla', () => {
  for (const crudo of ['{roto', '{"a":1}', 'null']) {
    const storage = { getItem: () => crudo, setItem() {} };
    assert.equal(crearSessionStore({ clave: 'k', semilla: SEMILLA, storage }).instantanea(), SEMILLA);
  }
});

test('si el storage no deja escribir, el cambio queda en memoria', () => {
  const storage = { getItem: () => null, setItem() { throw new Error('QuotaExceeded'); } };
  const s = crearSessionStore({ clave: 'k', semilla: SEMILLA, storage });
  s.actualizar(() => []);
  assert.deepEqual(s.instantanea(), []);
});

test('reemplazarPorNumero cambia solo los que coinciden, en su lugar', () => {
  const lista = [{ numero: '1' }, { numero: '2' }, { numero: '3' }];
  const r = reemplazarPorNumero(lista, [{ numero: '2', x: true }, { numero: '9' }]);
  assert.deepEqual(r, [{ numero: '1' }, { numero: '2', x: true }, { numero: '3' }]);
  assert.equal(r[0], lista[0]);
  assert.equal(reemplazarPorNumero(lista, [{ numero: '9' }]), lista);
});
