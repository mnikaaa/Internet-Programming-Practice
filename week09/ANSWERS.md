# Week 9 Answers

## 1. Why does Prisma's contains stop SQL injection?

In the hand-written query the search text was put inside the SQL string, so the database received one text where the attacker's quote closed the string and the rest ('x' OR '1'='1 ...) was read as SQL. With contains, Prisma sends the SQL with a placeholder (ILIKE $1) and the search text as a separate parameter. The database treats the parameter as data only and never parses it as SQL, so it is just a text to look for.

## 2. Why did whitelist: true not stop the role field?

whitelist: true only removes properties that are not in the DTO, but RegisterDto itself declared role with @IsOptional and @IsIn, so it was an allowed field and it was passed to the service, which saved it. The fix was to remove role from RegisterDto and from the service. Now it is an unknown property, forbidNonWhitelisted refuses it with 400, and new users always get the default role STUDENT.

## 3. Why the Authorization header protects us from CSRF

CSRF works because the browser adds cookies automatically to every request to our site, even when the request is started by another site. A token in the Authorization header is added only by our own JavaScript code, so a forged request from a malicious page arrives without it and gets 401. If we moved the token to a cookie, we would need an httpOnly, Secure and SameSite cookie plus a CSRF token, and CORS limited to our front end.

## 4. What does CORS protect?

CORS is enforced by the browser, not by the server: the API still runs the request and answers 200 to the evil origin, and the browser decides whether the JavaScript of that page may read the response from the Access-Control-Allow-Origin header. So it protects users from a malicious page reading their data from our API through their browser. It does not protect the API from curl, scripts or other servers, it does not replace authentication, and it does not stop the request from being sent.

## 5. Rate limiting behind Nginx

Every request reaches the API from 127.0.0.1, so the rate limit counts all users together: five logins from anyone in a minute would block everybody, and one attacker could lock out all users. The fix is to let Nginx pass the real address (proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for) and tell Express to trust it with app.set('trust proxy', 1), so that req.ip is the real client address. This must be enabled only when the API is really behind a proxy, otherwise a client could fake the header.
