import { Derive } from "kiru"
import { gameState, handleMoveHover, handleMoveHistoryClick } from "../game"

export function MoveHistory() {
  return (
    <div className="w-full max-w-2xl">
      <h3 className="text-lg font-bold mb-2 text-center">Move History</h3>
      <Derive from={gameState}>
        {(game) => {
          if (!game || game.moves.length === 0) {
            return (
              <div className="text-gray-500 text-center text-sm">
                No moves yet
              </div>
            )
          }

          return (
            <div className="bg-gray-800 rounded p-4 max-h-40 overflow-y-auto">
              <div className="grid grid-cols-3 gap-2 text-sm">
                <div className="font-bold">Move</div>
                <div className="font-bold">White</div>
                <div className="font-bold">Black</div>

                {Array.from(
                  { length: Math.ceil(game.moves.length / 2) },
                  (_, i) => {
                    const whiteMove = game.moves[i * 2]
                    const blackMove = game.moves[i * 2 + 1]

                    return (
                      <>
                        <div className="text-gray-400">{i + 1}.</div>
                        <div
                          className="text-white hover:bg-gray-700 px-2 py-1 rounded cursor-pointer transition-colors"
                          onmouseenter={() =>
                            whiteMove && handleMoveHover(i * 2)
                          }
                          onmouseleave={() => handleMoveHover(null)}
                          onclick={() =>
                            whiteMove && handleMoveHistoryClick(i * 2)
                          }
                        >
                          {whiteMove ? whiteMove.notation : ""}
                        </div>
                        <div
                          className="hover:bg-gray-700 px-2 py-1 rounded cursor-pointer transition-colors"
                          style={{
                            color: blackMove ? "#786bb4" : "transparent",
                          }}
                          onmouseenter={() =>
                            blackMove && handleMoveHover(i * 2 + 1)
                          }
                          onmouseleave={() => handleMoveHover(null)}
                          onclick={() =>
                            blackMove && handleMoveHistoryClick(i * 2 + 1)
                          }
                        >
                          {blackMove ? blackMove.notation : ""}
                        </div>
                      </>
                    )
                  }
                )}
              </div>
            </div>
          )
        }}
      </Derive>
    </div>
  )
}
