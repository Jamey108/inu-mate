const LIMIT = 300

export function merge(prev, fetched) {
  const unique = new Map()
  for (const n of fetched) if (!unique.has(n.id)) unique.set(n.id, n)

  const known = new Map((prev?.notices ?? []).map((n) => [n.id, n]))
  // 한 번도 읽은 적 없는 게시판의 글은 새 글로 치지 않는다
  const seenBoards = new Set(prev?.boards ?? [...known.values()].map((n) => n.board))
  const fresh = prev ? [...unique.values()].filter((n) => !known.has(n.id) && seenBoards.has(n.board)) : []

  for (const n of unique.values()) known.set(n.id, { ...n, board: known.get(n.id)?.board ?? n.board })
  for (const n of fetched) seenBoards.add(n.board)

  // 지금 RSS에 있는 글은 잘라내지 않는다 (잘리면 다음에 새 글로 다시 알린다)
  const byDate = (a, b) => b.date.localeCompare(a.date) || Number(b.id) - Number(a.id)
  const all = [...known.values()]
  const current = all.filter((n) => unique.has(n.id))
  const rest = all.filter((n) => !unique.has(n.id)).sort(byDate).slice(0, Math.max(0, LIMIT - current.length))
  return { data: { updatedAt: new Date().toISOString(), boards: [...seenBoards].sort(), notices: [...current, ...rest].sort(byDate) }, fresh }
}
