export function formatActivityMessage(
  action: string,
  metadata: Record<string, unknown>
): string {
  const title = typeof metadata.title === "string" ? `"${metadata.title}"` : "";

  switch (action) {
    case "board.created":
      return `membuat board ${title}`.trim();
    case "list.created":
      return `membuat list ${title}`.trim();
    case "list.archived":
      return "mengarsipkan sebuah list";
    case "list.restored":
      return "memulihkan sebuah list";
    case "card.created":
      return `membuat kartu ${title}`.trim();
    case "card.updated":
      return `memperbarui detail kartu ${title}`.trim();
    case "card.moved":
      return "memindahkan kartu";
    case "card.archived":
      return "mengarsipkan kartu";
    case "card.restored":
      return "memulihkan kartu";
    case "card.completed":
      return `menyelesaikan kartu ${title}`.trim();
    case "card.assigned":
      return "menugaskan anggota ke kartu";
    case "card.unassigned":
      return "menghapus penugasan anggota dari kartu";
    case "comment.created":
      return "menambahkan komentar baru";
    case "member.invited":
      return "mengundang anggota ke board";
    case "member.joined":
      return "bergabung ke board";
    default:
      return action;
  }
}
