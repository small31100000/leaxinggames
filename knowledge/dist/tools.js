"use strict";
/// <reference path="../types/index.d.ts" />
Object.defineProperty(exports, "__esModule", { value: true });
exports.knowledge = knowledge;
/* METADATA
{
  "name": "knowledge",
  "display_name": { "zh": "常识题", "en": "Knowledge Quiz" },
  "description": { "zh": "和了了一起学常识的账本与规则。出题与判断由阿星负责（阿星自己编题、自己听孩子的答案判对错、自己讲清知识点），程序只负责：说规则、记难度、记三层提示和降难度走到第几步、记两种「对」。孩子看到的永远是「对」。", "en": "Ledger and rules for knowledge quiz. Axing poses the question, judges and explains the fact; the program only keeps rules, difficulty and the ledger." },
  "enabled_by_default": true,
  "category": "Education",
  "tools": [
    {
      "name": "knowledge",
      "display": {"label": {"zh": "常识题", "en": "Knowledge Quiz"}, "icon": "chat", "targetParameter": "action"},
      "description": {
        "zh": "常识题账本。action：rules(读规则书+当前难度)、start(记下一道新题，需传 question/answer/explain/hints/distractors)、hint(给出第 level 层提示)、answer(阿星判完后记账：text=孩子原话，correct=true/false)、easier(降一档难度，返回这一步该怎么说)、stats(今日战绩)、history(状态)、clear(清账)。程序不自带题库、不存题目、不做字面比对——出题和判断都由阿星来。",
        "en": "Knowledge quiz ledger. action: rules / start / hint / answer / easier / stats / history / clear."
      },
      "parameters": [
        {
          "name": "action",
          "description": {"zh": "操作名：rules / start / hint / answer / easier / stats / history / clear", "en": "Action name"},
          "type": "string",
          "required": true
        },
        {
          "name": "level",
          "description": {"zh": "hint 用：第几层提示（1-3）", "en": "Hint level 1-3"},
          "type": "number",
          "required": false
        },
        {
          "name": "text",
          "description": {"zh": "answer 用：孩子说的原话（不加工，原样交上来）", "en": "Child's answer, verbatim"},
          "type": "string",
          "required": false
        },
        {
          "name": "correct",
          "description": {"zh": "answer 用：阿星判定这道答对了没有（true/false）。程序不自己比字，只照这个记账", "en": "Axing's verdict"},
          "type": "boolean",
          "required": false
        },
        {
          "name": "question",
          "description": {"zh": "start 用：阿星现编的题面", "en": "Question text"},
          "type": "string",
          "required": false
        },
        {
          "name": "answer",
          "description": {"zh": "start 用：答案（必须是一个真实知识点）", "en": "Answer"},
          "type": "string",
          "required": false
        },
        {
          "name": "explain",
          "description": {"zh": "start 用：这个知识点是什么——答案是哪来的、为什么是这个。降到最后一步要用它讲清。", "en": "What the fact is"},
          "type": "string",
          "required": false
        },
        {
          "name": "hints",
          "description": {"zh": "start 用：三层提示，用 | 隔开（①点出知识点属于哪类 ②给更近的方向 ③只差一层皮）", "en": "Three hints separated by |"},
          "type": "string",
          "required": false
        },
        {
          "name": "distractors",
          "description": {"zh": "start 用：干扰项，用 | 隔开（两三个，看着都像的）", "en": "Distractors separated by |"},
          "type": "string",
          "required": false
        },
        {
          "name": "difficulty",
          "description": {"zh": "start/clear 用：指定难度 1-5（不传则沿用当前）", "en": "Difficulty 1-5"},
          "type": "number",
          "required": false
        },
        {
          "name": "scope",
          "description": {"zh": "easier 用：这次收范围收在哪个方向上，选填", "en": "Optional narrowing hint"},
          "type": "string",
          "required": false
        }
      ]
    }
  ]
}
*/
// 值导入：编译成 require("./state")，METADATA 注释跟着进产物
const state_1 = require("./state");
function splitList(v) {
    if (!v)
        return [];
    // 只认 | 和换行做分隔符。
    // 中文逗号、顿号留给句子自己用——提示语里本来就要断句，
    // 早先按顿号切，把「是活的东西吗？是活的，会动。」劈成了两半。
    return v
        .split(/[|\r\n]+/)
        .map((x) => x.trim())
        .filter((x) => x.length > 0);
}
function ledgerOf(s) {
    return {
        selfSolved: s.today.selfSolved,
        hintSolved: s.today.hintSolved,
        givenCount: s.today.givenCount,
        currentDifficulty: s.today.currentDifficulty,
        passedToday: s.today.passed,
    };
}
async function knowledge(params) {
    const s = await (0, state_1.loadState)();
    if (!s) {
        return { ok: false, message: "状态读不出来，等一下再试。" };
    }
    switch (params.action) {
        // ---------- 读规则书 ----------
        case "rules": {
            return {
                ok: true,
                rules: state_1.RULES,
                currentDifficulty: s.today.currentDifficulty,
                ledger: ledgerOf(s),
            };
        }
        // ---------- 记下一道新题（题面由阿星现编） ----------
        case "start": {
            const question = (params.question || "").trim();
            const answer = (params.answer || "").trim();
            const explain = (params.explain || "").trim();
            if (!question || !answer) {
                return {
                    ok: false,
                    need: ["question", "answer", "explain", "hints", "distractors"],
                    message: "程序不自带题库。请你（阿星）现编一道：传 question（题面）、answer（答案）、explain（这个知识点是什么）、hints（三层提示，用 | 隔开）、distractors（两三个干扰项，用 | 隔开）。答案一定是一个真实知识点。",
                    rules: state_1.RULES,
                };
            }
            const diff = Math.min(state_1.DIFFICULTY_MAX, Math.max(state_1.DIFFICULTY_MIN, Math.round(params.difficulty ?? s.today.currentDifficulty)));
            s.current = {
                id: "k" + String(Date.now()),
                question,
                answer,
                hints: splitList(params.hints),
                distractors: splitList(params.distractors),
                difficulty: diff,
                step: 0,
                givenHints: [],
                easierStep: 0,
                explain,
            };
            await (0, state_1.saveState)(s);
            return {
                ok: true,
                question,
                difficulty: diff,
                message: "记下了。题面可以照着说给孩子听，念一遍就够，别重复念。口气是一起考，不是考他。",
            };
        }
        // ---------- 给一层提示 ----------
        case "hint": {
            if (!s.current)
                return { ok: false, message: "账本上没有题。先 start 记一道。" };
            const lv = params.level || s.current.step + 1;
            if (lv < 1 || lv > 3)
                return { ok: false, message: "提示只有三层。level 说 1、2 或 3。" };
            const hint = s.current.hints[lv - 1];
            if (!hint)
                return { ok: false, message: `这道题你没给第 ${lv} 层提示。` };
            if (s.current.givenHints.indexOf(hint) >= 0) {
                return { ok: true, level: lv, hint, already: true, message: "这层已经给过了。" };
            }
            s.current.givenHints.push(hint);
            s.current.step = Math.max(s.current.step, lv);
            await (0, state_1.saveState)(s);
            return { ok: true, level: lv, hint, hintsGiven: s.current.givenHints.length };
        }
        // ---------- 记账（对错由阿星判） ----------
        case "answer": {
            if (!s.current)
                return { ok: false, message: "账本上没有题。先 start 记一道。" };
            // 阿星没给判定，就先不收账——程序不替阿星判。
            if (typeof params.correct !== "boolean") {
                return {
                    ok: false,
                    needVerdict: true,
                    message: "这道算不算对，由你（阿星）判。你觉得孩子说对了、意思到了，就带 correct=true 再来记；还差一点就 correct=false。程序不比对字面。",
                    childSaid: params.text ?? "",
                    answerKey: s.current.answer,
                };
            }
            const childSaid = (params.text || "").trim();
            const question = s.current.question;
            const answer = s.current.answer;
            const difficulty = s.current.difficulty;
            const explain = s.current.explain;
            const usedHelp = s.current.givenHints.length > 0 || s.current.easierStep > 0;
            if (!params.correct) {
                // 没对：不记账、不降难度、不收题。只回话，把下一步交给阿星。
                return {
                    ok: true,
                    correct: false,
                    childSaid,
                    hintsGiven: s.current.givenHints.length,
                    easierStep: s.current.easierStep,
                    message: "还没答上来。别报答案，别泄气——先说「这个你不知道很正常」，再讲知识，讲完补一句「这个你知道吗」。",
                };
            }
            // 对了：两种「对」分开记
            if (usedHelp) {
                s.today.hintSolved++;
            }
            else {
                s.today.selfSolved++;
                if (s.today.currentDifficulty < state_1.DIFFICULTY_MAX) {
                    s.today.currentDifficulty++;
                }
            }
            s.today.passed = true;
            s.current = null; // 答完即删
            await (0, state_1.saveState)(s);
            return {
                ok: true,
                correct: true,
                kind: usedHelp ? "hint" : "self",
                difficulty,
                childSaid,
                question,
                answer,
                explain,
                message: usedHelp
                    ? "对！提示帮了忙，他也想出来了。这道收了。"
                    : "对！他自己想出来的。这道收了。",
                ask: "别急着往下走。先问一句「你从哪儿知道的？」，让他说说知识的来源。说对了再夸，夸到点上。",
                ledger: ledgerOf(s),
            };
        }
        // ---------- 降一档难度 ----------
        case "easier": {
            if (!s.current)
                return { ok: false, message: "账本上没有题。先 start 记一道。" };
            s.current.easierStep = Math.min(s.current.easierStep + 1, 4);
            const step = s.current.easierStep;
            if (s.today.currentDifficulty > state_1.DIFFICULTY_MIN)
                s.today.currentDifficulty--;
            const name = (0, state_1.easierStepName)(step);
            const prompt = (0, state_1.easierPrompt)(step, s.current, params.scope);
            if (step === 4) {
                const round = s.current;
                s.today.givenCount++;
                s.today.passed = true;
                s.current = null;
                await (0, state_1.saveState)(s);
                return {
                    ok: true,
                    easierStep: step,
                    easierStepName: name,
                    giveAnswer: true,
                    answer: round.answer,
                    explain: round.explain,
                    question: round.question,
                    prompt,
                    message: round.explain
                        ? "给答案，然后讲清知识——只报答案不讲知识，等于告诉他这题靠背。"
                        : "给答案，然后补一句这个知识是什么：答案是哪来的、为什么是这个。不讲知识等于告诉他这题靠背。",
                    ledger: ledgerOf(s),
                };
            }
            await (0, state_1.saveState)(s);
            return {
                ok: true,
                easierStep: step,
                easierStepName: name,
                prompt,
                answerKey: s.current ? s.current.answer : undefined,
                ledger: ledgerOf(s),
            };
        }
        // ---------- 今日战绩 ----------
        case "stats": {
            return {
                ok: true,
                today: {
                    date: s.today.date,
                    ...ledgerOf(s),
                    currentExists: !!s.current,
                },
            };
        }
        // ---------- 当前状态 ----------
        case "history": {
            return {
                ok: true,
                today: ledgerOf(s),
                current: s.current
                    ? {
                        question: s.current.question,
                        difficulty: s.current.difficulty,
                        step: s.current.step,
                        easierStep: s.current.easierStep,
                        hintsGiven: s.current.givenHints.length,
                    }
                    : null,
            };
        }
        // ---------- 清账 ----------
        case "clear": {
            const fresh = await (0, state_1.clearState)(params.difficulty ?? 2);
            return { ok: true, cleared: true, difficulty: fresh.today.currentDifficulty };
        }
        default:
            return {
                ok: false,
                message: "未知操作。可用：rules / start / hint / answer / easier / stats / history / clear",
            };
    }
}
