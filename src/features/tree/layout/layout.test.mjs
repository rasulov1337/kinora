import { test } from "node:test";
import assert from "node:assert/strict";
import { layout, W, H } from "./layout.mts";

function fixture(parents) {
  return parents.map((ids, i) => ({
    id: String(i),
    first: "Relative",
    last: String(i),
    parents: ids.map(String),
    date: "",
  }));
}
function checkLayout(family, print) {
  const { pos, links, ...rest } = layout(family, print);
  const width = print ? 232 : W,
    height = print ? 104 : H;
  for (const p of family) {
    const point = pos[p.id];
    assert.ok(Number.isFinite(point.x) && Number.isFinite(point.y));
    for (const parent of p.parents) assert.ok(pos[parent].y + height < point.y);
    for (const q of family) {
      if (p !== q && pos[q.id].y === point.y)
        assert.ok(Math.abs(pos[q.id].x - point.x) >= width);
    }
  }
  // Sample the actual SVG path including quadratic bends. On screen a
  // partner line touches the portrait, while exports use a full-width card.
  for (const path of links) {
    let x, y;
    function check(px, py) {
      for (const [id, p] of Object.entries(pos)) {
        const inset = print || py > p.y + 114 ? 0 : W / 2 - 54;
        if (
          px > p.x + inset + 0.01 &&
          px < p.x + width - inset - 0.01 &&
          py > p.y + 0.01 &&
          py < p.y + height - 0.01
        )
          assert.fail(
            "Connector intersects " + id + " at " + [px, py] + " in " + path,
          );
      }
    }
    for (const [, op, args] of path.matchAll(/([MHVQ])([^MHVQ]+)/g)) {
      const [a, b, c, d] = args.trim().split(/\s+/).map(Number);
      if (op === "M") {
        x = a;
        y = b;
        continue;
      }
      const endX = op === "H" ? a : op === "Q" ? c : x,
        endY = op === "V" ? a : op === "Q" ? d : y;
      const midX = op === "Q" ? a : (x + endX) / 2,
        midY = op === "Q" ? b : (y + endY) / 2;
      for (let n = 0; n <= 64; n++) {
        const t = n / 64,
          u = 1 - t;
        check(
          u * u * x + 2 * u * t * midX + t * t * endX,
          u * u * y + 2 * u * t * midY + t * t * endY,
        );
      }
      x = endX;
      y = endY;
    }
  }
  return { pos, ...rest };
}
for (const print of [false, true]) {
  const mode = print ? "export" : "screen";
  test(
    mode +
      ": shorter ancestry aligns with its children in a five-generation tree",
    () => {
      const family = fixture([
        [],
        [],
        [],
        [0],
        [3],
        [],
        [3],
        [3],
        [4, 5],
        [],
        [4, 5],
        [4, 5],
        [4, 5],
        [1, 2],
        [4, 5],
        [8, 9],
        [8, 9],
        [12, 13],
        [10],
        [11],
        [14],
        [14],
        [10],
        [11],
      ]);
      family[15].date = "2004-01-01";
      const { pos, count } = checkLayout(family, print);
      assert.equal(count, 5);
      assert.equal(pos[1].y, pos[4].y);
      assert.equal(pos[12].y, pos[13].y);
      assert.ok(pos[15].x < pos[16].x);
    },
  );
  test(
    mode + ": deeper partner ancestry keeps siblings on the same row",
    () => {
      const family = fixture([
        [],
        [],
        [0, 1],
        [0, 1],
        [0],
        [2],
        [3],
        [],
        [7],
        [8],
        [9],
        [3, 10],
      ]);
      const { pos } = checkLayout(family, print);
      assert.equal(pos[2].y, pos[3].y);
      assert.equal(pos[3].y, pos[4].y);
      assert.equal(pos[3].y, pos[10].y);
      assert.equal(pos[5].y, pos[6].y);
      assert.equal(pos[6].y, pos[11].y);
    },
  );
  test(
    mode + ": interleaved cousin dates keep siblings grouped and chronological",
    () => {
      const family = fixture([[], [], [0, 1], [0, 1], [2], [3], [2], [3]]);
      for (const i of [2, 3, 4, 5, 6, 7]) family[i].date = String(2000 - i);
      const { pos } = checkLayout(family, print);
      assert.ok(
        pos[7].x < pos[5].x && pos[5].x < pos[6].x && pos[6].x < pos[4].x,
      );
    },
  );
  test(
    mode + ": skipped rows and multiple partners route around people",
    () => {
      checkLayout(fixture([[], [0], [1], [2], [0], [3, 4], [1], [2]]), print);
      checkLayout(fixture([[], [], [], [], [0, 1], [0, 2], [0, 3]]), print);
    },
  );
  test(mode + ": unrelated stems cross a rail without joining it", () => {
    const family = fixture([[], [], [0, 1], [0], [1], [1, 0]]);
    const { links } = layout(family, print);
    const horizontal = links
      .filter((path) => path.includes("H"))
      .map((path) => path.slice(1).split(/[ H]/).map(Number));
    const vertical = links
      .filter((path) => path.includes("V"))
      .map((path) => path.slice(1).split(/[ V]/).map(Number));
    assert.ok(
      vertical.some(([x, top, bottom]) =>
        horizontal.some(
          ([, y, end]) =>
            top < y &&
            y < bottom &&
            end < x &&
            x - end <= 4 &&
            horizontal.some(
              ([start, row]) => row === y && start > x && start - x <= 4,
            ) &&
            !horizontal.some(
              ([start, row, right]) => row === y && start <= x && x <= right,
            ),
        ),
      ),
    );
  });
}
test("empty tree and cycle validation", () => {
  assert.equal(layout([]).count, 0);
  assert.throws(() => layout(fixture([[1], [0]])), /loop/);
});
