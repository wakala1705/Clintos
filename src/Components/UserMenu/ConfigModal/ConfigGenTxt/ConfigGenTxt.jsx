'use client';

import { useState } from 'react';
import './ConfigGenTxt.css';
import Button from '@/Components/Button/Button';
import { errorGenTxt, generarTexto } from '@/hooks/ConfigContable/genTxt';
import { LuCog } from 'react-icons/lu';

// Campos/labels: .config-field (ConfigModal.css); .cfg-field-error (ConfigCatalogoFormModal.css).

// Pantalla "GenTxt" (Configuración → Sistemas → Seguridad): texto 1 (varias
// líneas) y texto 2 (separador) se combinan con "Procesar" en el resultado.
export default function ConfigGenTxt() {
  const [texto1, setTexto1] = useState('');
  const [texto2, setTexto2] = useState('');
  const [resultado, setResultado] = useState('');
  const [error, setError] = useState('');

  function procesar(e) {
    e.preventDefault();
    const err = errorGenTxt(texto1);
    setError(err);
    setResultado(err ? '' : generarTexto(texto1, texto2));
  }

  return (
    <form className="cfg-gt" onSubmit={procesar} noValidate>
      <div className="config-field">
        <label htmlFor="cfg-gt-texto1">Texto 1</label>
        <textarea
          id="cfg-gt-texto1"
          rows={5}
          value={texto1}
          onChange={(e) => { setTexto1(e.target.value); setError(''); }}
          aria-invalid={!!error}
          aria-describedby={error ? 'cfg-gt-texto1-err' : undefined}
        />
        {error && <div className="cfg-field-error" id="cfg-gt-texto1-err" role="alert">{error}</div>}
      </div>
      <div className="config-field">
        <label htmlFor="cfg-gt-texto2">Texto 2</label>
        <input id="cfg-gt-texto2" type="text" value={texto2} onChange={(e) => setTexto2(e.target.value)} />
      </div>
      <div className="config-field">
        <label htmlFor="cfg-gt-resultado">Resultado</label>
        <textarea id="cfg-gt-resultado" rows={5} value={resultado} readOnly />
      </div>
      <div>
        <Button type="submit" variant="outline" icon={LuCog}>Procesar</Button>
      </div>
    </form>
  );
}
