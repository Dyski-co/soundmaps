/* Turns a score's SVG (with its font already embedded) into a PNG and downloads it.
   Drawn at A4 landscape, 300 dpi (3508 x 2480), so it prints well and opens anywhere. */
window.downloadPng = async function (svg, filename) {
  const W = 3508, H = Math.round(W * 707 / 1000);
  const sized = svg.replace(/^<svg/, `<svg width="${W}" height="${H}"`);
  const url = URL.createObjectURL(new Blob([sized], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    await new Promise((ok, bad) => { img.onload = ok; img.onerror = bad; img.src = url; });
    if (img.decode) await img.decode().catch(() => {});
    /* give the embedded font a moment to be ready inside the image */
    await new Promise(r => setTimeout(r, 150));
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const g = c.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
    g.drawImage(img, 0, 0, W, H);
    const blob = await new Promise(r => c.toBlob(r, "image/png"));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  } finally {
    URL.revokeObjectURL(url);
  }
};
