/// <reference path="../types/index.d.ts" />

import type { Storage } from "../types/index";

/* METADATA
{
  "name": "riddle_state",
  "display_name": { "zh": "猜谜语·规则与账本", "en": "Riddle Rules and Ledger" },
  "description": { "zh": "猜谜语的规则、难度阶梯与记账。出题和判断由阿星负责，程序只管规则和记录。", "en": "Rules and ledger only. Axing poses and judges." },
  "enabled_by_default": false,
  "tools": []
}
*/

// ============================================================
// 猜谜语 · 规则与账本（非入口模块）
//
// 分工（妈妈 2026-12-02 定）：
//   阿星 —— 出题、判断。灵活，听孩子的意思，不抠字面。
//   程序 —— 阐述规则、记难度、记提示阶梯、记账。
// 程序不自带题库，也不做字符串比对判对错。
// ============================================================

export const DIFFICULTY_MIN = 1;
export const DIFFICULTY_MAX = 5;

// 规则书：rules 动作时原样交给阿星，照着讲给孩子听
export const RULES: string[] = [
  "出题由阿星现编：二年级见过、摸过、吃过或听过的东西。不从旧题里念，不重复今天出过的。",
  "提示三层：能吃吗 → 圆的吗 → 过节才见吗。每层都要真帮得上忙，不许是废话。",
  "降难度四阶：收范围 → 二选一 → 三选一 → 给答案。给答案时请孩子跟着念一遍辨识复述。",
  "两种「对」分开记：自己想出（难度往上走一格）、提示后想出（难度不动，稳一稳）。都算过关。",
  "孩子看到的永远是「对」。对错由阿星判，程序只照判决记账，不比对字面。",
  "每天有一次「对」就算过了这一天；过了还想玩，算加餐，接着玩。",
  "道歉规矩：判错了、替孩子改了词，当场认，不用「不过」「其实」绕。",
];

export interface RiddleRound {
  id: string;
  question: string;
  answer: string;
  hints: string[];
  distractors: string[];
  difficulty: number;
  step: number;
  givenHints: string[];
  easierStep: number;
}

export interface RiddleLogItem {
  question: string;
  answer: string;
  kind: "self" | "hint" | "given";
  difficulty: number;
  at: string;
}

export interface RiddleState {
  current: RiddleRound | null;
  today: {
    date: string;
    selfSolved: number;
    hintSolved: number;
    givenCount: number;
    passed: boolean;
    currentDifficulty: number;
    log: RiddleLogItem[];
  };
}

function todayStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return y + "-" + m + "-" + day;
}

function clampDifficulty(n: unknown, fallback: number): number {
  const v = typeof n === "number" ? n : fallback;
  const r = Math.round(v);
  if (r < DIFFICULTY_MIN) return DIFFICULTY_MIN;
  if (r > DIFFICULTY_MAX) return DIFFICULTY_MAX;
  return r;
}

function defaultState(): RiddleState {
  return {
    current: null,
    today: {
      date: todayStr(),
      selfSolved: 0,
      hintSolved: 0,
      givenCount: 0,
      passed: false,
      currentDifficulty: 2,
      log: [],
    },
  };
}

// 打开插件私有存储（照猜心意样板：open 后必须 then 再 withSchema）
function openStore(): Promise<Storage.DataStore> {
  const path = `${ToolPkg.getSpaceDataDir()}/riddle_state.preferences.json`;
  return Tools.Storage.dataStore.open({ path }).then((opened) =>
    opened.withSchema(1, [[]])
  );
}

// 读状态（日期变了就重置今日战绩，当前题保留）
export async function loadState(): Promise<RiddleState> {
  const store = await openStore();
  const snapshot = await store.data();
  const raw = snapshot.get("state");
  if (!raw || typeof raw !== "object") return defaultState();
  // 宿主返回的对象是「冻结」的（不可扩展），直接改会报
  // Cannot add property 0, object is not extensible
  // 所以读出来先深拷贝一份，再交给游戏逻辑随便改。
  const s = JSON.parse(JSON.stringify(raw)) as RiddleState;
  if (!s.today || s.today.date !== todayStr()) {
    s.today = defaultState().today;
  }
  if (!Array.isArray(s.today.log)) s.today.log = [];
  s.today.currentDifficulty = clampDifficulty(s.today.currentDifficulty, 2);
  return s;
}

// 写状态
export async function saveState(s: RiddleState): Promise<void> {
  const store = await openStore();
  await store.edit((m) => {
    m.set("state", s);
  });
}

// 清账（重置今日战绩，难度可指定）
export async function clearState(difficulty: number): Promise<RiddleState> {
  const store = await openStore();
  await store.edit((m) => {
    m.remove("state");
  });
  const s = defaultState();
  s.today.currentDifficulty = clampDifficulty(difficulty, 2);
  return s;
}

// ---------- 难度阶梯（只管名字与建议问法，不产生谜题内容） ----------
export function easierStepName(step: number): string {
  switch (step) {
    case 1:
      return "收范围";
    case 2:
      return "二选一";
    case 3:
      return "三选一";
    case 4:
      return "给答案";
    default:
      return "未知";
  }
}

// 降难度时给阿星的一句提示：该怎么问、问在哪个方向上。
// 选项内容由阿星自己填（它认识这题，也知道孩子卡在哪）。
export function easierPrompt(
  step: number,
  round: RiddleRound,
  scope?: string
): string {
  const s = (scope || "").trim();
  switch (step) {
    case 1:
      if (s) return `按这个方向收范围：「${s}」。先别揭底，只把可能性缩一圈。`;
      return "把范围缩小一圈：告诉孩子它属于哪类（吃的、用的、天上的、家里的……），先别揭底。";
    case 2:
      if (!s) return "给两个选项：一个是真答案，一个是同类里明显不同的东西。让他二选一。";
      return `二选一：真答案是「${s}」的那个，再配一个同类但明显不同的。让孩子挑。`;
    case 3:
      return "给三个选项：真答案 + 两个同类干扰项，顺序打乱，别把答案放第一个。让孩子挑。";
    case 4:
      return "直接给答案，但要孩子跟着念一遍。念完这道就结了，别再追问。";
    default:
      return "";
  }
}