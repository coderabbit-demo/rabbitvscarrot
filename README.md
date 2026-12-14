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

Your choice is remembered in localStorage. Games against the computer still count towards your ranking. The daily challenge always uses its own carrot.

## Daily challenge

Switch to **Daily challenge** for a new puzzle every day (the same one all day, reset at local midnight):

- The board starts part-filled and it's the rabbit's move. Win within **2 of your moves**; the carrot replies automatically.
- Solving the day's challenge extends your 🔥 **streak**. Retry as often as you like.
- Miss a day and the streak resets, unless you have a ❄️ **streak freeze**. You start with one, earn another every 7 days of streak, and can hold two.
- Challenge games don't count towards the ranked ladder.

## Player names and ranked ladder

Type a name for the rabbit 🐰 and the carrot 🥕 above the board (up to 16 characters, remembered in localStorage). Every finished free-play game updates the **ranked ladder**:

- Each player has an **Elo rating** (start 1000, K-factor 32) and a win / loss / draw record. Names are matched case-insensitively.
- Against the computer only the human's rating moves. The bots have fixed ratings: easy 800, medium 1000, unbeatable 1400. The carrot name box is disabled while you play the computer.
- If both sides use the same name the game is not rated.
- **Clear scores** wipes the ladder.

## Project layout

```
index.html    # markup and entry point
styles.css    # board styling
src/game.js   # pure game logic (no DOM)
src/players.js # names, per-player stats and Elo maths (localStorage)
src/leaderboard.js # renders the ranked ladder
src/ai.js     # computer opponent: easy / medium / minimax (no DOM)
src/daily.js  # seeded daily puzzle and streak logic (no DOM)
src/ui.js     # DOM rendering and input handling
```
