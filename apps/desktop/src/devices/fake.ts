/**
 * Scripted fake device registry for Stage 1 (E2). Uses the same device ids
 * as `conversation/fake.ts` so live sessions map directly onto each device,
 * and includes one recent enrollment to exercise the T2 security banner.
 */

import type { Device } from "../conversation/source";
import type { Locale } from "../i18n/messages";
import type { DeviceRecord, DevicesSource } from "./source";

function initialDevices(locale: Locale): DeviceRecord[] {
  if (locale === "zh-CN") {
    return [
      {
        id: "desk",
        name: "书房电脑",
        type: "computer",
        self: true,
        online: true,
        lastSeen: "在线",
        version: "0.1.0",
        capabilities: ["桌面端", "文件", "MCP 服务", "桌宠"],
      },
      {
        id: "phone",
        name: "手机",
        type: "phone",
        online: true,
        lastSeen: "在线",
        version: "0.1.0",
        capabilities: ["移动端", "推送通知", "语音"],
        recentEnrollment: true,
      },
      {
        id: "bookshelf",
        name: "书架",
        type: "speaker",
        online: true,
        lastSeen: "在线",
        version: "0.1.0",
        capabilities: ["唤醒词", "音频收发", "温湿度传感", "台灯控制"],
      },
      {
        id: "cloud",
        name: "云端节点",
        type: "server",
        online: false,
        lastSeen: "2 小时前",
        version: "0.1.0",
        capabilities: ["后台任务", "MCP 服务"],
      },
    ];
  }

  return [
    {
      id: "desk",
      name: "Desk PC",
      type: "computer",
      self: true,
      online: true,
      lastSeen: "Online",
      version: "0.1.0",
      capabilities: ["Desktop", "Files", "MCP servers", "Desktop pet"],
    },
    {
      id: "phone",
      name: "Phone",
      type: "phone",
      online: true,
      lastSeen: "Online",
      version: "0.1.0",
      capabilities: ["Mobile", "Push notifications", "Voice"],
      recentEnrollment: true,
    },
    {
      id: "bookshelf",
      name: "Bookshelf",
      type: "speaker",
      online: true,
      lastSeen: "Online",
      version: "0.1.0",
      capabilities: ["Wake word", "Audio I/O", "Room sensor", "Desk lamp"],
    },
    {
      id: "cloud",
      name: "Cloud node",
      type: "server",
      online: false,
      lastSeen: "2 hours ago",
      version: "0.1.0",
      capabilities: ["Background tasks", "MCP servers"],
    },
  ];
}

export function createFakeDevicesSource(locale: Locale): DevicesSource {
  let items: readonly DeviceRecord[] = initialDevices(locale);
  const listeners = new Set<() => void>();
  const emit = () => {
    for (const listener of listeners) listener();
  };

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    devices() {
      return items;
    },
    rename(id, name) {
      const trimmed = name.trim();
      if (!trimmed) return;
      items = items.map((device) => (device.id === id ? { ...device, name: trimmed } : device));
      emit();
    },
    remove(id) {
      const next = items.filter((device) => device.id !== id);
      if (next.length === items.length) return;
      items = next;
      emit();
    },
    acknowledge(id) {
      items = items.map((device) => (device.id === id ? { ...device, recentEnrollment: false } : device));
      emit();
    },
    add(name, type: Device["type"]) {
      const trimmed = name.trim();
      if (!trimmed) return;
      const next: DeviceRecord = {
        id: `device-${items.length + 1}`,
        name: trimmed,
        type,
        online: true,
        lastSeen: locale === "zh-CN" ? "刚刚" : "Just now",
        version: "0.1.0",
        capabilities: locale === "zh-CN" ? ["已接入"] : ["Enrolled"],
        recentEnrollment: true,
      };
      items = [...items, next];
      emit();
    },
  };
}
