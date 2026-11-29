/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { OfflineIndicator } from './components/DownloadModal';
import { initBiorreactorApp } from './lib/biorreactorRuntime';

export default function App() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: light)').matches) {
      return 'light';
    }
    return 'dark';
  });

  useEffect(() => {
    document.body.classList.add('iso');
    document.body.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    if (!rootRef.current) return;
    return initBiorreactorApp(rootRef.current);
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  return (
    <div ref={rootRef}>
      <div id="toasts" role="alert" aria-live="assertive" />
      <div className="app">
        <header className="top">
          <div>
            <h1>Biorreactor con serpentín helicoidal</h1>
            <p>Diseño de serpentín para fermentación aeróbica</p>
          </div>
          <div className="top-actions">
            <button
              className="btn"
              id="btnTheme"
              type="button"
              onClick={toggleTheme}
            >
              Claro / oscuro
            </button>
            <button
              className="btn"
              id="btnPrint"
              type="button"
              onClick={() => window.print()}
            >
              Imprimir
            </button>
          </div>
        </header>

        <div id="kpis" />
        <section id="sys" />

        <div className="layout">
          <section className="stage">
            <figure className="iso-figure" style={{ margin: 0 }}>
              <div className="iso-plate stagecard">
                <div className="iso-plate-corners" aria-hidden="true">
                  <span className="iso-plate-corner" data-corner="fig">Biorreactor</span>
                  <span className="iso-plate-corner" data-corner="title">Corte lateral</span>
                  <span className="iso-plate-corner" data-corner="hint">Toca un componente</span>
                  <span className="iso-plate-corner" data-corner="readout" data-readout />
                </div>
                <div id="fig">
                  <svg
                    id="flat"
                    className="flat"
                    data-view="cut"
                    viewBox="0 0 470 480"
                    role="img"
                    aria-label="Esquema lateral del biorreactor con serpentín helicoidal"
                  />
                </div>
              </div>
              <figcaption className="iso-legend">
                <span className="iso-keys">
                  <span className="iso-key">
                    <svg className="iso-swatch" viewBox="0 0 16 10" aria-hidden="true">
                      <path d="M1.5 5h13" style={{ stroke: 'var(--anatomy-blue)', strokeWidth: 2 }} />
                    </svg>
                    Refrigerante frío
                  </span>
                  <span className="iso-key">
                    <svg className="iso-swatch" viewBox="0 0 16 10" aria-hidden="true">
                      <path d="M1.5 5h13" style={{ stroke: 'var(--anatomy-red)', strokeWidth: 2 }} />
                    </svg>
                    Medio caliente
                  </span>
                  <span className="iso-key">
                    <svg className="iso-swatch" viewBox="0 0 16 10" aria-hidden="true">
                      <path d="M1.5 5h13" style={{ strokeDasharray: '3 2.5' }} />
                    </svg>
                    Calor hacia el serpentín
                  </span>
                </span>
              </figcaption>
            </figure>

            <div className="bar">
              <div className="seg" role="group" aria-label="Vista del tanque">
                <button type="button" data-view="cut" aria-pressed="true">Corte</button>
                <button type="button" data-view="glass" aria-pressed="false">Transparente</button>
                <button type="button" data-view="closed" aria-pressed="false">Cerrado</button>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn" id="btnLabels" type="button" aria-pressed="true">Etiquetas</button>
                <button className="btn" id="btnPause" type="button" aria-pressed="false">Pausar</button>
              </div>
            </div>
          </section>

          <section className="side">
            <div className="panel" data-tab="par">
              <p className="ill">
                Los valores iniciales son ilustrativos para poder dibujar el modelo. No son resultados experimentales.
              </p>
              <div id="banner" hidden />
              <div id="form" />
              <button className="btn" id="btnReset" type="button">
                Restablecer valores ilustrativos
              </button>
            </div>
            <div className="panel" data-tab="calc">
              <div className="calc-head">
                <div className="seg" role="group" aria-label="Vista de análisis">
                  <button type="button" data-subtab="calc" aria-pressed="true">Cálculos</button>
                  <button type="button" data-subtab="sens" aria-pressed="false">Sensibilidad</button>
                  <button type="button" data-subtab="ver" aria-pressed="false">Verificación y casos</button>
                </div>
              </div>
              <div id="calc" />
              <div id="sens" hidden />
              <div id="ver" hidden />
            </div>
          </section>
        </div>
      </div>

      <OfflineIndicator />
    </div>
  );
}
