import { PieceType, Team, Piece, GameState, GameStatus } from "./types"

// Piece values for evaluation
const PIECE_VALUES = {
  [PieceType.PAWN]: 100,
  [PieceType.KNIGHT]: 320,
  [PieceType.ROOK]: 500,
  [PieceType.QUEEN]: 900,
  [PieceType.KING]: 20000,
}

// Position bonus tables for better piece placement
const PAWN_TABLE = [
  [0, 0, 0, 0, 0, 0],
  [50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 10, 10],
  [5, 5, 10, 25, 5, 5],
  [0, 0, 0, 20, 0, 0],
  [5, -5, -10, 0, -5, 5],
]

const KNIGHT_TABLE = [
  [-50, -40, -30, -30, -40, -50],
  [-40, -20, 0, 0, -20, -40],
  [-30, 0, 10, 15, 0, -30],
  [-30, 5, 15, 15, 5, -30],
  [-40, -20, 0, 5, -20, -40],
  [-50, -40, -30, -30, -40, -50],
]

const KING_TABLE = [
  [-30, -40, -40, -50, -40, -30],
  [-30, -40, -40, -50, -40, -30],
  [-30, -40, -40, -50, -40, -30],
  [-30, -40, -40, -50, -40, -30],
  [-20, -30, -30, -40, -30, -20],
  [-10, -20, -20, -20, -20, -10],
]

export type AIMove = {
  from: [number, number]
  to: [number, number]
  piece: Piece
  score: number
}

export class ChessAI {
  private maxDepth: number

  constructor(difficulty: number = 3) {
    this.maxDepth = Math.max(1, Math.min(5, difficulty)) // Limit depth for performance
  }

  // Main AI function to get the best move
  getBestMove(board: GameState, aiTeam: Team): AIMove | null {
    const legalMoves = this.getAllLegalMoves(board, aiTeam)
    if (legalMoves.length === 0) return null

    let bestMoves: AIMove[] = []
    let bestScore = -Infinity

    for (const move of legalMoves) {
      const newBoard = this.makeMove(board, move.from, move.to)

      // Check if this move leads to immediate checkmate
      const opponentTeam = aiTeam === Team.WHITE ? Team.BLACK : Team.WHITE
      const opponentInCheck = this.isInCheck(newBoard, opponentTeam)
      const opponentHasLegalMoves =
        this.getAllLegalMoves(newBoard, opponentTeam).length > 0

      let score: number

      if (opponentInCheck && !opponentHasLegalMoves) {
        // This is checkmate! Prioritize this move above all else
        score = 50000 - this.maxDepth // Prefer faster checkmates
      } else {
        // Normal evaluation
        score = this.minimax(
          newBoard,
          this.maxDepth - 1,
          -Infinity,
          Infinity,
          false,
          aiTeam
        )

        // Penalize repetitive moves (but not if it leads to checkmate)
        const moveNotation = `${move.from[0]}${move.from[1]}-${move.to[0]}${move.to[1]}`
        const recentMoves = board.moveHistory.slice(-6)
        const repetitionCount = recentMoves.filter(
          (m) => m === moveNotation
        ).length
        score -= repetitionCount * 50

        // Add small random factor to break ties
        score += (Math.random() - 0.5) * 10
      }

      if (score > bestScore) {
        bestScore = score
        bestMoves = [{ ...move, score }]
      } else if (Math.abs(score - bestScore) < 5 && score < 40000) {
        // Only collect similar moves if they're not checkmate moves
        bestMoves.push({ ...move, score })
      }
    }

    // Randomly select from best moves to add variety
    return bestMoves[Math.floor(Math.random() * bestMoves.length)] || null
  }

