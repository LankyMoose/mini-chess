import { Derive } from "kiru"
import { Team, GameStatus } from "../types"
import { gameState, currentCheck, gameStatus } from "../game"

export function GameStatusDisplay() {
  return (
    <Derive from={[gameState, currentCheck, gameStatus]}>
      {(game, check, _status) => {
        if (!game) return null

        if (game.status === GameStatus.CHECKMATE) {
          return (
            <div className="text-red-500 font-bold text-xl bg-red-100 px-4 py-2 rounded border">
              🏆 Checkmate! {game.winner === Team.WHITE ? "White" : "Black"}{" "}
              wins!
            </div>
          )
        }

        if (game.status === GameStatus.STALEMATE) {
          return (
            <div className="text-yellow-600 font-bold text-xl bg-yellow-100 px-4 py-2 rounded border">
              🤝 Stalemate! It's a draw!
            </div>
          )
        }

        if (check) {
          return (
            <div className="text-red-400 font-bold text-lg">
              ⚠️ Check! King is under attack
            </div>
          )
        }

        return null
      }}
    </Derive>
  )
}
