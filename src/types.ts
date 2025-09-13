export enum Team {
  WHITE,
  BLACK,
}

export enum PieceType {
  PAWN = 1,
  KNIGHT,
  ROOK,
  QUEEN,
  KING,
}

export type Piece = {
  id: string
  type: PieceType
  team: Team
}

export type Row = [
  Piece | null,
  Piece | null,
  Piece | null,
  Piece | null,
  Piece | null,
  Piece | null
]

export enum GameStatus {
  PLAYING = "playing",
  CHECK = "check",
  CHECKMATE = "checkmate",
  STALEMATE = "stalemate",
}

export enum GameMode {
  HUMAN_VS_HUMAN = "human_vs_human",
  HUMAN_VS_AI = "human_vs_ai",
}

export type Move = {
  from: [number, number]
  to: [number, number]
  piece: Piece
  capturedPiece?: Piece
  notation: string
  moveNumber: number
}

export type GameState = {
  rows: [Row, Row, Row, Row, Row, Row]
  currentTeam: Team
  deadPieces: {
    [Team.WHITE]: Piece[]
    [Team.BLACK]: Piece[]
  }
  status: GameStatus
  winner?: Team
  mode: GameMode
  aiTeam?: Team
  moveHistory: string[]
  moves: Move[]
}
