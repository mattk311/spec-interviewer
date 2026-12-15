export type TranscriptTurn = {
  role: "interviewer" | "owner";
  content: string;
};

const TURN = /^\*\*(Interviewer|Product owner):\*\*\s*(.*)$/;

export function parseTranscript(markdown: string): TranscriptTurn[] {
  const turns: TranscriptTurn[] = [];
  let current: TranscriptTurn | null = null;
  const buffer: string[] = [];

  const flush = () => {
    if (!current) return;
    current.content = buffer.join("\n").trim();
    if (current.content) turns.push(current);
    buffer.length = 0;
  };

  for (const line of markdown.split(/\r?\n/)) {
    const match = line.match(TURN);
    if (match) {
      flush();
      current = {
        role: match[1] === "Interviewer" ? "interviewer" : "owner",
        content: "",
      };
      if (match[2]) buffer.push(match[2]);
    } else if (current) {
      buffer.push(line);
    }
  }
  flush();
  return turns;
}
