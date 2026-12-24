# The join page

`join/` is the page a student opens to answer what a board has open. It talks to the board through 21Cast, the
district's matching service. Nothing a student sends is stored on a server's disk, and 21Cast can't read an answer.

## For students

- Type the code on the board, or open the board's link or QR code.
- Tap an answer. A check mark shows once it's saved. Tap another to change it.
- If the link drops, the page comes back by itself.

## For IT

- **Where it lives.** The district's sign-in proxy serves `join/` at the join address, and passes the page's WebSocket,
  `/ws`, on to 21Cast. Every student is signed in with their school account before the page loads.
- **Its address.** `/join/` asks for the code. `/join/K7RA`, or `/join/?c=K7RA`, goes straight in. The proxy must answer
  any `/join/<code>` with `join/index.html`.
- **A link names the board.** A board's link ends in `#k=` and a fingerprint of the board's key. The page then refuses
  any other board. Browsers never send what follows `#` to a server.
- **Who the teacher sees.** A room shows the board students' names, or doesn't, from the moment it opens, and that
  never changes while it lasts. The page says so when names show. A teacher's Close Room ends it for everyone at once.
- **Languages.** English, Spanish, Russian, and Ukrainian, by the device's language. Every word is in `join/words.js`.
- **What it keeps.** The student's own answers for this room, in the tab's session storage, so a reload shows them.
  They go when the tab closes or the room ends.
- **Microphone.** Not used yet. Joining by sound comes later.

## For developers

`join/room.js` is the link to a room. `Room21.member()` joins by code, checks its link every 10 seconds, reconnects
after a drop, and sends again what the server doesn't hold. `Room21.seal()` and `Room21.open()` are the two ends of a
sealed answer. 21Cast's `ROOMS.md` is the protocol. This page adds what a board puts in its state, and what an answer
holds.

### The board's state

The board writes one JSON object. The server passes it to every student and never reads it.

```json
{
  "key": "<the board's public key, 87 characters>",
  "names": false,
  "acts": [
    { "id": "q7f3", "kind": "choice", "q": "Cats or dogs?",
      "options": [ { "t": "Cats", "e": "🐱" }, { "t": "Dogs", "e": "🐶" } ],
      "totals": [12, 9], "open": true }
  ]
}
```

- `key` is the key answers are sealed to. A state without one can show a question, but no answer is sent.
- `names: true` asks each student for a name before anything else.
- `acts` are the activities open now. The page shows each one it knows, and skips the rest.
- An activity's `id` is new each time it's asked, and never used twice in a room.
- `kind: "choice"` is a question with 2 to 12 options. `t` is an option's words, and `e` its emoji. `totals`, one
  number for each option, shows the count beside each. Leave it out to keep the count on the board. `open: false`
  hides the activity.

### A student's answer

Each answer is a slot, sealed to the board's key. Inside it:

| Activity | Holds | Example |
|---|---|---|
| A `choice` | `c`, the option's place, from 0 | `{"c":1}` |
| `me` | The name the student typed, at most 40 characters | `{"name":"Ada L."}` |

### Tests

`tests/suites/join.js` runs the page against a stand-in for 21Cast's rooms. It opens each sealed answer with a board's
key, written from the recipe and not from `room.js`. Add `?server=` and `?beat=` to the page's address to point it at
another server or speed up its checks. Both work only when the page is opened from this computer.
