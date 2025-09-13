import { Piece, PieceType, Team } from "../types"

export function renderPieceUnicode(cell: Piece | null): string {
  const isWhite = cell?.team === Team.WHITE
  switch (cell?.type) {
    case PieceType.PAWN:
      return isWhite ? "♙" : "♟"
    case PieceType.KNIGHT:
      return isWhite ? "♘" : "♞"
    case PieceType.ROOK:
      return isWhite ? "♖" : "♜"
    case PieceType.QUEEN:
      return isWhite ? "♕" : "♛"
    case PieceType.KING:
      return isWhite ? "♔" : "♚"
    default:
      return ""
  }
}
