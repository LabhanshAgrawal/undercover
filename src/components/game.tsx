import RevealRoles from "./revealRoles";
import Vote from "./vote";
import Result from "./result";
import { GameState } from "@/utils/gameState";

type Props = {
  game: GameState;
  setGame: (game: GameState) => void;
  playAgain: () => void;
  changePlayers: () => void;
};

export default function Game({
  game,
  setGame,
  playAgain,
  changePlayers,
}: Props) {
  if (game.winner) {
    return (
      <Result
        winner={game.winner}
        players={game.players}
        realWord={game.realWord}
        fakeWord={game.fakeWord}
        actions={
          <>
            <button
              type="button"
              className="btn btn--primary btn--lg"
              onClick={playAgain}
            >
              Play again
            </button>
            <button
              type="button"
              className="btn btn--secondary btn--lg"
              onClick={changePlayers}
            >
              Change players
            </button>
          </>
        }
      />
    );
  }

  const endGame = { restart: playAgain, changePlayers };

  if (game.round === 0) {
    return (
      <RevealRoles
        players={game.players}
        index={game.revealIndex}
        onNext={() =>
          setGame(
            game.revealIndex + 1 < game.players.length
              ? { ...game, revealIndex: game.revealIndex + 1 }
              : { ...game, round: 1 }
          )
        }
        endGame={endGame}
      />
    );
  }

  return (
    <Vote key={game.round} game={game} setGame={setGame} endGame={endGame} />
  );
}
