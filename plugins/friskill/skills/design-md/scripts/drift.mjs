#!/usr/bin/env node
// DESIGN.md의 토큰 값과 실제 소스 코드의 색 리터럴을 대조한다.
// lint가 잡지 못하는 것: "DESIGN.md에 없는 색이 코드에 박혀 있다".
//
// 사용법:
//   node drift.mjs <DESIGN.md> <스캔할 경로...> [--top N]
//   node drift.mjs DESIGN.md src/ styles/
//   node drift.mjs DESIGN.md . --top 50
//
// 토큰 값은 design.md CLI의 css-tailwind export에서 얻는다 (YAML을 직접 파싱하지 않는다).

import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join } from "node:path";

const argv = process.argv.slice(2);
let top = 30;
const topAt = argv.indexOf("--top");
if (topAt !== -1) {
  top = Number(argv[topAt + 1]);
  if (!Number.isFinite(top) || top < 1) { console.error("--top 값이 잘못됐습니다."); process.exit(2); }
  argv.splice(topAt, 2);
}
const [designFile, ...targets] = argv;
if (!designFile || targets.length === 0) {
  console.error("usage: node drift.mjs <DESIGN.md> <path...> [--top N]");
  process.exit(2);
}

const SCAN_EXT = new Set([
  ".html", ".htm", ".css", ".scss", ".less",
  ".js", ".jsx", ".ts", ".tsx", ".vue", ".svelte",
]);
const SKIP_DIR = new Set([
  "node_modules", ".git", "dist", "build", "out", ".next", "coverage", ".omc", "vendor",
]);

// --- 1. DESIGN.md의 색 토큰 값 수집 ---------------------------------------

const norm = (hex) => {
  let h = hex.slice(1).toLowerCase();
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  if (h.length === 4) h = [...h.slice(0, 3)].map((c) => c + c).join("") + h[3] + h[3];
  if (h.length === 8 && h.slice(6) === "ff") h = h.slice(0, 6);   // 불투명 alpha는 무시
  return "#" + h;
};

let exported;
try {
  exported = execFileSync(
    "npx",
    ["-y", "@google/design.md", "export", "--format", "css-tailwind", designFile],
    { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
  );
} catch (e) {
  console.error("export 실패 — DESIGN.md가 유효한지 lint로 먼저 확인하세요.\n" + (e.stderr || e.message));
  process.exit(1);
}

const known = new Map();   // 정규화 hex -> 토큰 이름
for (const m of exported.matchAll(/--color-([\w-]+):\s*(#[0-9a-fA-F]{3,8})/g)) {
  known.set(norm(m[2]), m[1]);
}
if (known.size === 0) {
  console.error("DESIGN.md에서 색 토큰을 찾지 못했습니다.");
  process.exit(1);
}

// --- 2. 소스에서 색 리터럴 수집 -------------------------------------------

const files = [];
const walk = (p) => {
  const st = statSync(p);
  if (st.isDirectory()) {
    for (const name of readdirSync(p)) {
      if (SKIP_DIR.has(name) || name.startsWith(".")) continue;
      walk(join(p, name));
    }
  } else if (SCAN_EXT.has(extname(p))) {
    files.push(p);
  }
};
for (const t of targets) walk(t);

const HEX = /#[0-9a-fA-F]{3,8}\b/g;
const VALID_LEN = new Set([3, 4, 6, 8]);
const unknown = new Map();   // 정규화 hex -> { count, sites:[] }
let matchedCount = 0;

for (const file of files) {
  const lines = readFileSync(file, "utf8").split("\n");
  lines.forEach((line, i) => {
    // 색이 아닐 가능성이 높은 줄은 건너뛴다
    if (/https?:\/\/|url\(#|xlink:href|getElementById|querySelector/.test(line)) return;
    for (const m of line.matchAll(HEX)) {
      if (!VALID_LEN.has(m[0].length - 1)) continue;
      const hex = norm(m[0]);
      if (known.has(hex)) { matchedCount++; continue; }
      if (!unknown.has(hex)) unknown.set(hex, { count: 0, sites: [] });
      const rec = unknown.get(hex);
      rec.count++;
      if (rec.sites.length < 4) rec.sites.push(`${file}:${i + 1}`);
    }
  });
}

// --- 3. 보고 -------------------------------------------------------------

const ranked = [...unknown.entries()].sort((a, b) => b[1].count - a[1].count);
const report = {
  designFile,
  scanned: { files: files.length, tokens: known.size },
  matched: matchedCount,
  unknown: ranked.slice(0, top).map(([hex, r]) => ({ hex, count: r.count, sites: r.sites })),
  summary: {
    unknownValues: ranked.length,
    unknownOccurrences: ranked.reduce((n, [, r]) => n + r.count, 0),
    // 목록은 빈도순 상위 N개만 싣는다. 잘린 개수를 명시해 '전부 봤다'는 오해를 막는다.
    listed: Math.min(top, ranked.length),
    omittedFromList: Math.max(0, ranked.length - top),
  },
};
console.log(JSON.stringify(report, null, 2));

// DESIGN.md에 없는 색이 코드에 있으면 exit 1 (CI 게이트용)
process.exit(ranked.length > 0 ? 1 : 0);
