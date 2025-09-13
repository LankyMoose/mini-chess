import {
  PieceType,
  Team,
  Piece,
  GameState,
  Row,
  GameStatus,
  GameMode,
  Move,
} from "./types"
import { ChessAI } from "./ai"

import { signal, computed } from "kiru"

export const localPlayer = signal<Team>(Team.WHITE)
export const gameState = signal<GameState | null>(null)
export const selectedPiece = signal<{
  piece: Piece
  coords: [number, number]
} | null>(null)
export const aiDifficulty = signal<number>(3)
export const isAIThinking = signal<boolean>(false)
export const previewState = signal<{
  gameState: GameState
  moveIndex: number
  highlightedMove?: Move
} | null>(null)

// AI instance
let chessAI = new ChessAI(aiDifficulty.value)

// Function to reconstruct board state at a specific move index
function reconstructBoardStateAtMove(moveIndex: number): GameState | null {
  const currentGame = gameState.value
  if (!currentGame || moveIndex < 0 || moveIndex >= currentGame.moves.length) {
    return null
  }

  // Start with initial board state
  let reconstructedState = createGameState(currentGame.mode)

  // Apply moves up to the specified index
  for (let i = 0; i <= moveIndex; i++) {
    const move = currentGame.moves[i]
    reconstructedState = makeMove(reconstructedState, move.from, move.to)

    // Update captured pieces
    if (move.capturedPiece) {
      reconstructedState.deadPieces[move.capturedPiece.team].push(
        move.capturedPiece
      )
    }
  }

  // Set the current team to be the team that should play next
  // Move indices: 0=White's 1st, 1=Black's 1st, 2=White's 2nd, 3=Black's 2nd, etc.
  // When clicking on a move, we want to be at the position AFTER that move was played:
  // - Click on White's move (even index: 0, 2, 4...) → Black should play next
  // - Click on Black's move (odd index: 1, 3, 5...) → White should play next
  reconstructedState.currentTeam = moveIndex % 2 === 0 ? Team.BLACK : Team.WHITE

  // Copy over the move history up to this point
  reconstructedState.moves = currentGame.moves.slice(0, moveIndex + 1)
  reconstructedState.moveHistory = currentGame.moveHistory.slice(
    0,
    moveIndex + 1
  )

  // Reset game status to playing (unless there's checkmate/stalemate)
  reconstructedState.status = GameStatus.PLAYING
  reconstructedState.winner = undefined

  // Check if the current team is in check and update status accordingly
  const nextTeamInCheck = wouldBeInCheck(
    reconstructedState,
    reconstructedState.currentTeam
  )
  const nextTeamHasLegalMoves =
    getAllLegalMovesForTeam(reconstructedState, reconstructedState.currentTeam)
      .length > 0

  if (!nextTeamHasLegalMoves) {
    reconstructedState.status = nextTeamInCheck
      ? GameStatus.CHECKMATE
      : GameStatus.STALEMATE
    if (nextTeamInCheck) {
      reconstructedState.winner =
        reconstructedState.currentTeam === Team.WHITE ? Team.BLACK : Team.WHITE
    }
  } else if (nextTeamInCheck) {
    reconstructedState.status = GameStatus.CHECK
  }

  return reconstructedState
}

// Handle move history hover
export function handleMoveHover(moveIndex: number | null) {
  if (moveIndex === null) {
    previewState.value = null
    return
  }

  const reconstructed = reconstructBoardStateAtMove(moveIndex)
  if (reconstructed) {
    const currentGame = gameState.value
    if (currentGame) {
      previewState.value = {
        gameState: reconstructed,
        moveIndex,
        highlightedMove: currentGame.moves[moveIndex],
      }
    }
  }
}

export function handleMoveHistoryClick(moveIndex: number) {
  // Prevent multiple clicks while AI is thinking
  if (isAIThinking.value) {
    return
  }

  const reconstructed = reconstructBoardStateAtMove(moveIndex)
  if (reconstructed) {
    // Clear any selection when navigating
    selectedPiece.value = null
    previewState.value = null

    // Update the game state to the selected point in history
    gameState.value = reconstructed

    // Trigger AI move if it's AI's turn after navigation
    if (
      reconstructed.mode === GameMode.HUMAN_VS_AI &&
      reconstructed.aiTeam === reconstructed.currentTeam &&
      (reconstructed.status === GameStatus.PLAYING ||
        reconstructed.status === GameStatus.CHECK) &&
      !isAIThinking.value // Double-check AI isn't already thinking
    ) {
      isAIThinking.value = true
      setTimeout(() => executeAIMove(), 500) // Small delay for better UX
    }
  }
}

