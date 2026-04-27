"""FaceOrg — Backend FastAPI para app de reconhecimento facial e organização de fotos."""
from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import logging
import math
import re
import uuid
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Dict, Any

import bcrypt
import jwt
from bson import ObjectId
from fastapi import FastAPI, APIRouter, Depends, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, EmailStr, Field, field_validator

# ------------------------------------------------------------------------------------
# Config
# ------------------------------------------------------------------------------------
JWT_ALGORITHM = "HS256"
JWT_ACCESS_TTL_MIN = 60 * 24  # 1 dia
MAX_FAILED_ATTEMPTS = 5
LOCK_DURATION_MIN = 15
FACE_MATCH_THRESHOLD = 0.55  # Euclidean distance threshold for face-api.js 128-dim descriptors

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("faceorg")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

app = FastAPI(title="FaceOrg API", version="1.0.0")
api = APIRouter(prefix="/api")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ------------------------------------------------------------------------------------
# Security helpers
# ------------------------------------------------------------------------------------
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def _jwt_secret() -> str:
    return os.environ["JWT_SECRET"]


def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "type": "access",
        "exp": datetime.now(timezone.utc) + timedelta(minutes=JWT_ACCESS_TTL_MIN),
    }
    return jwt.encode(payload, _jwt_secret(), algorithm=JWT_ALGORITHM)


def decode_token(token: str) -> Dict[str, Any]:
    return jwt.decode(token, _jwt_secret(), algorithms=[JWT_ALGORITHM])


def validate_cpf(cpf: str) -> bool:
    """Valida dígitos de um CPF (algoritmo padrão)."""
    digits = re.sub(r"\D", "", cpf or "")
    if len(digits) != 11 or digits == digits[0] * 11:
        return False
    for i in (9, 10):
        s = sum(int(digits[j]) * ((i + 1) - j) for j in range(i))
        d = (s * 10) % 11
        if d == 10:
            d = 0
        if d != int(digits[i]):
            return False
    return True


# ------------------------------------------------------------------------------------
# Pydantic schemas
# ------------------------------------------------------------------------------------
class RegisterIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    cpf: str
    phone: str = Field(min_length=8, max_length=30)
    password: str = Field(min_length=6, max_length=128)

    @field_validator("cpf")
    @classmethod
    def cpf_must_be_valid(cls, v: str) -> str:
        if not validate_cpf(v):
            raise ValueError("CPF inválido")
        return re.sub(r"\D", "", v)

    @field_validator("phone")
    @classmethod
    def phone_digits(cls, v: str) -> str:
        digits = re.sub(r"\D", "", v)
        if len(digits) < 8:
            raise ValueError("Telefone inválido")
        return digits


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: str
    name: str
    email: EmailStr
    cpf: str
    phone: str
    role: str = "user"
    created_at: Optional[str] = None


class AuthOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class FaceIn(BaseModel):
    descriptor: List[float]
    box: Dict[str, float]  # {x, y, width, height}


class PhotoIn(BaseModel):
    image_base64: str  # data URL or raw base64
    filename: Optional[str] = None
    faces: List[FaceIn] = []
    folder_id: Optional[str] = None


class PhotoOut(BaseModel):
    id: str
    filename: Optional[str]
    image_base64: str
    faces: List[Dict[str, Any]]
    folder_id: Optional[str]
    created_at: str


class FolderIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    description: Optional[str] = Field(default=None, max_length=240)


class FolderOut(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    photo_count: int = 0
    created_at: str


class ClusterOut(BaseModel):
    id: str
    name: str
    face_count: int
    representative_photo_id: Optional[str] = None
    representative_face_box: Optional[Dict[str, float]] = None


class RenameIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)


class AssignFolderIn(BaseModel):
    folder_id: Optional[str] = None  # null removes from folder


# ------------------------------------------------------------------------------------
# Serializers
# ------------------------------------------------------------------------------------
def serialize_user(doc: dict) -> UserOut:
    return UserOut(
        id=str(doc["_id"]),
        name=doc["name"],
        email=doc["email"],
        cpf=doc.get("cpf", ""),
        phone=doc.get("phone", ""),
        role=doc.get("role", "user"),
        created_at=doc.get("created_at"),
    )


def serialize_photo(doc: dict) -> PhotoOut:
    return PhotoOut(
        id=str(doc["_id"]),
        filename=doc.get("filename"),
        image_base64=doc["image_base64"],
        faces=doc.get("faces", []),
        folder_id=doc.get("folder_id"),
        created_at=doc.get("created_at"),
    )


