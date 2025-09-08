import { signal, Derive } from "kiru"

const letters = ["a", "b", "c", "d", "e", "f"]

enum Team {
  WHITE,
  BLACK,
}

enum PieceType {
  PAWN = 1,
  KNIGHT,
  ROOK,
  QUEEN,
  KING,
}

type Piece = {
  type: PieceType
  team: Team
}

type BoardRow = [
  Piece | null,
  Piece | null,
  Piece | null,
  Piece | null,
  Piece | null,
  Piece | null
]

type BoardState = {
  rows: [BoardRow, BoardRow, BoardRow, BoardRow, BoardRow, BoardRow]
  currentTeam: Team
  deadPieces: {
    [Team.WHITE]: Piece[]
    [Team.BLACK]: Piece[]
  }
  selectedPiece: Piece | null
  selectedCell: [number, number] | null
  validMoves: [number, number][] | null
}

const board = signal<BoardState | null>(null)

function createBoardState(): BoardState {
  const rows: BoardState["rows"] = [
    [
      PieceType.ROOK,
      PieceType.KNIGHT,
      PieceType.KING,
      PieceType.QUEEN,
      PieceType.KNIGHT,
      PieceType.ROOK,
    ].map((type) => ({ type, team: Team.WHITE })) as BoardRow,
    [
      PieceType.PAWN,
      PieceType.PAWN,
      PieceType.PAWN,
      PieceType.PAWN,
      PieceType.PAWN,
      PieceType.PAWN,
    ].map((type) => ({ type, team: Team.WHITE })) as BoardRow,
    [null, null, null, null, null, null],
    [null, null, null, null, null, null],
    [
      PieceType.PAWN,
      PieceType.PAWN,
      PieceType.PAWN,
      PieceType.PAWN,
      PieceType.PAWN,
      PieceType.PAWN,
    ].map((type) => ({ type, team: Team.BLACK })) as BoardRow,
    [
      PieceType.ROOK,
      PieceType.KNIGHT,
      PieceType.QUEEN,
      PieceType.KING,
      PieceType.KNIGHT,
      PieceType.ROOK,
    ].map((type) => ({ type, team: Team.BLACK })) as BoardRow,
  ]
  return {
    rows,
    currentTeam: Team.WHITE,
    deadPieces: { [Team.WHITE]: [], [Team.BLACK]: [] },
    selectedPiece: null,
    selectedCell: null,
    validMoves: null,
  }
}

export function App() {
  return (
    <div>
      <h1>Mini-Chess</h1>
      <button onclick={() => (board.value = createBoardState())}>Reset</button>
      <Derive from={board}>
        {(board) => {
          if (!board) return null
          const { rows } = board
          return (
            <>
              {rows.map((row, rowIndex) => (
                <div className="flex" data-row={rowIndex}>
                  <span className="text-neutral-500 w-4">{rowIndex + 1}</span>
                  {row.map((cell, cellIndex) => (
                    <div
                      data-col={cellIndex}
                      className={"border w-8 text-center"}
                      style={{
                        color: cell?.team === Team.WHITE ? "white" : "#786bb4",
                      }}
                    >
                      {renderPieceUnicode(cell)}
                    </div>
                  ))}
                </div>
              ))}
              <div className="flex text-neutral-500">
                <div className="w-4"></div>
                {letters.map((letter) => (
                  <div className={"w-8 text-center"}>{letter}</div>
                ))}
              </div>
            </>
          )
        }}
      </Derive>
    </div>
  )
}

function renderPieceUnicode(cell: Piece | null): string {
  switch (cell?.type) {
    case PieceType.PAWN:
      return cell.team === Team.WHITE ? "♙" : "♟"
    case PieceType.KNIGHT:
      return cell.team === Team.WHITE ? "♘" : "♞"
    case PieceType.ROOK:
      return cell.team === Team.WHITE ? "♖" : "♜"
    case PieceType.QUEEN:
      return cell.team === Team.WHITE ? "♕" : "♛"
    case PieceType.KING:
      return cell.team === Team.WHITE ? "♔" : "♚"
    default:
      return ""
  }
}