export const currentCheck = computed<{
  piece: Piece
  coords: [number, number]
} | null>(() => {
  const board = gameState.value
  if (!board) return null

  // Find the king of the current team
  let kingCoords: [number, number] | null = null
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 6; col++) {
      const piece = board.rows[row][col]
      if (
        piece &&
        piece.type === PieceType.KING &&
        piece.team === board.currentTeam
      ) {
        kingCoords = [row, col]
        break
      }
    }
    if (kingCoords) break
  }

  if (!kingCoords) return null

  // Check if any enemy piece can attack the king
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 6; col++) {
      const piece = board.rows[row][col]
      if (piece && piece.team !== board.currentTeam) {
        if (canPieceAttack(piece, [row, col], kingCoords, board)) {
          return { piece, coords: [row, col] }
        }
      }
    }
  }

  return null
})

export const validMoves = computed<[number, number][]>(() => {
  const selected = selectedPiece.value
  const board = gameState.value
  if (!selected || !board) return []

  const moves = getPossibleMoves(selected.piece, selected.coords, board)
  return moves.filter((move) => {
    // Check if move would leave king in check
    const testBoard = makeMove(board, selected.coords, move)
    return !wouldBeInCheck(testBoard, selected.piece.team)
  })
})

// Computed property to check if current player has any legal moves
export const hasLegalMoves = computed<boolean>(() => {
  const board = gameState.value
  if (!board) return false

  return getAllLegalMovesForTeam(board, board.currentTeam).length > 0
})

// Computed property for game status - this updates the actual game state
export const gameStatus = computed<GameStatus>(() => {
  const board = gameState.value
  if (!board) return GameStatus.PLAYING

  const inCheck = currentCheck.value !== null
  const hasLegal = hasLegalMoves.value

  // Update the actual game state if status has changed
  if (!hasLegal && board.status === GameStatus.PLAYING) {
    const newStatus = inCheck ? GameStatus.CHECKMATE : GameStatus.STALEMATE
    const newBoard = { ...board, status: newStatus }
    if (inCheck) {
      newBoard.winner =
        board.currentTeam === Team.WHITE ? Team.BLACK : Team.WHITE
    }
    gameState.value = newBoard
    return newStatus
  }

  if (inCheck && board.status === GameStatus.PLAYING) {
    const newBoard = { ...board, status: GameStatus.CHECK }
    gameState.value = newBoard
    return GameStatus.CHECK
  }

  return board.status
})

export function handleNewGameClick(mode: GameMode) {
  chessAI = new ChessAI(aiDifficulty.value)
  gameState.value = createGameState(mode)
  selectedPiece.value = null
}

function createGameState(mode: GameMode = GameMode.HUMAN_VS_HUMAN): GameState {
  const rows: GameState["rows"] = [
    [
      PieceType.ROOK,
      PieceType.KNIGHT,
      PieceType.KING,
      PieceType.QUEEN,
      PieceType.KNIGHT,
      PieceType.ROOK,
    ].map((type) => createPiece(type, Team.BLACK)) as Row,
    [
      PieceType.PAWN,
      PieceType.PAWN,
      PieceType.PAWN,
      PieceType.PAWN,
      PieceType.PAWN,
      PieceType.PAWN,
    ].map((type) => createPiece(type, Team.BLACK)) as Row,
    [null, null, null, null, null, null],
    [null, null, null, null, null, null],
    [
      PieceType.PAWN,
      PieceType.PAWN,
      PieceType.PAWN,
      PieceType.PAWN,
      PieceType.PAWN,
      PieceType.PAWN,
    ].map((type) => createPiece(type, Team.WHITE)) as Row,
    [
      PieceType.ROOK,
      PieceType.KNIGHT,
      PieceType.QUEEN,
      PieceType.KING,
      PieceType.KNIGHT,
      PieceType.ROOK,
    ].map((type) => createPiece(type, Team.WHITE)) as Row,
  ]
  return {
    rows,
    currentTeam: Team.WHITE,
    deadPieces: { [Team.WHITE]: [], [Team.BLACK]: [] },
    status: GameStatus.PLAYING,
    mode: mode,
    aiTeam: mode === GameMode.HUMAN_VS_AI ? Team.BLACK : undefined,
    moveHistory: [],
    moves: [],
  }
}

