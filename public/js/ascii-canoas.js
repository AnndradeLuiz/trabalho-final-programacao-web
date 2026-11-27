// Animação ASCII Abstrata / Geométrica (ondas interferentes e pulsos em grade de células)
// Paleta Vitrine UFOPA: Preto (#000000), Branco (#FFFFFF) e Verde-Limão (#CBF615)

export function iniciarCanoasAscii(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const reduzMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const CW = 12;
  const CH = 16;
  let cols = 0;
  let rows = 0;
  let visivel = true;
  let frameId = null;

  // Rampa geométrica de glifos (do sutil ao denso)
  const RAMP = ' .·:-=+*x#%@';

  // Centros de pulsos geométricos simétricos nas laterais
  const FONTES_ONDAS = [
    { rx: 0.14, ry: 0.28, freq: 0.28, vel: 2.1 },
    { rx: 0.86, ry: 0.72, freq: 0.26, vel: 1.9 },
    { rx: 0.22, ry: 0.82, freq: 0.22, vel: 1.6 },
    { rx: 0.78, ry: 0.20, freq: 0.24, vel: 1.75 },
  ];

  function redimensionar() {
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = Math.max(320, Math.floor(rect.width));
    canvas.height = Math.max(200, Math.floor(rect.height));
    cols = Math.ceil(canvas.width / CW);
    rows = Math.ceil(canvas.height / CH);
  }

  function fatorCentro(c, r) {
    // Atenua levemente o centro para manter título e barra de busca cristalinos
    const dx = Math.abs(c / Math.max(1, cols) - 0.5);
    const dy = Math.abs(r / Math.max(1, rows) - 0.5);
    if (dx < 0.24 && dy < 0.28) return 0.28;
    return 1.0;
  }

  function desenharGrade() {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.045)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = 0; c <= cols; c++) {
      const x = c * CW + 0.5;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
    }
    for (let r = 0; r <= rows; r++) {
      const y = r * CH + 0.5;
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
    }
    ctx.stroke();
  }

  function calcularIntensidade(c, r, tSec) {
    // Campo de interferência entre ondas circulares e diagonais geométricas
    let soma = 0;
    for (const f of FONTES_ONDAS) {
      const dx = c - cols * f.rx;
      const dy = (r - rows * f.ry) * (CH / CW);
      const dist = Math.hypot(dx, dy);
      soma += Math.sin(dist * f.freq - tSec * f.vel);
    }
    const ondaDiagonal = Math.cos((c * 0.18 - r * 0.22) + tSec * 1.15) * 0.85;
    const valor = (soma / FONTES_ONDAS.length + ondaDiagonal * 0.45) * 0.5 + 0.5;
    return Math.max(0, Math.min(1, valor));
  }

  function render(time) {
    const tSec = time * 0.001;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. Grade técnica sutil sobre o fundo branco (#FFFFFF)
    desenharGrade();

    ctx.font = `600 ${Math.round(CH * 0.74)}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // 2. Matriz ASCII geométrica com cristas em verde-limão (#CBF615) e estrutura em preto (#000000)
    for (let r = 0; r < rows; r++) {
      const yCell = r * CH;
      for (let c = 0; c < cols; c++) {
        const intensidade = calcularIntensidade(c, r, tSec);
        if (intensidade < 0.28) continue;

        const fc = fatorCentro(c, r);
        const xCell = c * CW;
        const norm = (intensidade - 0.28) / 0.72;
        const idx = Math.min(RAMP.length - 1, Math.max(1, Math.floor(norm * (RAMP.length - 1))));
        const glyph = RAMP[idx];

        // Células de pico recebem destaque em verde-limão (#CBF615)
        if (intensidade > 0.74) {
          const neonAlpha = (0.36 + (intensidade - 0.74) * 1.6) * fc;
          ctx.fillStyle = `rgba(203, 246, 21, ${Math.min(0.85, neonAlpha).toFixed(3)})`;
          ctx.fillRect(xCell + 1, yCell + 1, CW - 1, CH - 1);

          ctx.fillStyle = `rgba(0, 0, 0, ${(0.72 * fc).toFixed(3)})`;
          ctx.fillText(glyph, xCell + CW / 2, yCell + CH / 2);
        } else {
          // Camada estrutural em preto (#000000) com densidade progressiva
          const inkAlpha = (0.14 + norm * 0.34) * fc;
          ctx.fillStyle = `rgba(0, 0, 0, ${inkAlpha.toFixed(3)})`;
          ctx.fillText(glyph, xCell + CW / 2, yCell + CH / 2);
        }
      }
    }

    if (!reduzMovimento && visivel) {
      frameId = requestAnimationFrame(render);
    }
  }

  const observer = new IntersectionObserver((entries) => {
    visivel = entries[0].isIntersecting;
    if (visivel && !reduzMovimento && !frameId) {
      frameId = requestAnimationFrame(render);
    } else if (!visivel && frameId) {
      cancelAnimationFrame(frameId);
      frameId = null;
    }
  });

  redimensionar();
  window.addEventListener('resize', redimensionar);
  observer.observe(canvas);
  frameId = requestAnimationFrame(render);
}
