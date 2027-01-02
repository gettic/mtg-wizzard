# Deckbeard: the plan (draft 1, 1 January 2027)

**The name:** Deckbeard, chosen by Gettic on 1 January 2027: a wizard with a big beard, and a joke on "neckbeard", because Magic players are big nerds. Until then it was called MTG Wizzard. "Cardkeeper" was dropped because 62 GitHub projects already use it.

**Building since 1 January 2027, when Gettic said go.** The empty shells are out, and Gettic said go for 0.1.0 the same day. New ideas still go in here first.

**The guide:** the [wiki](https://github.com/gettic/deckbeard/wiki) is for people who are not tech nerds (Gettic, 1 January). Every change people can see is written there too, in the same go. The pages are in the `wiki` folder and are copied to the wiki by themselves.

## The goal
One app that:
1. keeps track of all my Magic cards
2. helps me build and test decks
3. works out the storage: which card goes in which box, binder or deck box

## What we know
| Topic | Plan | From |
|---|---|---|
| Where it runs | A Docker container on an Unraid server, opened in the browser on PC and phone | Gettic, 1 January |
| Code | Its own GitHub repository that Unraid servers can install from | Gettic, 1 January |
| Starting point | No complete collection today, only bits and pieces. Gettic wants to start all over | Gettic, 1 January |
| Adding cards | With the phone camera (Android) or a webcam on the PC. Also by typing, with the card looked up while typing, and always ending on the right version | Gettic, 1 January |
| ManaBox and Moxfield | Integrate with both as much as possible | Gettic, 1 January |
| Decks | Many Commander decks, each in its own deck box | first brief, December |
| Formats | Commander and Jumpstart from the start. More formats later, so deck rules must be easy to add to | Gettic, 1 January |
| Boxes | 3D-printed on the Bambu Lab A1, sized for penny-sleeved cards | first brief, December |
| Where the collection lives | Each person chooses: our app, ManaBox, Moxfield or others | Gettic, 1 January |
| Who uses it | Gettic and friends on Gettic's server, and others who run their own copy | Gettic, 1 January |
| Sharing | Everything goes on GitHub | Gettic, 1 January |
| Starting point for the code | Build on Deck Lotus, since its license allows it (checked 1 January) | Gettic, 1 January |
| Playing far apart | Both: real cards over webcam, and digital cards. Cards on the webcam are recognized on the PC, without a phone | Gettic, 1 January |
| Look | Dark mode with a black and red theme as the default, nice and modern. Each person can pick another theme, so colors must be easy to swap from the start. Warnings need more than red alone, such as an icon or a word, because red is also the theme color | Gettic, 1 January |

### Added on 1 January, with Gettic's yes
Backups, safe access from outside, Scryfall's rules, automatic tests and a setup guide are worked out further down. Also: one web app that fits the phone screen and can be put on the home screen like a normal app, instead of a separate Android app. The camera works in the browser when the address is secure (https). A separate Android app is only worth it if scanning in the browser turns out too slow.

Desktop app, for people who prefer that (Gettic, 1 January): a real program to download, from the first version on.
- It shows the same app and the same collection from the server, in its own window. Built around the web app, for example with Tauri (https://tauri.app), so there is only one app to make.
- No paid signature, so Windows or an antivirus program may warn about it. Gettic is fine with that.
- The download page says so up front. Draft text: "This program isn't signed, so Windows or your antivirus may warn you about it. Don't trust it? No problem, just keep using the web version. It does the same."
- The page never tells people to turn off their antivirus.
- The program is built on GitHub from the public code, not on Gettic's PC, so everyone can see how it was made and Gettic's own antivirus isn't bothered by the building.
- The web app can also be installed from Chrome or Edge, for people who want a window without a download.

The December brief is kept on Gettic's PC in `plans\first-brief-2026-12-12.md`. Its sorting rules still count as the starting point.

## The parts

### 1. Collection
- **Camera (main way):** hold a card in front of the phone. The app recognises it, shows the version it thinks it is, and adds it.
- **Typing:** suggestions appear while I type. Then the app shows pictures of every version, and I tap the right one. Set code plus card number jumps straight to it.
- For both: quantity, foil, condition and language, with the last choice remembered for a whole pile.
- Files from ManaBox and Moxfield also work.
- Show a check before anything changes: what is new, what is gone, what might be counted twice.
- Colours and pictures from Scryfall.
- **Cardmarket (Gettic, 1 January), the standard shop in the app:** Cardmarket prices for single cards, sealed products and sleeves. Every card shows its Cardmarket price, with a link that opens it on Cardmarket. For single cards, both arrive through Scryfall's card data. Sealed products and sleeves come from Cardmarket's own daily file. The prices are refreshed once a day, and are an average or trend, not a real offer.
  - **Idea, not tested yet:** Cardmarket's daily file could also add the lowest price and the averages of the last 1, 7 and 30 days for single cards, so you can see if a card is getting cheaper. Cards are matched by the Cardmarket product number that Scryfall lists. We haven't opened the real file yet.
- **Currencies (Gettic, 1 January):** Danish kroner is the start setting, and each person can pick another, such as euros or dollars. Cardmarket's prices are in euros, so the app converts them with the European Central Bank's free [daily rates](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html). The euro price stays visible next to it, because that is what you pay on Cardmarket. Price limits, such as "above this goes in the binder", use your own currency.
- Every card has a place.
- **"This card is in that deck" (Gettic, 1 January):** every card shows how many you own, how many are free and where, and the name of each deck that uses the others. Tap a deck to open it. It also works the other way: in a deck, each card shows if your copy is free, in another deck, or missing.

### 2. Storage
- **Start setting:** valuable cards go in the binder, the rest in boxes by color, then A to Z (Gettic, 1 January).
- **Everyone sorts their own way** (Gettic, 1 January). Pick a ready-made way, or stack your own steps, such as color, then card type, then A to Z:
  - by color, set and card number, card type, rarity, mana cost, value, name, or what the card does (ramp, removal, card draw)
  - choose what goes in the binder: above a price you set, rare cards, foils, or nothing
  - keep some cards apart, such as lands, tokens or cards for trading
  - before switching to another way, the app shows how many cards would have to move
- After an import: a to-do list such as "Lightning Bolt: box D1, after Lava Spike".
- A full box is split in two, so the whole collection is never reshuffled.
- Find a card: type a name, see the box, binder or deck it is in.
- Makes the 3D print file for a new box.

### 3. Decks
- Import deck lists. Each deck box is also a place.
- See which cards I own, which are missing, and which sit in another deck.
- **Cardmarket in deck building (Gettic, 1 January):** what the missing cards cost together, a link per card, and a list to paste into a Cardmarket Wants list.
- Checks: 100 cards, no doubles, colours, banned cards, bracket.
- Tests: mana curve, mix of lands, ramp, draw and removal, sample hands, draw odds.

#### Proxies (Gettic, 1 January: for everyone who uses the app)
- Print stand-in cards that look like the normal cards, at real size, nine on an A4 page. For plain paper, in a sleeve with a spare land behind it.
- **Easy to cut, made for scissors first (Gettic, 1 January),** because that is what most people use. The same round corners on every card, like a real one. Layouts to choose from: the border color running on past a dashed line, so a slightly crooked cut shows no white; cards apart on white; edge to edge with the fewest cuts; and one for a guillotine cutter, with lines to the edge of the paper and numbers for the cutting order. **The standard is edge to edge with the fewest cuts (Gettic, 1 January);** the others stay as choices. Two more are added as choices, to be tested on real paper later, next to the standard: the picture without its outer edge, laid on a spare land whose own black border and round corners show around it, so there are no corners to cut; and a slightly smaller card with a wide dark band to cut in.
- One side only: the back stays blank. The back of a real Magic card is never printed.
- Also for the tokens a deck makes, and for only the cards you don't own.
- Text only, or simple drawings, as an extra choice that saves ink.
- No card pictures in our GitHub: every copy of the app gets them from Scryfall itself, within Scryfall's rules.
- For playing at home, not for sale and not for official tournaments.
- **Risk:** Wizards says it has [no wish to police playtest cards for personal use](https://magic.wizards.com/en/news/announcements/proxies-policy-and-communication-2016-01-14), but describes those as cards without the official art, and its [fan rules](https://company.wizards.com/en/legal/fancontentpolicy) leave proxies out. So this stays a separate part that can be taken out if Wizards ever objects.
- **Idea for later (Gettic, 1 January):** a small 3D-printed corner cutter, pressed down like a stamp, so the corners get the right round shape. Gettic's plan: a fully printed punch for normal paper, without metal. Others have made [fully printed paper punches](https://makerworld.com/en/models/1797912-mushroom-hole-punch-for-notepads-fully-printed) that work the same way: a printed stamp goes through a tight hole in a printed plate and clips the paper off. Ours has a 3 mm round corner shape, a 90-degree stop for the card, and a stamp with a slanted underside so it cuts a little at a time. One or a few sheets at a time. Plan B is a printed holder for a bought 3 mm corner punch. The model file would be free in our GitHub.
- A first version works on the PC as the proxy-printer skill.

#### Playing decks (Gettic, 1 January: all three)
1. **Alone:** a practice table for trying a deck.
2. **Against friends.**
3. **Test matches:** let a deck play, for example, 200 matches against other decks, then get a report from Claude: what goes wrong, which cards to change, and how much better or worse a change made the deck.

How the test matches could work:
- A rules engine plays the matches on the server, with the computer playing both sides. Forge (see "Found online") can already do this without a screen, for Commander too.
- Claude does not play every turn of 200 matches, since that would be slow and use up a lot of Claude usage. It picks the decks, starts the matches, reads the results and writes the report. It could play a few matches itself to look closer.
- To test a change, both versions play against the same decks, and the report compares them.
- Opponents (Gettic, 1 January: all of these):
  - friends' decks, if they allow it
  - ready-made Commander decks: MTGJSON lists about 200 of them for free, including special editions (https://mtgjson.com/api/v5/DeckList.json)
  - a search for other decks: paste a list or link, or search public decks by commander, colors or bracket. Archidekt's team has said that reading its public decks isn't blocked (https://archidekt.com/forum/thread/40353), but found no formal terms, so ask them first. Moxfield needs permission.

Rough Claude usage (guesses, to be measured):

| What | Tokens |
|---|---|
| Forge plays the matches, however many | 0 |
| Claude reads the results and about ten whole matches, and writes the report | about 50,000 to 150,000 |
| Claude plays every turn itself (about 100 choices of 5,000 tokens each) | about 500,000 per match, so about 1.6 billion for 3,200 matches |

**Play against Claude (Gettic, 1 January; on the roadmap).** You sit at a Commander table with your deck, and Claude plays the other three players, each with its own deck and its own way of playing.
- Three ways to fill each seat: Claude, the free computer player, or a friend. They can be mixed, for example one Claude and two computer players, which costs less.
- Cost, a rough guess: up to about 500,000 tokens for a whole match when Claude makes every choice. Claude only making the big choices, and the computer doing the simple ones, should cost a lot less.
- **Warn about the tokens first (Gettic, 1 January).** Before the match starts, the app says about how many tokens it will use and that it counts on your own Claude plan or bill, and you have to click yes. During the match you see how many are used so far. You can set a limit, and when it is reached the free computer player takes over, so the match isn't lost. The same warning comes before every other thing in the app that uses a lot of tokens, such as the test reports.
- Each Claude player may only see what that player would see, so never your hand or the other hands.
- The rules program decides what is allowed, so Claude cannot make up a move. Claude can take a while to think, so a fast mode is needed.
- mage-bench (see the list of programs further down) already lets Claude play whole Commander games, so look there first. Needs the test matches and a table to play at, so it is in the last version before 1.0.0.

Comparing two versions with 1,600 matches each is 3,200 matches. Forge plays them all, and our app adds up the results, so the report costs about the same for 200 matches as for 3,200. What grows is the time the server needs.

What the report has to be honest about:
- Chance: if a deck wins half of 200 matches, the real number can be about 7 points higher or lower. So 200 matches show big problems, not small gains. To be fairly sure of a 5-point gain takes roughly 1,600 matches per version, and a 2-point gain roughly 10,000.
- The computer player: Forge says its own is best with attacking and midrange decks, and bad with most combo decks. A combo deck can look worse than it is.
- So the report says how sure it is, instead of giving a bare number.

#### Playing with friends, worked out (1 January 2027, suggestions; projects read about only, none tried)
Ways to play:

| Way | What it is | What to build on |
|---|---|---|
| Mixed | Some players use real cards on camera, others digital cards, at the same table (see Convoke under "Found online") | The Gathering has this as a "virtual board" |
| Together against the app | Horde: friends team up against a zombie deck that runs by itself | Our own, the rules are simple |
| Around one table | One phone in the middle keeps life, commander damage, poison, turns and time. The game is saved by itself | The Gathering (https://github.com/cfbender/the-gathering, MPL-2.0) and Deck Lotus (MIT) both do this |
| Far apart, with real cards | Everyone points a phone or webcam at their own cards. Click a card in someone's picture to see what it is | The Gathering: 2 to 10 players, rejoin after losing the connection, watchers |
| Far apart, with digital cards | Play in the browser with the decks in the app. The program knows the rules, but not every card works yet | phase (Apache-2.0) or Argentum (MIT). Both have their own server for playing together |
| Digital cards without rules | A free table where players move the cards themselves. Every card works | Could grow from our own practice table |

Around the game:
- Groups: a server can hold several groups of friends, each with their own games and scores.
- Game night: pick a date, see who comes, and get an invite link. Messages through Discord could be a choice.
- Before the game: everyone picks a deck, and the app shows the Commander bracket of each, so the decks fit together.
- Guests can join one game without an account.
- After the game: who won, with which deck, how long it took and how fun it was. Then scores per person and per deck. Real results also help the deck reports, next to the computer matches.
- Deck chooser: suggests a deck you haven't played for a while.
- Rules question during a game: Claude looks it up in the official rules and names the rule.
- Each person chooses what friends can see: nothing, decks only, or the collection too. Prices are a separate choice.
- Borrowing: ask for a card, the owner says yes, and the app remembers who has it and which box it goes back to.
- Trades: compare want lists with spare cards, and show if a trade is about even.

Watch out for:
- Webcam video does not go through a normal web proxy or Cloudflare's proxy. It needs its own open ports on the router, which shows the home internet address to the players, or a relay service. Cloudflare has one that The Gathering's guide calls free up to 1,000 GB a month.
- Hidden cards stay hidden: the server must never send someone's hand to the other players.
- Suggested order: the life counter with game history first (small, and useful right away), then webcam or digital play.

### 4. Claude, or another AI, connects to the app
**Other AIs too, and free ones (Gettic, 1 January).** Gettic only uses Claude, but others may want another one. Looked up on 1 January 2027, nothing tried. Sources are in FINDS.md under "Other AIs, and free ones".
- **Deckbeard works fully without any AI.** Sorting, deck checks, prices, scanning and test matches never need one.
- **Way 1, from outside (0.22.0 and 0.23.0):** the AI app you already have connects to Deckbeard over MCP, the open standard that Claude uses too. So we make one connection, without anything in it that only Claude understands. Best first choice, because it uses the plan people already have and needs no key. Claude can do it on every plan, also the free one. For ChatGPT, its help page names only the Business and Enterprise/Edu plans. For Gemini, Grok and Mistral we found no clear official answer, so check again when we build it.
  - Claude connects from the internet, not from your PC. So the server needs a public https address on the normal port 443. A home address or Tailscale alone is not enough. Programs at home, such as Open WebUI, can connect inside the home network.
- **Way 2, inside Deckbeard (0.24.0):** one setting where you choose the AI. Most of them, also Ollama at home, understand the same "OpenAI-style" way of asking, so that is one piece of code. Claude gets its own piece, because Anthropic says its OpenAI-style way is for testing, not for the long run.
  - Each person uses their own key. Keys are kept locked on the server, are never shown again, and are left out of files people download. Friends can't use the owner's key unless the owner allows it, with a limit.
- **Free, at home:** Ollama on the server or a PC. Nothing leaves the house. It needs a graphics card with about 8 GB for a small model and 12 GB or more for a better one. Without one it works, but slowly. Ollama has no login, so it must never be opened to the internet. Its normal memory for a talk (4,096 tokens on smaller cards) is too short for this, so our guide has to say how to raise it.
- **Free, online:** little that we can count on. Google's terms only allow paid use when an app is offered to people in Europe. OpenRouter gives 50 questions a day on its free models. Groq's free limits could not be confirmed. Mistral has no free use for apps. So online is "bring your own key", and we don't promise free.
- **Magic rules:** AIs make mistakes here, and nobody seems to have measured the small ones that run at home. So the app counts and checks decks itself, looks up the exact rule and shows it next to the answer, and Forge decides what is allowed in matches. Before we recommend an AI, we give each one the same set of Magic questions and show the result.
- Every question shows "free" or about what it costs, and names where the question is sent.

- Gettic wants Claude to be able to connect to the app (1 January).
- The app gets its own connection for Claude (an "MCP server"), so Claude can look up what I own, where it is, and my decks.
- Example: "Build me a deck from cards I own, and tell me which boxes to take them from."
- Claude uses the mtg-master skill for deck building and rules. It is added to this project in `.claude\skills\mtg-master`.
- No Claude chat inside the app is needed for this, so no separate API key.
- Suggestion: Claude can read everything, but changing cards or decks needs my OK.
- Claude on this PC could reach the app over the home network. Claude on the phone or web would need the app to be reachable from the internet, with a secure login.

## Found online

**The short version, sorted by what it is for, is in [FINDS.md](FINDS.md).** Every new find goes there too, with its license and whether it was tried. If a part of the app disappoints, look there first.

### mtg-master (https://github.com/M-Sahin/mtg-master)
A skill that teaches Claude to play, judge and build decks. It is not an app: no collection, no storage.
MIT license: we may reuse the code if we keep the author's copyright and license text.
The skill has since been read in full and added; its three scripts ran fine in a short check.

| Worth borrowing | For |
|---|---|
| Deck checker (size, doubles, colours, banned cards) | Decks |
| Draw odds calculator | Deck tests |
| Commander template: lands, ramp, draw, removal, board wipes | Deck tests |
| Bracket table (must be kept up to date) | Deck checks |
| The rule "look it up, don't remember it" | Claude connection |

### Hundredfoldz (https://www.hundredfoldz.app, code: https://github.com/M-Sahin/hundredfoldz)
A website by the same author that builds Commander decks with the mtg-master skill. Also MIT, and it has Docker instructions.
Read: the home page, the bracket page and its feature notes. The workshop page doesn't show up as plain text, so that part comes from the notes.

| Worth borrowing | For |
|---|---|
| Live counts while building: lands, ramp, draw, removal, board wipes, with a click to search for what is short | Decks |
| Opening-hand test: thousands of simulated games show how often a hand is playable, lands come on time and the commander can be cast | Deck tests |
| "Test a hand": seven random cards from the deck | Deck tests |
| Bracket checker that names the cards deciding it, with combos from Commander Spellbook | Deck checks |
| "Deal me 3": three checked suggestions for a gap in the deck. Ours could suggest cards I own and say which box they are in | Claude connection |
| "Is this card good here?": a short verdict, and a better card if there is one | Claude connection |
| Up to 10 swaps for a finished deck, each with a reason | Claude connection |
| Undo for the last 20 changes | Everywhere |
| Box value: what a booster box is worth on average | Maybe later |

What it does with a collection: it loads an export (Moxfield, Archidekt, ManaBox, Deckbox) and can build from only those cards.
What I did not find in it: where cards are stored, or which deck box a card is in. That is our part.
Its Claude features need a paid Claude API key after a few free tries. Our plan avoids that by letting Claude connect to the app.

**Choice to make later:** run it beside our app, or build the deck part ourselves and borrow ideas.
Suggestion: build our own, so decks, collection and boxes share the same cards.

### Foilwick (https://foilwick.com)
A free website for building decks and trying them out alone on a 3D table. Made by a company; found no public code, so this is for ideas only.
Read: the home, membership, about, Claude connection, terms and privacy pages. Its question page showed no answers, and the table itself was not tried.

| Worth borrowing | For |
|---|---|
| Practice table: play a deck alone by dragging cards between hand, battlefield, graveyard and exile, with tokens, counters, mulligans and undo | Deck tests |
| Save a practice game, watch it again turn by turn, add notes and share it with a link | Deck tests, playing with others |
| Connection for Claude: you bring your own Claude, sign in once, and it can look up cards, see your collection, change decks and play test games. The same idea as ours, already working for them | Claude connection |
| Starting with a ready-made Commander deck, and a random commander | Maybe later |

It mentions a collection tracker, but I found nothing about scanning or where cards are stored.
Suggestion: a simple flat practice table first. A 3D table is a lot of work and can come later, if at all.

### Convoke (https://convoke.games/en)
Sent by Gettic on 1 January for playing with friends. A free website for Commander over webcam, with optional paid extras. Website read only, not tried. No open code found, and its terms forbid bots, scraping and reverse engineering, so: ideas only, or a link to it.
- Best idea: real cards and digital cards at the same table. One player uses a webcam, another plays the deck on screen. The Gathering has this too, as a "virtual board", and its code may be used.
- The phone as table camera: scan a QR code with the phone, while the PC shows the game. Crop the picture so others see only the playmat.
- Put a digital card or token onto your webcam picture, or take an opponent's card onto your own board. Helps with tokens, copies and stolen cards.
- Show your hand to one player only.
- The bracket is shown on each game. Also a turn clock, watchers, and a host who can leave without ending the game.
- Horde: friends play together against a zombie deck that runs by itself, also alone to test a deck. The rules are simple, so our app could run it without a full rules program.
- Guilds: a regular group gets its own page with who wins most, top commanders, and small leagues or challenges.
- Short camera guide for our own guide: 1080p, straight above the mat, light from the side, lock the focus.
- Up to 8 players and 1080p video. For our own server, video is the heavy part, so start with 4.

### Savecraft (https://savecraft.gg/magic)
Sent by Gettic on 1 January. A paid companion for 14 games, also Magic. Website read only, not tried, nothing installed. Ideas:
- A memory per deck: what the deck wants to do, cards you never want to cut, and what was tried before. Claude reads it first, so you don't explain your deck again every time.
- Short answers with one cut at a time and the reason.
- Check the rules, the banned list and prices fresh before advising, and say how old the data is.
- "Can you cast it on turn three?": the odds of having the right lands in time. Deck Lotus already has something like this.
- Code (https://github.com/joshsymonds/savecraft-client, sent by Gettic): only the PC part is still open. The newest deck advice is closed, but the version from July 2026 is still public in the old repository (https://github.com/joshsymonds/savecraft.gg). Both are Apache-2.0, so we may reuse them with credit. Most useful for us: its rules search and lands check as examples for our connection for Claude. File names and descriptions read, code not read in full.
- Its Commander advice leans on EDHREC, which we can't read automatically, and the program for the PC reads MTG Arena's log. We don't need either.

### Magic Untold (https://magic-untold.com/)
Sent by Gettic on 1 January. A free fan game: stories you play alone in the browser, with real cards and rules, against the computer. Website read only, not played. Ideas:
- Lessons for beginners: short matches with one new thing at a time, and the cards you can play glow green. Good for friends who are new to Magic.
- Take back a whole turn with one button.
- Practice puzzles: start in the middle of a game, against an opponent that always does the same, so you can learn to win it.
- A solo path: a map of matches against the computer, where wins open the next one. Ours could use your own decks.
- Its computer player is partly made from Forge and runs in the browser. The code is GPL-3.0, which fits with ours, but you have to ask the maker by email to get it. The stories, pictures, sound and voices may not be used.

### Scryfall MCP Server (https://mcpmarket.com/server/scryfall-2)
Sent by Gettic on 1 January. Lets Claude look up cards on Scryfall (MIT). Description read, not installed. The MCP Market page blocked reading, so this comes from search results and the code page by the same maker.
- We don't need to add it: the deck skills already look up cards, and our own connection for Claude will do it too.
- Idea: a list of the cards you looked at last, which Claude can also see, so you can say "that card from just now".
- A similar project, scryfall-mcp by bmurdock (https://github.com/bmurdock/scryfall-mcp, MIT), has more to borrow: it keeps its own copy of the official rules and answers with the exact rule number. Good for rules questions during a game.

### mtg-mcp by ericraio (https://github.com/ericraio/mtg-mcp)
Sent by Gettic on 1 January. Lets Claude load a deck, draw hands and look up rules. Project page read, not installed. It has no real license and is made for Mac, so ideas only:
- Practice your opening hand: you get seven cards from your own deck, choose to keep them or draw again, and Claude says what it would do and why.
- A rules quiz: Claude asks about a rule and then shows the official text. Could go with the lessons for beginners.
- Claude can draw and play cards from your deck during a talk about it. Our connection for Claude could use the practice table for that.

### Tomebound (https://tomebound.app/blog/best-mtg-collection-app-for-ai)
Sent by Gettic on 1 January. A free web app for a card collection that Claude can connect to. The article compares it with others and is written by its own maker. No open source code found, so ideas only. Worth borrowing:
- **Every copy has a named place** (binder, box or deck), so Claude can say where a card is and make a list of what to fetch.
- **Free copies are counted apart from copies in a deck**, with the name of that deck. Otherwise Claude uses your only copy twice.
- **The app checks a deck's rules itself** and doesn't trust Claude to count to 100.
- **Claude can only read at first.** Changing things is a separate yes.
- **Big changes show a preview first** (there: removing cards, or more than 25 rows), and the last change can be undone.
- **You can always leave**: the whole collection as a file, also for Moxfield and ManaBox.

The article found no official Claude connection for Moxfield, ManaBox, Archidekt, Collectr or Dragon Shield in December 2026.

### deckbuilder-rag (https://github.com/Rgaliant/deckbuilder-rag)
Sent by Gettic on 1 January. A chat website that builds a Commander deck with Claude, made to show its maker's skills. Some of its code was read, nothing was run. Worth borrowing as ideas:
- **Search by meaning:** type "cards that reward me for sacrificing creatures" and get cards that fit, also when they use other words. A small free model (all-MiniLM-L6-v2) does this on our own server, so a search costs no tokens. Its maker says preparing 27,000 cards takes about 2 minutes, and a search takes under 10 thousandths of a second. This could search all cards or only the ones you own.
- **No made-up cards:** Claude picks from a numbered list of about 150 real cards that are legal and have the right colors. Any other number is thrown away.
- **The app checks the deck afterwards,** without Claude: 100 cards, no doubles, right colors.
- **Count the tokens of every request,** with a maximum.

Not to copy: its bracket check calls every deck with Sol Ring bracket 4, and filtering by your own cards isn't finished. It also needs each person's own paid Claude key. Ours doesn't, because Claude connects to the app.

### Moxfield's features (looked up 1 January 2027)
Gettic asked to go over them for ideas. Moxfield's own site refuses automatic reading, so this comes from its [public feature page on GitHub](https://github.com/moxfield/moxfield-public/wiki/Features) (may be old), a [review](https://draftsim.com/best-mtg-deck-builder/) from June 2025 and a [player's guide](https://gist.github.com/Jerakin/24be913c6106546136c45d1d028f9af9) from 2021. Newer features can be missing here.

**New ideas for us (not chosen yet)**
- A mark on every card in a deck: you own this exact version, you own another version, or you don't own it.
- Packages: save a group of cards you often use together, and add them to a deck in one go.
- Your own tags on cards, such as "ramp" or "win". A tag can count for one deck or for all decks. Drag cards onto a tag, or tag many at once.
- A "maybe" list next to the deck, for cards you are still thinking about.
- A page per deck with every change ever made.
- Each deck is private, public, or only for people with the link.
- Copy someone else's deck and start your own version from it.
- Switch a card to another version, with the price of each version next to it.
- While adding cards, only show the ones that are allowed in the format and colors.
- Mana curve per color, and the colors your cards need next to the colors your lands make.
- Write a guide for a deck, where a card's name shows its picture.
- Like, comment, and follow friends, with a list of their new decks.

**Already in our plan:** practice table, sample hands, tokens per deck, deck check, groups and sorting, prices in euros and dollars, loading from other apps.

**What we can do better:** we know in which box or binder a card is. People also ask Moxfield for the [total value of a collection](https://github.com/moxfield/moxfield-public/issues/52) and for [wish lists that skip cards you already own](https://github.com/moxfield/moxfield-public/issues/58).

### Programs that can play Magic by the rules (looked up 1 January 2027, none tried)
| Project | What it does | License | Good for |
|---|---|---|---|
| Forge (https://github.com/Card-Forge/forge) | The oldest and most used. Computer player, online play, and a test mode without a screen for any number of matches, also Commander | GPL-3.0 | Test matches. Safest choice |
| phase (https://github.com/phase-rs/phase) | New (March 2026), still an early version. Runs in the browser, has a computer player, play against others, a ready Docker server, and tools for computer-against-computer matches. Says it covers 84% of cards, 89% for Commander | Apache-2.0 | Playing alone or with friends in the browser, and possibly test matches |
| XMage (https://github.com/magefree/mage) | Full rules, 28,000+ cards, computer player, online play | MIT | Backup for Forge |
| mage-bench (https://github.com/GregorStocks/mage-bench) | Built on XMage. Lets Claude and other AIs play whole games, also Commander, and keeps replays and costs | Based on XMage, to be checked | The few matches Claude plays itself |
| Argentum (https://github.com/wingedsheep/argentum-engine) | New (January 2026) and growing fast. Runs in the browser, 2 to 6 players, Commander, has a computer player. Says it knows about 33,000 cards | MIT | Playing alone or with friends in the browser. More below |
| HexDek (https://github.com/hexdek-labs/HexDek) | Four-player Commander, very fast, with a computer player. Many known rule mistakes | MIT | Quick first round, next to Forge |
| SA-engine (https://github.com/smallchao/SA-engine) | Rules only, no computer player. Very fast. Brand new, December 2026 | MIT | Keep an eye on |
| NeoForge (https://github.com/AdrianLopez98/NeoForge) | A nicer look on top of Forge | GPL-3.0 | Ideas for the table |
| Cockatrice (https://github.com/Cockatrice/Cockatrice) | A table for playing online where players follow the rules themselves | GPL-2.0 | Ideas only |

- Suggestion: Forge for the test matches. For playing in the browser, try phase and Argentum with the same decks and keep the better one. They can run next to our app.
- phase has tools we would otherwise have to make (its `ai_commander` and `ai_duel` tools): many four-player Commander games in one go, the same shuffles again for a fair before-and-after comparison, and a count of how often a card was drawn and played. Using the same shuffles for both versions could lower the number of matches needed.
- Before choosing: run the same decks in both and see which cards are missing, how long a match takes and how sensible the computer plays.
- Forge's notes on its computer player and test mode: https://github.com/Card-Forge/forge/blob/master/docs/AI.md
- Forge warns that matches can get very slow when the computer has a lot to think about. How long 200 Commander matches take on an Unraid server has to be measured.

### Argentum compared with Forge (looked up 1 January 2027, not tried)
Sent by Gettic: https://wingedsheep.com/blog/building-argentum-a-magic-the-gathering-rules-engine/. Its documents and parts of its code were read, nothing was installed. The numbers are the project's own.

| | Argentum | Forge |
|---|---|---|
| Playing with friends | In the browser with an invite link, 2 to 6 players, also Commander | Online play through its own program |
| Commander test matches without people | No ready way found. The parts are there, but we would have to write a small program | Ready, without a screen |
| How good the computer plays | Won about 35% of 4,690 games against people, mostly two-player games with small decks. Nothing published for Commander | Not measured here |
| Speed | 2 to 14 seconds for a game with 3 or 4 players and small 40-card decks, on a fast Mac. Commander will be slower | About 30 seconds for a four-player Commander game in someone else's test |
| Reliable | No crashes in 690 test games, but 14 of 300 games with the stronger computer player did not finish. Wrong cards are found often and fixed fast | The oldest and most used |
| License | MIT | GPL-3.0 |

- Forge stays the choice for the test matches. Argentum could later give a second opinion, because it keeps readable game logs and can repeat the same shuffles.
- For playing in the browser, Argentum is now a real option next to phase. It also has Jumpstart 2022 games with the computer.
- In October its computer players all attacked the weakest player in Commander games and left the strongest alone. A fix has been made, not checked how well it works.

### Sites for decks and combos (looked up 1 January 2027)
| Site | What it gives | May we use it? |
|---|---|---|
| MTGJSON (https://mtgjson.com) | Ready-made decks from the shops, as files | Yes, free |
| TopDeck.gg (https://topdeck.gg/api/docs) | Tournament decks and results, also Commander | Yes, free with a key, if we show a link to them |
| Commander Spellbook (https://spacecowmedia.github.io/commander-spellbook-backend/api.html) | Card combos, and a guess of a deck's bracket | Yes, if we credit them. About 80 requests a minute |
| Archidekt (https://archidekt.com/forum/thread/40353) | Decks made by players | Their team says reading is open and asks for a link back. No written guide, and they may close it if it gets too busy |
| EDHTop16 (https://edhtop16.com/about) | Top tournament Commander decks | Says it has a connection for other apps, terms not found |
| Moxfield | Decks made by players | Only with permission |
| EDHREC (https://edhrec.com/terms) | Which cards people play with a commander | Its terms forbid automatic requests. Link to it only, or ask |
| MTGGoldfish, TappedOut | Decks made by players | Could not read their rules, so not for now |

Tournament decks are much stronger than most home decks, so the app should show how strong an opponent is.

### Thoughtseize (https://github.com/resumex/thoughtseize)
A ready-made Claude setup that builds and improves Commander decks. Ideas only: on 1 January 2027 all files and all 12 saved changes were searched, and nothing gives permission to copy it.
- Improve a deck in a fixed order: cards that aren't allowed, missing roles, cards that don't fit the plan, lands, then stronger cards.
- Cards you own count as free in the budget.
- Say how many cards may be swapped at most.
- Note: it reads EDHREC automatically, which EDHREC's terms forbid. Ours should not copy that.

### magic_decks (https://github.com/anchapin/magic_decks)
One person's folders for building MTG Arena decks with Claude. Last changed August 2025. Ideas only: the README says "Personal use project" and that decks are provided "as-is for educational and competitive purposes". That does not clearly allow copying it into an app we share.
- Keep numbered versions of a deck, so you can go back and compare. This fits the test matches well.
- Copy a deck in the form MTG Arena accepts.

### Apps that already do a lot of this (wide search, 1 January 2027, read about only, none tried)
| App | What it already has | License |
|---|---|---|
| Bindarr (https://github.com/thenotoriousJeremy/bindarr, demo: https://bindarr.dev/demo/) | Docker, own logins, phone scanning, binders by page and pocket, boxes by row and divider, decks, trades, ManaBox and Moxfield files, Android app. Most used of these | MIT |
| Deck Lotus (https://github.com/madeofpendletonwool/deck-lotus), found later on 1 January | The closest to our plan. Docker, own logins, decks, collection, boxes and binders with pick and put-back lists, practice table, life counter, loans and trades, nine color themes, backups, an Android app that scans without pressing a button, a connection for Claude, and test matches between decks through phase. Made mostly by one person since October 2025 | MIT |
| ManaVault (https://github.com/cfbender/manavault), found later on 1 January | Same maker as The Gathering. Sorts cards into places by your own rules with a preview, scans in the browser without touching anything, pick lists, practice table, trades, color themes. One owner password, no separate logins seen | MPL-2.0 |
| PakTrak (https://github.com/Addison16/PakTrak) | Unraid guide, scans a binder page or a stack, binders and boxes, decks that show where each card is, friends, works offline, dark mode. Started September 2026 | AGPL-3.0 |
| OpenMTG (https://github.com/DredBaron/OpenMTG) | Docker, own logins, live Scryfall search, decks, trades, lent cards, locations | AGPL-3.0 |
| Scrybox (https://github.com/Brenttime/scrybox) | Magic-only version of Bindarr, syncs decks from Moxfield. Storage places were removed | MIT |
| MTG Library (https://github.com/daveSoupy/MTG-Card-Library) | Warns when two decks want the same card, and makes a pick list per box. One user, no login | MIT |
| SortR (https://github.com/OutMyFocus/SortR) | Sorting rules by price, color, type or deck, and "sort in passes": how to sort a big pile with few piles on the table. Also runs a 3D-printed sorting machine | MIT |

- Correction: Deck Lotus does have a connection for Claude and test matches between decks. ManaVault comes closest on sorting: you write rules, and it moves cards to the matching place after showing a preview. None of the descriptions mention working out the whole setup for you (how many boxes, what goes where, and what to do when one is full), or files for boxes that fit.
- Chosen: build on Deck Lotus (Gettic, 1 January). Our time then goes into storage planning, boxes, playing with friends, the webcam and the look.
- PakTrak and OpenMTG are AGPL, the same as ours, so their code may be used with credit.
- Ideas to borrow: pick list per box when building a deck, sorting a pile in passes, the same card wanted by two decks, working offline, undo a whole scan, lent cards.

### Skills and connections for Claude (wide search, 1 January 2027, not installed)
| Project | What it does | License |
|---|---|---|
| mtg-skills (https://github.com/dan-blanchard/mtg-skills) | Skills to build and tune decks, answer rules questions with the exact rule, and write a guide on how to play a deck. Active | 0BSD (free to use) |
| mtg-mcp (https://github.com/nathanmartins/mtg-mcp) | Gives Claude card data, rules, combos and deck checks. Also reads EDHREC and Moxfield, which have their own terms | MIT |
| mtg-brain (https://github.com/brunocmattos/mtg-brain) | Cards, rules and combos in one database, searchable by meaning, with a web app. In Portuguese | MIT |

Read any skill fully before installing it, as was done with mtg-master.

### Other useful pieces
- MtgCsvHelper (https://github.com/StepKie/MtgCsvHelper, Apache-2.0): converts card files between ManaBox, Moxfield, Archidekt, Deckbox, Dragon Shield and more. Its list of what gets lost between them is useful too.
- 3D boxes: adjustable designs on Printables (https://www.printables.com/model/204052-parametric-expandable-card-storage-system) and MakerWorld (https://makerworld.com/en/models/2369919-customizable-deck-box-scad). Their licenses could not be read, so check before using.
- Closed apps that remember where a card is: ManaArchive (https://www.manaarchive.com), Mythic Tools (https://mythic.tools), Spellstash (https://spellstash.com). Ideas only.

### Deep search, round two (1 January 2027, read about only, none tried)

**Test matches: others already do this with Forge**
| Project | What to learn from it | License |
|---|---|---|
| Magic Gauntlet, a write-up (https://hamy.xyz/blog/2026-12_mtg-commander-magic-gauntlet) | 20,000 four-player Forge games in about 41.5 hours, 8 at a time, about 30 seconds a game | Code not released |
| commander-builder (https://github.com/LlamaAdam/commander-builder) | Almost our idea: Claude suggests a swap, Forge tests it, only real improvements stay, and it remembers what worked | MIT |
| Commander Bench (https://github.com/Doomslair/commander-bench) | Shows which cards the computer really managed to use, and games can be repeated exactly | GPL-3.0 |
| MTG Commander Lab (https://github.com/ZopeDaPope/MTG-Commander-Test) | Uses your own cards, marks decks as built, shows the range around a win rate | MIT |
| Proliferate (https://github.com/ZBelohlavek/Proliferate) | You answer example situations, and the computer then plays your deck more like you | None found in the code, ideas only |

- Rough time at the write-up's speed: 200 games take about 25 minutes with 8 at a time. Their computer isn't described, so our server has to be measured.
- Fairer comparison with fewer games: same opponents, same seats and same starting shuffle for the old and the new version, every deck in every seat, and a short first round that drops clearly worse versions.
- Limits they all mention: the computer plays some cards badly, games can get stuck, and a win against the computer is not a win at a real table. commander-builder says about a quarter of its long-run games hit the turn limit. The report must say this, and must count unfinished games.
- A swapped card may never be drawn. The report should show how often it was drawn and played.

**Storage**
- No app was found that works out where new cards should go. They only remember what you tell them. This stays our own special part.
- New idea, "no sorting" mode: put new cards wherever there is room, and the app remembers the exact spot (box, section, position). Finding a card is easy, and nothing has to be sorted. The downside is that it only works with the app. From a card shop software blog (https://blog.cardcastle.co/if-amazon-ran-a-tcg-singles-business-part-2/).
- A divider about every 100 cards makes a card quick to find, and limits what has to be renumbered when one is taken out.
- Sorting by hand takes roughly 2 hours per 1,000 cards, says one player in an old forum thread.
- Dividers: the TCG Foundry tool (https://tools.tcgfoundry.com/divider) makes a print file from a ManaBox list. All rights reserved, so ideas only.
- Boxes: Filamora (https://designer.filamora.com/designer/card-drawer) starts with a small fit test before the big print. Worth copying as an idea. Its files may not be shared.
- j0nas/deck-box (https://github.com/j0nas/deck-box, MIT): adjustable deck box for about 200 sleeved cards. We may build on it.

**Card data**
- Scryfall has a free daily file that says what each card does, such as removal, ramp or card draw (https://scryfall.com/docs/api/tags). Useful for sorting by what a card does and for deck checks. Seen in search results, the page itself could not be opened.
- Cardmarket publishes a daily price file for Europe. More about it under "Last deep dive". For single cards, the Cardmarket price that comes with Scryfall's data is used first.
- Keyrune (https://github.com/andrewgioia/keyrune): set symbols as a font. The symbols belong to Wizards, so check before using.

**Building decks from your own cards**
- Commander Forge (https://github.com/Egecan33/mtg-commander-deck-builder, MIT): gives every card a score for your commander and explains it, and suggests one swap at a time.
- Myth Forge (https://github.com/onemorethan0/mythforgemtg, MIT): checks if the decks in your group are a good match for each other.
- DeckPuller (https://github.com/tahuffman1s/Deckpuller, MIT): tick off cards while you collect a deck from your boxes.
- Svey (https://github.com/Holytrashbag/svey, MIT): one phone keeps score for the whole table, and real games count in the deck's statistics. Real results next to the test matches would be a good check.

**Skills for Claude**
- Best fit: mtg-commander-deck-claude-skills (https://github.com/philiptyler/mtg-commander-deck-claude-skills, MIT). Review a deck, find the weakest cards, find combos, suggest upgrades and lands, and show what a swap changed. Small, uses only Scryfall and Commander Spellbook, and leaves EDHREC alone on purpose. All code was checked for risky commands and nothing worrying was found. Downloaded on 1 January with Gettic's yes, for planning and deck work on the PC. The scripts ran on a small sample deck. Not part of the app.
- For a nice and modern look: frontend-design (https://github.com/anthropics/skills/tree/main/skills/frontend-design, Apache-2.0), made by Anthropic. Only written guidance, no programs. Downloaded on 1 January with Gettic's yes. It calls near-black with one bright red accent a common standard look, so our black and red needs its own touch. A second opinion later could be oil-ui (https://github.com/oil-oil/oil-ui, MIT), which compares different looks side by side.
- In use for planning, as our own trimmed copy: four skills from mtg-skills (0BSD, added on 1 January with Gettic's yes). A rules lawyer that quotes the official rules, a strategy guide for playing a deck, a proxy printer for cards and tokens, and a deck wizard that lets two Claudes debate every swap. It can also play 1,000 solo practice games in under a second to check the lands and mana. EDHREC, Arena and the shopping parts are left out. It uses about 32 MB of downloads instead of 700.
- Not suitable: claude-skills by mattshoe (fetches new code every time it is used, and includes a part that turns off permission questions).
- In use for planning, as our own trimmed copy: claude-mtg-skills by guuse (MIT, Gettic's idea on 1 January to take out what we don't want). It finds cards, and builds, upgrades, rates and explains Commander decks.
  - Taken out: the part that reads the memory of MTG Arena (never downloaded), reading EDHREC and Moxfield automatically, and uploading decks to GitHub by itself.
  - Put in: a count of which cards popular public Archidekt decks with the same commander play. It reads one deck a second, keeps the answer for a week and lists the decks it used.
  - Weaker than the original: it looks at 12 to 25 decks, where EDHREC uses many more, so for rare commanders it is only a hint. No ready average deck, and no lists per theme or budget. A Moxfield deck has to be pasted.
  - Ideas for the app: build the best deck for the chosen bracket first and then make it cheaper with cards that do the same job (ours can use cards you own first), a strict score where a deck that only works gets 3 of 5 stars, which bracket a deck really is and what would move it, and a guide per deck.

### Third search (1 January 2027, read about only, none tried)

**Test matches, much faster**
- HexDek (https://github.com/hexdek-labs/HexDek, MIT): made for four-player Commander, with a computer player that looks at who is the biggest threat. Claims 500+ games per second and covers every printed card. It also grades decks and can load Moxfield decks.
- Its own list of known problems (https://github.com/hexdek-labs/HexDek/blob/main/docs/TODO.md, 23 December) is long: some cards work only once per game, some limits are ignored, and about 1 player in 6 throws away the whole starting hand. So its results can't be trusted alone yet.
- Idea: use two programs. HexDek plays thousands of quick games to find changes worth a look, and Forge or phase checks the best few more carefully. If they disagree, the report says so.
- SA-engine (see the list of rules programs) now says it covers 99.1% of Commander cards. Still no computer player.
- convoke-engine (https://github.com/poitch/convoke-engine, Apache-2.0): one week old, uses XMage's cards without Java. Keep an eye on it.

**Scanning**
- MTG Collection (https://github.com/Nathaniel-Roberts/mtg-collection, AGPL-3.0) already does what we suggested: recognize the picture first, then read the small print for the exact version, and ask when unsure. Says about half a second per scan on a normal processor. Its code fits our license. It also has a connection for Claude.

**Storage**
- Labels: mtg-labels (https://github.com/gofrolist/mtg-labels, MIT) makes sheets to print, also for dividers by color, card type, rarity or letter. Good base for our own labels.
- Each box and section gets a short code, such as D1-3, also as a code to scan. Scan the box with the phone and see what should be inside.
- SortR (https://github.com/OutMyFocus/SortR, MIT) is a 3D-printed machine that sorts about 300 cards an hour into five bins by your own rules. A dream project for much later, but our sorting rules could be made so they can drive such a machine.

**With friends**
- Stacks (https://github.com/shanedo2/stacks, no license found, ideas only): one shared view of everyone's cards, "ask a friend for this card", and printable pages for people who are new to Magic.
- mtg-rules-judge (https://github.com/simonboudreault/mtg-rules-judge, no license found): a Claude add-on that answers rules questions with the exact rule quoted. Not installed.

**Small things that were missing**
- A want list, with a message when a card drops below your price.
- Which tokens a deck needs, and if you own them.
- What the collection is worth over time, and a list with values to save for insurance.
- Use colors together with words or shapes, so colorblind friends can use it too.
- Texts kept apart from the code, so the app can get more languages later.

**Comparing the apps we could build on** (from their own descriptions)

| | Deck Lotus | ManaVault | Bindarr | PakTrak |
|---|---|---|---|---|
| Own logins for friends | yes | none seen | yes | friends, yes |
| Boxes and binders | yes, with pick and put-back lists | yes, sorts by your rules | yes, down to page, pocket and row | yes |
| Connection for Claude | yes | none seen | none seen | none seen |
| Test matches | yes, through phase | no | no | no |
| Themes | nine | a dozen | not checked | dark mode |
| License | MIT | MPL-2.0 | MIT | AGPL-3.0 |

- Deck Lotus fits best. What we would add: planning the whole storage, ManaVault's sorting by rules, Oracle's webcam recognition, The Gathering's table for friends, the box maker, and our own look.
- Deck Lotus and ManaVault both read data from EDHREC, whose terms forbid automatic requests. That part has to be switched off or taken out.

**License check of Deck Lotus** (1 January 2027; code read, not run; version 6611057)
- MIT license, in the `LICENSE` file and in `package.json`. We may use, change and share it, also inside our AGPL app. Condition: keep their copyright line and license text with it, and give credit.
- The building blocks of the server and website parts are all under licenses that fit (mostly MIT). The separate Android app was not checked fully. It uses Google's ML Kit, which is not open source, so we leave that app out. We planned a web app anyway.
- To take out or change:
  - its name and logo, so nobody thinks our app is theirs
  - the mana symbols: the font may be shared, but the symbols belong to Wizards, and we draw our own color marks
  - everything that reads EDHREC automatically
- Before building: try it in a test copy, since so far we only read about it. Decide then how we take over their later updates.

### Commander brackets (rules of 14 December 2026)
From [Wizards' announcement](https://magic.wizards.com/en/news/announcements/commander-brackets-beta-update-december-14-2026), read in full:

| Bracket | Name now | Game Changer cards | Two-card combos, several extra turns | Turns before someone loses |
|---|---|---|---|---|
| 1 | Exhibition | none | no | about 9 |
| 2 | Battlecruiser | none | no | about 8 |
| 3 | Clash | up to 3, no permanent fast mana | no | about 7 |
| 4 | High-Power | up to 6, at most 3 of them fast mana | yes | about 5 |
| 5 | Unlimited | no limit | yes | no limit |

- Destroying or locking everyone's lands is only for bracket 5.
- Ten cards joined the Game Changers list and four left it. Scryfall already has the new list, but doesn't say which cards are fast mana.
- Wizards looks again on 8 March, 21 June, 4 October and 13 December 2027.
- For the app: keep the rules in a small file with a date, so they can change without a new version of the app. Show "checked with the rules of 14 December 2026" with each result.
- Our deck skills had the old rules. They are updated.

### Last deep dive (1 January 2027, read about only, nothing tried)
**All of this is ideas. Gettic hasn't chosen any of it yet.** The programs and shops are in FINDS.md.

**The best ones**
- **"Is this card free, or is it in a deck?"** as a main feature: "Sol Ring: 6 owned, 4 in decks, 2 free in box C2".
- **Mark a deck as built, still an idea, or taken apart.** Only built decks use up cards. The first wish from a tester (1 January) asks for the same: while building, see how many of each card you own and how many your other active decks use. It is in 0.6.0, counted over all versions of a card.
- **Stand-in cards (proxies):** one real Sol Ring, stand-ins in the other decks, and the app knows where the real one is. Printing them is described under "Proxies". Wizards [shut down the card maker Card Conjurer](https://techraptor.net/tabletop/news/wizards-cds-card-conjurer-causing-closure) over logos, card text and art.
- **Cardmarket's daily price file,** for sealed products and sleeves, and maybe extra prices for single cards. **Decided (Gettic, 1 January): we use it.** Cardmarket's own page says [the file may be used in other apps](https://insight.cardmarket.com/en/Articles/scryfall-x-cardmarket). One unclear line: their [general terms](https://help.cardmarket.com/en/general-terms-and-conditions) ask for a written agreement to show prices on other sites, in the part about their API.

**What players ask for**

| What they want | Where | For our app |
|---|---|---|
| See which deck each copy is in, and which are free | [Moxfield, 644 votes, in progress](https://moxfield.nolt.io/776) | See above |
| Mark a deck as really built | [Moxfield, 35 votes](https://moxfield.nolt.io/1111), [Archidekt](https://archidekt.com/forum/thread/5220688/1) | Built, idea, taken apart |
| Lock cards so they are never suggested | [Moxfield](https://moxfield.nolt.io/1027) | "Don't touch" on a card, binder or deck |
| Sort by how many decks use a card, and real boxes with names | [Archidekt](https://archidekt.com/forum/thread/19791) | A binder for much-used cards that fills itself |
| Original or stand-in | [Deck Lotus 34](https://github.com/madeofpendletonwool/deck-lotus/issues/34) | See above |
| Cardmarket prices in euros | [OpenMTG 18](https://github.com/DredBaron/OpenMTG/issues/18) | Already in the plan |
| Only cards you have more than one of | [Bindarr 164](https://github.com/thenotoriousJeremy/bindarr/issues/164) | A "spares" view for trading |
| Keep empty spaces in a binder | [Bindarr 74](https://github.com/thenotoriousJeremy/bindarr/issues/74) | For collecting a full set |
| Sign in with an account from your own server | [Bindarr 43](https://github.com/thenotoriousJeremy/bindarr/issues/43) | An option for people with their own copy |

**Collection and storage**
- Box check-up: scan one box now and then, and see what is missing or in the wrong place.
- A token card with two sides counts as one card, and is found by either side.
- Put a ready-made deck back to how it was bought, with a list of what to swap.
- If a new deck needs a card from another deck: move it, use a stand-in, or buy one.
- Tap a sticker (NFC) on a deck box with the phone to open that deck. A printed code does the same.
- Scanning: a card has to leave the picture before it can count again, with a clear sound and a running total.

**Buying**
- A list of missing cards for a Cardmarket Wants list. The text format still has to be tested.
- "Bought, on its way", so nothing is bought twice. When it arrives, one tap adds it and says where it goes.
- Leave out cards that are free, and cards marked "never buy".

**Decks and playing**
- "Which decks can I nearly build?": ready-made and friends' decks, sorted by how few cards are missing.
- One buying list across all decks: which card helps the most decks for the budget.
- When a set comes out, show only the cards that fit your decks. [24 Commander decks are planned for 2027](https://draftsim.com/mtg-2027-commander-precons/).
- A message when the banned list or the brackets change, with the decks it touches.
- Planechase and other extra ways to play on the shared screen.

**Running it**
- Updates that undo themselves: make a backup, update, and go back if something breaks.
- Follow the [rules of Unraid's app store](https://ca.unraid.net/submit/help) from the start.
- Give Claude a small number of tools, because every tool takes up some of its reading space.

**Not checked:** Cardmarket's price file was not opened. Reddit, YouTube and Discord gave almost nothing. Some project pages were not read, which FINDS.md says per project.

### Scanning with the camera (looked up 1 January 2027, from project descriptions, nothing tried)
Two ways to recognise a card:
- **By its picture:** works without readable text. Reprints with the same art can look the same.
- **By the small print at the bottom** (set code and card number): gives the exact version on newer cards. Older cards often lack it.

Suggestion: use both. When the app isn't sure, it shows the possible versions to tap and never guesses silently.
The camera can't tell foil from normal (CollectorVision's fork says so too), so foil is a button.

| Project | What it shows | License |
|---|---|---|
| CollectorVision (https://github.com/HanClinto/CollectorVision) | Recognises by picture, also in a phone browser, without uploading the photo. Strongest candidate | AGPL: an app using it has to share its code under the same terms |
| mtg-scanner (https://github.com/peterdc201/mtg-scanner) | Recognises by picture with a webcam; adds sure matches by itself | GPL-3.0 |
| Oracle (https://github.com/cfbender/oracle) | The recognition behind The Gathering (click a card on the webcam table) and ManaVault (scanning single cards). Runs inside the browser and knows over 52,000 pictures. New sets come in with updates | MPL-2.0 |
| MTGCards (https://github.com/mrnickel/MTGCards) | Reads set code and card number in the phone browser | None found: ideas only, no code |

**With a webcam on the PC, no phone needed (Gettic, 1 January).** Everything happens in the browser on the PC, so no picture has to be sent away. Two different jobs:
1. *During a game:* the webcam hangs above the table. Click a card in anyone's picture and the app shows which card it is, with its text. Best match: Oracle with The Gathering. Their notes say about a tenth of a second per click on a desktop PC.
   - If the player's deck is in the app, it looks in that deck first, which makes mistakes less likely.
   - Clicking comes first. Following every card by itself, all the time, is much harder: cards overlap, get tapped or are turned over. Keep it as a later idea.
2. *Adding cards to the collection:* hold or lay cards under the webcam one by one. A sure match is added by itself, and an unsure one shows versions to choose from. mtg-scanner works this way and can do a stack without the keyboard.
- Same limits as with a phone: reprints with the same picture need the small print or a choice by hand, and foil is a button. The small print may be too small for a webcam above a whole playmat, but during a game the card's name is enough.
- Needed: a 1080p webcam, straight above, light from the side.
- The phone stays possible for people without a webcam.
- Not tried yet. Test with real photos before choosing between Oracle and CollectorVision.

- A phone browser only gives camera access to a page with a secure (https) address, so the app needs one even at home.

### Card lookup
- Scryfall: free, has pictures, prices and every version, and ManaBox accepts its card IDs. Suggested as the main source.
- MTGJSON (https://mtgjson.com): free card data as files. Possible backup if Scryfall is down.
- Scryfall's rules, read 1 January (https://scryfall.com/docs/api and https://scryfall.com/docs/api/rate-limits):
  - Keep our own copy of the card data: they offer a daily file (about 54 MB packed) and want apps to use it for fast name lookups. Prices change once a day, so one download a day is enough. Typing a name then searches our copy, which is also quicker.
  - Keep downloaded card pictures too, instead of fetching them each time.
  - Live questions: at most 2 per second for searches and 10 per second for most others. Slow down when Scryfall says so, or the app can be blocked.
  - The app must say its own name in every request.
  - Card data must stay free to see, and the app must add something of its own, not just pass their data on.
  - Card pictures: never cover or cut off the artist name or copyright, stretch, recolor or stamp them. So themes color the app, never the cards.

### How far ManaBox and Moxfield can be integrated (checked 1 January 2027)
| | ManaBox | Moxfield |
|---|---|---|
| Good at | Scanning cards with the phone | Building and sharing decks |
| Cards into our app | CSV file of everything, or of one binder | CSV file |
| Decks into our app | Text list | Text list. Loading from a deck link may be possible, see below |
| From our app back | It imports CSV files, and decks as text or from a Moxfield link | It imports CSV files and deck lists |
| Automatic link | None found. Its cloud sync is paid and only between its own devices | No official one. Others report that the terms forbid automatic access without Moxfield's permission |

- So the safe way is files and pasted lists, made as quick as possible.
- We can ask Moxfield for permission to read decks from a link. Its terms still have to be read directly; I only have this second-hand.
- Sources: https://manabox.app/guides/collection/import-export/ , https://manabox.app/guides/decks/import-export/ , https://manabox.app/guides/sync/cloud-sync/ , https://github.com/jirissman/sld-vault/issues/18 , https://github.com/Cockatrice/Cockatrice/issues/4068

**Ready-made Commander decks (precons): no scanning needed.** Checked on 1 January: MTGJSON's free list (https://mtgjson.com/api/v5/DeckList.json) has 206 Commander decks from the shops, from 2011 to now. In the one opened as a sample, all 100 cards were there, with the exact version and foil or not.
- Pick a deck by name and all its cards are added at once, with the deck box as their place. Many decks can be ticked in one go, to add them together.
- Changed some cards? Tick what came out and add what went in. The cards that came out get a place among the loose cards.
- Special editions of the same deck are listed separately, so the app shows both and asks which one it is.
- Not sure a deck is still complete? Lay it out and scan it, and the app shows what is missing or extra.
- So start with the decks, then scan only the loose cards, pile by pile. Cards from ready-made decks are never mixed into the sorting, unless a deck is taken apart.
- Many deck boxes need a place too: each gets a label and a spot on a shelf, so the app can say where a deck is.
- The app knows common deck boxes, so you pick yours from a list and it knows the size and what fits. First one: the clear Boulder 100+ from Ultimate Guard, a common one for Commander decks. Shops list it as about 98 x 75 x 75 mm outside, for 100 double-sleeved cards (https://starcitygames.com/ultimate-guard-boulder-deck-case-100-clear-sup-ugd-dbx-boulder100clear/). There is also a thinner 80+. Shops disagree about the depth, so measure a real one before making anything that has to fit around it.
- **Decks still in their packaging** (Gettic, 1 January): a deck can be marked as in its packaging, sealed or opened. Add it by name without opening it. It gets its own shelf spot, because the packaging is bigger than a deck box. Its cards count as owned, but the app doesn't suggest taking cards out of a sealed deck unless you allow it. Moving the deck to a deck box later is one tap.
- **Sealed boxes with several decks inside** (Gettic, 1 January): one box counts as one thing with one place, and the app knows what is in it. MTGJSON has such boxes too: for Star Trek it lists the normal set of 4 decks and the Collector's Edition set of 4, each with the decks inside. When you open the box, one tap turns it into separate decks, each still in its own packaging. Until then no deck inside asks for sleeves or a deck box.
- Sealed things get their own value, because a closed box can be worth more or less than its cards. MTGJSON has product numbers for shops, but a free price source for sealed boxes still has to be found.
- The same could work for booster boxes and bundles, but their exact cards are unknown until opened.
- Idea for the box maker: a 3D-printed rack or shelf tray that holds a row of these deck boxes, with a label for each deck.

**Jumpstart packs** (Gettic, 1 January: in the app from the start, next to Commander)
In Jumpstart each player shuffles two themed packs of about 20 cards together and plays with that.
- A pack stays together as one thing, with its theme and its own place. Its cards are not mixed into the sorting.
- Add a pack by picking its theme, without scanning. MTGJSON's list has 570 Jumpstart packs, from 2020 to 2026. Many themes have several versions with a few different cards, so the app shows what differs and asks which one it is. A sample pack from 2022 listed 19 cards, so check these lists before trusting them.
- Start a game: everyone picks two packs, or the app draws them at random. Nobody gets a pack that is already in use.
- After the game: a list per pack, so the cards can be split up again. That is the annoying part of Jumpstart.
- Keep scores per theme and per pair of themes.
- **Collect a whole set** (Gettic, 1 January): a checklist per Jumpstart set with every theme and version, what you have and what is missing. All lists of the first set (2020) were loaded from MTGJSON and counted: 46 themes and 121 versions, each with exactly 20 cards. 20 themes have 4 versions, 15 have 2 and 11 have 1. That matches the 121 lists Wizards wrote about.
- Which version is this? Two versions of a theme in that set differ by only 1 to 6 different cards. So scan the pack, or answer which of a few cards is in it, and the app knows.
- Missing a version? Show which cards to swap in from the loose cards, or to buy, to build it from one you have twice.
- **One pack per small box:** Dragon Shield's Cube Shell is a known storage place, for 20 single-sleeved or 15 double-sleeved cards (https://www.gamenerdz.com/dragon-shield-cube-shell-blood-red), so a double-sleeved pack does not fit. Label with theme and version. Spare Cube Shells are counted with the supplies. Its outside size was not found.
- Repack check: scan the 20 cards before the box closes, and the app says if something is missing or belongs in another pack.
- Storage: small dividers or boxes for 20 cards, with the theme on the label. Something for the box maker.
- Make your own themed packs from loose cards.
- Two packs make a normal 40-card deck, so Forge or phase may be able to play them against each other. Not checked.

**Supplies: sleeves, deck boxes and more** (Gettic, 1 January)
- Keep count of spare deck boxes, and of sleeves by brand, color, size and kind (inner or outer). Later also binders, binder pages, dividers and filament for the 3D printer.
- Count sleeves in packs or loose. The pack size is filled in per product, because packs differ.
- Each deck remembers its sleeves and its deck box. Setting up a deck takes them off the count, and taking it apart puts them back if you say they are still good.
- "What if I buy 5 more Commander decks?": that needs 500 sleeves of one kind, or 500 inner and 500 outer with double sleeves, and 5 deck boxes. The app compares that with what is there and says what to buy.
- It looks at colors per deck: 60 black and 40 red sleeves are not enough for one deck in one color. It also keeps a few extra for sleeves that tear.
- Set a lowest amount, and get a warning before something runs out. Everything short goes on one shopping list.
- Decks still in their packaging need nothing until they are opened.
- Everyone has their own supplies.

**Idea for starting over, in small piles:**
1. Scan a pile with the camera in our app.
2. The app says where each card goes: after every card, or as one sorted list for the whole pile (both offered, the list as start setting).
3. Take the next pile.

Scanning in ManaBox and sending the file stays as a second way.

Because every card gets its place from day one, nothing has to be sorted twice.

### Choosing where the collection lives
- Each person picks their main list: **our app** (suggested start setting), **ManaBox**, **Moxfield**, and later others such as Archidekt, Deckbox or Dragon Shield.
- **Our app is the main list:** everything is always up to date here. It can make a file for the other apps at any time.
- **Another app is the main list:** load its newest file. Our app shows what is new and what is gone, and keeps each card's place. Changes made here come out as a file to load over there.
- The limit: we found no official automatic link for ManaBox or Moxfield, so those need a file now and then.
- Boxes, binder pages and deck boxes are always kept in our app, whatever the main list is.
- A "match the columns" step could read a card file from an app we don't know yet.
- Exact file formats of the other apps still have to be checked with real examples.

## Sharing it
### Friends on Gettic's server
- Everyone has their own login, cards, decks and boxes. Nobody sees or changes another person's collection unless it is shared.
- Gettic is the admin and invites people. No open sign-up.
- Friends are not on the home network, so the app needs a safe way in from outside: a secure (https) address. The phone camera needs that too.
  - Option 1, Tailscale: a private network. Nothing is open to the internet, but every friend has to install an app and join.
  - Option 2, a reverse proxy: a normal web address that friends just open. Easier for them, but the login page is on the internet, so logins and updates have to be strong.
  - Chosen for friends: a normal web address (Gettic, 1 January). So the app needs strong logins: a limit on wrong passwords, a second login step such as a code from the phone, and quick security updates.
  - The app should work with both, so people who run their own copy can choose.
- Backups matter more, since it holds other people's collections:
  - An automatic backup every day, keeping several older ones, in a folder the owner picks. Best on another disk or machine.
  - An extra backup before every update of the app.
  - Putting a backup back is tested too, not only making one.
  - **A copy outside the house (Gettic, 1 January), in 0.3.0:** everything in Deckbeard is also saved somewhere else, such as Google Drive, so the collection is safe if the server breaks. Other places to choose from too, since not everyone uses Google. Locked with a password before it leaves the server, because it can hold friends' collections. The app warns if the last copy is too old. "Done" means: put the copy back on a new, empty server, and everything is there.
    - **Google Drive and MEGA first (Gettic, 1 January)**, and the others are added later, one at a time.
    - **As many places as possible (Gettic, 1 January), so people have choices.** rclone (https://rclone.org, MIT, version 1.76.1 from December 2026) already connects to over 100 storage places, so we use that instead of building each one ourselves. It can also lock the files with a password (its "crypt" part).
    - Easy buttons with step-by-step help for the common ones: Google Drive, OneDrive, Dropbox, iCloud Drive, Proton Drive, MEGA, pCloud, Box, Jottacloud, Koofr, Nextcloud, Backblaze B2, Amazon S3, Cloudflare R2, Hetzner Storage Box, and your own second server or NAS (SFTP, SMB or WebDAV). Everything else rclone knows sits under "More places".
    - More than one place at the same time, for people who want to be extra safe.
    - Not tried yet. The hard part is signing in from a server without a screen. For Google Drive, see "Sign in with Google" further down: nobody should have to make their own key. An easy button only comes in when we have really put a copy back from that place.
    - MEGA: rclone's own notes say MEGA can block an account for a while after many sign-ins in a row, so the app should stay signed in and not try again and again. Check that it works with two-step login.
  - Each person can download their own collection as a file at any time.
- Ideas: see what a friend owns (only if they allow it), lend cards, trade lists.

### Others running their own copy
- GitHub holds the code, a guide, the license and a list of changes for each version.
- It also holds the ready-made Docker image, so an Unraid user can install and update it from the Unraid page.
- Clear setup guide: install on Unraid, let friends in safely, make and restore a backup, and update. Written for people who have never done it. The part about a web address uses Nginx Proxy Manager (https://nginxproxymanager.com) as the example: it is free, has a simple screen and can get the https certificate by itself. Live play and live updates need its "Websockets Support" switch on. The guide also covers a domain at Cloudflare. Its proxy setting hides the home internet address from visitors.
- Automatic tests on GitHub for every change, so an update can't quietly break someone's collection. Most important: adding cards, sorting, loading and saving files, logins, and backups.
- No personal data, passwords or card lists ever go on GitHub.
- The license is AGPL version 3 (Gettic, 1 January). Others may use, change and even sell the app, but must share the source code of their version under the same license, also when people only use it as a website.
- Code we borrow must fit with that. Fits: MIT, 0BSD, Apache-2.0, GPL-3.0 and AGPL-3.0, with credit and the original license text kept. Does not fit: no license, "personal use only" or non-commercial. GPL-2.0, such as Cockatrice, has to be checked first.
- The GitHub is public from the start, with `ROADMAP.md` for friends to read and an idea form for their input (Gettic, 1 January). The roadmap is updated with every change to this plan.
- Wizards' Fan Content Policy (https://company.wizards.com/en/legal/fancontentpolicy, read 1 January): the app must be free and carry their "unofficial" note, and may not use their logos, trademarks or mana symbols. So we draw our own color marks.
- The policy doesn't say if "MTG" in an app name is allowed. Decide on the name before the first version comes out.

## Order: small versions (Gettic, 1 January)
**Version numbers (Gettic, 1 January):** the roadmap leads up to 1.0.0. 0.0.1 is the two empty shells, each step after that is 0.1.0, 0.2.0 and so on. After 0.9.0 comes 0.10.0, as far as needed, and 1.0.0 comes only when everything planned is in. Small fixes change the last number, such as 0.1.1. Each version is small enough to be tried properly by Gettic and the testers, and says what they can test. **The standard is high for every version (Gettic, 2 January), because others will install it:** no page goes online that we know is weaker than the rest.

**As many ideas as possible before 1.0.0 (Gettic, 1 January):** all ideas for later were gone through, and only those that have to wait for something stayed, each with its reason. What the order depends on:
- Simple logins are in 0.1.0, so testers can join. Sharing comes in the friends version. Before anyone is let in from outside, the way in must be encrypted, and there must be a limit on wrong passwords.
- **Webcam scanning is 0.2.0, right after the first cards (Gettic, 1 January: "one of the first things we get").** The PC webcam first. The phone camera comes along if that stays small, otherwise right after. Because many cards come in early, a simple daily backup on the server is already in 0.1.0, and the copies outside the house are 0.3.0.
  - Before building it: compare Oracle and CollectorVision with real photos (see "Recognizing cards" in FINDS.md).
  - **The camera and plain http:** a browser only gives the camera to a page with https, or a page on the same PC. Someone who opens `http://192.168.1.10:21993` gets no camera. Three ways out: a web address with https (Nginx Proxy Manager), Tailscale with its https switched on, or the PC program.
  - The PC program is the easy way, but only if it brings the scanning page itself and just sends the result to the server. If it only shows the server's http page, it gets no camera either. To be tried out first.
  - Without https, the page explains this in plain words and shows the ways out, instead of a camera button that does nothing.
- Labels and box check-ups need the scanning. Scanning a whole deck needs the decks.
- From the start, because it is hard to add afterwards: never only a color to tell something, and texts kept apart from the code, so more languages are possible.
- The server can't put its own container back to an older version by itself on Unraid. So: a backup before every update, and a clear way back.
- Playing against Claude comes last, because it needs both the test matches and the table.
- Shops for the US, prices for sealed boxes and sleeves, and laser-cut box files: check the terms and licenses in FINDS.md first.

The [roadmap](ROADMAP.md) is sorted into versions, starting with 0.0.1. Which feature goes in which version is a suggestion from Claude, and can change.

**Version 0.0.1 is two empty shells** (Gettic, 1 January: "just so we have it and we can start adding stuff from the start"). It is done when:
- the Unraid version starts as a Docker container and shows a small website, and can be updated from Unraid. This part comes first
- the installer for the PC program can be downloaded from that website, with the warning text. The installer is packed inside the container, so it always fits the server's version. It is on our GitHub page too, where the self-update gets new versions
- the PC program opens a black window that says more is coming
- the PC program can update itself, proved with a real update from one release to the next
- both are built on GitHub, and the automatic tests pass

The PC program doesn't have to talk to the server yet.

**A safe way in from outside (Gettic, 1 January), in 0.0.3:** a VPN as a choice in the Unraid setup, so nobody has to open a port. Unraid's own **Use Tailscale** switch works with our container from 0.0.3. It needs two things that must stay: the container starts as root (the app itself must not run as root), and the start command has no spaces or quotes inside a part. `unraid/test.sh` checks this on GitHub with Unraid's own code and a small test network. WireGuard in Unraid is the second choice. The guide is the wiki page "Open it from outside".

- **Before cards go in (0.1.0): a login, and an encrypted way in.** Without them, anyone who reaches the page could see or change the collection.
- Tailscale keeps its key in `/config/.tailscale_state`. Leave that folder out of every backup and every copy outside the house.
- Not tested: a real Tailscale account, a phone, Tailscale's https ("Serve"), and WireGuard.
- The container has the nano text editor (Gettic's wish), for changing files in the terminal.

**Unraid's Apps tab (Gettic, 1 January: wait until 0.1.0):** the files are ready (`ca_profile.xml` and `unraid/deckbeard.xml`). When 0.1.0 can show cards: update the text about Deckbeard, tell Gettic it's time, and Gettic sends it in at https://ca.unraid.net/submit/new. It needs two-step login on GitHub, and the name can't change afterwards.

**Your own place for the collection (Gettic, 1 January):** the Unraid version has two folders from the first version. `/data` holds the cards, decks and everything people add, and can be put on any drive. `/config` holds Deckbeard's own settings and stays in appdata. In 0.0.1 both are empty.
- For 0.1.0: nothing people add may ever be saved outside `/data`, except in backups, and a test checks that. The app needs permission to write in both folders on Unraid (user 99, group 100). If the folder is missing or can't be written to, the app says so clearly and doesn't quietly start with an empty collection, for example when a drive isn't ready.
- **For 0.1.0, how the PC program knows it's on the right server (Gettic, 1 January):**
  - The first time, the program asks for the server's address, such as `http://192.168.1.10:21993` or `https://cards.example.com`. It checks that a Deckbeard answers there, remembers it, and then you log in.
  - Every Deckbeard server gets its own number the first time it starts, kept in `/data`. The program remembers that number, so it notices if the same address suddenly leads to another server.
  - It always shows which server it's on, and you can switch.
  - If the server can't be reached, or it's another one than before, the program says so clearly. It never shows an empty collection instead.
  - If the address is plain http and not on the home network, it warns before you log in.

**The look (Gettic, 1 January: "yes this is the one"):** nearly black with a warm red glow, light text, and one red line around the card you picked.
- At the left: the menu, **Add cards**, and a list to jump to a color (or to a set, a type and so on, whatever the cards are sorted by). The wizard with his ring of cards is at the bottom.
- In the middle: big card pictures with how many you have and what one costs, and the letters A to Z to jump to. It can also be a list.
- At the right: the card you picked, big, with its price, how many you have, and a link to Cardmarket.
- The color behind that big card is a choice for each person (Gettic's wish). Dark grey is the standard.
- "Lies in" and "Used in" next to the big card come with Storage and Decks, not before.
- No real card pictures in this project on GitHub, also not in the guide.
- Themes stay possible: all colors have a name in one place. All looks are in `server/site/style.css`, and what the pages do is in `server/site/app.js`.
- Text stands out clearly from its background, buttons are big enough for a thumb, everything works with only the keyboard, and color is never the only sign of something.

**The look (Gettic, 1 January: "10 is still the best by far"), in 0.1.0:** near-black with bone white and ember red, the wizard in a dark library, and the picked card big on the right. Drawn with Fable, built by hand.
- Everyone chooses for themselves: the color behind the big card (six, dark grey is standard), the big card on the right or in a wide strip under its row, and sets as a short code or a full name.
- Set symbols stand right next to the code, in the color of the rarity. They and the mana symbols come from Scryfall through the server, and never go in this code.
- Add cards shows every version with its picture, newest first.

**Settings in groups (Gettic, 2 January):** a click on Settings opens General, with the most important choices, and the other groups fan out under it in the menu: Theme, My account, People, Server and About. People and Server are only for the owner. On a phone the groups are a row to swipe. Each has its own address, and a new group is one line in `server/site/app.js`.

**One menu for the whole roadmap.** Things only show up once they work, so there are no dead buttons. In 0.1.0 it's only Cards, Add cards and Settings.

| In the menu | What goes there over time |
| --- | --- |
| Cards | My cards, cards lent out |
| Decks | My decks (with how many you own, use and have free), Jumpstart, proxies |
| Storage | Boxes, binders, deck boxes and shelves, and where each card goes. Also spare sleeves, empty deck boxes and sealed products |
| Play | Practice, test matches, playing with friends |
| Shop | Cards I want, prices, Cardmarket |
| Add cards (always there) | By name, by webcam, by phone, from a file |
| Your name | Your password, colors, friends, backups, AI helpers, space used |

On a phone, Cards, Decks, Add, Storage and More are at the bottom, where a thumb reaches. Play, Shop and the rest are under More.

**The order of your cards (Gettic, 1 January: "as many options as we can have"), in 0.1.0:** six ready-made ones, and "Make your own" with up to three steps, each one up or down: color, name, set, card number, card type, rarity, mana cost, price, date added, copies, condition, foil and language. The first step makes the headings and what you can jump to. It's saved per person as a short rule, such as `set,color,name`. The storage version uses the same rules (`server/app/order.js`) for what goes where in a box.

**Logins in 0.1.0, made so a stranger can't take over:**
- The server may already be open to the internet when it updates, so "the first one to open the page is the owner" isn't safe. The first time, Deckbeard writes a short code in its log on Unraid, and the page asks for it. Only someone who can open your Unraid can read it. The page and the wiki explain where to find it.
- The code is random, works once, and a new one is made at every start until there is an owner. Wrong codes are slowed down just like wrong passwords.
- We don't trust "this looks like a home address", because a proxy can make everyone look local.
- Wrong passwords: after a few, you have to wait, longer each time. Counted per login name, and never a lock that lasts, or a stranger could keep you out. A device you logged in with before has its own count. Not counted per address, because behind a proxy everyone seems to have the same one. Made-up names are counted apart, so a flood of them can't reset the count of a real one.
- **Forgot the password?** The owner clicks Reset password next to a friend (Gettic, 2 January) and passes on a code that works once, for 24 hours. The friend chooses the new password, so the owner never knows it, and 2FA stays on. An owner who forgot their own gets back in from the server itself: one command in the container's console on Unraid, which gives a new code for the login page. Nothing else changes, and everyone logged in as that person is logged out.
- Passwords are saved only as a scrambled version (a slow hash) that can't be turned back.
- **Two boxes at the login (Gettic, 2 January):** "Remember my username" (only the name, in that browser) and "Stay logged in". Without the second one the browser forgets the login when it closes, and the server ends it after a day without use. With it, it lasts until you log out, or until that device isn't used for 90 days.
- **Two-step login, 2FA (Gettic, 2 January):** each person chooses it. It works with any authenticator app. It only goes on after one right code, the QR code is made on the server, every code works once, and 10 backup codes are kept only as a hash. The secret itself has to stay readable for the server, so it's also in the backups. Wrong codes wait up to 15 minutes, because there are only a million of them. A device used before has its own count, so a stranger can't keep you out.
- **The owner can make everyone use it (Gettic, 2 January).** The server refuses everything else until it's set up, also for who was already logged in. The owner needs it on first. Lost your phone: a backup code, the owner for a friend, or `deckbeard 2fa-off` in the server's console for the owner.
- "My account" and "People" are one group, Accounts (Gettic, 2 January).
- My collection is sorted by color, then A to Z, because that is Gettic's own order. "Newest first" and others are a choice.

**From ManaBox (Gettic, 2 January: yes to these six):** scanning extras (0.2.0), changing many cards at once (0.4.0), search through all Magic cards with Scryfall's codes, deck folders and automatic basic lands (0.6.0), collector mode (0.7.0), and rulings and legal formats (0.8.0). Left out: news, a rule book and changing a card's mana value.

**What you paid, and if you've won or lost money (Gettic, 2 January, yes to a small 0.1.1).** Early, because what isn't saved when you add a card can't be filled in later.
- Now there is one line per version, foil, condition and language. Adding a second copy overwrites the date of the first, and no price is kept.
- **New:** a table `bought` under each line, with one row for every time you add cards: how many, the date, what you paid for each with its currency (may be empty, and 0 means a gift), and that day's Cardmarket price in euros. The numbers in `bought` always add up to the number on the line, and both are saved together or not at all.
- **Adding:** one extra field, "What you paid for each", in your own currency. You may skip it, so adding stays fast, also later with the webcam.
- **Win or loss:** today's price minus what you paid, on the card and for the whole collection, with today's exchange rate. Nothing typed? Then it counts from the Cardmarket price of the day you added the card. The card says which one it uses: "You paid" or "Price when you added it". The total shows the two apart, so it isn't mistaken for real money spent. Cards with neither, such as those added in 0.1.0, aren't counted, and it says how many.
- **Changing and removing:** when copies become foil or another condition, their rows move along with date and price. The minus button and Undo take the newest ones first. On the card you can see each purchase, fix it, or choose which one to remove.
- **Cards added in 0.1.0:** each line gets one row with the date it has now, and no paid price. That day's price isn't known, so it stays empty instead of a guess. You can fill in the paid price afterwards. Before the change, Deckbeard makes a backup.
- **ManaBox files (0.4.0):** the export has the purchase price and its currency, so those can come along. Its [guide](https://manabox.app/guides/collection/import-export/) calls the second one "Purchase currency", while someone who posted a real file has "Purchase price currency", so we accept both. Not tried with a file of our own.
- **Tests:** the numbers always add up, also after changing, undoing and stopping hard; the update from a 0.1.0 collection; a gift; another currency; a card without a price today.

**Where the cards are kept (Gettic asked, 1 January):** in SQLite, a database that is one file inside Deckbeard. No MySQL needed: nothing to install, no password, easy to back up, and plenty fast for a group of friends. Deck Lotus uses it too.
- **Which folder (Gettic, 1 January): the collection lives in `/data`,** the folder you chose. We had proposed `/config`, and Gettic said no, because then there is no reason to have a data folder.
- **Made as safe as possible there.** Unraid puts an extra layer between programs and its shares, and people have reported damaged databases there, mostly with older versions. We found no official word that it is safe or unsafe. So:
  - Only one program uses the file, and it keeps the file for itself the whole time. Then it doesn't depend on that layer to keep others out.
  - Not the faster "WAL" mode, because that needs shared memory that such a layer may not handle well. The older way (a rollback journal) with the strictest saving setting.
  - Check the file at every start. If it is damaged, say so clearly, change nothing, and offer the newest good backup.
  - A backup every day, made with SQLite's own way (`VACUUM INTO`), never by copying a file in use. It gets its final name only when it is complete and checked. One set in `/data`, and one in `/config`, which is normally on another drive.
  - Tests stop the container in the middle of saving, many times, also on a folder with such an extra layer. Nothing that was saved may be lost, and the file must be whole.
- **Fast anyway:** the list of all cards from Scryfall and the pictures are not the collection and can always be downloaded again, so they are in `/config`. Looking up a card doesn't wake a sleeping disk. The collection is small, so it is kept in memory after the first look. Only saving has to wait for the disk.
- **How we keep Deck Lotus as the base (small test done, 1 January):** it has cards and collection in one file. SQLite can open a second file next to the first and finds the tables in both, so most of its code stays as it is. To change: the links from people's cards to the card list (SQLite can't check links between files), the numbers of cards and printings (made from their fixed ID, so they stay the same when the card list is downloaded again), and its importer, backup and saving mode. A card that is gone from the list must still show in the collection, so name, set and number are saved with it.
- **Rule (Gettic, 1 January): Deckbeard uses at most 5 GB in `/config`,** the fast drive. Maybe more later. We choose what goes there, and the wiki explains it. The app keeps to it by itself, and a test checks it with a small limit.
  - Measured on 1 January 2027 with Scryfall's real files: 120,387 printings of 39,559 cards. Scryfall's file is 56 MB packed and 659 MB unpacked, but what we keep of it, with the search index, is about 130 MB. With every language: 552,458 printings, 219 MB packed, 3 GB unpacked, and about 330 MB for us. 15 card pictures were 110 KB on average.
  - The update reads the packed file while it downloads, so the unpacked list is never saved. It builds a new list next to the old one and switches when it is complete.

  | In `/config` | At most |
  |---|---|
  | Card list with search, old and new at the same time during an update | 1 GB |
  | Extra copies of the collection | 0.5 GB |
  | Logs | 50 MB |
  | Settings and small files | a few MB |
  | Pictures of cards you have looked at | 3 GB, about 27,000 pictures |
  | Kept free | about 0.4 GB |

  - Pictures give way first: when it gets full, the ones not looked at for the longest time go. Before an update, the app checks that there is room, both under the limit and on the drive itself. If there isn't, it keeps the old list and says so.
  - Settings show how much is used, and for what.
  - **Only the English card list for now (Gettic, 1 January):** nobody here uses other languages much. Scryfall's "default cards" file is that list, and it also has the few cards that were never printed in English, so nothing is missing. Other languages become an option in 0.12.0. Each card you own has a place for its language from 0.1.0, so nothing has to be rebuilt.
  - **Nothing of yours is only in `/config`.** Logins, people's settings and the collection are in `/data`, and so in the backups. In `/config` is also the secret that keeps people logged in. If the folder is deleted, everyone logs in again, and the card list and pictures are downloaded again. The extra copies of the collection there are gone too, but the real one is still in `/data`.
  - The program itself is in Unraid's Docker space, outside both folders: 32 MB to download and 72 MB on the server for 0.0.3.
- The guide says which kinds of folders are best: a fast drive if you have room, a normal Unraid share is fine, never a network folder from another machine.
- **Your own database (Gettic, 1 January), in 0.18.0:** MySQL, MariaDB or PostgreSQL as a choice. With a connection test, a move that counts everything before and after and keeps the old copy, and backups in our own format, so they can be put back in any of them.
  - From 0.1.0, all reading and writing goes through one part of the code, which is ready to wait for an answer from another machine, and our tests can run against every kind of database.
  - Deck Lotus talks to SQLite directly in roughly 50 files, and never waits, while MySQL and PostgreSQL always need that. Changing all of it at once would make 0.1.0 much bigger. So we take over its parts one version at a time, and change each part when we take it. For 0.1.0 that is only logins, cards and the collection. To be confirmed in the test copy.

**Sign in with Google (Gettic, 1 January: "ppl can login with google via the program"):** for the backups on Google Drive in 0.3.0, and for the Google Sheet in 0.4.0. The Sheet is only an extra copy that you can read. The built-in database stays the real one.
- Checked on Google's own pages on 1 January 2027, nothing tried:
  - We ask only for the permission `drive.file`: files that Deckbeard made itself. It can't see anything else in your Drive. Google calls it non-sensitive, so its big review isn't needed, and there is no limit of 100 users.
  - It also covers Sheets. We don't even need the Sheets part: a list sent to Drive can become a Google Sheet, and [the same Sheet can be replaced](https://developers.google.com/workspace/drive/api/guides/manage-uploads). A Sheet has room for 20 million cells, and 50,000 cards with 12 columns is 600,000.
- **How it works:** you press "Sign in with Google" in the PC program, your normal browser opens, and you say yes. The program hands the permission to your server, which keeps it locked. So the server updates the Sheet, also when the PC is off.
- **Only in the browser, without the PC program:** harder, because Google doesn't send people back to a home address. Google's "type this code on your phone" way would be easy, but it needs a secret from us, and Google says such a secret may never be in public code. Options: sign in once with the PC program, paste an address back by hand, or use your own Google key. Everyone can also download the list as a file, without Google.
- The Sheet is replaced every time, so changes you make in it are lost at the next update. Deckbeard says that at the top of the Sheet. Loading it back is a button, and shows first what will change.
- **What only Gettic can do, later:** register Deckbeard at Google, with a Google account. We found no price for it. Google shows a contact e-mail to everyone who signs in, so use a separate one. To show the name and the wizard there, Google wants a home page on a domain of our own, with a privacy page. Without that, it works but looks less nice. Google removes a registration that nobody used for six months.
- rclone's own shared Google key was announced to stop working during 2026, so we need our own anyway.

**One installer, nothing else (Gettic, 1 January):** people who use the PC program never have to install anything besides it. It needs Microsoft's WebView2, which is already in Windows 11 and most Windows 10 PCs. If it is missing, our installer gets it by itself.
- Decided 2 January 2027, but much later: let the program also work on its own, without a server, for people who don't have one. The collection would then be on that PC only.

**Version 0.1.0 is the first real one.** First try Deck Lotus in a separate test copy, to see if it is good enough to build on. Then it is done when:
- it opens in the browser on PC and phone, and in the PC program, in black and red
- you can type a name, pick the right version, set quantity, foil, condition and language, and see it in your collection
- each card shows its picture, its Cardmarket price in kroner with the euro price next to it, and a link to Cardmarket
- the collection is kept in its own folder, so an update never touches it

**How the self-update works:**
- The program looks for a new version on our GitHub page when it starts, every hour, and when you come back to it (from 0.0.4, after Gettic's test on 1 January), says what is new, and only updates after a click. It never installs anything in secret.
- Every update is signed with our own free key, and the program refuses anything else. [Tauri's updater](https://v2.tauri.app/plugin/updater/) always requires this. It is not the paid Windows signature, so the warning stays.
- The key is kept as a secret on GitHub, never in the code. If it is lost, people have to download the program again by hand, so it needs a safe backup.
- On Windows the program closes while it updates.
- Most changes arrive through the server, so the program itself rarely needs an update.
- **Risk:** antivirus programs can be extra careful with an unsigned program that updates itself. Test that away from Gettic's PC first.

## Still to decide
- Which Unraid server?
- Which boxes and binders do I have now?

## Ideas to spitball
- Scan mode on the phone: big text showing only where the next card goes.
- "This card fits in your Atraxa deck" when a new card comes in.
- Print labels and dividers that match the boxes.
- Lending list: who has which card.
- Shops and price sites for people in the US too (Gettic, 1 January: look into this later). Each person picks their own shop and currency. Scryfall's card data already has dollar prices. Candidates: TCGplayer, Mana Pool (see "Shops and buying" in FINDS.md).

## 0.1.1 and what comes after, 2 January 2027

0.1.1 is built and tested on the branch `paid` (commit 67b6092). Publishing needs Gettic's yes.

After 0.1.1 is out, in this order:

1. Give the work folder the new name (Gettic asked for it). Nothing may be running in it while that happens.
2. **0.1.2**, Gettic said yes to building it, publishing needs its own yes:
   - Deckbeard also answers https on port 21993, with its own certificate kept in `/config`. Plain http keeps working, also from WebUI. The reverse proxy only changes http to https. Opening it directly with https shows a warning in the browser, and the proxy doesn't check the certificate.
   - The set list shows up when it arrives, also if you were already typing.
   - On a phone, the empty answer to "Where is it from?" says "Don't know", like on a PC.
   - On a phone, Back also closes the row under the filter button.
3. **0.2.0**, scanning with the webcam first (Gettic's choice). All cards in their account are test cards, and it will be cleared after the testing.
4. Then the Android app. Google's developer check during 2027 has to be looked up again when we get there.

How windows on top of the page work: each one is a `layer()` in app.js, and everything that closes one goes through Back. A new window has to use it too.

**New ideas get a place on the roadmap (Gettic, 2 January 2027).** They don't all go in the next version. 0.1.4 only gets bugs now.

**Ideas from 2 January, and where they went:**
- **0.1.5, the fast drive, alone.** It moves everyone's collection, so nothing else may hide a fault in it. This is the first beta.
- **0.1.6, read your cards:**
  - The line between the cards and the big card can be dragged. You can see and grab it, with the right mouse pointer. There's a smallest and a largest size, a double click sets it back, it works with the keyboard, and each device remembers it. The same on My cards and Add cards, not on a phone. At the largest size Scryfall's bigger picture, so it's sharp.
  - "Oracle text" and "Rulings" are two lines in the panel that open and close when you click their name. Both can be open, each device remembers which, and Rulings says how many there are, or isn't there. Real text, to mark and copy, with the real mana symbols that copy as {T} and {R}. Both sides of a card. The buttons above never move away: long text scrolls inside the panel. Rulings come from Scryfall's daily file, with their date and source. Look up its size first, and keep it within the 5 GB.
  - Two small buttons at the side of the big card, halfway down, away from the palette: "Copy all text" (name, cost, type, text, power and toughness) and "Copy card text only" (what the card does, without its name). Two signs that are easy to tell apart. Also in the strip and on a phone.
- **0.1.5 also saves one price a day** for the versions people own (Gettic said yes to the start page that needs it). It's only a small number per card and day. Only the last 90 days can be downloaded again, so they go in the safe copy and the backups too. To not start empty, the server gets those 90 days once from MTGJSON (checked on 2 January: Cardmarket prices in euros for about 105,000 cards, MIT license, 154 MB plus 15 MB to match the cards; of 3,697 cards with a price in our test list it had 3,695). It reads the file piece by piece, in the background. Still to measure: how long that takes on a slow server, and the room it needs. Without MTGJSON it just starts from that day. Work out the size first, for 10,000 versions over five years.
- **0.1.7, a start page**, and decks on it in 0.6.0. Drawn, in the shared folder under start-page/. On the PC "Deck of the day" is on the left, under the ring, lined up. On the phone the short version.
  - Deck of the day: how many of its cards you own, and a button with the name of the website. Only with permission. Gettic wants decks that players made. Archidekt is the first one to ask. Until they answer, it's TopDeck.gg (Gettic, 2 January 2027).
  - TopDeck.gg: free with a visible credit and a link, and each owner of a server needs their own free key. The key goes under Settings, with a short guide for people who aren't technical. Without a key there's one of Wizards' own ready-made Commander decks (from MTGJSON, MIT), and the page is just as good.
  - Mixed, so it isn't the same few: never the same commander twice in a month. Each source is its own small file with one answer (name, commander, cards, maker, link), so it's easy to swap. Read TopDeck's terms once more before building. No account or key is made before that.
- **0.11.0, best pulls:** from cards marked as coming from a booster or a box, with a note and pictures of your own. Your friends' pulls come in 0.19.0. Pictures are personal: only the people you choose see them, the place where a photo was taken is taken out of the file, they're made smaller when you add them, and they live in /data and in the backups, never on the fast drive.
- **0.13.0, "Make this deck cheaper"** (Gettic chose it over a swap button on every card, and wants one Swap button, next to the big card). You say what you want to spend, and it plans swaps for the expensive cards you're missing, your own cards first. Plan, tests and drawings are in the shared folder under swaps/. Don't use the popularity number from EDHREC, we only link to them until they say yes. Check Scryfall's terms for the card tags first.
- **0.14.0, "Suggest me decks":** your collection next to many decks, those you own the most cards for first. Only with permission from the website. Claude's own version, to draw next to it: sort by what the missing cards cost, a choice to count only cards that aren't in another deck, and no basic lands in the count, so a deck doesn't look closer than it is.

**Two versions of every idea (Gettic, 2 January 2027).** For everything, also the PC program, the phone, the storage and the guide: what they asked for, and Claude's own best way next to it, so they can compare. And one question at a time.

**The wizard only gets the room that's left (Gettic, 2 January 2027).** On every page: first he gets smaller, then he goes away, before anything you use is cut off or gets a scroll bar.

**The program never opens another window (Gettic, 2 January 2027).** One window, and everything about it is under Settings. No bar or menu of Windows, no box of a browser.

**It has to feel finished.** What does something is a button, and what takes you somewhere is a link. What's wrong is told under the field, in our own words, and never in a box of the browser. Times look like on the person's own PC.

**Betas.** A beta has to pass every test, and makes a copy of the collection before it changes anything. On Unraid it's a second Deckbeard with the tag `beta`, its own port and its own folders. The PC program only gets them when someone says yes. `latest` is never a beta. A normal version always needs Gettic's own yes.

**Every version has its notes** in `server/app/news.json`, in plain words, before it's built. The window after an update, the guide and the release on GitHub all come from there. Without them, the build stops.

**How a version comes out, from 0.1.4:**
1. The number and the notes are ready, "What's coming" in the README names the next versions (the roadmap page on the wiki is made from ROADMAP.md by itself), and everything is green on the working branch.
2. That commit goes to the branch `final`. It's built from nothing, goes through every test, and the files are kept.
3. Gettic says yes. The same commit gets its tag, and exactly those tested files are published. Nothing is built again.
4. The commit goes to `main`, which also updates the guide. Right after it, ROADMAP.md: the version gets ✅, the next one 🔨, and the lines at the top change along.
5. The branch `check-published` downloads what people really get, and tests that too.

**The log of the server (Gettic asked, 2 January 2027).** 17 faults were tried on a copy of 0.1.3, see log-check/README.md in the shared folder. Its first part, the mistakes and small fixes, goes into 0.1.5. The switch for more in the log got Gettic's yes, and comes in 0.1.5 too, since it helps to find what's wrong with the new way of saving: under Settings, Server, off by itself after 24 hours, and `deckbeard more-log` in the console. Never names, addresses, card names or codes in the log. A button "Copy for a bug report" got Gettic's yes too, for 0.1.5: under Settings, Server, and `deckbeard report` in the console. It leaves out the code for the first login, and the form for problems on GitHub gets a box to paste it in. Keeping the last problems after an update still waits for an answer.

**While the server is being updated (Gettic, 2 January 2027, for 0.1.5).** Docker tells the server to stop before it ends it, and then waits about 10 seconds. In that time the server tells every open page, saves what's going on, and stops. The server doesn't know why it has to stop, so a page says "being updated" and switches to "Your Deckbeard isn't answering" after two minutes, or right away when there was no signal. What was being sent goes again with the same number, so it's never counted twice. A new page loads by itself, but never while someone is typing.

**When the server is gone for longer (Gettic, 2 January 2027, for 0.3.0).** Two versions to draw. Gettic's: a choice to save what you're doing on your own device. Ours: it saves by itself, and says "3 changes wait for the server", with a list where you can throw things out. Each change has its own number and goes in once, also after the browser or the PC was closed. If the same card was changed somewhere else, show both and let the person choose. It belongs to the person who is logged in on that device, and logging out asks before it throws anything away. Without the server you can change numbers, condition and notes, but not look up new cards. A browser only keeps things for a page on https or in the PC program, so the app itself opens without the server only there. It's the same base as "See your collection without internet" in 0.12.0.

**Links to Cardmarket (0.1.3).** Only `idProduct`, or `searchString` for a card without a number. Gettic was blocked with Scryfall's `referrer` and `utm` parts behind it, and not without them. **Still to look up:** if Scryfall's rules say anything about changing these links. Their site refused automatic reading on 2 January. Deckbeard keeps naming Scryfall as the source.

On the roadmap for later: a case with boxes in it, money from selling or trading a card, the best cards pulled, an overview of what pays off best, and the same numbers on each box and binder in 0.5.0.

**Ideas from other websites (Gettic said yes to all sixteen, 2 January 2027).** They're on the roadmap, with these rules:
- "Play this deck now" (0.6.0) needs Moxgate's rules read in a browser first, and one try with a full Commander deck of 100 cards. The deck list travels to their website, so the button says that.
- "What's normal?" (0.8.0) only uses numbers from a source that lets us, so not EDHREC. Our own sentences explain the magic words.
- Gettic's own additions: 1 to 5 stars for the fun of a game, a list under Settings of what you've hidden, a message on a friend's start page, a QR code to invite people, and a separate place for test decks with cards you don't own.
- To work out with Gettic before building: that message on the start page (0.19.0), the fair trade (0.20.0), and the place for test decks (0.15.0, next to the proxies they're printed as).
- To talk about for test decks, not decided: the stars and results from the test games, and one button that makes it a real deck with a shopping list.

**Ideas from other Magic skills (Gettic said yes, 2 January 2027).** Also on the roadmap. The deck check of 0.8.0 gets a fixed test with two commanders, backgrounds and cards with a land on the back, because those are easy to count wrong. "Improve a ready-made deck" never shows up by itself. Locked favorites count for every suggestion: cheaper swaps, what should come out, and bringing a deck down a bracket. 0.8.0, 0.13.0, 0.14.0 and 0.21.0 are big now, so each gets split in two or three when we get there.

**Swapping one card (Gettic chose B, 2 January 2027, for 0.13.0).** Only the card you clicked shows a swap, never every card in the list. Under the big card stands the best cheaper card, with "More ideas" for the rest, and "Put back" after a swap. The drawings are in swaps/pictures in the shared folder: 6 and 7 (B), 11 and 12 (put back).

**Standard and Pauper (Gettic, 2 January 2027, for 0.31.0).** After Commander and Jumpstart work well. Scryfall's data says for every card if it's allowed in Standard, Pauper and Pauper Commander. So the deck check of 0.8.0 reads its rules (size, copies, sideboard, one commander or none) from one table per format, and a new format is only a new line in it.

**Marks on the roadmap (Gettic, 2 January 2027).** Every line and every version in the list keeps its mark, so you see at once what's done, being built, planned or an idea. 🆕 shows what was added last: after adding ideas, run `node .github/roadmap.mjs new <last commit before them>`. Without a mark, the page isn't put on the wiki.
