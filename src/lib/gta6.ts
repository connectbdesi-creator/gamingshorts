/**
 * The facts on /gta-6. Edit this file when something changes, and move
 * CHECKED_ON forward only after re-checking every row against its source.
 */
export const CHECKED_ON = "2026-12-23";

export interface StatusRow {
  topic: string;
  answer: string;
  detail: string;
  source: { name: string; url: string };
}

export const GTA6_STATUS: StatusRow[] = [
  {
    topic: "PS5 and Xbox Series X|S",
    answer: "Out now",
    detail: "Released on 19 November 2026.",
    source: { name: "Rockstar Games", url: "https://www.rockstargames.com/VI" },
  },
  {
    topic: "PC",
    answer: "Not announced",
    detail:
      "Rockstar has only named PS5 and Xbox. GamesBeat reported a target of early 2027, citing anonymous sources, and that is unconfirmed.",
    source: { name: "IBTimes UK", url: "https://www.ibtimes.co.uk/gta-vi-pc-release-early-2027-report-1833680" },
  },
  {
    topic: "GTA 6 Online",
    answer: "Not announced",
    detail:
      "Rockstar has given no name or date. Bloomberg reported that it is expected in 2027. Take-Two says it will keep supporting the current GTA Online.",
    source: { name: "IBTimes", url: "https://www.ibtimes.com.au/gta-6-online-mode-rockstar-announcement-1879842" },
  },
];

export const GTA6_INDIA_PRICES = {
  rows: [
    { edition: "Standard Edition", price: "₹5,999" },
    { edition: "Ultimate Edition", price: "₹7,499" },
    { edition: "Upgrade from Standard to Ultimate", price: "₹1,500" },
  ],
  note: "PlayStation Store and Xbox Store prices as reported on 20 November 2026. Check the store before you buy.",
  source: {
    name: "Outlook Money",
    url: "https://www.outlookmoney.com/news/planning-to-buy-gta-6-heres-how-much-it-costs-in-india",
  },
};
