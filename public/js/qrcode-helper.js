// Geração visual local de QR Code / matriz 2D em Canvas e leitura local via câmera (BarcodeDetector)

export function desenharQrVisual(canvas, texto) {
  if (!canvas || !texto) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const size = 21;
  const cell = Math.floor(canvas.width / (size + 2));
  const offset = Math.floor((canvas.width - size * cell) / 2);

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const grid = Array.from({ length: size }, () => Array(size).fill(false));

  function drawFinder(r0, c0) {
    for (let r = 0; r < 7; r += 1) {
      for (let c = 0; c < 7; c += 1) {
        const border = r === 0 || r === 6 || c === 0 || c === 6;
        const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = border || inner;
      }
    }
  }

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Preenche o miolo de forma determinística a partir dos bytes do código da transação
  let hash = 2166136261;
  for (let i = 0; i < texto.length; i += 1) {
    hash ^= texto.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const inFinder =
        (r < 8 && c < 8) ||
        (r < 8 && c >= size - 8) ||
        (r >= size - 8 && c < 8);
      if (inFinder) continue;

      hash ^= (r * 31 + c * 17 + texto.charCodeAt((r + c) % texto.length));
      hash = Math.imul(hash, 16777619);
      grid[r][c] = (hash >>> 0) % 2 === 0;
    }
  }

  ctx.fillStyle = '#104E30';
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (grid[r][c]) {
        ctx.fillRect(offset + c * cell, offset + r * cell, cell, cell);
      }
    }
  }
}

export function iniciarLeitorCamera(videoEl, onDetectado, onAviso) {
  let stream = null;
  let ativo = true;

  async function iniciar() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      if (onAviso) onAviso('Câmera indisponível neste dispositivo. Digite o código manualmente.');
      return;
    }

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      videoEl.srcObject = stream;

      if ('BarcodeDetector' in window) {
        const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        const lerFrame = async () => {
          if (!ativo) return;
          try {
            const codes = await detector.detect(videoEl);
            if (codes.length > 0 && codes[0].rawValue) {
              onDetectado(codes[0].rawValue);
              return;
            }
          } catch {
            // Continua tentando enquanto o vídeo estiver aberto
          }
          requestAnimationFrame(lerFrame);
        };
        requestAnimationFrame(lerFrame);
      } else if (onAviso) {
        onAviso('Leitura automática não suportada neste navegador. Use o campo de código abaixo.');
      }
    } catch {
      if (onAviso) onAviso('Não foi possível acessar a câmera. Digite o código manualmente.');
    }
  }

  iniciar();

  return () => {
    ativo = false;
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
    }
    videoEl.srcObject = null;
  };
}