function createPiece(type: PieceType, team: Team): Piece {
  return { id: crypto.randomUUID(), type, team }
}

export function handleCellClick(row: number, col: number) {
  const board = gameState.value
  if (!board) return

  // Don't allow moves if game is over or AI is thinking
  if (
    board.status === GameStatus.CHECKMATE ||
    board.status === GameStatus.STALEMATE ||
    isAIThinking.value
  ) {
    return
  }

  // Don't allow moves if it's AI's turn in AI mode
  if (
    board.mode === GameMode.HUMAN_VS_AI &&
    board.currentTeam === board.aiTeam
  ) {
    return
  }

  const clickedPiece = board.rows[row][col]
  const selected = selectedPiece.value

  if (selected) {
    // If clicking on a valid move position
    if (validMoves.value.some(([r, c]) => r === row && c === col)) {
      // Make the move
      const capturedPiece = board.rows[row][col]
      const newBoard = makeMove(board, selected.coords, [row, col])

      // Create move record
      const moveNumber = Math.floor(board.moves.length / 2) + 1
      const moveNotation = createMoveNotation(
        selected.piece,
        selected.coords,
        [row, col],
        capturedPiece
      )
      const move: Move = {
        from: selected.coords,
        to: [row, col],
        piece: selected.piece,
        capturedPiece: capturedPiece || undefined,
        notation: moveNotation,
        moveNumber,
      }

      // Add move to history
      newBoard.moveHistory.push(
        `${selected.coords[0]}${selected.coords[1]}-${row}${col}`
      )
      newBoard.moves.push(move)

      newBoard.currentTeam =
        newBoard.currentTeam === Team.WHITE ? Team.BLACK : Team.WHITE

      // Update game status
      const nextTeamInCheck = wouldBeInCheck(newBoard, newBoard.currentTeam)
      const nextTeamHasLegalMoves =
        getAllLegalMovesForTeam(newBoard, newBoard.currentTeam).length > 0

      if (!nextTeamHasLegalMoves) {
        newBoard.status = nextTeamInCheck
          ? GameStatus.CHECKMATE
          : GameStatus.STALEMATE
        if (nextTeamInCheck) {
          newBoard.winner =
            newBoard.currentTeam === Team.WHITE ? Team.BLACK : Team.WHITE
        }
      } else if (nextTeamInCheck) {
        newBoard.status = GameStatus.CHECK
      } else {
        newBoard.status = GameStatus.PLAYING
      }

      gameState.value = newBoard
      selectedPiece.value = null

      // Trigger AI move if it's AI's turn (including when in check)
      if (
        newBoard.mode === GameMode.HUMAN_VS_AI &&
        newBoard.aiTeam === newBoard.currentTeam &&
        (newBoard.status === GameStatus.PLAYING ||
          newBoard.status === GameStatus.CHECK)
      ) {
        isAIThinking.value = true
        setTimeout(() => executeAIMove(), 500) // Small delay for better UX
      }

      return
    }

    // If clicking on same piece, deselect
    if (clickedPiece && clickedPiece.id === selected.piece.id) {
      selectedPiece.value = null
      return
    }
  }

  // Select a piece if it belongs to current player
  if (
    clickedPiece &&
    clickedPiece.team === board.currentTeam &&
    clickedPiece.team === localPlayer.value
  ) {
    selectedPiece.value = { piece: clickedPiece, coords: [row, col] }
  } else {
    selectedPiece.value = null
  }
}

