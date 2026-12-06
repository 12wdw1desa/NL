/**
 * Scripted data for the screens that have no source of their own yet:
 * memory, tools, devices' details, usage, and the character (UI design
 * note, section 5). Like the session fake (conversation/fake.ts), it plays
 * the part of what later stages read from the harness and the gateway; the
 * screens take it as props, so that a real source can replace it without
 * changing them.
 */

import type { Locale } from "../i18n/messages";

export type MemorySource = "user" | "character" | "tool";

export interface MemoryEntry {
  id: string;
  text: string;
  /** Which device wrote it, by name. */
  device: string;
  when: string;
  source: MemorySource;
  urgent?: boolean;
}

export type ToolPermission = "ask" | "allow" | "never";

export interface Tool {
  name: string;
  permission: ToolPermission;
}

export type ToolsetSource = "builtin" | "installed" | "mcp" | "remote";

export interface Toolset {
  id: string;
  name: string;
  description: string;
  source: ToolsetSource;
  on: boolean;
  tools: Tool[];
  /** An MCP server's state. */
  status?: "connected" | "failed";
  /** For a toolset of another device: its name. */
  device?: string;
  /** For this device's toolsets: whether the account's other devices may use it. */
  shared?: boolean;
}

/** What the devices screen shows besides what the sidebar knows (source.ts `Device`). */
export interface DeviceDetails {
  version: string;
  lastSeen?: string;
  capabilities: string[];
}

export interface UsageDay {
  /** The day's label on the axis, such as "11/18". */
  day: string;
  tokens: number;
}

export interface Usage {
  days: UsageDay[];
  today: { tokensIn: number; tokensOut: number; requests: number; cacheHitRate: number; cost: string };
  /** The operator's monthly limit and what this month used, in tokens. */
  month: { used: number; limit: number };
  byDevice: Array<{ name: string; tokens: number }>;
  byWork: Array<{ kind: "conversation" | "memory" | "tasks" | "voice"; tokens: number }>;
}

export interface CharacterPack {
  id: string;
  name: string;
  persona: string;
  author: string;
  builtin?: boolean;
}

export interface Demo {
  memory: { index: string; entries: MemoryEntry[]; summaries: number };
  toolsets: Toolset[];
  /** By node id, as in the session fake's devices. */
  devices: Record<string, DeviceDetails>;
  usage: Usage;
  packs: CharacterPack[];
  /** The gateway the first run fills in from an invite. */
  gateway: string;
}

const days = (values: number[]): UsageDay[] => values.map((tokens, index) => ({ day: `11/${18 + index}`, tokens }));
const DAILY = [182_000, 240_500, 96_300, 310_800, 275_400, 128_900, 64_200, 205_700, 348_100, 290_600, 156_400, 221_900, 402_300, 187_600];

