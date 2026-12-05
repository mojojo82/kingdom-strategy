// Builds firestore.rules. The same game rules apply to live data (database root) and test data (envs/test/...),
// so the body is written once here and placed under both. Run: node tools/build-rules.js
"use strict";
const fs = require("fs"), path = require("path");
const admins = require("../functions/admins.json");
const adminList = "[" + admins.map((u) => "'" + u + "'").join(", ") + "]";
/* Admin powers need Google sign-in (that is where 2-step verification lives). Only the CI emulator run (CI_ADMIN_ANY_PROVIDER=1) relaxes this. */
const adminProv = process.env.CI_ADMIN_ANY_PROVIDER === "1" ? "" : " && request.auth.token.firebase.sign_in_provider == 'google.com'";

const BODY = `
      // ---- players: each player writes only their own data. Wallet (gems), ledger (item history) and meta (account dates)
      //      are written by the server only, and readable only by that player and admins. ----
      match /players/{pid}/{coll}/{docId} {
        allow read: if signedIn() && (!(coll in serverOnly()) || coll == 'pub' || isMe(pid) || isAdmin()); // v1842: pub (Overlord gear levels) is readable by everyone, written by the server only
        allow write: if !(coll in serverOnly()) && (isMe(pid) || (isAdmin() && pid.matches('bot_.*'))) && open();
      }
      // ---- purchases: written by the server only; a player can read their own, admins all ----
      match /purchases/{id} {
        allow read: if isAdmin() || (signedIn() && resource.data.uid == request.auth.uid);
        allow write: if false;
      }
      // ---- legacy single-owner paths from the claude.ai version: admin only ----
      match /save/{d} { allow read, write: if isAdmin(); }
      match /session/{d} { allow read, write: if isAdmin(); }
      match /assets/{d} { allow read, write: if isAdmin(); }
      match /assetitems/{d} { allow read: if signedIn(); allow write: if isAdmin(); }

      // ---- maintenance switch (v942): anyone may read it (shown before sign-in too), only the server writes it ----
      match /config/{d} { allow read: if true; allow write: if false; }
      match /packs/{d} { allow read: if signedIn(); allow write: if false; } // v943: shop packs / mail bundles - made in the admin panel (server writes)

      // ---- server bookkeeping ----
      match /adminlog/{d} { allow read: if isAdmin(); allow write: if false; }
      match /acplayers/{d} { allow read: if isAdmin(); allow write: if false; } // anti-cheat flags (v920): server writes, admins read
      // ---- v995 Security panel: bans (a player may read only their own, to show the notice), config, audit log, pre-flag snapshots ----
      match /bans/{d} { allow read: if isAdmin() || isMe(d); allow write: if false; }
      match /secconfig/{d} { allow read: if isAdmin(); allow write: if false; }
      match /secaudit/{d} { allow read: if isAdmin(); allow write: if false; }
      match /acsnap/{d} { allow read: if isAdmin(); allow write: if false; }

      // ---- kingdom registry + leases (global) ----
      match /servers/{d} { allow read, write: if signedIn(); }
      match /_leases/{d} { allow read, write: if signedIn(); }
`;
/* v1080: everything that belongs to ONE kingdom. Atlantis (server0) keeps it at the root; every other kingdom has the same rules under servers/<id>/
   (before v1080 nothing under servers/<id>/ was allowed at all, so a second kingdom could not work on the real server). */
/* v1967 (Dot's review: "the rules let signed-in players write alliance, membership and march records without checking that those records belong to them"):
   STRICT (the TEST game, which makes every membership change through the ally* server functions): alliance docs, members, requests and allyindex are written
   by the server (and admins, for bot alliances); a player may only update their OWN roster line (name / power / Town Hall), delete their own join request and
   post in their own alliance's chat. Marches: you create only your own records; someone else may only RESOLVE an unresolved record (the offline-owner
   resolution fields, signed with their id), and may delete it only a week after it came home. LOOSE = the old rules, kept for the LIVE game (older version, it
   still writes these itself) until TEST is copied to LIVE - then switch LIVE to strict too. kp = the path to this kingdom's documents (for get / exists). */
