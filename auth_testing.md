# SpawnCraft Auth Testing Playbook

## Accounts (see /app/memory/test_credentials.md)
- Admin: ritammajumderred@gmail.com / SpawnCraft@2026 (role=admin)
- Customer: customer@spawncraft.in / Customer@123

## JWT flow (email/password)
curl -c cookies.txt -X POST http://localhost:8001/api/auth/login -H "Content-Type: application/json" -d '{"email":"ritammajumderred@gmail.com","password":"SpawnCraft@2026"}'
curl -b cookies.txt http://localhost:8001/api/auth/me
Login sets httpOnly cookie `access_token` (also accepted as `Authorization: Bearer <jwt>`).

## Emergent Google OAuth flow
Create a test session directly in Mongo (db name: test_database):
mongosh --eval "
use('test_database');
var token='test_session_'+Date.now();
var u=db.users.findOne({email:'customer@spawncraft.in'});
db.user_sessions.insertOne({id:'x', user_id:u.id, session_token:token, expires_at:new Date(Date.now()+7*24*3600*1000).toISOString(), created_at:new Date().toISOString()});
print(token);"
Then: curl http://localhost:8001/api/auth/me -H "Authorization: Bearer <token>" (session tokens also work as Bearer fallback) or set cookie `session_token`.

## Browser testing
Set cookie access_token (from JWT login) or session_token, domain = app domain, path=/, secure, samesite=None.
Frontend login page at /auth (data-testid: auth-email-input, auth-password-input, auth-submit-btn, google-login-btn).
Admin dashboard at /admin requires role=admin.
