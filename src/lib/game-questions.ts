import { formatDate } from "@/lib/format";
import { isOut } from "@/lib/game-info";
import type { GameInfo } from "@/types/game-info";

export interface GameQuestion {
  question: string;
  answer: string;
}

/** Plain answers to what people ask about a game, from the same data as the info panel. The release date comes first. */
export function getGameQuestions(name: string, info: GameInfo): GameQuestion[] {
  const { released, release_window: window } = info;
  const questions: GameQuestion[] = [];
  const list = (items: string[]) => new Intl.ListFormat("en-US").format(items);

  if (released || window) {
    const out = isOut(info);
    questions.push({
      question: out ? `When did ${name} come out?` : `When does ${name} come out?`,
      answer: !released
        ? out
          ? `${name} came out in ${window}.`
          : `${name} is planned for ${window}, with no exact date yet.`
        : out
          ? `${name} came out ${info.note ? `in ${info.note} ` : ""}on ${formatDate(released)}.`
          : `${name} is due ${info.note ? `in ${info.note} ` : ""}on ${formatDate(released)}. Dates can change.`,
    });
  }
  if (info.platforms.length > 0) {
    questions.push({ question: `What platforms is ${name} on?`, answer: `${name} is listed for ${list(info.platforms)}.` });
  }
  if (info.developers.length > 0) {
    questions.push({
      question: `Who makes ${name}?`,
      answer: `${name} is developed by ${list(info.developers)}${info.publishers.length > 0 ? ` and published by ${list(info.publishers)}` : ""}.`,
    });
  }
  return questions;
}
