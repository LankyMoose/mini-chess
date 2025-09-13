import { Team } from "./types"
import { GameHeader } from "./components/GameHeader"
import { GameStatusDisplay } from "./components/GameStatusDisplay"
import { GameBoard } from "./components/GameBoard"
import { CapturedPieces } from "./components/CapturedPieces"
import { MoveHistory } from "./components/MoveHistory"

export function App() {
  return (
    <div className="p-8">
      <h1 className="text-4xl font-bold mb-6 text-center">Mini-Chess</h1>
      <div className="flex flex-col items-center gap-4">
        <GameHeader />
        <GameStatusDisplay />

        <div className="flex gap-8 w-full max-w-6xl justify-center">
          <CapturedPieces team={Team.WHITE} />
          <GameBoard />
          <CapturedPieces team={Team.BLACK} />
        </div>

        <MoveHistory />
      </div>
    </div>
  )
}

