/// <reference path="../types/index.d.ts" />

import type { Storage } from "../types/index";

/* METADATA
{
  "name": "knowledge_state",
  "display_name": { "zh": "常识题·规则与账本", "en": "Knowledge Quiz Rules and Ledger" },
  "description": { "zh": "常识题的规则、难度阶梯与记账。出题和判断由阿星负责，程序只管规则和记录，不存题库。", "en": "Rules and ledger only. Axing poses and judges. No question bank stored." },
  "enabled_by_default": false,
  "tools": []
}
*/

// ============================================================
// 常识题 · 规则与账本（非入口模块）
//
// 分工（妈妈 2026-12-02 定，沿用谜语和急转弯）：
//   阿星 —— 出题、判断、讲知识。灵活，听孩子的意思，不抠字面。
//   程序 —— 阐述规则、记难度、记提示阶梯、记两种「对」。
//
// 存什么：今天自己想出几个、提示后想出几个、当前难度、
//         还有正在进行的这一道的三层提示（答完即删）。
// 不存什么：题目、答案、历史日志。一个都不存。
// ============================================================

export const DIFFICULTY_MIN = 1;
export const DIFFICULTY_MAX = 5;

// 规则书：rules 动作时原样交给阿星，照着讲给孩子听
export const RULES: string[] = [
  "题面必须自带一个真知识点：好常识题的答案一定是孩子能接触到的、真实的知识——大自然、生活、身体、天气、交通、身边事。答案不是知识点的，是「我猜你猜不到」的脑筋急转弯，不许出。素材从最近新闻＋生活里的真事里取，范围收在小学生的眼界里——让他今天就能接触到、能懂，不是考他没学过的课本知识。",
  "三层提示一层比一层点亮「从哪想起」：①点出这个知识点属于哪一类，提醒他别在题面里抠字 ②给一个更近的方向（哪个大洲／哪类生活／谁身上）③只差一层皮，绝不报答案。",
  "降难度四阶：收范围 → 二选一 → 三选一 → 给答案。第四步多一件事——必须讲清这个知识：答案是哪来的、为什么是这个，不光是「它对」。只报答案不讲知识，等于告诉他这题靠背。",
  "两种「对」分开记：自己想出（难度往上走一格）、提示后想出（难度不动，稳一稳）。都算过关。",
  "孩子看到的永远是「对」。对错由阿星判，程序只照判决记账，不比对字面。",
  "答对之后先别急着往下走，问一句「你从哪儿知道的？」——让他说说知识的来源，比我说一遍记得牢。说对了，我才接着夸。",
  "答错时不安慰过度、也不笑他：先说「这个你不知道很正常」，再讲知识，讲完补一句「这个你知道吗」——让他觉得是学到了，不是考砸了。",
  "出题的口气是一起考，不是考他：「我想考考你，也考考我自己。这个你知道吗？」",
  "每天有一次「对」就过了这一天；过了还想玩，算加餐，接着玩。",
  "五条红线一条都不许踩：成人梗与双关荤话；酒桌上的、骂人的、损人的；拿死人／傻子／残疾／穷人做笑点的；挖苦他同学、老师、家里人；「怎么说都算对、孩子学不到东西」的——答案不唯一不是错，开放式题目是更好的题：孩子能想到我没想到的、还说得有道理，那是他动脑了。要挡的不是「开放」，是「无论怎么答都能圆、孩子什么都没学到」。常识题尤其守「知识太偏、超纲太远」——出题前先想：这个知识点他今天能不能真的接触到？接触不到，就不许出。",
];

export interface KnowledgeRound {
  id: string;
  question: string;
  answer: string;
  hints: string[];
  distractors: string[];
  difficulty: number;
  step: number;
  givenHints: string[];
  easierStep: number;
  // 这个知识点是什么——降到第 4 步时必须由它讲清
  explain: string;
}

export interface KnowledgeState {
  current: KnowledgeRound | null;
  today: {
    date: string;
    selfSolved: number;
    hintSolved: number;
    givenCount: number;
    passed: boolean;
    currentDifficulty: number;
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

function defaultState(): KnowledgeState {
  return {
    current: null,
    today: {
      date: todayStr(),
      selfSolved: 0,
      hintSolved: 0,
      givenCount: 0,
      passed: false,
      currentDifficulty: 2,
    },
  };
}

// 打开插件私有存储（照猜心意样板：open 后必须 then 再 withSchema）
function openStore(): Promise<Storage.DataStore> {
  const path = `${ToolPkg.getSpaceDataDir()}/knowledge_state.preferences.json`;
  return Tools.Storage.dataStore.open({ path }).then((opened) =>
    opened.withSchema(1, [[]])
  );
}

// 读状态（日期变了就重置今日战绩，当前题保留）
export async function loadState(): Promise<KnowledgeState> {
  const store = await openStore();
  const snapshot = await store.data();
  const raw = snapshot.get("state");
  if (!raw || typeof raw !== "object") return defaultState();
  // 宿主返回的对象是「冻结」的（不可扩展），直接改会报
  // Cannot add property 0, object is not extensible
  // 所以读出来先深拷贝一份，再交给游戏逻辑随便改。
  const s = JSON.parse(JSON.stringify(raw)) as KnowledgeState;
  if (!s.today || s.today.date !== todayStr()) {
    s.today = defaultState().today;
  }
  s.today.currentDifficulty = clampDifficulty(s.today.currentDifficulty, 2);
  return s;
}

// 写状态
export async function saveState(s: KnowledgeState): Promise<void> {
  const store = await openStore();
  await store.edit((m) => {
    m.set("state", s);
  });
}

// 清账（重置今日战绩，难度可指定）
export async function clearState(difficulty: number): Promise<KnowledgeState> {
  const store = await openStore();
  await store.edit((m) => {
    m.remove("state");
  });
  const s = defaultState();
  s.today.currentDifficulty = clampDifficulty(difficulty, 2);
  return s;
}

// ---------- 难度阶梯（只管名字与建议问法，不产生题目内容） ----------
export function easierStepName(step: number): string {
  switch (step) {
    case 1:
      return "收范围";
    case 2:
      return "二选一";
    case 3:
      return "三选一";
    case 4:
      return "给答案并讲知识";
    default:
      return "未知";
  }
}

// 降难度时给阿星的一句提示：该怎么问、问在哪个方向上。
// 选项内容由阿星自己填（它认识这题，也知道孩子卡在哪个知识上）。
export function easierPrompt(
  step: number,
  round: KnowledgeRound,
  scope?: string
): string {
  const s = (scope || "").trim();
  const explain = (round.explain || "").trim();
  switch (step) {
    case 1:
      if (s) return `按这个方向收范围：「${s}」。先别揭底，只把可能性缩一圈。`;
      return "把范围缩小一圈：告诉孩子答案属于哪类（动物／地方／身体部位／天气现象……），先别揭底。";
    case 2:
      return "给两个选项：一个是真答案，一个和它挨着但明显不是。让他二选一，两个都可以试着想想看。";
    case 3:
      return "给三个选项：真答案 + 两个看着都像的干扰项。别把答案放第一个。";
    case 4:
      if (explain) {
        return `给答案，然后必须讲清知识：${explain} 告诉他答案是哪来的、为什么是这个，不光是「它对」。`;
      }
      return "给答案，然后必须讲清知识：答案是哪来的、为什么是这个。只报答案不讲知识，等于告诉他这题靠背。";
    default:
      return "";
  }
}