const ALLY_LOOSE = `      match /alliances/{aid} { allow read: if signedIn(); allow write: if signedIn() && open(); }
      match /alliances/{aid}/{sub}/{d} { allow read: if signedIn(); allow write: if signedIn() && open(); }
      match /allyindex/{pid} { allow read: if signedIn(); allow write: if signedIn() && open(); }
`, MARCH_LOOSE = `      match /marches/{d} { allow read: if signedIn(); allow write: if signedIn() && open(); }
`;
const ALLY_STRICT = (kp) => `      match /alliances/{aid} { allow read: if signedIn(); allow write: if isAdmin(); }
      match /alliances/{aid}/members/{pid} {
        allow read: if signedIn();
        allow update: if open() && isMe(pid) && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['name', 'power', 'th']);
        allow create, update, delete: if isAdmin();
      }
      match /alliances/{aid}/requests/{pid} { allow read: if signedIn(); allow delete: if open() && isMe(pid); allow create, update, delete: if isAdmin(); }
      match /alliances/{aid}/seen/{pid} { // v2016: a member's "last seen" stamp { t } (the Members window shows Online / 3h ago) - only their own, only in their own alliance
        allow read: if signedIn();
        allow create, update: if open() && isMe(pid) && request.resource.data.keys().hasOnly(['t']) && request.resource.data.t is int
                              && exists(${kp}/allyindex/$(request.auth.uid)) && get(${kp}/allyindex/$(request.auth.uid)).data.aid == aid;
        allow delete: if isAdmin() || (open() && isMe(pid));
      }
      match /alliances/{aid}/chat/{mid} {
        allow read: if signedIn();
        allow create: if open() && signedIn() && request.resource.data.pid == request.auth.uid && request.resource.data.text is string && request.resource.data.text.size() <= 2000
                      && exists(${kp}/allyindex/$(request.auth.uid)) && get(${kp}/allyindex/$(request.auth.uid)).data.aid == aid;
        allow update, delete: if isAdmin();
      }
      match /alliances/{aid}/{sub}/{d} { allow read: if signedIn(); allow write: if isAdmin(); }
      match /allyindex/{pid} { allow read: if signedIn(); allow write: if isAdmin(); }
      match /allytags/{t} { allow read: if signedIn(); allow write: if false; }
`, MARCH_STRICT = `      match /marches/{d} {
        allow read: if signedIn();
        // Harley 5 Dec 2026 (TEST only - the strict rules): the load-test crowd (dev/load/live_crowd.js, run from his admin tab) - the admin may write the
        // test bots' ship records (owner bot_load_N, loadBot: true). Players still write only their own.
        allow create, update: if isAdmin() && d.matches('bot_load_[0-9]+_.*') && request.resource.data.get('loadBot', false) == true && request.resource.data.get('ownerId', '').matches('bot_load_[0-9]+');
        allow create: if open() && signedIn() && request.resource.data.ownerId == request.auth.uid && d.matches(request.auth.uid + '_.*');
        allow update: if open() && signedIn() && (resource.data.ownerId == request.auth.uid
                      || (resource.data.get('resolved', false) != true && request.resource.data.ownerId == resource.data.ownerId && request.resource.data.get('resolvedBy', '') == request.auth.uid
                          && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['resolved', 'resolvedBy', 'army', 'result', 'report', 'repDoc', 'actionEnd', 'returnAt', 'updatedAt'])));
        allow delete: if isAdmin() || (open() && signedIn() && (resource.data.ownerId == request.auth.uid || (resource.data.returnAt is number && request.time.toMillis() > resource.data.returnAt + 604800000)));
      }
`;
const KINGDOM_T = (ally, marches) => `
      // ---- cities: anyone signed in can claim an empty tile as their own; HP / fire fields are server-only ----
      match /cities/{cid} {
        allow read: if signedIn();
        allow create: if open() && signedIn() && (request.resource.data.owner == request.auth.uid || (isAdmin() && request.resource.data.owner.matches('bot_.*')))
                      && !request.resource.data.keys().hasAny(hpKeys());
        allow update: if open() && signedIn() && (resource.data.owner == request.auth.uid || isAdmin())
                      && request.resource.data.owner == resource.data.owner
                      && !request.resource.data.diff(resource.data).affectedKeys().hasAny(hpKeys());
        allow delete: if isAdmin() || (resource.data.owner == request.auth.uid && !resource.data.keys().hasAny(hpKeys()));
      }

      // ---- world chat: post as yourself only, max 2000 characters (v1019: was 500 - emoji art got cut), no edits ----
      match /worldchat/{mid} {
        allow read: if signedIn();
        allow create: if open() && signedIn() && request.resource.data.pid == request.auth.uid
                      && request.resource.data.text is string && request.resource.data.text.size() <= 2000
                      && request.resource.data.ts is number;
        allow update, delete: if isAdmin();
      }

      // ---- hand-painted map: admin only ----
      match /terrain/{d} { allow read: if signedIn(); allow write: if isAdmin(); }
      match /mapdecor/{d} { allow read: if signedIn(); allow write: if isAdmin(); }

      // ---- shared world state used by every client (stage 2 will move these behind the server too) ----
${ally}      match /chunks/{d} { allow read: if signedIn(); allow write: if signedIn() && open(); }
${marches}      // ---- v1930: battle reports of marches another player's phone resolved while the owner was offline - only the owner (and admins) can read them ----
      match /marchreports/{d} {
        allow read, delete: if isAdmin() || (signedIn() && resource.data.ownerId == request.auth.uid);
        allow create, update: if signedIn() && open() && request.resource.data.ownerId is string;
      }
      match /world/{d} { allow read, write: if signedIn(); }
      // ---- v1080: bases by map patch (50x50 tiles), kept in step with cities by the server only ----
      match /patches/{d} { allow read: if signedIn(); allow write: if false; }
      match /arenalb/{per}/p/{pid} { allow read: if signedIn(); allow write: if false; } // v1594 Arena leaderboards (server writes)
      match /bosslb/{per}/p/{pid} { allow read: if signedIn(); allow write: if false; } // v1600 Boss Rush leaderboard (server writes)
      match /siege/{aid} { allow read: if signedIn(); allow write: if false; } // v1623 Alliance Siege (server writes)
      match /siege/{aid}/{sub}/{d} { allow read: if signedIn(); allow write: if false; }
      match /rallies/{aid} { allow read: if signedIn(); allow write: if false; } // v1988 player rallies (server writes)
      match /rallies/{aid}/{sub}/{d} { allow read: if signedIn(); allow write: if false; }
      match /garrison/{owner} { allow read: if signedIn(); allow write: if false; } // v1988 garrisons in a city (server writes)
      match /garout/{pid} { allow read: if signedIn(); allow write: if false; } // v1988 where a player's garrison is (server writes)
      match /incoming/{owner} { allow read: if isMe(owner) || isAdmin(); allow write: if false; } // v1989 rallies heading for my city (server writes)
      match /allytech/{aid} { allow read: if signedIn(); allow write: if false; } // v1992 alliance tech (server writes)
      match /trades/{d} { allow read: if signedIn(); allow write: if false; } // v1965 merchant trade ships (server writes)
      match /bots/{d} { allow read: if signedIn(); allow write: if false; } // v1971 server bots: config + index (server writes)
`;
const KB = (strict, root) => { const k = (kp) => KINGDOM_T(strict ? ALLY_STRICT(kp) : ALLY_LOOSE, strict ? MARCH_STRICT : MARCH_LOOSE);
  return k(root) + "\n      match /servers/{sid} {" + k(root + "/servers/$(sid)").replace(/^      /gm, "        ") + "      }\n"; };