function getPossibleMoves(
  piece: Piece,
  coords: [number, number],
  board: GameState
): [number, number][] {
  const [row, col] = coords
  const moves: [number, number][] = []

  switch (piece.type) {
    case PieceType.PAWN:
      const direction = piece.team === Team.WHITE ? -1 : 1
      // Forward move
      if (
        row + direction >= 0 &&
        row + direction < 6 &&
        !board.rows[row + direction][col]
      ) {
        moves.push([row + direction, col])
      }

      // Diagonal captures
      for (const dcol of [-1, 1]) {
        const newRow = row + direction
        const newCol = col + dcol
        if (newRow >= 0 && newRow < 6 && newCol >= 0 && newCol < 6) {
          const target = board.rows[newRow][newCol]
          if (target && target.team !== piece.team) {
            moves.push([newRow, newCol])
          }
        }
      }
      break

    case PieceType.ROOK:
      // Horizontal and vertical moves
      for (const [dr, dc] of [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ]) {
        for (let i = 1; i < 6; i++) {
          const newRow = row + dr * i
          const newCol = col + dc * i
          if (newRow < 0 || newRow >= 6 || newCol < 0 || newCol >= 6) break

          const target = board.rows[newRow][newCol]
          if (!target) {
            moves.push([newRow, newCol])
          } else {
            if (target.team !== piece.team) {
              moves.push([newRow, newCol])
            }
            break
          }
        }
      }
      break

    case PieceType.KNIGHT:
      const knightMoves = [
        [-2, -1],
        [-2, 1],
        [-1, -2],
        [-1, 2],
        [1, -2],
        [1, 2],
        [2, -1],
        [2, 1],
      ]
      for (const [dr, dc] of knightMoves) {
        const newRow = row + dr
        const newCol = col + dc
        if (newRow >= 0 && newRow < 6 && newCol >= 0 && newCol < 6) {
          const target = board.rows[newRow][newCol]
          if (!target || target.team !== piece.team) {
            moves.push([newRow, newCol])
          }
        }
      }
      break

    case PieceType.QUEEN:
      // Combination of rook and bishop moves
      for (const [dr, dc] of [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ]) {
        for (let i = 1; i < 6; i++) {
          const newRow = row + dr * i
          const newCol = col + dc * i
          if (newRow < 0 || newRow >= 6 || newCol < 0 || newCol >= 6) break

          const target = board.rows[newRow][newCol]
          if (!target) {
            moves.push([newRow, newCol])
          } else {
            if (target.team !== piece.team) {
              moves.push([newRow, newCol])
            }
            break
          }
        }
      }
      break

    case PieceType.KING:
      for (const [dr, dc] of [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ]) {
        const newRow = row + dr
        const newCol = col + dc
        if (newRow >= 0 && newRow < 6 && newCol >= 0 && newCol < 6) {
          const target = board.rows[newRow][newCol]
          if (!target || target.team !== piece.team) {
            moves.push([newRow, newCol])
          }
        }
      }
      break
  }

  return moves
}

function canPieceAttack(
  piece: Piece,
  from: [number, number],
  to: [number, number],
  board: GameState
): boolean {
  const moves = getPossibleMoves(piece, from, board)
  return moves.some(([r, c]) => r === to[0] && c === to[1])
}

function makeMove(
  board: GameState,
  from: [number, number],
  to: [number, number]
): GameState {
  const newBoard: GameState = {
    rows: board.rows.map((row) => [...row]) as GameState["rows"],
    currentTeam: board.currentTeam,
    deadPieces: {
      [Team.WHITE]: [...board.deadPieces[Team.WHITE]],
      [Team.BLACK]: [...board.deadPieces[Team.BLACK]],
    },
    status: board.status,
    winner: board.winner,
    mode: board.mode,
    aiTeam: board.aiTeam,
    moveHistory: [...board.moveHistory],
    moves: [...board.moves],
  }

  const [fromRow, fromCol] = from
  const [toRow, toCol] = to
  const piece = newBoard.rows[fromRow][fromCol]
  const capturedPiece = newBoard.rows[toRow][toCol]

  if (capturedPiece) {
    newBoard.deadPieces[capturedPiece.team].push(capturedPiece)
  }

  newBoard.rows[toRow][toCol] = piece
  newBoard.rows[fromRow][fromCol] = null

  return newBoard
}

