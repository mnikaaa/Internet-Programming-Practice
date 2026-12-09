# Week 8 Answers

## 1. One request that returns 401 and one that returns 403

GET /auth/me (or POST /events) without a token returns 401: the API does not know who you are. POST /events with the token of Dara, a STUDENT, returns 403: the API knows who she is, but she is not allowed to do it (the same for deleting another user's booking). So 401 means "not authenticated" and 403 means "authenticated, but not authorised".

## 2. A leaked passwordHash

The hash cannot be turned back into the password, and the API never accepts a hash as a password: login hashes what the user typed and compares. argon2 is slow on purpose and uses a random salt per user, so the attacker can only guess passwords one by one, slowly, for each user separately. With SHA-256 and no salt, a computer can try billions of guesses per second, and the same password always gives the same hash, so precomputed tables would crack many accounts at once.

## 3. Editing "role" to ORGANISER in the token

The line this.jwt.verifyAsync(token) in JwtAuthGuard refuses it. The token has a signature made from the header and payload with JWT_SECRET, so after the payload is changed the signature no longer matches, verifyAsync throws and the guard answers 401. The attacker cannot make a new valid signature without the secret.

## 4. Why the API checks the role again

The router guard only runs in the browser, which the user controls: they can call the API directly with curl or change the JavaScript. It only improves the experience by hiding pages. The real checks (JwtAuthGuard, RolesGuard and the ownership checks) must be in the API, because it is the only part the user cannot change.

## 5. A token in localStorage

JavaScript can read localStorage, so an XSS attack can read the token and send it to the attacker, who can then act as the user from anywhere until it expires. An httpOnly cookie cannot be read by JavaScript, so the token cannot be stolen that way, but the injected script could still send requests while the page is open. Cookies are also sent automatically, so we would then need protection against CSRF (SameSite and a CSRF token).
