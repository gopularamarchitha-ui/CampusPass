/**
 * Deterministic visual QR-style pass matrix rendered from the ticketCode string.
 */
export default function TicketQrSvg({ code = 'TKT-0000', size = 76 }) {
  const gridSize = 9;
  const cells = [];
  let hash = 2166136261;
  for (let i = 0; i < code.length; i += 1) {
    hash ^= code.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < gridSize; r += 1) {
    for (let c = 0; c < gridSize; c += 1) {
      const isCorner =
        (r < 3 && c < 3) ||
        (r < 3 && c >= gridSize - 3) ||
        (r >= gridSize - 3 && c < 3);

      let filled = false;
      if (isCorner) {
        const lr = r >= gridSize - 3 ? r - (gridSize - 3) : r;
        const lc = c >= gridSize - 3 ? c - (gridSize - 3) : c;
        filled = lr === 0 || lr === 2 || lc === 0 || lc === 2 || (lr === 1 && lc === 1);
      } else {
        const bit = ((hash >>> ((r * gridSize + c) % 24)) + r * 7 + c * 13) & 1;
        filled = bit === 1;
      }

      if (filled) {
        cells.push(
          <rect
            key={`${r}-${c}`}
            x={c * 10 + 5}
            y={r * 10 + 5}
            width={8.5}
            height={8.5}
            rx={1.5}
            fill="#0f172a"
          />
        );
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-label={`Pass pattern for ${code}`}
      style={{
        background: '#ffffff',
        borderRadius: 8,
        border: '1px solid #cbd5e1',
        padding: 4,
        flexShrink: 0,
      }}
    >
      {cells}
    </svg>
  );
}
