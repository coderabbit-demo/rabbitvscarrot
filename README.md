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

Your choice is remembered in localStorage. Games against the computer are ranked too: the computer appears on the ladder as "Computer: easy", "Computer: medium" and "Computer: hard". The daily challenge always uses its own carrot.

## Names and ranked ladder

Type a name for each side above the board (the carrot's name box is hidden when you play the computer). Free-play games are ranked with **Elo**:

- Everyone starts at 1000. After each game the winner takes points from the loser (K = 32); a draw moves the lower-rated player up.
- Names are case-insensitive and capped at 16 characters. Both sides using the same name is not ranked.
- The ladder shows the top 10 with rating and W/L/D record. Names and ratings are stored in localStorage; **Clear ladder** wipes them.

## Daily challenge

Switch to **Daily challenge** for a new puzzle every day (the same one all day, reset at local midnight):

- The board starts part-filled and it's the rabbit's move. Win within **2 of your moves**; the carrot replies automatically.
- Solving the day's challenge extends your 🔥 **streak**. Retry as often as you like.
- Miss a day and the streak resets, unless you have a ❄️ **streak freeze**. You start with one, earn another every 7 days of streak, and can hold two.
- Challenge games don't count towards the ranked ladder.

## Project layout

```
index.html    # markup and entry point
styles.css    # board styling
src/game.js   # pure game logic (no DOM)
src/elo.js    # Elo rating and ranking logic (no DOM)
src/leaderboard.js # ranked ladder UI and persistence (localStorage)
src/ai.js     # computer opponent: easy / medium / minimax (no DOM)
src/daily.js  # seeded daily puzzle and streak logic (no DOM)
src/ui.js     # DOM rendering and input handling
```
