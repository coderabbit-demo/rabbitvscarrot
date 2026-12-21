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

Your choice is remembered in localStorage. Games against the computer are rated too (the carrot appears as e.g. `Computer (easy)`). The daily challenge always uses its own carrot.

## Daily challenge

Switch to **Daily challenge** for a new puzzle every day (the same one all day, reset at local midnight):

- The board starts part-filled and it's the rabbit's move. Win within **2 of your moves**; the carrot replies automatically.
- Solving the day's challenge extends your 🔥 **streak**. Retry as often as you like.
- Miss a day and the streak resets, unless you have a ❄️ **streak freeze**. You start with one, earn another every 7 days of streak, and can hold two.
- Challenge games are not rated on the ladder.

## Names and Elo ladder

Type a name for each side (the carrot's name box hides when you play the computer). Finished free-play games update a ranked **ladder** stored in localStorage:

- Everyone starts on 1000 Elo. Ratings move by the standard Elo formula (K=40 for a player's first 10 games, then K=20), and a draw counts as half a win.
- Names are case-insensitive and capped at 16 characters. If both sides use the same name the game is unrated.
- The ladder shows rank, name, W/L/D record and rating; **Clear ladder** resets it.

## Project layout

```
index.html    # markup and entry point
styles.css    # board styling
src/game.js   # pure game logic (no DOM)
src/players.js # names, per-player stats and Elo (no DOM)
src/leaderboard.js # ladder persistence and rendering (localStorage)
src/ai.js     # computer opponent: easy / medium / minimax (no DOM)
src/daily.js  # seeded daily puzzle and streak logic (no DOM)
src/ui.js     # DOM rendering and input handling
```
