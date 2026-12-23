// What the community API (worker/community.ts) sends to the site.
import type { PlatformSlug } from "@/lib/platforms";

export const MAX_COMMENT = 1000;
export const MAX_BIO = 200;
export const MAX_NAME = 24;
export const MAX_TIP = 1500;
/** Name of the meta tag on the page of a game that is out, so it can be rated. */
export const RATABLE_META = "game-ratable";

export interface Member {
  id: number;
  name: string;
  /** On the site's team, the AI moderator included. */
  staff: boolean;
  ai: boolean;
}

export interface FollowedGame {
  slug: string;
  label: string;
}

export interface Me extends Member {
  bio: string;
  platforms: PlatformSlug[];
  games: FollowedGame[];
  /** Replies not seen yet. */
  unread: number;
}

export interface Comment {
  id: number;
  /** Set only when the parent is in the same list. */
  parentId: number | null;
  /** 1 to 5 on a player's review of a game, whose body may be empty. */
  stars: number | null;
  body: string;
  spoiler: boolean;
  createdAt: string;
  pending: boolean;
  score: number;
  myVote: -1 | 0 | 1;
  mine: boolean;
  author: Member & { points: number };
}

/** A comment away from its page: the activity feed and profiles. */
export interface CommentPreview {
  id: number;
  /** The story or game: "/news/…" or "/game/…". */
  page: string;
  pageTitle: string;
  stars: number | null;
  /** Empty when the comment is marked as a spoiler. */
  body: string;
  spoiler: boolean;
  createdAt: string;
  author: Member;
}

export interface PageStats {
  score: number;
  /** Player reviews are counted apart, as ratings. */
  comments: number;
  ratings: number;
  /** All ratings added up. */
  stars: number;
}

export interface Notification extends CommentPreview {
  read: boolean;
}

export interface PageVote extends PageStats {
  myVote: -1 | 0 | 1;
}

export interface DiscussedPage extends PageStats {
  page: string;
  title: string;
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
