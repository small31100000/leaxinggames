"use strict";
/// <reference path="../types/index.d.ts" />
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerToolPkg = registerToolPkg;
/* METADATA
{
  "name": "riddle",
  "display_name": { "zh": "猜谜语", "en": "Riddle" },
  "description": { "zh": "和了了玩猜谜语，现场出题、三层提示、降难度阶梯。", "en": "Play riddles: generate on the spot, three hints, lower difficulty." },
  "enabled_by_default": true,
  "category": "Education",
  "tools": [
    {
      "name": "riddle",
      "display": {"label": {"zh": "猜谜语", "en": "Riddle"}, "icon": "chat", "targetParameter": "action"},
      "description": {
        "zh": "猜谜语陪跑工具。action：start(出一题，返回谜面)、hint(给第N层提示，N=1-3)、answer(提交答案)、easier(降难度：收范围→二选一→三选一→给答案)、stats(战绩)、history(今日记录)。每天以一次「对」结束；两种「对」分开记账：自己想出(可升难度)、提示后想出(不抬难度)。",
        "en": "Riddle companion. action: start / hint(N) / answer / easier / stats / history."
      },
      "parameters": [
        {
          "name": "action",
          "description": {"zh": "操作名：start / hint / answer / easier / stats / history", "en": "Action name"},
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
          "description": {"zh": "answer 用：了了的答案", "en": "Child's answer"},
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
