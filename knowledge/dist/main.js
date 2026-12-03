"use strict";
/// <reference path="../types/index.d.ts" />
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerToolPkg = registerToolPkg;
/* METADATA
{
  "name": "knowledge",
  "display_name": { "zh": "常识题", "en": "Knowledge Quiz" },
  "description": { "zh": "和了了一起学常识，现场出题、亮知识点、降难度末步讲清知识。", "en": "Knowledge quiz: invent on the spot, light the fact up, explain it at the end." },
  "enabled_by_default": true,
  "category": "Education",
  "tools": [
    {
      "name": "knowledge",
      "display": {"label": {"zh": "常识题", "en": "Knowledge Quiz"}, "icon": "chat", "targetParameter": "action"},
      "description": {
        "zh": "常识题账本。action：rules(读规则书)、start(记下一道新题)、hint(给第N层提示，N=1-3)、answer(记账)、easier(降难度)、stats(战绩)、history(状态)、clear(清账)。出题与判断由阿星负责，程序只管规则和记录。",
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
// Pull the tool module into the dependency graph so its METADATA is discovered.
require("./tools");
/** Package registration entry. */
function registerToolPkg() {
    return true;
}
