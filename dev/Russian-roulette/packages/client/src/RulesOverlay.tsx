import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { t } from "./i18n";

const RULES = [
  ["Read the table", "The table sets the rank. Starred cards match it. Jokers always match."],
  ["Play or bluff", "Play 1–3 cards face down. Even one wrong rank makes the whole play a bluff."],
  ["Call a bluff", "Challenge the previous play. If they lied, they take the risk. If they told the truth, you do."],
  ["Stay at the table", "One splash in six. Every dry click raises the risk. A splash knocks you out. Last player wins."]
];

export function RulesOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [answer, setAnswer] = useState<"Joker" | "Ace">();
  useEffect(() => {
    if (open && !dialog.current?.open) {
      dialog.current?.showModal();
      dialog.current?.scrollTo(0, 0);
    } else if (!open) {
      dialog.current?.close();
      setAnswer(undefined);
    }
  }, [open]);
  return (
    <dialog ref={dialog} className="rules-dialog" data-testid="rules-overlay" aria-labelledby="rules-title" onCancel={onClose} onClick={event => { if (event.target === dialog.current) onClose(); }}>
      <div className="rules-card">
        <button className="rules-close" type="button" aria-label={t("Close rules")} onClick={onClose} data-testid="close-rules"><X size={20} /></button>
        <p className="eyebrow">{t("A minute to learn")}</p>
        <h2 id="rules-title">{t("How to play")}</h2>
        <ol className="rules-list">{RULES.map(([title, body]) => <li key={title}><strong>{t(title)}</strong><p>{t(body)}</p></li>)}</ol>
        <div className="rules-practice" role="group" aria-labelledby="practice-question">
          <strong id="practice-question">{t("On a Queen table, which play is a bluff?")}</strong>
          <div>
            <button type="button" aria-pressed={answer === "Joker"} onClick={() => setAnswer("Joker")}>{t("Queen + Joker")}</button>
            <button type="button" aria-pressed={answer === "Ace"} onClick={() => setAnswer("Ace")}>{t("Queen + Ace")}</button>
          </div>
          <p role="status">{answer && t(answer === "Ace" ? "Correct. The Ace breaks the claim." : "The Joker counts as a Queen. Try the other pair.")}</p>
        </div>
        <p className="rules-note">{t("After 30 seconds, a random card is played for you. If only you have cards, you must challenge instead.")}</p>
        <p className="rules-keys">{t("Solo shortcuts")} · {t("Card keys 1–5 · Enter to play · L to challenge")}</p>
        <button className="primary-button" type="button" onClick={onClose}>{t("Got it")}</button>
      </div>
    </dialog>
  );
}
