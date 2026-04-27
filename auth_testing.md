# FaceOrg — Auth Testing Playbook

## MongoDB verification
```
mongosh
use faceorg_db
db.users.findOne({role: "admin"}, {password_hash: 1})
db.users.getIndexes()
```
Expect: bcrypt hash starts with `$2b$`. Unique index on `email` and `cpf`.

## API smoke test
```
API=https://ca5a86a8-ac20-4f0d-a419-20da50f55751.preview.emergentagent.com/api

# Login as admin
TOKEN=$(curl -s -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@faceorg.com","password":"Admin@123"}' \
  | python3 -c "import sys,json;print(json.load(sys.stdin)['access_token'])")

# Me
curl -s "$API/auth/me" -H "Authorization: Bearer $TOKEN"

# Create folder
curl -s -X POST "$API/folders" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"name":"Teste"}'

# Register a new user (valid CPF required — 390.533.447-05 is a valid test CPF)
curl -s -X POST "$API/auth/register" \
  -H 'Content-Type: application/json' \
  -d '{"name":"Maria","email":"maria@test.com","cpf":"39053344705","phone":"11987654321","password":"Test@1234"}'
```

## Notes for testing agent
- CPF is validated using Brazilian check-digit algorithm. Use `39053344705` or any real valid CPF.
- Photos endpoint accepts base64 data URLs (`data:image/jpeg;base64,...`).
- Face descriptors must be arrays of exactly 128 floats to be persisted.
- Clusters auto-created by backend when a new face descriptor is too far (>0.55 euclidean distance) from existing centroids.