def serialize_folder(doc: dict, count: int = 0) -> FolderOut:
    return FolderOut(
        id=str(doc["_id"]),
        name=doc["name"],
        description=doc.get("description"),
        photo_count=count,
        created_at=doc.get("created_at"),
    )


def serialize_cluster(doc: dict) -> ClusterOut:
    return ClusterOut(
        id=str(doc["_id"]),
        name=doc.get("name", "Pessoa"),
        face_count=doc.get("face_count", 0),
        representative_photo_id=(str(doc["representative_photo_id"])
                                 if doc.get("representative_photo_id") else None),
        representative_face_box=doc.get("representative_face_box"),
    )


# ------------------------------------------------------------------------------------
# Auth dependency
# ------------------------------------------------------------------------------------
async def get_current_user(request: Request) -> dict:
    auth = request.headers.get("Authorization", "")
    if not auth.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Não autenticado")
    token = auth[7:].strip()
    try:
        payload = decode_token(token)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expirado")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token inválido")

    if payload.get("type") != "access":
        raise HTTPException(status_code=401, detail="Tipo de token inválido")

    try:
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
    except Exception:
        raise HTTPException(status_code=401, detail="Usuário inválido")
    if not user:
        raise HTTPException(status_code=401, detail="Usuário não encontrado")
    return user


# ------------------------------------------------------------------------------------
# Brute force
# ------------------------------------------------------------------------------------
async def check_and_record_login(ip: str, email: str, success: bool) -> None:
    identifier = f"{ip}:{email.lower()}"
    now = datetime.now(timezone.utc)
    if success:
        await db.login_attempts.delete_one({"identifier": identifier})
        return

    rec = await db.login_attempts.find_one({"identifier": identifier})
    if rec is None:
        await db.login_attempts.insert_one({
            "identifier": identifier,
            "failed": 1,
            "first_failed_at": now.isoformat(),
            "locked_until": None,
        })
        return
    failed = rec.get("failed", 0) + 1
    update: Dict[str, Any] = {"failed": failed}
    if failed >= MAX_FAILED_ATTEMPTS:
        update["locked_until"] = (now + timedelta(minutes=LOCK_DURATION_MIN)).isoformat()
    await db.login_attempts.update_one({"identifier": identifier}, {"$set": update})


async def ensure_not_locked(ip: str, email: str) -> None:
    rec = await db.login_attempts.find_one({"identifier": f"{ip}:{email.lower()}"})
    if not rec:
        return
    locked_until = rec.get("locked_until")
    if not locked_until:
        return
    if datetime.fromisoformat(locked_until) > datetime.now(timezone.utc):
        raise HTTPException(status_code=429, detail="Muitas tentativas. Tente novamente em alguns minutos.")


# ------------------------------------------------------------------------------------
# Face clustering
# ------------------------------------------------------------------------------------
def _euclidean(a: List[float], b: List[float]) -> float:
    return math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b)))


async def assign_face_to_cluster(
    user_id: ObjectId,
    descriptor: List[float],
    photo_id: ObjectId,
    box: Dict[str, float],
) -> ObjectId:
    """Assigns a face descriptor to an existing cluster or creates a new one.

    Uses a simple online centroid algorithm:
    - distance(descriptor, cluster.centroid) < FACE_MATCH_THRESHOLD → assign
    - update centroid as running mean
    """
    clusters = await db.clusters.find({"user_id": user_id}).to_list(1000)

    best_id: Optional[ObjectId] = None
    best_dist = math.inf
    best_cluster: Optional[dict] = None
    for c in clusters:
        d = _euclidean(descriptor, c["centroid"])
        if d < best_dist:
            best_dist = d
            best_id = c["_id"]
            best_cluster = c

    now_iso = datetime.now(timezone.utc).isoformat()

    if best_cluster and best_dist < FACE_MATCH_THRESHOLD:
        # running mean centroid update
        count = best_cluster.get("face_count", 0)
        new_count = count + 1
        new_centroid = [
            (best_cluster["centroid"][i] * count + descriptor[i]) / new_count
            for i in range(len(descriptor))
        ]
        await db.clusters.update_one(
            {"_id": best_id},
            {"$set": {"centroid": new_centroid, "face_count": new_count, "updated_at": now_iso}},
        )
        return best_id

    # new cluster
    seq = await db.clusters.count_documents({"user_id": user_id})
    new_doc = {
        "user_id": user_id,
        "name": f"Pessoa {seq + 1}",
        "centroid": descriptor,
        "face_count": 1,
        "representative_photo_id": photo_id,
        "representative_face_box": box,
        "created_at": now_iso,
        "updated_at": now_iso,
    }
    res = await db.clusters.insert_one(new_doc)
    return res.inserted_id