  // Minimax algorithm with alpha-beta pruning
  private minimax(
    board: GameState,
    depth: number,
    alpha: number,
    beta: number,
    isMaximizing: boolean,
    aiTeam: Team
  ): number {
    // Terminal conditions
    if (depth === 0 || board.status !== GameStatus.PLAYING) {
      return this.evaluateBoard(board, aiTeam)
    }

    const currentTeam = isMaximizing
      ? aiTeam
      : aiTeam === Team.WHITE
      ? Team.BLACK
      : Team.WHITE
    const legalMoves = this.getAllLegalMoves(board, currentTeam)

    if (legalMoves.length === 0) {
      // No legal moves - checkmate or stalemate
      const inCheck = this.isInCheck(board, currentTeam)
      if (inCheck) {
        // Checkmate - very bad if it's AI's turn, very good if opponent's turn
        return isMaximizing ? -10000 + depth : 10000 - depth
      } else {
        // Stalemate - neutral
        return 0
      }
    }

    if (isMaximizing) {
      let maxEval = -Infinity
      for (const move of legalMoves) {
        const newBoard = this.makeMove(board, move.from, move.to)
        const eval_ = this.minimax(
          newBoard,
          depth - 1,
          alpha,
          beta,
          false,
          aiTeam
        )
        maxEval = Math.max(maxEval, eval_)
        alpha = Math.max(alpha, eval_)
        if (beta <= alpha) break // Alpha-beta pruning
      }
      return maxEval
    } else {
      let minEval = Infinity
      for (const move of legalMoves) {
        const newBoard = this.makeMove(board, move.from, move.to)
        const eval_ = this.minimax(
          newBoard,
          depth - 1,
          alpha,
          beta,
          true,
          aiTeam
        )
        minEval = Math.min(minEval, eval_)
        beta = Math.min(beta, eval_)
        if (beta <= alpha) break // Alpha-beta pruning
      }
      return minEval
    }
  }

  // Evaluate the board position
  private evaluateBoard(board: GameState, aiTeam: Team): number {
    let score = 0

    // Check for game over conditions first
    if (board.status === GameStatus.CHECKMATE) {
      return board.winner === aiTeam ? 20000 : -20000
    }
    if (board.status === GameStatus.STALEMATE) {
      return 0
    }

    // Check if we can deliver checkmate in this position
    const opponentTeam = aiTeam === Team.WHITE ? Team.BLACK : Team.WHITE
    const opponentInCheck = this.isInCheck(board, opponentTeam)
    const opponentLegalMoves = this.getAllLegalMoves(board, opponentTeam)

    if (opponentInCheck && opponentLegalMoves.length === 0) {
      return 15000 // Almost checkmate
    }

    // Bonus for putting opponent in check
    if (opponentInCheck) {
      score += 100
    }

    // Bonus for limiting opponent's moves (pressure)
    const aiLegalMoves = this.getAllLegalMoves(board, aiTeam)
    score += (aiLegalMoves.length - opponentLegalMoves.length) * 5

    // Evaluate material and position
    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 6; col++) {
        const piece = board.rows[row][col]
        if (!piece) continue

        let pieceValue = PIECE_VALUES[piece.type]
        let positionBonus = 0

        // Add position bonuses
        switch (piece.type) {
          case PieceType.PAWN:
            positionBonus = PAWN_TABLE[row][col]
            break
          case PieceType.KNIGHT:
            positionBonus = KNIGHT_TABLE[row][col]
            break
          case PieceType.KING:
            positionBonus = KING_TABLE[row][col]
            break
        }

        const totalValue = pieceValue + positionBonus

        if (piece.team === aiTeam) {
          score += totalValue
        } else {
          score -= totalValue
        }
      }
    }

    // Bonus for controlling center
    const centerSquares = [
      [2, 2],
      [2, 3],
      [3, 2],
      [3, 3],
    ]
    for (const [row, col] of centerSquares) {
      const piece = board.rows[row][col]
      if (piece) {
        const bonus = piece.team === aiTeam ? 30 : -30
        score += bonus
      }
    }

    return score
  }

  // Check if a team is in check
  private isInCheck(board: GameState, team: Team): boolean {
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
          if (this.canPieceAttack(piece, [row, col], kingCoords, board)) {
            return true
          }
        }
      }
    }

    return false
  }

  // Get all legal moves for a team
  private getAllLegalMoves(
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
          const possibleMoves = this.getPossibleMoves(piece, [row, col], board)

          for (const move of possibleMoves) {
            const testBoard = this.makeMove(board, [row, col], move)
            if (!this.isInCheck(testBoard, team)) {
              legalMoves.push({ piece, from: [row, col], to: move })
            }
          }
        }
      }
    }

    return legalMoves
  }

  // Copy the existing move generation logic
  private getPossibleMoves(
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

  private canPieceAttack(
    piece: Piece,
    from: [number, number],
    to: [number, number],
    board: GameState
  ): boolean {
    const moves = this.getPossibleMoves(piece, from, board)
    return moves.some(([r, c]) => r === to[0] && c === to[1])
  }

  private makeMove(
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
}
