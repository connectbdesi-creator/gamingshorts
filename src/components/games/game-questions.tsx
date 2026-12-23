import type { GameQuestion } from "@/lib/game-questions";

export function GameQuestions({ name, questions }: { name: string; questions: GameQuestion[] }) {
  if (questions.length === 0) return null;

  return (
    <section aria-labelledby="questions" className="max-w-3xl">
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