# ------------------------------------------------------------------------------------
# Routes — Auth
# ------------------------------------------------------------------------------------
@api.get("/")
async def root():
    return {"name": "FaceOrg API", "status": "ok"}


@api.post("/auth/register", response_model=AuthOut)
async def register(payload: RegisterIn):
    email = payload.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(400, "E-mail já cadastrado")
    if await db.users.find_one({"cpf": payload.cpf}):
        raise HTTPException(400, "CPF já cadastrado")

    doc = {
        "name": payload.name.strip(),
        "email": email,
        "cpf": payload.cpf,
        "phone": payload.phone,
        "password_hash": hash_password(payload.password),
        "role": "user",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    res = await db.users.insert_one(doc)
    doc["_id"] = res.inserted_id
    user = serialize_user(doc)
    token = create_access_token(user.id, user.email)
    return AuthOut(access_token=token, user=user)


@api.post("/auth/login", response_model=AuthOut)
async def login(payload: LoginIn, request: Request):
    ip = request.client.host if request.client else "unknown"
    email = payload.email.lower()
    await ensure_not_locked(ip, email)

    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user.get("password_hash", "")):
        await check_and_record_login(ip, email, success=False)
        raise HTTPException(401, "Credenciais inválidas")

    await check_and_record_login(ip, email, success=True)
    token = create_access_token(str(user["_id"]), email)
    return AuthOut(access_token=token, user=serialize_user(user))


@api.get("/auth/me", response_model=UserOut)
async def me(current=Depends(get_current_user)):
    return serialize_user(current)


@api.post("/auth/logout")
async def logout(_=Depends(get_current_user)):
    # Stateless JWT — client discards token
    return {"success": True}


# ------------------------------------------------------------------------------------
# Routes — Photos
# ------------------------------------------------------------------------------------
@api.post("/photos", response_model=PhotoOut)
async def upload_photo(payload: PhotoIn, current=Depends(get_current_user)):
    user_id = current["_id"]
    now_iso = datetime.now(timezone.utc).isoformat()

    folder_oid = None
    if payload.folder_id:
        try:
            folder_oid = ObjectId(payload.folder_id)
        except Exception:
            raise HTTPException(400, "folder_id inválido")
        exists = await db.folders.find_one({"_id": folder_oid, "user_id": user_id})
        if not exists:
            raise HTTPException(404, "Pasta não encontrada")

    photo_doc = {
        "user_id": user_id,
        "filename": payload.filename,
        "image_base64": payload.image_base64,
        "faces": [],
        "folder_id": folder_oid,
        "created_at": now_iso,
    }
    res = await db.photos.insert_one(photo_doc)
    photo_id = res.inserted_id

    # Cluster each face
    persisted_faces = []
    for f in payload.faces:
        if len(f.descriptor) != 128:
            continue  # face-api.js produces 128-dim descriptors
        cluster_id = await assign_face_to_cluster(user_id, f.descriptor, photo_id, f.box)
        persisted_faces.append({
            "cluster_id": cluster_id,
            "box": f.box,
            "descriptor": f.descriptor,
        })

    if persisted_faces:
        await db.photos.update_one({"_id": photo_id}, {"$set": {"faces": persisted_faces}})

    out_doc = await db.photos.find_one({"_id": photo_id})
    # Stringify cluster_ids & folder_id for response
    if out_doc.get("folder_id"):
        out_doc["folder_id"] = str(out_doc["folder_id"])
    for face in out_doc.get("faces", []):
        if face.get("cluster_id"):
            face["cluster_id"] = str(face["cluster_id"])
        # strip descriptors from responses to keep payload light
        face.pop("descriptor", None)
    return serialize_photo(out_doc)


