# Moonhollow

An original English/Bulgarian social deduction game for 16 seats. The public [Wolvesville overview](https://www.wolvesville.com/en/) informed the genre research. Moonhollow has its own rules, illustrations, characters, interface and win conditions. All the art is built from SVG paths in `art.mjs`. Its optional chimes are synthesized locally.

## Play

Serve the repository root over HTTP on localhost or HTTPS on a public host. Open `/dev/moonhollow/index.html`. The hub passes the selected language. Select the portrait to change the nickname, character, hair, skin tone, accessory or cloak. Only the avatar and language preferences persist in local storage.

- **Quick play** starts immediately with 15 local bots. No account or network service is involved after the static assets load.
- **Play with friends** lets a host invite guests with a seven-character code or link. After all friends have joined, the host starts the game. Vacant seats become bots. Guests can switch language independently.
- **Night** gives 40 seconds to use a power. The pack can confer in private. Follow the journal for team goals and private clues.
- **Discussion** lasts 60 seconds. Choose a seat and ask for a role or accuse someone. You can also type “Role #4?” or “Каква е ролята на #4?” or claim a role, including a false one. Bots use rule-based dialogue, their own clues, public claims, conflicting stories and previous votes. They do not understand arbitrary conversation.
- **Vote** lasts 25 seconds. Choose a seat to vote, tap again to abstain. A unique highest total eliminates a player. Ties spare everyone. Each phase can end early when every living human is ready. Spectators can advance a bot-only finish.
- **Victory** goes to the Illusionist upon six successful thefts or survival among the last two with no wolves. Otherwise the village wins when the pack and Illusionist are gone, and the pack wins at parity with all other living players. An unresolved tenth vote ends in a draw. The in-game book lists the nine roles and their powers.

## Roles and evidence

A claim or a report is unverified chat. It never writes to the deck or the role on a seat. A checked badge means the role is known to that observer through their own card, a known ally, a private Seer result, the Mayor’s explicit proof, an elimination, or the end of the game. The Mayor already has a double vote before revealing. Moonhollow uses familiar English and Bulgarian role names with its own powers and victory conditions.

The included 1200 × 630 share card uses the same SVG cast and landscape as the game. Both language links serve the metadata in static HTML. Room codes stay in the browser fragment. Version 2 uses a separate room namespace so clients with different rules cannot join the same game.

## Network and trust

The host runs the game and sends a separate view to each guest. This is for trusted friends. The host can inspect game memory, so rooms are unsuitable for ranked or prize play. Room codes are invitations, not passwords. Only share them privately. The invite puts the code in the URL fragment. Chat and match data are in memory. Guest connection loss hands the seat to a bot and rejoining is possible in the next lobby. Keep the host tab active. Closing or refreshing the host ends the room. Mobile browsers may suspend background tabs.

Friends mode lazy-loads the vendored MIT [PeerJS 1.5.5](https://www.npmjs.com/package/peerjs/v/1.5.5) browser bundle and uses its default public signaling and WebRTC connectivity services. Network addresses may be visible to peers. No microphone or camera is used. Service interruptions, firewalls or restrictive NAT may prevent a connection. Quick play remains independent. Hosting must allow JavaScript modules and the PeerJS signaling endpoint in the content security policy. No dedicated server, API key or paid AI service is required.

## Local verification

From the repository root run `node --test dev/moonhollow/game.test.mjs`, `node dev/scripts/test-hub.mjs` and `node dev/scripts/check-local-references.mjs`. Run `python3 -m http.server 5194 --bind 127.0.0.1` for local browser testing. To test real multiplayer, open separate browser contexts, join a room by code, verify different private roles, play through voting, and check guest replacement and host departure. A localhost invitation link only works on that computer.
