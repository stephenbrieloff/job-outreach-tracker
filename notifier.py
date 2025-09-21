#!/usr/bin/env python3
"""
Notification System for Networking CRM
Sends automated reminders via system notifications, email, and daily digest.
"""

import subprocess
import platform
import smtplib
import os
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from datetime import datetime, timedelta
from typing import List, Dict, Any
from contact_manager import ContactManager
import json
import schedule
import time

class NotificationManager:
    def __init__(self, db_path: str = "networking_crm.db"):
        self.manager = ContactManager(db_path)
        self.platform = platform.system().lower()
    
    def send_system_notification(self, title: str, message: str, urgency: str = "normal") -> bool:
        """Send a system notification based on the platform."""
        try:
            if self.platform == "darwin":  # macOS
                script = f'''
                display notification "{message}" with title "{title}"
                '''
                subprocess.run(["osascript", "-e", script], check=True)
                return True
                
            elif self.platform == "linux":
                subprocess.run([
                    "notify-send", 
                    f"--urgency={urgency}",
                    title, 
                    message
                ], check=True)
                return True
                
            elif self.platform == "windows":
                # Use Windows toast notifications
                try:
                    import win10toast
                    toaster = win10toast.ToastNotifier()
                    toaster.show_toast(title, message, duration=10)
                    return True
                except ImportError:
                    print(f"Windows toast notifications require 'win10toast' package")
                    return False
            
        except subprocess.CalledProcessError as e:
            print(f"Failed to send notification: {e}")
            return False
        except Exception as e:
            print(f"Notification error: {e}")
            return False
        
        return False
    
    def check_daily_reminders(self) -> Dict[str, Any]:
        """Check for today's reminders and categorize them."""
        reminders = self.manager.get_daily_reminders()
        
        if not reminders:
            return {'total': 0, 'overdue': [], 'today': [], 'urgent': []}
        
        today = datetime.now().date()
        overdue = []
        today_due = []
        urgent = []
        
        for reminder in reminders:
            reminder_date = datetime.strptime(reminder['reminder_date'], '%Y-%m-%d').date()
            
            # Check if urgent based on conversation context
            is_urgent = False
            if reminder.get('last_conversation'):
                topic = reminder['last_conversation'].get('topic', '').lower()
                urgent_keywords = ['urgent', 'asap', 'deadline', 'interview', 'offer', 'decision']
                is_urgent = any(keyword in topic for keyword in urgent_keywords)
            
            if reminder_date < today:
                overdue.append(reminder)
                if is_urgent:
                    urgent.append(reminder)
            elif reminder_date == today:
                today_due.append(reminder)
                if is_urgent:
                    urgent.append(reminder)
        
        return {
            'total': len(reminders),
            'overdue': overdue,
            'today': today_due,
            'urgent': urgent
        }
    
    def send_daily_digest(self, time_of_day: str = "morning") -> bool:
        """Send a daily digest of networking reminders."""
        reminder_data = self.check_daily_reminders()
        
        if reminder_data['total'] == 0:
            # Send positive reinforcement message
            if time_of_day == "morning":
                self.send_system_notification(
                    "🎉 Networking On Track!", 
                    "No follow-ups due today. Great job staying connected!",
                    "low"
                )
            return True
        
        # Compose notification message
        overdue_count = len(reminder_data['overdue'])
        today_count = len(reminder_data['today'])
        urgent_count = len(reminder_data['urgent'])
        
        if time_of_day == "morning":
            title = "🌅 Daily Networking Digest"
            if overdue_count > 0:
                message = f"Good morning! You have {overdue_count} overdue and {today_count} follow-ups due today."
                urgency = "critical" if urgent_count > 0 else "normal"
            else:
                message = f"Good morning! You have {today_count} follow-ups scheduled for today."
                urgency = "normal"
        
        elif time_of_day == "evening":
            title = "🌙 Evening Networking Check"
            completed_today = self._count_completed_today()
            message = f"Today: {completed_today} completed, {today_count + overdue_count} remaining."
            urgency = "low"
        
        else:  # Midday check
            title = "☀️ Midday Networking Check"
            if urgent_count > 0:
                message = f"⚠️ {urgent_count} urgent follow-ups need attention!"
                urgency = "critical"
            else:
                message = f"{overdue_count + today_count} follow-ups pending."
                urgency = "normal"
        
        return self.send_system_notification(title, message, urgency)
    
    def send_urgent_alerts(self) -> bool:
        """Send immediate alerts for urgent follow-ups."""
        reminder_data = self.check_daily_reminders()
        urgent_reminders = reminder_data['urgent']
        
        if not urgent_reminders:
            return True
        
        for reminder in urgent_reminders[:3]:  # Limit to 3 urgent alerts
            contact_name = reminder['name']
            company = reminder.get('company', '')
            
            if reminder.get('last_conversation'):
                topic = reminder['last_conversation']['topic']
                message = f"Urgent follow-up with {contact_name} ({company}) about: {topic[:50]}..."
            else:
                message = f"Urgent follow-up needed with {contact_name} ({company})"
            
            self.send_system_notification(
                "🚨 Urgent Follow-up", 
                message,
                "critical"
            )
        
        return True
    
    def send_overdue_alert(self) -> bool:
        """Send alert for overdue follow-ups."""
        overdue_contacts = self.manager.get_overdue_contacts()
        
        if not overdue_contacts:
            return True
        
        # Group by severity
        critical_overdue = [c for c in overdue_contacts if self._days_overdue(c) >= 14]
        moderate_overdue = [c for c in overdue_contacts if 7 <= self._days_overdue(c) < 14]
        
        if critical_overdue:
            self.send_system_notification(
                "🚨 Critical Overdue Follow-ups",
                f"{len(critical_overdue)} contacts overdue 2+ weeks. Check network overdue",
                "critical"
            )
        elif moderate_overdue:
            self.send_system_notification(
                "⚠️ Overdue Follow-ups",
                f"{len(moderate_overdue)} contacts overdue 1+ week",
                "normal"
            )
        elif overdue_contacts:
            self.send_system_notification(
                "📋 Follow-up Reminder",
                f"{len(overdue_contacts)} follow-ups are overdue",
                "low"
            )
        
        return True
    
    def send_weekly_summary(self) -> bool:
        """Send a weekly networking summary."""
        insights = self.manager.get_networking_insights()
        summary = insights['summary']
        
        # Calculate weekly stats
        week_start = datetime.now().date() - timedelta(days=7)
        
        # Get conversations from the past week
        # (This would require modifying the database query - simplified for now)
        weekly_conversations = max(0, summary['conversations_this_month'] - 5)  # Rough estimate
        
        title = "📊 Weekly Networking Summary"
        message = f"""This week: {weekly_conversations} conversations
Total network: {summary['total_contacts']} contacts
Overdue: {summary['overdue_followups']}"""
        
        # Add insights
        if insights['recommendations']:
            message += f"\n💡 {insights['recommendations'][0]['message'][:50]}..."
        
        return self.send_system_notification(title, message, "low")
    
    def setup_daily_schedule(self):
        """Set up scheduled notifications throughout the day."""
        # Morning digest at 9 AM
        schedule.every().day.at("09:00").do(self.send_daily_digest, "morning")
        
        # Midday check at 1 PM
        schedule.every().day.at("13:00").do(self.send_daily_digest, "midday")
        
        # Evening summary at 6 PM
        schedule.every().day.at("18:00").do(self.send_daily_digest, "evening")
        
        # Urgent alerts every 2 hours during work hours
        for hour in [10, 12, 14, 16]:
            schedule.every().day.at(f"{hour:02d}:00").do(self.send_urgent_alerts)
        
        # Overdue alerts every Monday at 9 AM
        schedule.every().monday.at("09:00").do(self.send_overdue_alert)
        
        # Weekly summary every Friday at 5 PM
        schedule.every().friday.at("17:00").do(self.send_weekly_summary)
    
    def run_notification_daemon(self):
        """Run the notification daemon in the background."""
        print("🔔 Networking notification daemon started...")
        print("📅 Scheduled notifications:")
        print("  • 9:00 AM - Daily morning digest")
        print("  • 1:00 PM - Midday check")
        print("  • 6:00 PM - Evening summary")
        print("  • Every 2 hours (work hours) - Urgent alerts")
        print("  • Mondays 9:00 AM - Overdue alerts")
        print("  • Fridays 5:00 PM - Weekly summary")
        print("\nPress Ctrl+C to stop...")
        
        self.setup_daily_schedule()
        
        try:
            while True:
                schedule.run_pending()
                time.sleep(60)  # Check every minute
        except KeyboardInterrupt:
            print("\n🔕 Notification daemon stopped.")
    
    def send_test_notification(self) -> bool:
        """Send a test notification to verify setup."""
        return self.send_system_notification(
            "✅ Networking CRM Test", 
            "Notifications are working! You'll get daily reminders about follow-ups.",
            "low"
        )
    
    def _count_completed_today(self) -> int:
        """Count reminders completed today."""
        # This would require a database query - simplified for now
        return 0
    
    def _days_overdue(self, contact: Dict[str, Any]) -> int:
        """Calculate days overdue for a contact."""
        if not contact.get('next_follow_up'):
            return 0
        
        due_date = datetime.strptime(contact['next_follow_up'], '%Y-%m-%d').date()
        return (datetime.now().date() - due_date).days
    
    def send_email_digest(self, email: str, smtp_server: str = "smtp.gmail.com", 
                         smtp_port: int = 587, sender_email: str = "", 
                         sender_password: str = "") -> bool:
        """Send email digest of networking reminders."""
        if not all([email, sender_email, sender_password]):
            print("Email configuration incomplete. Skipping email digest.")
            return False
        
        try:
            reminder_data = self.check_daily_reminders()
            insights = self.manager.get_networking_insights()
            
            # Create HTML email content
            html_content = self._generate_email_html(reminder_data, insights)
            
            msg = MIMEMultipart('alternative')
            msg['Subject'] = f"Daily Networking Digest - {datetime.now().strftime('%B %d, %Y')}"
            msg['From'] = sender_email
            msg['To'] = email
            
            html_part = MIMEText(html_content, 'html')
            msg.attach(html_part)
            
            server = smtplib.SMTP(smtp_server, smtp_port)
            server.starttls()
            server.login(sender_email, sender_password)
            server.send_message(msg)
            server.quit()
            
            return True
            
        except Exception as e:
            print(f"Failed to send email digest: {e}")
            return False
    
    def _generate_email_html(self, reminder_data: Dict, insights: Dict) -> str:
        """Generate HTML content for email digest."""
        html = f"""
        <html>
        <body style="font-family: Arial, sans-serif; margin: 20px;">
            <h2 style="color: #2c3e50;">🤝 Daily Networking Digest</h2>
            <p style="color: #7f8c8d;">{datetime.now().strftime('%A, %B %d, %Y')}</p>
            
            <div style="background-color: #ecf0f1; padding: 15px; border-radius: 5px; margin: 20px 0;">
                <h3 style="color: #34495e;">📋 Today's Reminders</h3>
                <ul>
                    <li><strong>{len(reminder_data['today'])}</strong> follow-ups due today</li>
                    <li><strong>{len(reminder_data['overdue'])}</strong> overdue follow-ups</li>
                    <li><strong>{len(reminder_data['urgent'])}</strong> urgent items</li>
                </ul>
            </div>
            
            <div style="background-color: #e8f8f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
                <h3 style="color: #27ae60;">📊 Network Summary</h3>
                <ul>
                    <li><strong>{insights['summary']['total_contacts']}</strong> total contacts</li>
                    <li><strong>{insights['summary']['conversations_this_month']}</strong> conversations this month</li>
                </ul>
            </div>
        """
        
        if reminder_data['today'] or reminder_data['overdue']:
            html += "<h3 style='color: #e74c3c;'>⚡ Action Required</h3><ul>"
            
            for reminder in (reminder_data['today'] + reminder_data['overdue'])[:5]:
                status = "OVERDUE" if reminder in reminder_data['overdue'] else "DUE TODAY"
                html += f"<li><strong>{reminder['name']}</strong> ({reminder.get('company', 'N/A')}) - {status}</li>"
            
            html += "</ul>"
        
        html += """
            <p style="margin-top: 30px; color: #7f8c8d; font-size: 12px;">
                Open your terminal and run <code>network reminders</code> to see full details.
            </p>
        </body>
        </html>
        """
        
        return html