@api.get("/photos", response_model=List[PhotoOut])
async def list_photos(
    folder_id: Optional[str] = None,
    cluster_id: Optional[str] = None,
    current=Depends(get_current_user),
):
    query: Dict[str, Any] = {"user_id": current["_id"]}
    if folder_id == "none":
        query["folder_id"] = None
    elif folder_id:
        try:
            query["folder_id"] = ObjectId(folder_id)
        except Exception:
            raise HTTPException(400, "folder_id inválido")
    if cluster_id:
        try:
            query["faces.cluster_id"] = ObjectId(cluster_id)
        except Exception:
            raise HTTPException(400, "cluster_id inválido")

    cursor = db.photos.find(query).sort("created_at", -1)
    docs = await cursor.to_list(2000)
    out = []
    for d in docs:
        if d.get("folder_id"):
            d["folder_id"] = str(d["folder_id"])
        for face in d.get("faces", []):
            if face.get("cluster_id"):
                face["cluster_id"] = str(face["cluster_id"])
            face.pop("descriptor", None)
        out.append(serialize_photo(d))
    return out


@api.get("/photos/{photo_id}", response_model=PhotoOut)
async def get_photo(photo_id: str, current=Depends(get_current_user)):
    try:
        oid = ObjectId(photo_id)
    except Exception:
        raise HTTPException(400, "ID inválido")
    d = await db.photos.find_one({"_id": oid, "user_id": current["_id"]})
    if not d:
        raise HTTPException(404, "Foto não encontrada")
    if d.get("folder_id"):
        d["folder_id"] = str(d["folder_id"])
    for face in d.get("faces", []):
        if face.get("cluster_id"):
            face["cluster_id"] = str(face["cluster_id"])
        face.pop("descriptor", None)
    return serialize_photo(d)


@api.patch("/photos/{photo_id}/folder", response_model=PhotoOut)
async def assign_photo_folder(photo_id: str, payload: AssignFolderIn, current=Depends(get_current_user)):
    try:
        oid = ObjectId(photo_id)
    except Exception:
        raise HTTPException(400, "ID inválido")

    new_folder = None
    if payload.folder_id:
        try:
            new_folder = ObjectId(payload.folder_id)
        except Exception:
            raise HTTPException(400, "folder_id inválido")
        if not await db.folders.find_one({"_id": new_folder, "user_id": current["_id"]}):
            raise HTTPException(404, "Pasta não encontrada")

    res = await db.photos.update_one(
        {"_id": oid, "user_id": current["_id"]},
        {"$set": {"folder_id": new_folder}},
    )
    if res.matched_count == 0:
        raise HTTPException(404, "Foto não encontrada")
    d = await db.photos.find_one({"_id": oid})
    if d.get("folder_id"):
        d["folder_id"] = str(d["folder_id"])
    for face in d.get("faces", []):
        if face.get("cluster_id"):
            face["cluster_id"] = str(face["cluster_id"])
        face.pop("descriptor", None)
    return serialize_photo(d)


@api.delete("/photos/{photo_id}")
async def delete_photo(photo_id: str, current=Depends(get_current_user)):
    try:
        oid = ObjectId(photo_id)
    except Exception:
        raise HTTPException(400, "ID inválido")
    # Decrement cluster counts
    doc = await db.photos.find_one({"_id": oid, "user_id": current["_id"]})
    if not doc:
        raise HTTPException(404, "Foto não encontrada")
    for face in doc.get("faces", []):
        cid = face.get("cluster_id")
        if cid:
            await db.clusters.update_one({"_id": cid}, {"$inc": {"face_count": -1}})
    await db.clusters.delete_many({"user_id": current["_id"], "face_count": {"$lte": 0}})
    await db.photos.delete_one({"_id": oid})
    return {"success": True}


