"""FaceOrg backend pytest suite — auth, folders, photos, clusters, stats."""
import os
import time
import uuid
import requests
import pytest

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://facial-photo-sort.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@faceorg.com"
ADMIN_PASS = "Admin@123"
VALID_CPF = "39053344705"  # valid Brazilian CPF for tests


# --------------- Fixtures ---------------
@pytest.fixture(scope="session")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def admin_token(session):
    r = session.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASS})
    assert r.status_code == 200, f"admin login failed: {r.status_code} {r.text}"
    return r.json()["access_token"]


@pytest.fixture(scope="session")
def admin_auth(admin_token):
    return {"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"}


# --------------- Root ---------------
def test_root_endpoint(session):
    r = session.get(f"{API}/")
    assert r.status_code == 200
    data = r.json()
    assert data.get("name") == "FaceOrg API"
    assert data.get("status") == "ok"


# --------------- Auth: register ---------------
class TestAuthRegister:
    def test_register_invalid_cpf(self, session):
        payload = {
            "name": "Bad CPF",
            "email": f"TEST_badcpf_{uuid.uuid4().hex[:6]}@test.com",
            "cpf": "12345678900",  # invalid checksum
            "phone": "11987654321",
            "password": "Test@1234",
        }
        r = session.post(f"{API}/auth/register", json=payload)
        assert r.status_code == 422, f"expected 422 got {r.status_code}: {r.text}"

    def test_register_valid_cpf_then_unique_email_and_cpf(self, session):
        suffix = uuid.uuid4().hex[:6]
        email = f"TEST_user_{suffix}@test.com"
        payload = {
            "name": "Maria Silva",
            "email": email,
            "cpf": VALID_CPF,
            "phone": "11987654321",
            "password": "Test@1234",
        }
        r = session.post(f"{API}/auth/register", json=payload)
        # Could be 200 first time; if VALID_CPF already used → 400
        assert r.status_code in (200, 400)
        if r.status_code == 200:
            data = r.json()
            assert "access_token" in data and isinstance(data["access_token"], str)
            assert data["user"]["email"] == email
            assert data["user"]["cpf"] == VALID_CPF
            # duplicate email
            r2 = session.post(f"{API}/auth/register", json=payload)
            assert r2.status_code == 400
            # duplicate cpf with different email
            payload2 = {**payload, "email": f"TEST_other_{suffix}@test.com"}
            r3 = session.post(f"{API}/auth/register", json=payload2)
            assert r3.status_code == 400


# --------------- Auth: login ---------------
class TestAuthLogin:
    def test_admin_login_ok(self, session):
        r = session.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASS})
        assert r.status_code == 200
        data = r.json()
        assert "access_token" in data
        assert data["user"]["email"] == ADMIN_EMAIL
        assert data["user"]["role"] == "admin"

    def test_login_wrong_password_then_lock(self, session):
        # Create a fresh user (separate from admin) to test lockout
        suffix = uuid.uuid4().hex[:6]
        # Generate a unique CPF programmatically
        # Use VALID_CPF + ensure duplicate not possible: skip user creation, use admin email
        # We instead test wrong password against admin - but that would lock admin. Use a non-existent email.
        bad_email = f"TEST_lock_{suffix}@test.com"
        for i in range(5):
            r = session.post(f"{API}/auth/login", json={"email": bad_email, "password": "wrong"})
            assert r.status_code == 401, f"attempt {i+1}: {r.status_code}"
        # 6th attempt should be locked
        r = session.post(f"{API}/auth/login", json={"email": bad_email, "password": "wrong"})
        assert r.status_code in (401, 429)
        # The first attempt that triggers the lock returns 429 next. Since lock check happens before verify,
        # the 6th attempt should be 429.
        assert r.status_code == 429, f"expected 429 lock, got {r.status_code}: {r.text}"


# --------------- Auth: me ---------------
class TestAuthMe:
    def test_me_without_token(self, session):
        r = requests.get(f"{API}/auth/me")
        assert r.status_code == 401

    def test_me_with_token(self, admin_auth):
        r = requests.get(f"{API}/auth/me", headers=admin_auth)
        assert r.status_code == 200
        data = r.json()
        assert data["email"] == ADMIN_EMAIL


# --------------- Folders CRUD ---------------
class TestFolders:
    def test_folder_crud(self, admin_auth):
        # Create
        r = requests.post(f"{API}/folders", headers=admin_auth, json={"name": "TEST_Folder", "description": "x"})
        assert r.status_code == 200, r.text
        f = r.json()
        fid = f["id"]
        assert f["name"] == "TEST_Folder"
        assert f["photo_count"] == 0
        # List
        r = requests.get(f"{API}/folders", headers=admin_auth)
        assert r.status_code == 200
        assert any(x["id"] == fid for x in r.json())
        # Patch
        r = requests.patch(f"{API}/folders/{fid}", headers=admin_auth, json={"name": "TEST_Renamed"})
        assert r.status_code == 200
        assert r.json()["name"] == "TEST_Renamed"
        # Delete
        r = requests.delete(f"{API}/folders/{fid}", headers=admin_auth)
        assert r.status_code == 200