def main():
    """CLI interface for notification management."""
    import argparse
    
    parser = argparse.ArgumentParser(description='Networking CRM Notification Manager')
    parser.add_argument('--test', action='store_true', help='Send test notification')
    parser.add_argument('--daemon', action='store_true', help='Run notification daemon')
    parser.add_argument('--morning', action='store_true', help='Send morning digest')
    parser.add_argument('--evening', action='store_true', help='Send evening digest')
    parser.add_argument('--urgent', action='store_true', help='Check for urgent alerts')
    parser.add_argument('--overdue', action='store_true', help='Send overdue alert')
    parser.add_argument('--weekly', action='store_true', help='Send weekly summary')
    
    args = parser.parse_args()
    
    notifier = NotificationManager()
    
    if args.test:
        success = notifier.send_test_notification()
        print("✅ Test notification sent!" if success else "❌ Test notification failed!")
    
    elif args.daemon:
        notifier.run_notification_daemon()
    
    elif args.morning:
        notifier.send_daily_digest("morning")
    
    elif args.evening:
        notifier.send_daily_digest("evening")
    
    elif args.urgent:
        notifier.send_urgent_alerts()
    
    elif args.overdue:
        notifier.send_overdue_alert()
    
    elif args.weekly:
        notifier.send_weekly_summary()
    
    else:
        # Default: check for immediate notifications
        reminder_data = notifier.check_daily_reminders()
        if reminder_data['total'] > 0:
            notifier.send_daily_digest("midday")
        
        print(f"📊 Reminder Summary:")
        print(f"  • {reminder_data['total']} total reminders")
        print(f"  • {len(reminder_data['overdue'])} overdue")
        print(f"  • {len(reminder_data['today'])} due today")
        print(f"  • {len(reminder_data['urgent'])} urgent")

if __name__ == '__main__':
    main()