# ------------------------------------------------------------------------------------
# Routes — Folders
# ------------------------------------------------------------------------------------
@api.post("/folders", response_model=FolderOut)
async def create_folder(payload: FolderIn, current=Depends(get_current_user)):
    doc = {
        "user_id": current["_id"],
        "name": payload.name.strip(),
        "description": (payload.description or "").strip() or None,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    res = await db.folders.insert_one(doc)
    doc["_id"] = res.inserted_id
    return serialize_folder(doc, 0)


@api.get("/folders", response_model=List[FolderOut])
async def list_folders(current=Depends(get_current_user)):
    docs = await db.folders.find({"user_id": current["_id"]}).sort("created_at", -1).to_list(500)
    out = []
    for d in docs:
        count = await db.photos.count_documents({"user_id": current["_id"], "folder_id": d["_id"]})
        out.append(serialize_folder(d, count))
    return out


@api.patch("/folders/{folder_id}", response_model=FolderOut)
async def rename_folder(folder_id: str, payload: FolderIn, current=Depends(get_current_user)):
    try:
        oid = ObjectId(folder_id)
    except Exception:
        raise HTTPException(400, "ID inválido")
    res = await db.folders.update_one(
        {"_id": oid, "user_id": current["_id"]},
        {"$set": {"name": payload.name.strip(),
                  "description": (payload.description or "").strip() or None}},
    )
    if res.matched_count == 0:
        raise HTTPException(404, "Pasta não encontrada")
    d = await db.folders.find_one({"_id": oid})
    count = await db.photos.count_documents({"user_id": current["_id"], "folder_id": oid})
    return serialize_folder(d, count)


@api.delete("/folders/{folder_id}")
async def delete_folder(folder_id: str, current=Depends(get_current_user)):
    try:
        oid = ObjectId(folder_id)
    except Exception:
        raise HTTPException(400, "ID inválido")
    # Unassign photos
    await db.photos.update_many(
        {"user_id": current["_id"], "folder_id": oid},
        {"$set": {"folder_id": None}},
    )
    res = await db.folders.delete_one({"_id": oid, "user_id": current["_id"]})
    if res.deleted_count == 0:
        raise HTTPException(404, "Pasta não encontrada")
    return {"success": True}


# ------------------------------------------------------------------------------------
# Routes — Face Clusters
# ------------------------------------------------------------------------------------
@api.get("/clusters", response_model=List[ClusterOut])
async def list_clusters(current=Depends(get_current_user)):
    docs = await db.clusters.find(
        {"user_id": current["_id"], "face_count": {"$gt": 0}}
    ).sort("face_count", -1).to_list(500)
    return [serialize_cluster(d) for d in docs]


@api.patch("/clusters/{cluster_id}", response_model=ClusterOut)
async def rename_cluster(cluster_id: str, payload: RenameIn, current=Depends(get_current_user)):
    try:
        oid = ObjectId(cluster_id)
    except Exception:
        raise HTTPException(400, "ID inválido")
    res = await db.clusters.update_one(
        {"_id": oid, "user_id": current["_id"]},
        {"$set": {"name": payload.name.strip()}},
    )
    if res.matched_count == 0:
        raise HTTPException(404, "Grupo não encontrado")
    d = await db.clusters.find_one({"_id": oid})
    return serialize_cluster(d)


# ------------------------------------------------------------------------------------
# Routes — Stats
# ------------------------------------------------------------------------------------
@api.get("/stats")
async def stats(current=Depends(get_current_user)):
    uid = current["_id"]
    photo_count = await db.photos.count_documents({"user_id": uid})
    folder_count = await db.folders.count_documents({"user_id": uid})
    cluster_count = await db.clusters.count_documents({"user_id": uid, "face_count": {"$gt": 0}})
    face_pipeline = [
        {"$match": {"user_id": uid}},
        {"$project": {"n": {"$size": {"$ifNull": ["$faces", []]}}}},
        {"$group": {"_id": None, "total": {"$sum": "$n"}}},
    ]
    agg = await db.photos.aggregate(face_pipeline).to_list(1)
    face_count = agg[0]["total"] if agg else 0
    return {
        "photos": photo_count,
        "folders": folder_count,
        "people": cluster_count,
        "faces_detected": face_count,
    }


# ------------------------------------------------------------------------------------
# Startup — indexes & admin seed
# ------------------------------------------------------------------------------------
@app.on_event("startup")
async def on_startup():
    await db.users.create_index("email", unique=True)
    await db.users.create_index("cpf", unique=True)
    await db.login_attempts.create_index("identifier")
    await db.photos.create_index([("user_id", 1), ("created_at", -1)])
    await db.folders.create_index([("user_id", 1), ("created_at", -1)])
    await db.clusters.create_index([("user_id", 1), ("face_count", -1)])

    admin_email = os.environ.get("ADMIN_EMAIL", "admin@faceorg.com")
    admin_password = os.environ.get("ADMIN_PASSWORD", "Admin@123")
    existing = await db.users.find_one({"email": admin_email.lower()})
    if not existing:
        await db.users.insert_one({
            "name": "Administrador",
            "email": admin_email.lower(),
            "cpf": "00000000000",
            "phone": "00000000000",
            "password_hash": hash_password(admin_password),
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info("Admin seed criado: %s", admin_email)
    elif not verify_password(admin_password, existing.get("password_hash", "")):
        await db.users.update_one(
            {"_id": existing["_id"]},
            {"$set": {"password_hash": hash_password(admin_password)}},
        )
        logger.info("Admin senha atualizada: %s", admin_email)


@app.on_event("shutdown")
async def on_shutdown():
    client.close()


app.include_router(api)
