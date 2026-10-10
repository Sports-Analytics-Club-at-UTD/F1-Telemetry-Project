import SessionSelector from "./SessionSelector";

interface Props {
  onLoadSession: (year: number, round: number, sessionType: string) => Promise<void>;
}

/* ==================== Session Selection Page ==================== */
export default function SessionSelectionPage({ onLoadSession }: Props) {
  return <SessionSelector onLoadSession={onLoadSession} />;
}
