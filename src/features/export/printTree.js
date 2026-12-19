import { surnameLabel } from "@/domain/people/names.mjs";
import { photoUrl } from "@/services/transfer.mjs";
// Render the model directly so viewport transforms and selection never affect a file.
export async function printTree(
  format,
  { title, people },
  { pos, links, junctions, count },
  W,
  H,
  dateLabel,
  hidden = false,
  labels,
) {
  const points = Object.values(pos);
  const left = Math.min(...points.map((p) => p.x)),
    right = Math.max(...points.map((p) => p.x)) + W;
  const width = Math.max(550, right - left + 96),
    height = Math.max(...points.map((p) => p.y)) + H + 162;
  const scale = Math.min(
    3,
    12000 / Math.max(width, height),
    Math.sqrt(16000000 / (width * height)),
  );
  if (scale < 0.65)
    throw Error(
      "This tree is too large for a legible image. Export JSON to preserve all details.",
    );
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(width * scale);
  canvas.height = Math.ceil(height * scale);
  const ctx = canvas.getContext("2d", { alpha: false });
  ctx.scale(scale, scale);
  ctx.fillStyle = "#f5f8fd";
  ctx.fillRect(0, 0, width + 1, height + 1);
  await document.fonts.ready;
  function text(value, x, y, size, weight, color, max) {
    ctx.font = weight + " " + size + 'px "Manrope Variable", sans-serif';
    ctx.fillStyle = color;
    ctx.fillText(value, x, y, max);
  }
  function rect(x, y, w, h, r, fill, stroke) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }
  const stats =
    people.length +
    (people.length === 1 ? " person" : " people") +
    "   /   " +
    count +
    (count === 1 ? " generation" : " generations");
  text(title, 46, 54, 27, 800, "#162338", width - 270);
  ctx.textAlign = "right";
  text(stats, width - 46, 52, 14, 600, "#50627d", 175);
  ctx.textAlign = "left";
  rect(46, 77, width - 92, 1, 0, "#ccd8e8");
  ctx.translate((width - left - right) / 2, 114);
  ctx.strokeStyle = "#849ab9";
  ctx.lineWidth = 2;
  for (const d of links) ctx.stroke(new Path2D(d));
  for (const { x, y } of junctions) {
    rect(x - 5, y - 5, 10, 10, 5, "#687fa2", "#ffffff");
  }
  for (const p of people) {
    const { x, y } = pos[p.id];
    if (hidden) {
      rect(x, y, W, H, 12, "#ffffff", "#849ab9");
      ctx.textAlign = "center";
      text(p.first, x + W / 2, y + H / 2 + 7, 20, 700, "#122f35", W - 16);
      ctx.textAlign = "left";
      continue;
    }
    const tone =
      p.sex === "Male" ? "#347ad4" : p.sex === "Female" ? "#8757c9" : "#78879b";
    rect(x, y, W, H, 12, "#ffffff", "#cfdbea");
    rect(x + 15, y + 21, 62, 62, 6, "#edf2fa", tone);
    if (p.photo) {
      const img = new Image();
      img.src = photoUrl(p.photo);
      try {
        await img.decode();
      } catch {
        throw Error(
          "Could not load the portrait for " + p.first + " " + p.last + ".",
        );
      }
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x + 17, y + 23, 58, 58, 5);
      ctx.clip();
      ctx.drawImage(img, x + 17, y + 23, 58, 58);
      ctx.restore();
    } else {
      ctx.textAlign = "center";
      text(
        (p.first.slice(0, 1) + p.last.slice(0, 1)).toUpperCase(),
        x + 46,
        y + 59,
        18,
        750,
        tone,
        50,
      );
      ctx.textAlign = "left";
    }
    const label = labels?.get(p.id);
    const top = label ? y - 9 : y;
    if (label) text(label, x + 92, y + 90, 12, 700, "#12675e", W - 103);
    text(p.first, x + 92, top + 36, 16, 760, "#162338", W - 103);
    text(surnameLabel(p), x + 92, top + 57, 16, 760, "#162338", W - 103);
    text(dateLabel(p), x + 92, top + 80, 12, 600, "#50627d", W - 103);
  }
  const png = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!png) throw Error("Could not create the tree image.");
  if (format === "png") return png;
  const { PDFDocument } = await import("pdf-lib");
  const pdf = await PDFDocument.create();
  pdf.setTitle(title);
  const image = await pdf.embedPng(await png.arrayBuffer());
  const page = pdf.addPage([width * 0.75, height * 0.75]);
  page.drawImage(image, { x: 0, y: 0, ...page.getSize() });
  return new Blob([await pdf.save()], { type: "application/pdf" });
}
