// ZIP mínimo sin compresión (método 0) para tests del lector de .xlsx. El lector no
// verifica CRC, así que se deja en 0. archivos: { 'ruta/en/zip.xml': 'contenido' }.
export function zipSinComprimir(archivos) {
  const enc = new TextEncoder();
  const locales = [];
  const centrales = [];
  let offset = 0;
  for (const [nombre, contenido] of Object.entries(archivos)) {
    const n = enc.encode(nombre);
    const d = enc.encode(contenido);
    const local = new Uint8Array(30 + n.length + d.length);
    const vl = new DataView(local.buffer);
    vl.setUint32(0, 0x04034b50, true);
    vl.setUint16(8, 0, true);
    vl.setUint32(18, d.length, true);
    vl.setUint32(22, d.length, true);
    vl.setUint16(26, n.length, true);
    local.set(n, 30);
    local.set(d, 30 + n.length);
    const central = new Uint8Array(46 + n.length);
    const vc = new DataView(central.buffer);
    vc.setUint32(0, 0x02014b50, true);
    vc.setUint16(10, 0, true);
    vc.setUint32(20, d.length, true);
    vc.setUint32(24, d.length, true);
    vc.setUint16(28, n.length, true);
    vc.setUint32(42, offset, true);
    central.set(n, 46);
    locales.push(local);
    centrales.push(central);
    offset += local.length;
  }
  const tamCentral = centrales.reduce((s, c) => s + c.length, 0);
  const fin = new Uint8Array(22);
  const vf = new DataView(fin.buffer);
  vf.setUint32(0, 0x06054b50, true);
  vf.setUint16(8, centrales.length, true);
  vf.setUint16(10, centrales.length, true);
  vf.setUint32(12, tamCentral, true);
  vf.setUint32(16, offset, true);
  const out = new Uint8Array(offset + tamCentral + 22);
  let p = 0;
  for (const b of [...locales, ...centrales, fin]) { out.set(b, p); p += b.length; }
  return out;
}
