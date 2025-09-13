import { Derive } from "kiru"
import { Team } from "../types"
import { gameState } from "../game"
import { renderPieceUnicode } from "../utils/renderPiece"

export function CapturedPieces({ team }: { team: Team }) {
  return (
    <div className="w-32">
      <h3 className="text-lg font-bold mb-2 text-center">
        {team === Team.WHITE ? "White" : "Black"} Captured
      </h3>
      <Derive from={gameState}>
        {(game) => {
          if (!game) return null
          const capturedPieces = game.deadPieces[team]
          return (
            <div className="flex flex-col gap-1">
              {capturedPieces.map((piece, index) => (
                <div
                  key={`${piece.id}-${index}`}
                  className="text-2xl text-center"
                  style={{
                    color: piece.team === Team.WHITE ? "white" : "#786bb4",
                    viewTransitionName: piece.id,
                  }}
                >
                  {renderPieceUnicode(piece)}
                </div>
              ))}
              {capturedPieces.length === 0 && (
                <div className="text-gray-500 text-center text-sm">None</div>
              )}
            </div>
          )
        }}
      </Derive>
    </div>
  )
}
