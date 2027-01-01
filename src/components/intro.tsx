import { InstallButton } from "./install";
import { SpyIcon } from "./icons";

export default function Intro() {
  return (
    <>
      <header className="hero">
        <span className="hero-mark">
          <SpyIcon />
        </span>
        <h1 className="headline">Undercover</h1>
        <p className="muted">Someone here has a different word. Find them.</p>
        <InstallButton />
      </header>

      <details className="card rules">
        <summary>How to play</summary>
        <ol>
          <li>Everyone looks at their word in secret.</li>
          <li>Take turns giving a one-word clue about your word.</li>
          <li>Talk it over, then vote someone out.</li>
          <li>
            Civilians win when every infiltrator is out. Infiltrators win when
            only one civilian is left.
          </li>
          <li>
            If Mr. White is voted out, they can still win by guessing the word.
          </li>
        </ol>
      </details>
    </>
  );
}