function wouldBeInCheck(board: GameState, team: Team): boolean {
  // Find the king
  let kingCoords: [number, number] | null = null
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 6; col++) {
      const piece = board.rows[row][col]
      if (piece && piece.type === PieceType.KING && piece.team === team) {
        kingCoords = [row, col]
        break
      }
    }
    if (kingCoords) break
  }

  if (!kingCoords) return false

  // Check if any enemy piece can attack the king
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 6; col++) {
      const piece = board.rows[row][col]
      if (piece && piece.team !== team) {
        if (canPieceAttack(piece, [row, col], kingCoords, board)) {
          return true
        }
      }
    }
  }

  return false
}

// Get all legal moves for a team
function getAllLegalMovesForTeam(
  board: GameState,
  team: Team
): Array<{ piece: Piece; from: [number, number]; to: [number, number] }> {
  const legalMoves: Array<{
    piece: Piece
    from: [number, number]
    to: [number, number]
  }> = []

  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 6; col++) {
      const piece = board.rows[row][col]
      if (piece && piece.team === team) {
        const possibleMoves = getPossibleMoves(piece, [row, col], board)

        for (const move of possibleMoves) {
          const testBoard = makeMove(board, [row, col], move)
          if (!wouldBeInCheck(testBoard, team)) {
            legalMoves.push({ piece, from: [row, col], to: move })
          }
        }
      }
    }
  }

  return legalMoves
}

// Execute AI move
function executeAIMove() {
  const board = gameState.value
  if (!board || !board.aiTeam) {
    isAIThinking.value = false
    return
  }

  const aiMove = chessAI.getBestMove(board, board.aiTeam)
  if (!aiMove) {
    isAIThinking.value = false
    return
  }

  // Make the AI move
  const newBoard = makeMove(board, aiMove.from, aiMove.to)

  // Create AI move record
  const capturedPiece = board.rows[aiMove.to[0]][aiMove.to[1]]
  const moveNumber = Math.floor(board.moves.length / 2) + 1
  const moveNotation = createMoveNotation(
    aiMove.piece,
    aiMove.from,
    aiMove.to,
    capturedPiece
  )
  const move: Move = {
    from: aiMove.from,
    to: aiMove.to,
    piece: aiMove.piece,
    capturedPiece: capturedPiece || undefined,
    notation: moveNotation,
    moveNumber,
  }

  // Add move to history
  newBoard.moveHistory.push(
    `${aiMove.from[0]}${aiMove.from[1]}-${aiMove.to[0]}${aiMove.to[1]}`
  )
  newBoard.moves.push(move)

  newBoard.currentTeam =
    newBoard.currentTeam === Team.WHITE ? Team.BLACK : Team.WHITE

  // Update game status
  const nextTeamInCheck = wouldBeInCheck(newBoard, newBoard.currentTeam)
  const nextTeamHasLegalMoves =
    getAllLegalMovesForTeam(newBoard, newBoard.currentTeam).length > 0

  if (!nextTeamHasLegalMoves) {
    newBoard.status = nextTeamInCheck
      ? GameStatus.CHECKMATE
      : GameStatus.STALEMATE
    if (nextTeamInCheck) {
      newBoard.winner =
        newBoard.currentTeam === Team.WHITE ? Team.BLACK : Team.WHITE
    }
  } else if (nextTeamInCheck) {
    newBoard.status = GameStatus.CHECK
  } else {
    newBoard.status = GameStatus.PLAYING
  }

  gameState.value = newBoard
  isAIThinking.value = false
}

// Helper function to create move notation
function createMoveNotation(
  piece: Piece,
  from: [number, number],
  to: [number, number],
  capturedPiece?: Piece | null
): string {
  const files = ["a", "b", "c", "d", "e", "f"]
  const ranks = ["6", "5", "4", "3", "2", "1"]

  const fromSquare = files[from[1]] + ranks[from[0]]
  const toSquare = files[to[1]] + ranks[to[0]]

  let pieceSymbol = ""
  switch (piece.type) {
    case PieceType.KING:
      pieceSymbol = "K"
      break
    case PieceType.QUEEN:
      pieceSymbol = "Q"
      break
    case PieceType.ROOK:
      pieceSymbol = "R"
      break
    case PieceType.KNIGHT:
      pieceSymbol = "N"
      break
    case PieceType.PAWN:
      pieceSymbol = "P"
      break
  }

  const capture = capturedPiece ? "x" : ""
  return `${pieceSymbol}${fromSquare}${capture}${toSquare}`
}
