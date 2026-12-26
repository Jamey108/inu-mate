// 게시판마다 따로 남긴다: 한 게시판이 멈춰도 다른 게시판 글에 밀려 지워지지 않게
const LIMIT_PER_BOARD = 100

export function merge(prev, fetched, now = new Date()) {
  const unique = new Map()
  for (const n of fetched) if (!unique.has(n.id)) unique.set(n.id, n)

  const known = new Map((prev?.notices ?? []).map((n) => [n.id, n]))
  // 한 번도 읽은 적 없는 게시판의 글은 새 글로 치지 않는다
  const seenBoards = new Set(prev?.boards ?? [...known.values()].map((n) => n.board))
  const fresh = prev ? [...unique.values()].filter((n) => !known.has(n.id) && seenBoards.has(n.board)) : []

  for (const n of unique.values()) known.set(n.id, { ...n, board: known.get(n.id)?.board ?? n.board })
  const boardsOk = { ...prev?.boardsOk }
  for (const n of fetched) {
    seenBoards.add(n.board)
    boardsOk[n.board] = now.toISOString()
  }

  const byDate = (a, b) => b.date.localeCompare(a.date) || Number(b.id) - Number(a.id)
  const count = {}
  // 지금 RSS에 있는 글은 잘라내지 않는다 (잘리면 다음에 새 글로 다시 알린다)
  const notices = [...known.values()].sort(byDate).filter((n) => {
    count[n.board] = (count[n.board] ?? 0) + 1
    return unique.has(n.id) || count[n.board] <= LIMIT_PER_BOARD
  })
  return { data: { updatedAt: now.toISOString(), boards: [...seenBoards].sort(), boardsOk, notices }, fresh }
}
