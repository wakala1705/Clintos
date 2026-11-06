'use client';

import { useRef, useState } from 'react';
import { LuClipboard, LuFileImage, LuImagePlus, LuSend, LuX } from 'react-icons/lu';
import './NotaComposer.css';
import Button from '@/Components/Button/Button';

const pad = (n) => String(n).padStart(2, '0');

// Nombre de una captura pegada: "Captura de pantalla_AAAAMMDD_HHMMSS.png".
function nombreCaptura() {
  const d = new Date();
  return `Captura de pantalla_${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.png`;
}

// Caja para agregar una nota a la bitácora de un ticket: texto libre más
// capturas/archivos (pegando una imagen con Ctrl + V en el campo, o con el
// botón "Adjuntar capturas / archivos"). Solo guarda nombres de archivo: no
// hay backend, así que no se sube nada. `onGuardar({ texto, archivos })`
// recibe el texto recortado y la lista de nombres adjuntos.
export default function NotaComposer({ onGuardar }) {
  const [texto, setTexto] = useState('');
  const [archivos, setArchivos] = useState([]);
  const inputRef = useRef(null);

  const puedeGuardar = texto.trim() !== '' || archivos.length > 0;

  function handlePaste(e) {
    const imagenes = [...e.clipboardData.items]
      .filter((it) => it.kind === 'file' && it.type.startsWith('image/'))
      .map((it) => it.getAsFile())
      .filter(Boolean);
    if (imagenes.length === 0) return; // pegado de texto normal
    e.preventDefault();
    setArchivos((prev) => [...prev, ...imagenes.map(() => nombreCaptura())]);
  }

  function handleArchivos(e) {
    const nombres = [...e.target.files].map((f) => f.name);
    if (nombres.length > 0) setArchivos((prev) => [...prev, ...nombres]);
    e.target.value = ''; // permite volver a elegir el mismo archivo
  }

  function handleGuardar() {
    if (!puedeGuardar) return;
    onGuardar({ texto: texto.trim(), archivos });
    setTexto('');
    setArchivos([]);
  }

  function handleKeyDown(e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleGuardar();
    }
  }

  return (
    <div className="ga-nota">
      <textarea
        className="ga-nota-input"
        rows={2}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        onPaste={handlePaste}
        onKeyDown={handleKeyDown}
        placeholder="Escriba un comentario del trámite o pegue directamente una captura de pantalla con Ctrl + V…"
        aria-label="Nueva nota de la bitácora"
      />
      <p className="ga-nota-tip">
        <LuClipboard className="icon" aria-hidden="true" />
        Tip: puedes pegar capturas de pantalla directamente aquí con <b>Ctrl + V</b> o usar el botón <b>Adjuntar capturas</b>.
      </p>

      {archivos.length > 0 && (
        <ul className="ga-nota-archivos" aria-label="Archivos por adjuntar">
          {archivos.map((nombre, i) => (
            <li key={`${nombre}-${i}`} className="ga-nota-archivo">
              <LuFileImage className="icon" aria-hidden="true" />
              <span title={nombre}>{nombre}</span>
              <button
                type="button"
                className="ga-nota-quitar"
                onClick={() => setArchivos((prev) => prev.filter((_, j) => j !== i))}
                aria-label={`Quitar ${nombre}`}
              >
                <LuX className="icon" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="ga-nota-acciones">
        <Button variant="secondary" icon={LuImagePlus} onClick={() => inputRef.current?.click()}>
          Adjuntar capturas / archivos
        </Button>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/*,.pdf"
          className="sr-only"
          tabIndex={-1}
          onChange={handleArchivos}
        />
        <Button icon={LuSend} disabled={!puedeGuardar} onClick={handleGuardar}>
          Guardar nota
        </Button>
      </div>
    </div>
  );
}
