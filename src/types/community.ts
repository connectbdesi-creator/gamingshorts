// What the community API (worker/community.ts) sends to the site.
import type { PlatformSlug } from "@/lib/platforms";

export const MAX_COMMENT = 1000;
export const MAX_BIO = 200;
export const MAX_NAME = 24;
export const MAX_TIP = 1500;

export interface Member {
  id: number;
  name: string;
  staff: boolean;
}

export interface FollowedGame {
  slug: string;
  label: string;
}

export interface Me extends Member {
  bio: string;
  platforms: PlatformSlug[];
  games: FollowedGame[];
}

export interface Comment {
  id: number;
  /** Set only when the parent is in the same list. */
  parentId: number | null;
  body: string;
  spoiler: boolean;
  createdAt: string;
  pending: boolean;
  score: number;
  myVote: -1 | 0 | 1;
  mine: boolean;
  author: Member & { points: number };
}

/** A comment outside its story: the activity feed and profiles. */
export interface CommentPreview {
  id: number;
  story: string;
  storyTitle: string;
  /** Empty when the comment is marked as a spoiler. */
  body: string;
  spoiler: boolean;
  createdAt: string;
  author: Member;
}

export type LeaderboardRange = "week" | "month" | "all";

export interface LeaderboardRow extends Member {
  points: number;
  comments: number;
  tips: number;
}

export type TipKind = "news" | "leak";

export interface Contribution {
  kind: TipKind;
  story: string;
  storyTitle: string;
  reviewedAt: string;
}

export interface Profile extends Member {
  bio: string;
  platforms: PlatformSlug[];
  games: FollowedGame[];
  joinedAt: string;
  points: number;
  /** Place on the all-time board, or null without points. */
  rank: number | null;
  commentCount: number;
  upvotes: number;
  tipCount: number;
  followers: number;
  following: number;
  isMe: boolean;
  followedByMe: boolean;
  contributions: Contribution[];
  recent: CommentPreview[];
}

export interface MyTip {
  id: number;
  kind: TipKind;
  game: string;
  details: string;
  status: "pending" | "accepted" | "declined";
  story: string | null;
  createdAt: string;
}

export interface ModerationQueue {
  comments: (CommentPreview & { status: "pending" | "hidden"; reports: number })[];
  tips: (Omit<MyTip, "status" | "story"> & { sourceUrl: string; author: Member })[];
}
