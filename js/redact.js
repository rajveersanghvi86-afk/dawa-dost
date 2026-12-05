// Privacy mask: the user drags black boxes over the patient's name, phone
// number or address. Only the masked image ever leaves the device.

export function createRedactor(canvas, { onChange = () => {} } = {}) {
  const ctx = canvas.getContext('2d');
  let img = null;
  let boxes = [];
  let drag = null;

  function draw() {
    if (!img) return;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#000';
    for (const b of boxes) ctx.fillRect(b.x, b.y, b.w, b.h);
    if (drag) {
      ctx.fillStyle = 'rgba(0,0,0,.55)';
      ctx.fillRect(drag.x, drag.y, drag.w, drag.h);
      ctx.strokeStyle = '#e8772e'; ctx.lineWidth = 3;
      ctx.strokeRect(drag.x, drag.y, drag.w, drag.h);
    }
  }

  function pos(e) {
    const r = canvas.getBoundingClientRect();
    const p = e.touches ? e.touches[0] : e;
    return { x: (p.clientX - r.left) * canvas.width / r.width, y: (p.clientY - r.top) * canvas.height / r.height };
  }
  function start(e) { if (!img) return; e.preventDefault(); const p = pos(e); drag = { sx: p.x, sy: p.y, x: p.x, y: p.y, w: 0, h: 0 }; }
  function move(e) {
    if (!drag) return; e.preventDefault();
    const p = pos(e);
    drag.x = Math.min(drag.sx, p.x); drag.y = Math.min(drag.sy, p.y);
    drag.w = Math.abs(p.x - drag.sx); drag.h = Math.abs(p.y - drag.sy);
    draw();
  }
  function end() {
    if (!drag) return;
    if (drag.w > 8 && drag.h > 8) boxes.push({ x: drag.x, y: drag.y, w: drag.w, h: drag.h });
    drag = null; draw(); onChange(boxes.length);
  }
  canvas.addEventListener('mousedown', start); window.addEventListener('mousemove', move); window.addEventListener('mouseup', end);
  canvas.addEventListener('touchstart', start, { passive: false }); canvas.addEventListener('touchmove', move, { passive: false }); canvas.addEventListener('touchend', end);

  return {
    async load(blob) {
      const bmp = await createImageBitmap(blob);
      // Keep up to 2400px so small handwriting stays readable for Gemini.
      const scale = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
      canvas.width = Math.round(bmp.width * scale);
      canvas.height = Math.round(bmp.height * scale);
      img = bmp; boxes = []; draw(); onChange(0);
    },
    /** Quick option: cover the top strip, where most prescriptions print patient details. */
    maskTop(fraction = 0.22) { boxes.push({ x: 0, y: 0, w: canvas.width, h: canvas.height * fraction }); draw(); onChange(boxes.length); },
    undo() { boxes.pop(); draw(); onChange(boxes.length); },
    clear() { boxes = []; draw(); onChange(0); },
    count: () => boxes.length,
    toBlob() { drag = null; draw(); return new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.92)); },
  };
}
