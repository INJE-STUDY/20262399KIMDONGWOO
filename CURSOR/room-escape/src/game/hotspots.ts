import type { GameFlags } from "./types";

export interface HotspotDef {
  id: string;
  label: string;
  emoji: string;
  style: string;
  zIndex: number;
  visible?: (flags: GameFlags) => boolean;
}

export const HOTSPOTS: HotspotDef[] = [
  {
    id: "painting",
    label: "그림",
    emoji: "🖼️",
    style: "top:8%;left:5%;width:22%;height:32%",
    zIndex: 2,
    visible: (f) => !f.painting_removed,
  },
  {
    id: "painting_back",
    label: "그림 뒤",
    emoji: "🔢",
    style: "top:8%;left:5%;width:22%;height:32%",
    zIndex: 2,
    visible: (f) => f.painting_removed,
  },
  {
    id: "bookshelf",
    label: "책장",
    emoji: "📚",
    style: "top:8%;right:5%;width:24%;height:34%",
    zIndex: 2,
  },
  {
    id: "memo",
    label: "메모",
    emoji: "📝",
    style: "top:46%;left:42%;width:16%;height:12%",
    zIndex: 4,
  },
  {
    id: "lamp",
    label: "램프",
    emoji: "💡",
    style: "top:42%;left:28%;width:12%;height:16%",
    zIndex: 3,
  },
  {
    id: "desk",
    label: "책상",
    emoji: "🪑",
    style: "top:40%;left:24%;width:52%;height:24%",
    zIndex: 1,
  },
  {
    id: "desk_drawer",
    label: "서랍",
    emoji: "🗄️",
    style: "top:58%;left:30%;width:40%;height:12%",
    zIndex: 5,
  },
  {
    id: "safe",
    label: "금고",
    emoji: "🔒",
    style: "bottom:14%;left:6%;width:18%;height:22%",
    zIndex: 3,
    visible: (f) => !f.safe_open,
  },
  {
    id: "safe_open",
    label: "열린 금고",
    emoji: "🔓",
    style: "bottom:14%;left:6%;width:18%;height:22%",
    zIndex: 3,
    visible: (f) => f.safe_open,
  },
  {
    id: "door",
    label: "문",
    emoji: "🚪",
    style: "bottom:6%;right:4%;width:18%;height:58%",
    zIndex: 2,
    visible: (f) => !f.door_open,
  },
  {
    id: "door_open",
    label: "열린 문",
    emoji: "🌅",
    style: "bottom:6%;right:4%;width:18%;height:58%",
    zIndex: 2,
    visible: (f) => f.door_open,
  },
];
