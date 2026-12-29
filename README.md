# Guess the State

Real, crazy Indian headlines with the place blacked out. Can you guess which state it happened in?

**[Play it now: guess-the-state.pages.dev](https://guess-the-state.pages.dev)**

![A round of the game: the family chat, then the comic theme, then the result](docs/demo.gif)

Five headlines, four choices each, about a minute. You get a funny title, your points go to your state, and you can challenge a friend to the same five headlines.

| Papa says good morning | Uncle ji reacts | Your title | Challenge a friend |
|---|---|---|---|
| ![The family chat with a good morning picture and a headline](docs/morning.png) | ![The comic theme after a right answer](docs/comic.png) | ![The result page with the title Chai Tapri Expert](docs/result.png) | ![The screen a friend sees when they open a challenge link](docs/challenge.png) |

## What's in it

- **Two themes, one game.** Switch between a family group chat and a comic with uncle ji at any time. You stay on the same question.
- **Real news only.** 75 headlines from 29 states and union territories. Each one links to the publisher.
- **Ask uncle.** Removes two wrong answers, once per round.
- **Challenge links.** A friend gets the same five headlines, with a preview picture in WhatsApp.
- **State table.** Which state knows India best? A state needs 10 players to get on the board.
- **No sign-up.** The server saves a random ID, your state and your score, never your name.

## Run it

You need Node.js 24.

```bash
cd game
npm install
npm start
```

Then open http://localhost:8788. `/comic` and `/family` open a theme directly.

`npm test` checks the rules and every question.

## How it works

| Part | Made with |
|---|---|
| Game | TypeScript and Vite, no framework. All drawings are SVG made in code |
| Scores and state table | Cloudflare Pages Functions and a D1 database |
| Headlines | [Mindcase](https://mindcase.co) Google News API, collected ahead of time |

```
game/src/        the game. Each theme is in src/skins
game/functions/  saves scores and counts plays
game/scripts/    makes the WhatsApp preview pictures
questions/       collects, checks and builds the headlines
mindcase.py      small client for the Mindcase API
```

## Add more headlines

This part needs a Mindcase API key and uses some credit. Save the key with `python3 mindcase.py set-key`.

1. Add searches to `questions/collect.py` and run it.
2. Run `questions/shortlist.py` and copy the good ones into `questions/picks.txt`.
3. Run `questions/verify.py`. It opens each article and checks that it names the state.
4. Add new rounds at the end of `questions/rounds.txt`, then run `questions/build.py`.
