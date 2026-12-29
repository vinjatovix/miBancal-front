import './journalCard.css';

export function CardNotes({ text }: { readonly text?: string }) {
  if (!text) return null;
  return <p className="journal-card__notes">{text}</p>;
}
