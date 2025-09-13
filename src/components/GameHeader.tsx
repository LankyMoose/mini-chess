import { Derive } from "kiru"
import { Team, GameMode } from "../types"
import { gameState, isAIThinking, handleNewGameClick } from "../game"

export function GameHeader() {
  return (
    <Derive from={gameState}>
      {(game) => {
        if (!game) {
          return (
            <div className="flex gap-4">
              <button
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded text-white font-medium"
                onclick={() => handleNewGameClick(GameMode.HUMAN_VS_HUMAN)}
              >
                New Game (PVP)
              </button>
              <button
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded text-white font-medium"
                onclick={() => handleNewGameClick(GameMode.HUMAN_VS_AI)}
              >
                New Game (PVE)
              </button>
            </div>
          )
        }

        return (
          <div className="flex gap-4 items-center w-full justify-between">
            <div className="text-lg">
              Mode:{" "}
              <span className="font-bold">
                {game.mode === GameMode.HUMAN_VS_AI ? "vs AI" : "PvP"}
              </span>
            </div>
            <Derive from={isAIThinking}>
              {(thinking) => (
                <div className="text-lg">
                  {thinking ? (
                    <span className="text-blue-400 font-bold animate-pulse">
                      🤖 AI is thinking...
                    </span>
                  ) : (
                    <>
                      Current Turn:{" "}
                      <span
                        className="font-bold"
                        style={{
                          color:
                            game.currentTeam === Team.WHITE
                              ? "white"
                              : "#786bb4",
                        }}
                      >
                        {game.currentTeam === Team.WHITE ? "White" : "Black"}
                      </span>
                    </>
                  )}
                </div>
              )}
            </Derive>
          </div>
        )
      }}
    </Derive>
  )
}