# --------------- Photos & clusters ---------------
TINY_JPEG_B64 = (
    "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAAAP/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AKpAB//Z"
)


def _desc(seed: float, dim: int = 128):
    return [seed + i * 0.0001 for i in range(dim)]


class TestPhotosClustersStats:
    def test_full_flow(self, admin_auth):
        # initial stats
        r = requests.get(f"{API}/stats", headers=admin_auth)
        assert r.status_code == 200
        s0 = r.json()
        for k in ("photos", "folders", "people", "faces_detected"):
            assert k in s0

        # upload photo 1 with desc A
        descA = _desc(0.1)
        r = requests.post(f"{API}/photos", headers=admin_auth, json={
            "image_base64": TINY_JPEG_B64,
            "filename": "TEST_p1.jpg",
            "faces": [{"descriptor": descA, "box": {"x": 0, "y": 0, "width": 50, "height": 50}}],
        })
        assert r.status_code == 200, r.text
        p1 = r.json()
        # descriptor must be stripped from response
        assert "faces" in p1 and len(p1["faces"]) == 1
        assert "descriptor" not in p1["faces"][0]
        assert "cluster_id" in p1["faces"][0]

        # upload photo 2 with same descriptor → same cluster
        r = requests.post(f"{API}/photos", headers=admin_auth, json={
            "image_base64": TINY_JPEG_B64,
            "filename": "TEST_p2.jpg",
            "faces": [{"descriptor": descA, "box": {"x": 1, "y": 1, "width": 50, "height": 50}}],
        })
        assert r.status_code == 200
        p2 = r.json()
        assert p2["faces"][0]["cluster_id"] == p1["faces"][0]["cluster_id"]

        # upload photo 3 with very different descriptor → new cluster
        descB = _desc(5.0)  # huge offset → distance >> 0.55
        r = requests.post(f"{API}/photos", headers=admin_auth, json={
            "image_base64": TINY_JPEG_B64,
            "filename": "TEST_p3.jpg",
            "faces": [{"descriptor": descB, "box": {"x": 2, "y": 2, "width": 50, "height": 50}}],
        })
        assert r.status_code == 200
        p3 = r.json()
        assert p3["faces"][0]["cluster_id"] != p1["faces"][0]["cluster_id"]

        # GET clusters
        r = requests.get(f"{API}/clusters", headers=admin_auth)
        assert r.status_code == 200
        clusters = r.json()
        cluster_a = next((c for c in clusters if c["id"] == p1["faces"][0]["cluster_id"]), None)
        assert cluster_a is not None
        assert cluster_a["face_count"] >= 2

        # rename cluster
        r = requests.patch(f"{API}/clusters/{cluster_a['id']}", headers=admin_auth, json={"name": "TEST_João"})
        assert r.status_code == 200
        assert r.json()["name"] == "TEST_João"

        # get a single photo
        r = requests.get(f"{API}/photos/{p1['id']}", headers=admin_auth)
        assert r.status_code == 200

        # create folder & assign p1
        r = requests.post(f"{API}/folders", headers=admin_auth, json={"name": "TEST_AssignFolder"})
        assert r.status_code == 200
        fid = r.json()["id"]
        r = requests.patch(f"{API}/photos/{p1['id']}/folder", headers=admin_auth, json={"folder_id": fid})
        assert r.status_code == 200
        assert r.json()["folder_id"] == fid

        # GET photos?folder_id=none returns unassigned (p2, p3 must be there)
        r = requests.get(f"{API}/photos?folder_id=none", headers=admin_auth)
        assert r.status_code == 200
        ids = [x["id"] for x in r.json()]
        assert p1["id"] not in ids
        assert p2["id"] in ids

        # folders list shows photo_count=1 for our folder
        r = requests.get(f"{API}/folders", headers=admin_auth)
        assert r.status_code == 200
        ours = next((x for x in r.json() if x["id"] == fid), None)
        assert ours is not None and ours["photo_count"] == 1

        # delete p2 → cluster A face_count decremented but still > 0
        r = requests.delete(f"{API}/photos/{p2['id']}", headers=admin_auth)
        assert r.status_code == 200
        r = requests.get(f"{API}/clusters", headers=admin_auth)
        cluster_a2 = next((c for c in r.json() if c["id"] == cluster_a["id"]), None)
        assert cluster_a2 is not None
        assert cluster_a2["face_count"] == cluster_a["face_count"] - 1

        # delete p3 → cluster B should be removed (was face_count=1)
        cluster_b_id = p3["faces"][0]["cluster_id"]
        r = requests.delete(f"{API}/photos/{p3['id']}", headers=admin_auth)
        assert r.status_code == 200
        r = requests.get(f"{API}/clusters", headers=admin_auth)
        assert not any(c["id"] == cluster_b_id for c in r.json())

        # cleanup
        requests.delete(f"{API}/photos/{p1['id']}", headers=admin_auth)
        requests.delete(f"{API}/folders/{fid}", headers=admin_auth)

        # final stats sanity
        r = requests.get(f"{API}/stats", headers=admin_auth)
        assert r.status_code == 200