function demo(locale: Locale): Demo {
  const zh = locale === "zh-CN";
  const laptop = zh ? "我的笔记本" : "My laptop";
  const desk = zh ? "书房电脑" : "Study desktop";
  const server = zh ? "家里的服务器" : "Home server";
  const phone = zh ? "手机" : "Phone";
  const speaker = zh ? "客厅音箱" : "Living room speaker";
  return {
    memory: {
      index: zh
        ? "关于你：偏好、日程习惯、家里的设备，以及正在进行的事。共 7 条，最近一次整理在今天 08:40。"
        : "About you: preferences, routines, the devices at home, and what is under way. 7 entries, last organized today at 08:40.",
      summaries: 5,
      entries: [
        { id: "m1", text: zh ? "不吃香菜，喜欢偏辣的川菜。" : "Does not eat coriander; likes spicy Sichuan food.", device: laptop, when: zh ? "今天 09:12" : "Today 09:12", source: "user" },
        { id: "m2", text: zh ? "周四晚上要交季度报告，提前一天提醒。" : "The quarterly report is due Thursday evening; remind a day ahead.", device: phone, when: zh ? "昨天" : "Yesterday", source: "user", urgent: true },
        { id: "m3", text: zh ? "工作日一般 23:30 前睡觉，之后少打扰。" : "Usually asleep by 23:30 on weekdays; keep quiet after that.", device: laptop, when: zh ? "周一" : "Mon", source: "character" },
        { id: "m4", text: zh ? "客厅音箱在晚上 7 点后音量调到 30%。" : "The living room speaker goes to 30% volume after 7 pm.", device: speaker, when: zh ? "11月28日" : "Nov 28", source: "tool" },
        { id: "m5", text: zh ? "在学日语，正在准备 N3，每天背 20 个单词。" : "Learning Japanese for the N3; 20 new words a day.", device: server, when: zh ? "11月25日" : "Nov 25", source: "user" },
        { id: "m6", text: zh ? "似乎更喜欢简短的回答，除非是在讨论代码。" : "Seems to prefer short answers, except when discussing code.", device: desk, when: zh ? "11月20日" : "Nov 20", source: "character" },
        { id: "m7", text: zh ? "书房打印机型号 HP M227，墨粉余量 18%。" : "The study printer is an HP M227 with 18% toner left.", device: desk, when: zh ? "11月12日" : "Nov 12", source: "tool" },
      ],
    },
    toolsets: [
      {
        id: "files",
        name: zh ? "文件" : "Files",
        description: zh ? "读写本机的文件和文件夹" : "Read and write this device's files and folders",
        source: "builtin",
        on: true,
        shared: false,
        tools: [
          { name: "read_file", permission: "allow" },
          { name: "write_file", permission: "ask" },
          { name: "delete_file", permission: "never" },
        ],
      },
      {
        id: "shell",
        name: zh ? "终端" : "Shell",
        description: zh ? "在本机运行命令" : "Run commands on this device",
        source: "builtin",
        on: true,
        shared: false,
        tools: [{ name: "run_command", permission: "ask" }],
      },
      {
        id: "calendar",
        name: zh ? "日历" : "Calendar",
        description: zh ? "查看和添加日程" : "See and add events",
        source: "installed",
        on: true,
        shared: true,
        tools: [
          { name: "list_events", permission: "allow" },
          { name: "add_event", permission: "ask" },
        ],
      },
      {
        id: "github",
        name: "MCP(github)",
        description: "npx @modelcontextprotocol/server-github",
        source: "mcp",
        on: true,
        status: "connected",
        tools: [
          { name: "search_issues", permission: "allow" },
          { name: "create_pull_request", permission: "ask" },
        ],
      },
      {
        id: "home",
        name: "MCP(home-assistant)",
        description: "http://homeassistant.local:8123/mcp",
        source: "mcp",
        on: false,
        status: "failed",
        tools: [{ name: "call_service", permission: "ask" }],
      },
      {
        id: "printer",
        name: zh ? "打印" : "Printing",
        description: zh ? "用书房的打印机打印" : "Print on the study printer",
        source: "remote",
        device: desk,
        on: true,
        tools: [{ name: "print_document", permission: "ask" }],
      },
      {
        id: "speaker",
        name: zh ? "音箱" : "Speaker",
        description: zh ? "播放音乐、调节音量" : "Play music and set the volume",
        source: "remote",
        device: speaker,
        on: true,
        tools: [
          { name: "play", permission: "allow" },
          { name: "set_volume", permission: "allow" },
        ],
      },
    ],
    devices: {
      laptop: { version: "0.1.0", capabilities: zh ? ["文件", "终端", "屏幕", "通知"] : ["Files", "Shell", "Screen", "Notifications"] },
      desktop3: { version: "0.1.0", capabilities: zh ? ["文件", "终端", "打印"] : ["Files", "Shell", "Printing"] },
      homeserver: { version: "0.1.0", capabilities: zh ? ["文件", "终端", "定时任务"] : ["Files", "Shell", "Routines"] },
      phone: { version: "0.1.0", lastSeen: zh ? "2 小时前" : "2 hours ago", capabilities: zh ? ["相机", "位置", "通知"] : ["Camera", "Location", "Notifications"] },
      speaker: { version: "0.1.0", capabilities: zh ? ["麦克风", "扬声器", "灯光"] : ["Microphone", "Speaker", "Lights"] },
    },
    usage: {
      days: days(DAILY),
      today: { tokensIn: 151_200, tokensOut: 36_400, requests: 64, cacheHitRate: 0.82, cost: zh ? "¥0.41" : "$0.06" },
      month: { used: 3_110_700, limit: 5_000_000 },
      byDevice: [
        { name: laptop, tokens: 1_420_300 },
        { name: server, tokens: 862_100 },
        { name: desk, tokens: 497_600 },
        { name: phone, tokens: 214_900 },
        { name: speaker, tokens: 115_800 },
      ],
      byWork: [
        { kind: "conversation", tokens: 2_104_500 },
        { kind: "tasks", tokens: 588_200 },
        { kind: "memory", tokens: 301_400 },
        { kind: "voice", tokens: 116_600 },
      ],
    },
    packs: [
      {
        id: "ball",
        name: zh ? "小球" : "The ball",
        persona: zh ? "NL 自带的形象：一颗软乎乎的小球，话不多，但总在旁边。" : "NL's own avatar: a soft little ball of few words that is always nearby.",
        author: "NL",
        builtin: true,
      },
      {
        id: "dafeiyu",
        name: zh ? "大肥鱼" : "Dafeiyu",
        persona: zh ? "爱吐槽、热心肠，记得你说过的每一件小事。" : "Teasing and warm-hearted; remembers every little thing you said.",
        author: zh ? "（你导入的形象包）" : "(a pack you imported)",
      },
    ],
    gateway: "https://nl.example.org",
  };
}

const cache = new Map<Locale, Demo>();

/** The scripted data in `locale`, built once per language. */
export function demoData(locale: Locale): Demo {
  let data = cache.get(locale);
  if (!data) {
    data = demo(locale);
    cache.set(locale, data);
  }
  return data;
}