const KBODY_LIVE = KB(false, "/databases/$(database)/documents"), KBODY_TEST = KB(true, "/databases/$(database)/documents/envs/$(env)");

const MAINT_LIVE = "/databases/$(database)/documents/config/maintenance", MAINT_TEST = "/databases/$(database)/documents/envs/$(env)/config/maintenance";
/* v995: a suspended / banned player (or one whose game an admin is rolling back) can't write anything. kind "ban" = for good, others until untilMs. */
const BAN_LIVE = "/databases/$(database)/documents/bans/$(request.auth.uid)", BAN_TEST = "/databases/$(database)/documents/envs/$(env)/bans/$(request.auth.uid)";
const notBanned = (P) => `(!exists(${P}) || (get(${P}).data.kind != 'ban' && get(${P}).data.untilMs < request.time.toMillis()))`;
const out = `rules_version = '2';
// GENERATED by tools/build-rules.js - edit that file, not this one.
// Live data sits at the database root, test data under envs/test/. Same rules for both.
service cloud.firestore {
  match /databases/{database}/documents {
    // A real account (Google or email). Guest/anonymous sign-ins are not enough.
    function signedIn() { return request.auth != null && request.auth.token.firebase.sign_in_provider != 'anonymous'; }
    function isMe(pid) { return signedIn() && request.auth.uid == pid; }
    function isAdmin() { return signedIn() && request.auth.uid in ${adminList}${adminProv}; }
    function hpKeys() { return ['hp', 'hpT', 'burnLeft', 'raidedAt']; }
    function serverOnly() { return ['wallet', 'ledger', 'meta', 'mail', 'evclaims', 'pub', 'receipts']; }

    // ===== live =====
    function liveOpen() { return isAdmin() || (!(exists(${MAINT_LIVE}) && get(${MAINT_LIVE}).data.on == true) && ${notBanned(BAN_LIVE)}); } // v942: maintenance locks player writes; v995: so does a ban / suspension
${(BODY + KBODY_LIVE).replace(/open\(\)/g, "liveOpen()")}
    // ===== test (same rules) =====
    match /envs/{env} {
      allow read, write: if false;
      function testOpen() { return isAdmin() || (!(exists(${MAINT_TEST}) && get(${MAINT_TEST}).data.on == true) && ${notBanned(BAN_TEST)}); }
${(BODY + KBODY_TEST).replace(/^      /gm, "        ").replace(/open\(\)/g, "testOpen()")}
    }
  }
}
`;
fs.writeFileSync(path.join(__dirname, "../firestore.rules"), out);
console.log("firestore.rules written, admins:", admins.length);
