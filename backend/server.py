from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
from passlib.context import CryptContext
import hashlib

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()
SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'f7ae7cf3e26e5a2e4f73a8b838a17dc3398a8ebe05cb6748e47d782e790677ae')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

# Create the main app without a prefix
app = FastAPI(title="Student Activity Management System")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Enums and Constants
USER_ROLES = ["student", "faculty", "admin"]
ACTIVITY_STATUS = ["pending", "approved", "rejected", "completed"]
ACTIVITY_TYPES = ["academic", "extracurricular", "research", "volunteer", "internship", "project"]

# Models
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    password: str
    full_name: str
    role: str  # student, faculty, admin
    department: Optional[str] = None
    student_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    email: str
    password: str
    full_name: str
    role: str
    department: Optional[str] = None
    student_id: Optional[str] = None

class UserLogin(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    full_name: str
    role: str
    department: Optional[str] = None
    student_id: Optional[str] = None
    created_at: datetime

class Activity(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: str
    activity_type: str
    student_id: str
    student_name: str
    student_department: Optional[str] = None
    hours: Optional[int] = 0
    points: Optional[int] = 0
    status: str = "pending"
    faculty_feedback: Optional[str] = None
    approved_by: Optional[str] = None
    approved_at: Optional[datetime] = None
    submission_date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    event_date: Optional[datetime] = None
    attachments: Optional[List[str]] = []

class ActivityCreate(BaseModel):
    title: str
    description: str
    activity_type: str
    hours: Optional[int] = 0
    points: Optional[int] = 0
    event_date: Optional[datetime] = None
    attachments: Optional[List[str]] = []

class ActivityUpdate(BaseModel):
    status: str
    faculty_feedback: Optional[str] = None

class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

# Helper Functions
def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
    except jwt.PyJWTError:
        raise credentials_exception
    
    user = await db.users.find_one({"email": email})
    if user is None:
        raise credentials_exception
    return UserResponse(**user)

def require_role(required_roles: List[str]):
    def role_checker(current_user: UserResponse = Depends(get_current_user)):
        if current_user.role not in required_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions"
            )
        return current_user
    return role_checker

# Authentication Routes
@api_router.post("/auth/register", response_model=UserResponse)
async def register_user(user: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    if user.role not in USER_ROLES:
        raise HTTPException(status_code=400, detail="Invalid role")
    
    hashed_password = get_password_hash(user.password)
    user_dict = user.dict()
    user_dict["password"] = hashed_password
    user_obj = User(**user_dict)
    
    await db.users.insert_one(user_obj.dict())
    return UserResponse(**user_obj.dict())

@api_router.post("/auth/login", response_model=Token)
async def login_user(user_credentials: UserLogin):
    user = await db.users.find_one({"email": user_credentials.email})
    if not user or not verify_password(user_credentials.password, user["password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user["email"]}, expires_delta=access_token_expires
    )
    
    return Token(
        access_token=access_token,
        token_type="bearer",
        user=UserResponse(**user)
    )

# User Management Routes
@api_router.get("/users", response_model=List[UserResponse])
async def get_users(current_user: UserResponse = Depends(require_role(["admin"]))):
    users = await db.users.find().to_list(1000)
    return [UserResponse(**user) for user in users]

@api_router.get("/users/me", response_model=UserResponse)
async def get_current_user_profile(current_user: UserResponse = Depends(get_current_user)):
    return current_user

# Activity Routes
@api_router.post("/activities", response_model=Activity)
async def create_activity(
    activity: ActivityCreate,
    current_user: UserResponse = Depends(require_role(["student"]))
):
    activity_dict = activity.dict()
    activity_dict["student_id"] = current_user.id
    activity_dict["student_name"] = current_user.full_name
    activity_dict["student_department"] = current_user.department
    activity_obj = Activity(**activity_dict)
    
    await db.activities.insert_one(activity_obj.dict())
    return activity_obj

@api_router.get("/activities", response_model=List[Activity])
async def get_activities(current_user: UserResponse = Depends(get_current_user)):
    if current_user.role == "student":
        activities = await db.activities.find({"student_id": current_user.id}).to_list(1000)
    elif current_user.role == "faculty":
        activities = await db.activities.find({"student_department": current_user.department}).to_list(1000)
    else:  # admin
        activities = await db.activities.find().to_list(1000)
    
    return [Activity(**activity) for activity in activities]

@api_router.get("/activities/pending", response_model=List[Activity])
async def get_pending_activities(
    current_user: UserResponse = Depends(require_role(["faculty", "admin"]))
):
    if current_user.role == "faculty":
        activities = await db.activities.find({"status": "pending", "student_department": current_user.department}).to_list(1000)
    else:  # admin
        activities = await db.activities.find({"status": "pending"}).to_list(1000)
    return [Activity(**activity) for activity in activities]

@api_router.put("/activities/{activity_id}", response_model=Activity)
async def update_activity(
    activity_id: str,
    activity_update: ActivityUpdate,
    current_user: UserResponse = Depends(require_role(["faculty", "admin"]))
):
    activity = await db.activities.find_one({"id": activity_id})
    if not activity:
        raise HTTPException(status_code=404, detail="Activity not found")
    
    # Enforce faculty departmental boundaries
    if current_user.role == "faculty" and activity.get("student_department") != current_user.department:
        raise HTTPException(status_code=403, detail="You can only review activities from your own department")
    
    update_data = activity_update.dict(exclude_unset=True)
    if activity_update.status == "approved":
        update_data["approved_by"] = current_user.full_name
        update_data["approved_at"] = datetime.now(timezone.utc)
    
    await db.activities.update_one(
        {"id": activity_id},
        {"$set": update_data}
    )
    
    updated_activity = await db.activities.find_one({"id": activity_id})
    return Activity(**updated_activity)

# Dashboard Stats Routes
@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: UserResponse = Depends(get_current_user)):
    if current_user.role == "student":
        # Student stats
        total_activities = await db.activities.count_documents({"student_id": current_user.id})
        approved_activities = await db.activities.count_documents({
            "student_id": current_user.id, 
            "status": "approved"
        })
        pending_activities = await db.activities.count_documents({
            "student_id": current_user.id, 
            "status": "pending"
        })
        
        # Calculate total points
        activities = await db.activities.find({
            "student_id": current_user.id, 
            "status": "approved"
        }).to_list(1000)
        total_points = sum(activity.get("points", 0) for activity in activities)
        
        # Aggregate points by category (Radar Chart)
        points_by_category = []
        for cat in ACTIVITY_TYPES:
            cat_points = sum(activity.get("points", 0) for activity in activities if activity.get("activity_type") == cat)
            points_by_category.append({"subject": cat.capitalize(), "A": cat_points, "fullMark": 100})
            
        # Aggregate points by month (Area Chart)
        months_abbrev = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
        points_by_month = [{"name": m, "points": 0} for m in months_abbrev]
        for activity in activities:
            date_to_use = activity.get("approved_at") or activity.get("submission_date")
            if date_to_use:
                if isinstance(date_to_use, str):
                    try:
                        dt = datetime.fromisoformat(date_to_use.replace("Z", "+00:00"))
                    except:
                        dt = None
                else:
                    dt = date_to_use
                if dt:
                    month_idx = dt.month - 1
                    points_by_month[month_idx]["points"] += activity.get("points", 0)
        
        return {
            "total_activities": total_activities,
            "approved_activities": approved_activities,
            "pending_activities": pending_activities,
            "total_points": total_points,
            "points_by_category": points_by_category,
            "points_by_month": points_by_month,
            "role": "student"
        }
    
    elif current_user.role == "faculty":
        # Faculty stats (limited to department!)
        total_students = await db.users.count_documents({"role": "student", "department": current_user.department})
        pending_approvals = await db.activities.count_documents({"status": "pending", "student_department": current_user.department})
        approved_today = await db.activities.count_documents({
            "status": "approved",
            "student_department": current_user.department,
            "approved_at": {"$gte": datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)}
        })
        
        # Aggregate departmental category points for analytics
        activities = await db.activities.find({
            "student_department": current_user.department, 
            "status": "approved"
        }).to_list(1000)
        points_by_category = []
        for cat in ACTIVITY_TYPES:
            cat_points = sum(activity.get("points", 0) for activity in activities if activity.get("activity_type") == cat)
            points_by_category.append({"category": cat.capitalize(), "points": cat_points})
            
        return {
            "total_students": total_students,
            "pending_approvals": pending_approvals,
            "approved_today": approved_today,
            "points_by_category": points_by_category,
            "role": "faculty"
        }
    
    else:  # admin
        # Admin stats
        total_users = await db.users.count_documents({})
        total_students = await db.users.count_documents({"role": "student"})
        total_faculty = await db.users.count_documents({"role": "faculty"})
        total_activities = await db.activities.count_documents({})
        
        # Count activities by department
        departments = ["Computer Science", "Information Technology", "Electrical", "Mechanical", "Civil"]
        dept_stats = []
        for dept in departments:
            count = await db.activities.count_documents({"student_department": dept})
            dept_stats.append({"department": dept, "count": count})
            
        return {
            "total_users": total_users,
            "total_students": total_students,
            "total_faculty": total_faculty,
            "total_activities": total_activities,
            "dept_stats": dept_stats,
            "role": "admin"
        }

# Leaderboard Route
@api_router.get("/leaderboard")
async def get_leaderboard(
    department: Optional[str] = None,
    limit: int = 10,
    current_user: UserResponse = Depends(get_current_user)
):
    match_stage = {"status": "approved"}
    if department:
        match_stage["student_department"] = department
        
    pipeline = [
        {"$match": match_stage},
        {
            "$group": {
                "_id": "$student_id",
                "student_name": {"$first": "$student_name"},
                "student_department": {"$first": "$student_department"},
                "total_points": {"$sum": "$points"},
                "activity_count": {"$sum": 1}
            }
        },
        {"$sort": {"total_points": -1}},
        {"$limit": limit}
    ]
    
    leaderboard = await db.activities.aggregate(pipeline).to_list(limit)
    for i, entry in enumerate(leaderboard):
        entry["rank"] = i + 1
        entry["student_id"] = entry["_id"]
        del entry["_id"]
        
    return leaderboard

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()