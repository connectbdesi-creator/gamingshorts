import { formatDate } from "@/lib/format";
import { hasPlaceholderDate } from "@/lib/game-info";
import type { GameInfo } from "@/types/game-info";

/** Plain answers to what people ask about a game, from the same RAWG data as the info panel. */
function getQuestions(name: string, info: GameInfo): { question: string; answer: string }[] {
  const { released } = info;
  const questions: { question: string; answer: string }[] = [];
  const list = (items: string[]) => new Intl.ListFormat("en-US").format(items);

  if (released) {
    const out = released <= new Date().toISOString().slice(0, 10);
    questions.push({
      question: out ? `When did ${name} come out?` : `When does ${name} come out?`,
      answer: hasPlaceholderDate(released)
        ? `${name} is listed for ${released.slice(0, 4)}, with no exact date yet.`
        : out
          ? `${name} came out on ${formatDate(released)}.`
          : `${name} is due on ${formatDate(released)}. Dates can change.`,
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

export function GameQuestions({ name, info }: { name: string; info: GameInfo }) {
  const questions = getQuestions(name, info);
  if (questions.length === 0) return null;

  return (
    <section aria-labelledby="questions" className="mt-12 max-w-3xl">
      <h2 id="questions" className="headline text-2xl text-foreground">{name}: quick answers</h2>
      <dl className="mt-4 divide-y divide-border border-y border-border">
        {questions.map((q) => (
          <div key={q.question} className="py-4">
            <dt className="font-bold text-foreground">{q.question}</dt>
            <dd className="mt-1 text-foreground-muted">{q.answer}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
