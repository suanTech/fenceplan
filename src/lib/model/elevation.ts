// Project millimetres onto a 680 × 370 drawing, allowing for each 100 mm post.
export function elevation(widths: number[]) {
  const span = widths.reduce((sum, width) => sum + width, 0) + 100 * (widths.length + 1);
  const scale = Math.min(0.13, 636 / span);
  const height = 1800 * scale;
  const top = 190 - height / 2;
  const postWidth = 100 * scale;
  let x = (680 - span * scale) / 2;
  const posts = [x];
  const bays = widths.map((width) => {
    const start = x + postWidth;
    const w = width * scale;
    x = start + w;
    posts.push(x);
    // Cap detail on unusually long runs.
    const pitch = width > 65000 ? w / 650 : postWidth;
    const boards = Array.from({ length: Math.min(650, Math.ceil(width / 100)) }, (_, j) => {
      const offset = j * pitch;
      const size = Math.min(pitch, w - offset);
      return { offset, size, center: offset + size / 2, radius: Math.min(1.3, size / 7) };
    });
    return {
      start,
      w,
      width,
      boards,
      labelWidth: w / 6.8,
      labelX: (start + w / 2) / 6.8,
      underline: `M0 ${height + 19}H${w}`,
      dimension: 'M0 -8V-38 M' + w + ' -8V-38 M0 -28H' + w,
    };
  });
  return {
    top,
    postWidth,
    postY: top - 10,
    postHeight: height + 10,
    capY: top - 12,
    capWidth: postWidth + 2,
    posts: posts.map((x) => ({ x, capX: x - 1 })),
    bays,
    labelY: (top - 28) / 3.7,
    boardHeight: height * 0.98,
    nails: [height * 0.15, height * 0.85],
    ground: top + height,
  };
}
