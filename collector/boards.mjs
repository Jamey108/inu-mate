// 학과 게시판이 먼저다: 같은 글이 학교 게시판에도 있으면 학과 이름으로 남는다
const b = (host, path, label) => ({ host, path, label })
export const BOARDS = [
  b('safety.inu.ac.kr', 'safety/358', '학과 학사'),
  b('safety.inu.ac.kr', 'safety/359', '학과 공지'),
  b('safety.inu.ac.kr', 'safety/862', '채용·실습'),
  b('dorm.inu.ac.kr', 'dorm/1521', '생활원 공지'),
  b('dorm.inu.ac.kr', 'dorm/2003', '생활원 선발'),
  b('www.inu.ac.kr', 'inu/249', '학교 장학'),
  b('www.inu.ac.kr', 'inu/2006', '학교'),
]
