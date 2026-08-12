#!/usr/bin/env node
// Figma Variables(SoT)와 코드의 토큰 값을 대조한다.
//
// 사용법:
//   node compare.mjs <sot.json> <code.json> [alias.json]
//
// sot.json  : Figma MCP get_variable_defs 출력을 그대로 저장한 것
// code.json : 코드에서 뽑은 { 토큰명: 값 } 평면 객체
// alias.json: { "코드쪽이름": "SoT쪽이름" } 이름 규칙이 다를 때의 매핑 (선택)
//
// 두 쪽 모두 var() 참조 체인을 끝까지 풀어서 최종값으로 비교한다.
// 코드는 보통 var(--brand-600) 처럼 참조로 쓰고 Figma는 resolve된 값을 주기 때문이다.

import { readFileSync } from "node:fs";

const [sotPath, codePath, aliasPath] = process.argv.slice(2);
if (!sotPath || !codePath) {
  console.error("usage: node compare.mjs <sot.json> <code.json> [alias.json]");
  process.exit(2);
}

const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));

// --- 이름 정규화 ----------------------------------------------------------
// var(--action-primary-bg) · radius/lg · --action-primary-bg → action-primary-bg
const normKey = (k) =>
  k.replace(/^var\(\s*--/, "")
    .replace(/\)\s*$/, "")
    .replace(/^--/, "")
    .trim()
    .toLowerCase()
    .replace(/[\s/]+/g, "-")
    .replace(/-+/g, "-");

// --- 값 정규화 ------------------------------------------------------------
const normColor = (v) => {
  let h = v.slice(1).toLowerCase();
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  if (h.length === 8 && h.endsWith("ff")) h = h.slice(0, 6);
  return "#" + h;
};

const normValue = (v) => {
  if (v == null) return "";
  let s = String(v).trim();
  if (/^#[0-9a-f]{3,8}$/i.test(s)) return normColor(s);
  // 48 · 48px · 48.0 → 48   (Figma는 단위 없는 숫자, 코드는 px를 쓴다)
  const num = s.match(/^(-?\d*\.?\d+)(px|rem|em)?$/i);
  if (num) {
    const n = parseFloat(num[1]);
    const unit = (num[2] || "").toLowerCase();
    return unit === "rem" || unit === "em" ? `${n * 16}` : `${n}`;
  }
  return s.toLowerCase();
};

// --- var() 체인 해석 ------------------------------------------------------
const buildResolver = (table) => {
  const cache = new Map();
  const resolve = (key, seen = new Set()) => {
    if (cache.has(key)) return cache.get(key);
    if (seen.has(key)) return "<circular>";
    seen.add(key);
    const raw = table[key];
    if (raw == null) return undefined;
    const s = String(raw).trim();
    const ref = s.match(/^var\(\s*(--[\w-]+)\s*\)$/);
    let out;
    if (ref) {
      const target = normKey(ref[1]);
      const r = resolve(target, seen);
      out = r === undefined ? `<unresolved:${target}>` : r;
    } else {
      out = normValue(s);
    }
    cache.set(key, out);
    return out;
  };
  return resolve;
};

const flatten = (obj) => {
  const out = {};
  for (const [k, v] of Object.entries(obj)) out[normKey(k)] = v;
  return out;
};

const sotTable = flatten(readJson(sotPath));
const codeTable = flatten(readJson(codePath));
const alias = aliasPath ? readJson(aliasPath) : {};
const aliasNorm = new Map(Object.entries(alias).map(([a, b]) => [normKey(a), normKey(b)]));

// Font(...) 같은 합성 값과 빈 값은 값 비교 대상이 아니다
const isComparable = (v) =>
  typeof v === "string" && v !== "" && !/^font\(/i.test(v) && !v.startsWith("<");

const resolveSot = buildResolver(sotTable);
const resolveCode = buildResolver(codeTable);

const sotKeys = new Set(Object.keys(sotTable));
const codeKeys = new Set(Object.keys(codeTable));

const mismatched = [];
const matched = [];
const onlyInCode = [];
const aliasApplied = [];

for (const ck of codeKeys) {
  const target = aliasNorm.get(ck) ?? ck;
  if (aliasNorm.has(ck) && sotKeys.has(target)) aliasApplied.push(`${ck} → ${target}`);
  if (!sotKeys.has(target)) { onlyInCode.push(ck); continue; }
  const cv = resolveCode(ck);
  const sv = resolveSot(target);
  if (!isComparable(cv) || !isComparable(sv)) continue;
  if (cv === sv) matched.push(ck);
  else mismatched.push({ token: ck, sot: sv, code: cv, sotKey: target !== ck ? target : undefined });
}

const aliasTargets = new Set(aliasNorm.values());
const onlyInSot = [...sotKeys].filter(
  (k) => !codeKeys.has(k) && !aliasTargets.has(k) && isComparable(resolveSot(k)),
);

const report = {
  sot: sotPath,
  code: codePath,
  summary: {
    compared: matched.length + mismatched.length,
    matched: matched.length,
    mismatched: mismatched.length,
    onlyInSot: onlyInSot.length,
    onlyInCode: onlyInCode.length,
    aliasApplied: aliasApplied.length,
  },
  mismatched,
  onlyInSot,
  onlyInCode,
  aliasApplied,
};
console.log(JSON.stringify(report, null, 2));

// 값이 어긋난 토큰이 있으면 exit 1. 한쪽에만 있는 것은 게이트로 삼지 않는다
// (컴포넌트 하나만 조회하면 나머지 토큰은 당연히 SoT 쪽에 안 나온다).
process.exit(mismatched.length > 0 ? 1 : 0);
