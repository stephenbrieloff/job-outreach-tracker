#!/usr/bin/env python3
"""
Setup script for Networking CRM System
Installs dependencies, sets up the database, and configures the system.
"""

import subprocess
import sys
import os
from pathlib import Path

def install_package(package_name: str) -> bool:
    """Install a Python package using pip."""
    try:
        subprocess.check_call([sys.executable, '-m', 'pip', 'install', package_name])
        return True
    except subprocess.CalledProcessError:
        return False

def check_dependencies():
    """Check and install required dependencies."""
    print("🔍 Checking dependencies...")
    
    required_packages = [
        'tabulate',  # For pretty table formatting
        'schedule',  # For notification scheduling
    ]
    
    optional_packages = [
        'win10toast',  # For Windows notifications (optional)
    ]
    
    missing_packages = []
    
    for package in required_packages:
        try:
            __import__(package)
            print(f"  ✅ {package} - installed")
        except ImportError:
            print(f"  ❌ {package} - missing")
            missing_packages.append(package)
    
    if missing_packages:
        print(f"\n📦 Installing missing packages: {', '.join(missing_packages)}")
        
        for package in missing_packages:
            print(f"Installing {package}...")
            if install_package(package):
                print(f"  ✅ {package} installed successfully")
            else:
                print(f"  ❌ Failed to install {package}")
                return False
    
    # Try to install optional packages
    for package in optional_packages:
        try:
            __import__(package.replace('-', '_'))
        except ImportError:
            if sys.platform.startswith('win'):
                print(f"Installing optional package {package} for Windows...")
                install_package(package)
    
    print("✅ Dependencies check complete!\n")
    return True

def setup_database():
    """Initialize the database."""
    print("🗄️  Setting up database...")
    
    try:
        from database import NetworkingDB
        db = NetworkingDB()
        print("  ✅ Database initialized successfully")
        return True
    except Exception as e:
        print(f"  ❌ Database setup failed: {e}")
        return False

def create_executable_script():
    """Create an executable script for easy CLI access."""
    print("🔧 Creating executable script...")
    
    script_content = '''#!/usr/bin/env python3
import sys
import os

# Add the script directory to Python path
script_dir = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, script_dir)

# Import and run the CLI
from network import main

if __name__ == '__main__':
    main()
'''
    
    try:
        # Create the executable script
        script_path = Path('network_crm')
        with open(script_path, 'w') as f:
            f.write(script_content)
        
        # Make it executable on Unix-like systems
        if os.name != 'nt':
            os.chmod(script_path, 0o755)
        
        print(f"  ✅ Executable script created: {script_path.absolute()}")
        print(f"  💡 You can now run: ./{script_path}")
        return True
    except Exception as e:
        print(f"  ❌ Failed to create executable script: {e}")
        return False

def setup_notifications():
    """Test and configure notifications."""
    print("🔔 Setting up notifications...")
    
    try:
        from notifier import NotificationManager
        notifier = NotificationManager()
        
        # Test system notifications
        success = notifier.send_test_notification()
        if success:
            print("  ✅ System notifications working!")
        else:
            print("  ⚠️  System notifications may not work on this platform")
        
        return True
    except Exception as e:
        print(f"  ❌ Notification setup failed: {e}")
        return False

def create_sample_data():
    """Create sample contacts for demonstration."""
    print("📋 Would you like to add sample contacts for testing? (y/n): ", end='')
    response = input().strip().lower()
    
    if response == 'y':
        print("📝 Creating sample contacts...")
        
        try:
            from contact_manager import ContactManager
            manager = ContactManager()
            
            sample_contacts = [
                {
                    'name': 'Alice Johnson',
                    'email': 'alice@techcorp.com',
                    'company': 'TechCorp',
                    'position': 'Senior Developer',
                    'relationship_type': 'colleague',
                    'relationship_strength': 3,
                    'notes': 'Met at Python conference. Working on ML projects.',
                    'tags': 'python, machine-learning, conference'
                },
                {
                    'name': 'Bob Smith',
                    'email': 'bob@startupxyz.com',
                    'company': 'StartupXYZ',
                    'position': 'CTO',
                    'relationship_type': 'professional',
                    'relationship_strength': 2,
                    'notes': 'Potential mentor. Very experienced in scaling teams.',
                    'tags': 'startup, leadership, mentor'
                },
                {
                    'name': 'Carol Davis',
                    'email': 'carol.davis@consulting.com',
                    'company': 'Davis Consulting',
                    'position': 'Principal Consultant',
                    'relationship_type': 'client',
                    'relationship_strength': 4,
                    'notes': 'Long-term client. Interested in automation solutions.',
                    'tags': 'consulting, automation, client'
                }
            ]
            
            for contact_data in sample_contacts:
                contact_id = manager.add_contact(**contact_data)
                print(f"  ✅ Added {contact_data['name']} (ID: {contact_id})")
            
            print("  🎉 Sample contacts created successfully!")
            
        except Exception as e:
            print(f"  ❌ Failed to create sample contacts: {e}")

def show_getting_started():
    """Show getting started instructions."""
    print("\n" + "="*60)
    print("🎉 NETWORKING CRM SETUP COMPLETE!")
    print("="*60)
    print("""
📚 QUICK START GUIDE:

1. Add your first contact:
   python network.py add -i

2. View daily reminders:
   python network.py reminders

3. Log a conversation:
   python network.py log -i

4. Search contacts:
   python network.py search --query "tech"

5. View analytics:
   python network.py analytics

6. Set up automated notifications:
   python notifier.py --daemon

📖 FULL COMMAND REFERENCE:

• network.py add [--name "Name"] [--company "Company"] [--email "email"] [-i]
• network.py log [--contact-id ID] [--topic "Topic"] [-i]
• network.py reminders [--date YYYY-MM-DD]
• network.py search [--query "search"] [--company "Company"] [--overdue]
• network.py contact <ID>
• network.py complete <reminder_id>
• network.py analytics
• network.py overdue

🔔 NOTIFICATIONS:

• notifier.py --test          # Test notifications
• notifier.py --daemon        # Run notification daemon
• notifier.py --morning       # Morning digest
• notifier.py --evening       # Evening summary

💡 PRO TIPS:

• Use the interactive mode (-i) for easier data entry
• Set up the notification daemon to run at startup
• Review your analytics weekly to improve networking habits
• Use tags to categorize your contacts effectively

🚀 Ready to never forget a follow-up again!
""")

def main():
    """Main setup function."""
    print("🚀 Welcome to Networking CRM Setup!")
    print("This will help you set up your personal networking system.\n")
    
    # Check Python version
    if sys.version_info < (3, 7):
        print("❌ Python 3.7+ is required. Please upgrade Python.")
        return False
    
    success = True
    
    # Install dependencies
    if not check_dependencies():
        success = False
    
    # Setup database
    if success and not setup_database():
        success = False
    
    # Create executable script
    if success:
        create_executable_script()
    
    # Setup notifications
    if success:
        setup_notifications()
    
    # Create sample data
    if success:
        create_sample_data()
    
    if success:
        show_getting_started()
        return True
    else:
        print("❌ Setup completed with errors. Please check the output above.")
        return False

if __name__ == '__main__':
    main()
