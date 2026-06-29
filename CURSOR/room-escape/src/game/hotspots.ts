import type { GameFlags } from "./types";

export interface HotspotDef {
  id: string;
  label: string;
  style: string;
  visible?: (flags: GameFlags) => boolean;
}

export const HOTSPOTS: HotspotDef[] = [
  {
    id: "painting",
    label: "그림",
    style: "top:12%;left:8%;width:18%;height:28%",
    visible: (f) => !f.painting_removed,
  },
  {
    id: "painting_back",
    label: "그림 뒤",
    style: "top:12%;left:8%;width:18%;height:28%",
    visible: (f) => f.painting_removed,
  },
  {
    id: "bookshelf",
    label: "책장",
    style: "top:10%;right:10%;width:22%;height:35%",
  },
  {
    id: "red_book",
    label: "빨간 책",
    style: "top:22%;right:14%;width:10%;height:14%",
    visible: (f) => !f.red_book_taken,
  },
  {
    id: "desk",
    label: "책상",
    style: "top:42%;left:32%;width:36%;height:22%",
  },
  {
    id: "memo",
    label: "메모",
    style: "top:44%;left:48%;width:10%;height:8%",
  },
  {
    id: "lamp",
    label: "램프",
    style: "top:40%;left:36%;width:8%;height:12%",
  },
  {
    id: "desk_drawer",
    label: "서랍",
    style: "top:54%;left:38%;width:24%;height:8%",
  },
  {
    id: "safe",
    label: "금고",
    style: "bottom:18%;left:10%;width:14%;height:18%",
    visible: (f) => !f.safe_open,
  },
  {
    id: "safe_open",
    label: "열린 금고",
    style: "bottom:18%;left:10%;width:14%;height:18%",
    visible: (f) => f.safe_open,
  },
  {
    id: "door",
    label: "문",
    style: "bottom:8%;right:6%;width:14%;height:55%",
    visible: (f) => !f.door_open,
  },
  {
    id: "door_open",
    label: "열린 문",
    style: "bottom:8%;right:6%;width:14%;height:55%",
    visible: (f) => f.door_open,
  },
];
