import requests
import sys
import json
from datetime import datetime, timezone

class StudentActivityAPITester:
    def __init__(self, base_url="https://eduportfolio-2.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tokens = {}  # Store tokens for different users
        self.users = {}   # Store user data
        self.tests_run = 0
        self.tests_passed = 0
        self.activities = {}  # Store created activities

    def run_test(self, name, method, endpoint, expected_status, data=None, token=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if token:
            test_headers['Authorization'] = f'Bearer {token}'
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json()
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Error: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_user_registration(self, role, email_suffix=""):
        """Test user registration for different roles"""
        timestamp = datetime.now().strftime('%H%M%S')
        user_data = {
            "email": f"test_{role}_{timestamp}{email_suffix}@example.com",
            "password": "TestPass123!",
            "full_name": f"Test {role.title()} User",
            "role": role,
            "department": "Computer Science"
        }
        
        if role == "student":
            user_data["student_id"] = f"STU{timestamp}"

        success, response = self.run_test(
            f"Register {role.title()} User",
            "POST",
            "auth/register",
            200,
            data=user_data
        )
        
        if success:
            self.users[role] = {**user_data, **response}
            return True
        return False

    def test_user_login(self, role):
        """Test user login"""
        if role not in self.users:
            print(f"❌ No {role} user registered for login test")
            return False

        login_data = {
            "email": self.users[role]["email"],
            "password": self.users[role]["password"]
        }

        success, response = self.run_test(
            f"Login {role.title()} User",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        if success and 'access_token' in response:
            self.tokens[role] = response['access_token']
            return True
        return False

    def test_get_current_user(self, role):
        """Test getting current user profile"""
        if role not in self.tokens:
            print(f"❌ No token for {role} user")
            return False

        success, response = self.run_test(
            f"Get {role.title()} Profile",
            "GET",
            "users/me",
            200,
            token=self.tokens[role]
        )
        return success

    def test_dashboard_stats(self, role):
        """Test dashboard stats endpoint"""
        if role not in self.tokens:
            print(f"❌ No token for {role} user")
            return False

        success, response = self.run_test(
            f"Get {role.title()} Dashboard Stats",
            "GET",
            "dashboard/stats",
            200,
            token=self.tokens[role]
        )
        
        if success:
            print(f"   Stats: {response}")
        return success

    def test_create_activity(self):
        """Test creating an activity as student"""
        if "student" not in self.tokens:
            print("❌ No student token for activity creation")
            return False

        activity_data = {
            "title": "Test Research Project",
            "description": "This is a comprehensive research project on machine learning applications in education. The project involved data collection, analysis, and presentation of findings.",
            "activity_type": "research",
            "hours": 40,
            "points": 50,
            "event_date": datetime.now(timezone.utc).isoformat()
        }

        success, response = self.run_test(
            "Create Activity (Student)",
            "POST",
            "activities",
            200,
            data=activity_data,
            token=self.tokens["student"]
        )
        
        if success and 'id' in response:
            self.activities['test_activity'] = response
            return True
        return False

    def test_get_activities(self, role):
        """Test getting activities for different roles"""
        if role not in self.tokens:
            print(f"❌ No token for {role} user")
            return False

        success, response = self.run_test(
            f"Get Activities ({role.title()})",
            "GET",
            "activities",
            200,
            token=self.tokens[role]
        )
        
        if success:
            print(f"   Found {len(response)} activities")
        return success

    def test_get_pending_activities(self, role):
        """Test getting pending activities (faculty/admin only)"""
        if role not in self.tokens:
            print(f"❌ No token for {role} user")
            return False

        if role == "student":
            # Students should get 403 for this endpoint
            success, response = self.run_test(
                f"Get Pending Activities (Student - Should Fail)",
                "GET",
                "activities/pending",
                403,
                token=self.tokens[role]
            )
            return success
        else:
            success, response = self.run_test(
                f"Get Pending Activities ({role.title()})",
                "GET",
                "activities/pending",
                200,
                token=self.tokens[role]
            )
            
            if success:
                print(f"   Found {len(response)} pending activities")
            return success

    def test_update_activity(self, role):
        """Test updating activity status (faculty/admin only)"""
        if role not in self.tokens:
            print(f"❌ No token for {role} user")
            return False

        if 'test_activity' not in self.activities:
            print("❌ No test activity to update")
            return False

        activity_id = self.activities['test_activity']['id']
        
        if role == "student":
            # Students should get 403 for this endpoint
            success, response = self.run_test(
                f"Update Activity (Student - Should Fail)",
                "PUT",
                f"activities/{activity_id}",
                403,
                data={"status": "approved", "faculty_feedback": "Great work!"},
                token=self.tokens[role]
            )
            return success
        else:
            success, response = self.run_test(
                f"Update Activity ({role.title()})",
                "PUT",
                f"activities/{activity_id}",
                200,
                data={"status": "approved", "faculty_feedback": "Excellent research work!"},
                token=self.tokens[role]
            )
            return success

    def test_role_based_access(self):
        """Test role-based access control"""
        print("\n🔐 Testing Role-Based Access Control...")
        
        # Test admin-only endpoint with different roles
        for role in ["student", "faculty"]:
            if role in self.tokens:
                success, response = self.run_test(
                    f"Get All Users ({role.title()} - Should Fail)",
                    "GET",
                    "users",
                    403,
                    token=self.tokens[role]
                )
                if not success:
                    print(f"❌ {role.title()} should be denied access to admin endpoint")

        # Test admin access
        if "admin" in self.tokens:
            success, response = self.run_test(
                "Get All Users (Admin)",
                "GET",
                "users",
                200,
                token=self.tokens["admin"]
            )
            if success:
                print(f"   Found {len(response)} users")

def main():
    print("🚀 Starting Student Activity Management System API Tests")
    print("=" * 60)
    
    tester = StudentActivityAPITester()
    
    # Test user registration for all roles
    print("\n📝 Testing User Registration...")
    roles = ["student", "faculty", "admin"]
    for role in roles:
        if not tester.test_user_registration(role):
            print(f"❌ {role.title()} registration failed, stopping tests")
            return 1

    # Test user login for all roles
    print("\n🔑 Testing User Login...")
    for role in roles:
        if not tester.test_user_login(role):
            print(f"❌ {role.title()} login failed, stopping tests")
            return 1

    # Test user profile endpoints
    print("\n👤 Testing User Profile Endpoints...")
    for role in roles:
        tester.test_get_current_user(role)

    # Test dashboard stats
    print("\n📊 Testing Dashboard Stats...")
    for role in roles:
        tester.test_dashboard_stats(role)

    # Test activity creation (student only)
    print("\n📚 Testing Activity Management...")
    if not tester.test_create_activity():
        print("❌ Activity creation failed")

    # Test getting activities for all roles
    for role in roles:
        tester.test_get_activities(role)

    # Test pending activities endpoint
    for role in roles:
        tester.test_get_pending_activities(role)

    # Test activity updates
    for role in roles:
        tester.test_update_activity(role)

    # Test role-based access control
    tester.test_role_based_access()

    # Print final results
    print("\n" + "=" * 60)
    print(f"📊 Final Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print(f"❌ {tester.tests_run - tester.tests_passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())