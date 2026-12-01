/**
 * Scripted fake memory store for Stage 1 (E2). Holds the index file and a
 * representative set of entries covering all three provenances (T10) and
 * urgent vs. normal memory (S4), in both interface languages.
 */

import type { Locale } from "../i18n/messages";
import type { MemoryEntry, MemorySource } from "./source";

function initialEntries(locale: Locale): MemoryEntry[] {
  if (locale === "zh-CN") {
    return [
      {
        id: "index",
        file: "MEMORY.md",
        isIndex: true,
        title: "记忆索引",
        text: "当前记录了作息偏好、正在跟进的项目与常用提醒：preferences.md、projects.md、health.md、tools.md。",
        when: "10 分钟前",
        device: "书房电脑",
        provenance: "inferred",
        urgent: false,
        recent: true,
      },
      {
        id: "urgent-allergy",
        file: "health.md",
        title: "饮食忌口",
        text: "对芒果过敏，推荐饮品或零食时不要包含芒果。",
        when: "今天 10:12",
        device: "手机",
        provenance: "user",
        urgent: true,
        recent: true,
      },
      {
        id: "pref-quiet",
        file: "preferences.md",
        title: "晚间勿扰习惯",
        text: "工作日晚上 11 点后通常准备休息，非紧急事项留到次日早上再提醒。",
        when: "昨天",
        device: "书房电脑",
        provenance: "inferred",
        urgent: false,
        recent: true,
      },
      {
        id: "proj-nl",
        file: "projects.md",
        title: "桌面端界面评审",
        text: "正在推进 NL 桌面端 Stage 1 页面，偏好紧凑清晰的布局，主按钮保持中性色。",
        when: "3 天前",
        device: "书房电脑",
        provenance: "user",
        urgent: false,
        recent: false,
      },
      {
        id: "tool-weather",
        file: "tools.md",
        title: "常用城市天气",
        text: "通过天气工具查询过上海与杭州的通勤天气，默认关注上海浦东。",
        when: "5 天前",
        device: "书架",
        provenance: "tool",
        urgent: false,
        recent: false,
      },
    ];
  }

  return [
    {
      id: "index",
      file: "MEMORY.md",
      isIndex: true,
      title: "Memory index",
      text: "Links to active memory files for habits, ongoing projects, and reminders: preferences.md, projects.md, health.md, tools.md.",
      when: "10 min ago",
      device: "Desk PC",
      provenance: "inferred",
      urgent: false,
      recent: true,
    },
    {
      id: "urgent-allergy",
      file: "health.md",
      title: "Food allergy",
      text: "Allergic to mango; never suggest drinks or snacks containing mango.",
      when: "Today 10:12",
      device: "Phone",
      provenance: "user",
      urgent: true,
      recent: true,
    },
    {
      id: "pref-quiet",
      file: "preferences.md",
      title: "Evening quiet routine",
      text: "Usually winds down after 11 PM on weekdays; hold non-urgent reminders until morning.",
      when: "Yesterday",
      device: "Desk PC",
      provenance: "inferred",
      urgent: false,
      recent: true,
    },
    {
      id: "proj-nl",
      file: "projects.md",
      title: "Desktop UI review",
      text: "Working through NL desktop Stage 1 screens; prefers calm layouts with neutral primary buttons.",
      when: "3 days ago",
      device: "Desk PC",
      provenance: "user",
      urgent: false,
      recent: false,
    },
    {
      id: "tool-weather",
      file: "tools.md",
      title: "Commute weather location",
      text: "Checked Shanghai and Hangzhou forecasts via the weather tool; defaults to Pudong, Shanghai.",
      when: "5 days ago",
      device: "Bookshelf",
      provenance: "tool",
      urgent: false,
      recent: false,
    },
  ];
}

export interface FakeMemoryOptions {
  organizing?: boolean;
}

export function createFakeMemorySource(locale: Locale, options: FakeMemoryOptions = {}): MemorySource {
  let items: readonly MemoryEntry[] = initialEntries(locale);
  const organizing = Boolean(options.organizing);
  const listeners = new Set<() => void>();
  const emit = () => {
    for (const listener of listeners) listener();
  };

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    entries() {
      return items;
    },
    organizing() {
      return organizing;
    },
    edit(id, text) {
      const trimmed = text.trim();
      if (!trimmed) return;
      let changed = false;
      const next = items.map((entry) => {
        if (entry.id !== id || entry.text === trimmed) return entry;
        changed = true;
        return { ...entry, text: trimmed };
      });
      if (!changed) return;
      items = next;
      emit();
    },
    remove(id) {
      const next = items.filter((entry) => entry.id !== id);
      if (next.length === items.length) return;
      items = next;
      emit();
    },
    exportAll() {
      return JSON.stringify({ format: "nl-memory-export", version: 1, entries: items }, null, 2);
    },
  };
}
