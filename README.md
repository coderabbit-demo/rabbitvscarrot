# rabbitvscarrot

A tiny browser game of Tic-Tac-Toe where the two players are a rabbit 🐰 and a carrot 🥕.

No build step, no dependencies. Just open the page and play.

## Play

Open `index.html` in any modern browser.

## Rules

- The board is a 3×3 grid.
- Rabbit 🐰 always moves first, then players alternate.
- The first player to line up three of their marks in a row, column, or diagonal wins.
- If the board fills up with no winner, it's a draw.
- Press **Reset** to start a new game.

## Play vs computer

Use the **Opponent** menu to play the carrot 🥕 against the computer (you are the rabbit 🐰, who moves first):

- **Easy**: picks a random free cell.
- **Medium**: wins or blocks when it can, otherwise random.
- **Unbeatable**: minimax, so the best you can do is draw.

Your choice is remembered in localStorage. Games against the computer are rated against a fixed computer rating (easy 800, medium 1000, unbeatable 1400); only your rabbit name is ranked. The daily challenge always uses its own carrot.

## Daily challenge

Switch to **Daily challenge** for a new puzzle every day (the same one all day, reset at local midnight):

- The board starts part-filled and it's the rabbit's move. Win within **2 of your moves**; the carrot replies automatically.
- Solving the day's challenge extends your 🔥 **streak**. Retry as often as you like.
- Miss a day and the streak resets, unless you have a ❄️ **streak freeze**. You start with one, earn another every 7 days of streak, and can hold two.
- Challenge games don't count towards the ladder.

## Player names and Elo ladder

Type a name for each player above the board (names are remembered in localStorage). Finished games between two different named players update the **Ladder**:

- Everyone starts at 1000 Elo (K-factor 32); names are matched case-insensitively.
- Each player's wins, losses and draws are tracked, and the ladder is ranked by Elo.
- Games with a blank name, or the same name on both sides, are not ranked.
- **Clear ladder** wipes all players.

## Project layout

```
index.html    # markup and entry point
styles.css    # board styling
src/game.js   # pure game logic (no DOM)
src/ladder.js # player names, per-player stats and Elo ranking (no DOM, localStorage)
src/ai.js     # computer opponent: easy / medium / minimax (no DOM)
src/daily.js  # seeded daily puzzle and streak logic (no DOM)
src/ui.js     # DOM rendering and input handling
```
