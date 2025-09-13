import { Derive } from "kiru"
import { className as cls } from "kiru/utils"
import { Team } from "../types"
import {
  gameState,
  localPlayer,
  selectedPiece,
  validMoves,
  currentCheck,
  previewState,
  handleCellClick,
} from "../game"
import { Cell } from "./Cell"
import { renderPieceUnicode } from "../utils/renderPiece"

const letters = ["a", "b", "c", "d", "e", "f"]

export function GameBoard() {
  return (
    <Derive from={[gameState, localPlayer, previewState]}>
      {(board, player, preview) => {
        if (!board) return null
        // Use preview state if hovering over move history, otherwise use current state
        const displayBoard = preview ? preview.gameState : board
        const { rows } = displayBoard
        return (
          <div className="select-none text-5xl">
            {rows.map((row, rowIndex) => (
              <div className="flex" data-row={rowIndex}>
                <Cell className="text-neutral-500 text-xl">{rowIndex + 1}</Cell>
                {row.map((cell, cellIndex) => {
                  const isSelected = !!(
                    cell && selectedPiece.value?.piece.id === cell?.id
                  )
                  const canSelect = !!(
                    (
                      cell &&
                      board.currentTeam === cell.team &&
                      player === cell.team &&
                      !isSelected &&
                      !preview
                    ) // Disable selection in preview mode
                  )

                  const isValidPlacementPositionForSelectedPiece =
                    !preview &&
                    !!validMoves.value.some(
                      ([r, c]) => r === rowIndex && c === cellIndex
                    )

                  const isPieceCheckingLocalPlayer = !!(
                    cell && cell === currentCheck.value?.piece
                  )

                  // Highlight the piece that was moved in preview mode
                  const isFromSquare = !!(
                    preview &&
                    preview.highlightedMove &&
                    preview.highlightedMove.from[0] === rowIndex &&
                    preview.highlightedMove.from[1] === cellIndex
                  )
                  const isToSquare = !!(
                    preview &&
                    preview.highlightedMove &&
                    preview.highlightedMove.to[0] === rowIndex &&
                    preview.highlightedMove.to[1] === cellIndex
                  )

                  return (
                    <Cell
                      data-col={cellIndex}
                      className={cls(
                        "border",
                        isSelected && "bg-gray-800",
                        canSelect && "hover:bg-gray-800",
                        isValidPlacementPositionForSelectedPiece &&
                          "bg-green-800",
                        isPieceCheckingLocalPlayer && "bg-red-800",
                        isFromSquare && "bg-yellow-600", // Highlight from square in preview
                        isToSquare && "bg-blue-600", // Highlight to square in preview
                        preview ? "opacity-90" : false // Slightly fade preview board
                      )}
                      style={{
                        color: cell?.team === Team.WHITE ? "white" : "#786bb4",
                        cursor:
                          canSelect ||
                          isSelected ||
                          isValidPlacementPositionForSelectedPiece
                            ? "pointer"
                            : "default",
                        viewTransitionName: cell?.id,
                      }}
                      onclick={() =>
                        !preview && handleCellClick(rowIndex, cellIndex)
                      }
                    >
                      {renderPieceUnicode(cell)}
                    </Cell>
                  )
                })}
              </div>
            ))}
            <div className="flex text-neutral-500">
              <Cell className="w-16" />
              {letters.map((letter) => (
                <Cell className={"text-xl"}>{letter}</Cell>
              ))}
            </div>
          </div>
        )
      }}
    </Derive>
  )
}
