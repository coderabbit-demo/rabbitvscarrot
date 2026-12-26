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

Your choice is remembered in localStorage. Wins still count towards the leaderboard. The daily challenge always uses its own carrot.

## Player names and Elo ladder

- Type a name for 🐰 (and for 🥕 in two-player games) in the name boxes; names are remembered in localStorage.
- Every finished free-play game updates a **ranked ladder**: each player starts at 1000 Elo (K=32), with wins / losses / draws shown per player. Names are matched case-insensitively.
- The computer opponents appear on the ladder as "Computer (easy)", "Computer (medium)" and "Computer (unbeatable)".
- Daily challenge games are not ranked. **Clear scores** resets both the ladder and the Rabbit vs Carrot tally.

## Daily challenge

Switch to **Daily challenge** for a new puzzle every day (the same one all day, reset at local midnight):

- The board starts part-filled and it's the rabbit's move. Win within **2 of your moves**; the carrot replies automatically.
- Solving the day's challenge extends your 🔥 **streak**. Retry as often as you like.
- Miss a day and the streak resets, unless you have a ❄️ **streak freeze**. You start with one, earn another every 7 days of streak, and can hold two.
- Challenge games don't count towards the Rabbit vs Carrot leaderboard.

## Project layout

```
index.html    # markup and entry point
styles.css    # board styling
src/game.js   # pure game logic (no DOM)
src/leaderboard.js # rabbit vs carrot win tally (localStorage)
src/ladder.js # player names, per-player stats and Elo ranking (pure maths + localStorage)
src/ai.js     # computer opponent: easy / medium / minimax (no DOM)
src/daily.js  # seeded daily puzzle and streak logic (no DOM)
src/ui.js     # DOM rendering and input handling
```
