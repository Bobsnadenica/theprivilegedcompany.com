# Moonhollow

An original English/Bulgarian social deduction game for 16 seats. The public [Wolvesville overview](https://www.wolvesville.com/en/) informed the genre research. Moonhollow has its own rules, illustrations, characters, interface and win conditions. All the art is built from SVG paths in `art.mjs`. The optional original score, Lantern Walk, and chimes are synthesized locally with Web Audio. Choose Music to start or mute it. It pauses in background tabs.

## Play

Serve the repository root over HTTP on localhost or HTTPS on a public host. Open `/dev/moonhollow/index.html`. The hub passes the selected language. Select the portrait to change the nickname, character, hair, skin tone, accessory or cloak. Only the avatar and language preferences persist in local storage.

- **Quick play** starts immediately with 15 local bots. Seats, roles and the 15 distinct bot personalities are shuffled independently. A bot’s habits and dialogue style stay with it for the match. No account or network service is involved after the static assets load.
- **Play with friends** lets a host invite guests with a seven-character code or link. After all friends have joined, the host starts the game. Vacant seats become bots. Guests can switch language independently.
- **Night** gives 40 seconds to use a power. The pack can confer in private. Follow the journal for team goals and private clues.
- **Discussion** lasts 60 seconds. Choose a seat and ask for a role or accuse someone. You can also type “Role #4?” or “Каква е ролята на #4?” or claim a role, including a false one. Bots use rule-based dialogue, their own clues, public claims, conflicting stories and previous votes. They do not understand arbitrary conversation.
- **Vote** lasts 25 seconds. Choose a seat to vote, tap again to abstain. Each sign shows the target seat. The leading player needs at least half the living player count, rounded down. Ties spare everyone. After an early finish the final signs stay up briefly before the result. Each phase can end early when every living human is ready. Spectators can advance a bot-only finish.
- **Victory** goes to the Lantern Thief upon six successful thefts or survival among the last two with no wolves. Otherwise the village wins when the pack and Lantern Thief are gone, and the pack wins at parity with all other living players. An unresolved tenth vote ends in a draw. The in-game book lists the 15 roles and their powers.

## Roles and evidence

A claim or report stays in the journal and cannot confer a badge. A role icon means that the observer has actual evidence. Examples include an ally, a private Seer result, the Wolf Seer’s pack check, a public reveal and an elimination. The Aura Seer sees alignment alone.

- The Wolf Seer checks instead of casting a night vote until they surrender their power, automatically when alone. The Alpha has two night votes and a pack-only message option during discussion. A Junior Werewolf can mark a separate player who falls with them.
- The Mayor gains a second vote after being revealed. The Doctor prevents attacks on someone else. The Bodyguard takes the hit and can survive one. A wounded Tough Guy recognizes the attacker and stays until the end of voting. A Sheriff watching a victim gets two suspects.
- The Medium has an anonymous night channel with eliminated players and can return a fallen villager once. The Loudmouth exposes a chosen player on elimination. Moonhollow keeps its linked Villagers and original six-lantern solo race.
- Bots weigh private checks, visible ballots and public statements. Their initiative, trust, willingness to follow a crowd, curiosity, bluffing and caution influence their decisions. They run locally without a hosted model.

Gameplay references include [a Wolf Seer match](https://www.youtube.com/watch?v=l0ZXKItiBYc&t=141s) and community guides to [investigation](https://wolvesville.fandom.com/wiki/Wolf_Seer), [protection](https://wolvesville.fandom.com/wiki/Bodyguard) and [voting](https://wolvesville.fandom.com/wiki/Voting). The game uses its own illustrations, music and rules.

Share [Moonhollow](https://www.theprivilegedcompany.com/share/moonhollow/) or [the Bulgarian version](https://www.theprivilegedcompany.com/share/moonhollow/?lang=bg). Both open the game directly. The public page and its 1200 × 630 cover live outside the general `/dev/` crawler restriction. When updating the HTML, run `cp dev/moonhollow/index.html share/moonhollow/index.html` from the repository root. Both pages load the same game files. **Copy link** shares the public game. **Copy invitation link** adds the private room code in the URL fragment. Version 3 uses a separate room namespace so clients with different rules cannot join the same game.

## Network and trust

The host runs the game and sends a separate view to each guest. This is for trusted friends. The host can inspect game memory, so rooms are unsuitable for ranked or prize play. Room codes are invitations, not passwords. Only share them privately. The invite puts the code in the URL fragment. Chat and match data are in memory. Guest connection loss hands the seat to a bot and rejoining is possible in the next lobby. Keep the host tab active. Closing or refreshing the host ends the room. Mobile browsers may suspend background tabs.

Friends mode lazy-loads the vendored MIT [PeerJS 1.5.5](https://www.npmjs.com/package/peerjs/v/1.5.5) browser bundle and uses its default public signaling and WebRTC connectivity services. Network addresses may be visible to peers. No microphone or camera is used. Service interruptions, firewalls or restrictive NAT may prevent a connection. Quick play remains independent. Hosting must allow JavaScript modules and the PeerJS signaling endpoint in the content security policy. No dedicated server, API key or paid AI service is required.

## Local verification

From the repository root run `node --test dev/moonhollow/*.test.mjs`, `node dev/scripts/test-hub.mjs` and `node dev/scripts/check-local-references.mjs`. Run `python3 -m http.server 5194 --bind 127.0.0.1` for local browser testing. To test real multiplayer, open separate browser contexts, join a room by code, verify different private roles, play through voting, and check guest replacement and host departure. A localhost invitation link only works on that computer.
