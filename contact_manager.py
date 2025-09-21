#!/usr/bin/env python3
"""
Contact Manager for the Networking CRM System
Handles high-level contact operations and intelligent follow-up scheduling.
"""

from datetime import datetime, timedelta
from typing import Dict, List, Any, Optional
from database import NetworkingDB
import re

class ContactManager:
    def __init__(self, db_path: str = "networking_crm.db"):
        self.db = NetworkingDB(db_path)
        
        # Define relationship-based follow-up intervals (in days)
        self.default_intervals = {
            'close_friend': 7,      # Weekly check-ins
            'mentor': 14,           # Bi-weekly
            'professional': 30,     # Monthly
            'acquaintance': 60,     # Bi-monthly
            'cold_contact': 90,     # Quarterly
            'client': 21,           # Every 3 weeks
            'colleague': 30,        # Monthly
            'vendor': 45,           # Every 6 weeks
        }
        
        # Conversation medium mappings
        self.medium_types = [
            'in-person', 'phone', 'video-call', 'email', 
            'linkedin', 'coffee', 'lunch', 'event', 'conference'
        ]
    
    def add_contact(self, name: str, **kwargs) -> int:
        """Add a new contact with intelligent follow-up scheduling."""
        # Validate required fields
        if not name or not name.strip():
            raise ValueError("Contact name is required")
        
        # Clean and validate data
        contact_data = {
            'name': name.strip(),
            'email': self._clean_email(kwargs.get('email', '')),
            'phone': self._clean_phone(kwargs.get('phone', '')),
            'company': kwargs.get('company', '').strip(),
            'position': kwargs.get('position', '').strip(),
            'linkedin': self._clean_linkedin(kwargs.get('linkedin', '')),
            'relationship_type': kwargs.get('relationship_type', 'professional'),
            'relationship_strength': self._validate_strength(kwargs.get('relationship_strength', 1)),
            'notes': kwargs.get('notes', '').strip(),
            'tags': kwargs.get('tags', '').strip()
        }
        
        # Set intelligent follow-up interval based on relationship type
        relationship_type = contact_data['relationship_type']
        if relationship_type in self.default_intervals:
            contact_data['follow_up_interval_days'] = self.default_intervals[relationship_type]
        else:
            contact_data['follow_up_interval_days'] = kwargs.get('follow_up_interval_days', 30)
        
        # Adjust interval based on relationship strength
        strength = contact_data['relationship_strength']
        if strength >= 4:  # Strong relationships need more frequent contact
            contact_data['follow_up_interval_days'] = max(
                contact_data['follow_up_interval_days'] // 2, 7
            )
        elif strength <= 2:  # Weak relationships can wait longer
            contact_data['follow_up_interval_days'] = min(
                contact_data['follow_up_interval_days'] * 2, 90
            )
        
        return self.db.add_contact(contact_data)
    
    def log_conversation(self, contact_id: int, topic: str = "", **kwargs) -> int:
        """Log a conversation and update follow-up schedule intelligently."""
        # Validate contact exists
        contact_history = self.db.get_contact_history(contact_id)
        if not contact_history or not contact_history.get('contact'):
            raise ValueError(f"Contact with ID {contact_id} not found")
        
        contact = contact_history['contact']
        
        conversation_data = {
            'contact_id': contact_id,
            'conversation_date': kwargs.get('date', datetime.now().date()),
            'medium': kwargs.get('medium', 'in-person'),
            'topic': topic.strip(),
            'notes': kwargs.get('notes', '').strip(),
            'action_items': kwargs.get('action_items', '').strip(),
            'follow_up_needed': kwargs.get('follow_up_needed', True)
        }
        
        # Intelligent follow-up date calculation
        if kwargs.get('follow_up_date'):
            conversation_data['follow_up_date'] = kwargs['follow_up_date']
        else:
            # Calculate next follow-up based on conversation content and relationship
            next_follow_up = self._calculate_intelligent_followup(
                contact, topic, conversation_data['medium']
            )
            conversation_data['follow_up_date'] = next_follow_up
        
        return self.db.log_conversation(conversation_data)
    
    def _calculate_intelligent_followup(self, contact: Dict, topic: str, medium: str) -> datetime.date:
        """Calculate intelligent follow-up date based on context."""
        base_interval = contact.get('follow_up_interval_days', 30)
        
        # Adjust based on conversation topic (keyword analysis)
        topic_lower = topic.lower()
        
        # Urgent/time-sensitive topics need quicker follow-up
        urgent_keywords = ['urgent', 'asap', 'deadline', 'interview', 'offer', 'decision']
        if any(keyword in topic_lower for keyword in urgent_keywords):
            interval = min(base_interval // 3, 3)  # Follow up within 3 days
        
        # Action-oriented topics need medium follow-up
        elif any(word in topic_lower for word in ['follow up', 'send', 'connect', 'introduce', 'meeting']):
            interval = min(base_interval // 2, 7)  # Follow up within a week
        
        # Job-related topics are time-sensitive
        elif any(word in topic_lower for word in ['job', 'opportunity', 'position', 'role', 'hiring']):
            interval = min(base_interval // 2, 5)  # Follow up within 5 days
        
        # Casual/social topics can wait longer
        elif any(word in topic_lower for word in ['catch up', 'coffee', 'social', 'personal']):
            interval = max(base_interval * 1.5, 45)  # Longer interval for casual chats
        
        else:
            interval = base_interval
        
        # Adjust based on medium
        if medium in ['email', 'linkedin']:
            interval = max(interval * 1.2, interval + 3)  # Digital mediums can wait slightly longer
        elif medium in ['coffee', 'lunch', 'in-person']:
            interval = max(interval * 0.8, interval - 3)  # In-person requires more timely follow-up
        
        return datetime.now().date() + timedelta(days=int(interval))
    
    def get_daily_reminders(self, date: Optional[str] = None) -> List[Dict[str, Any]]:
        """Get today's follow-up reminders with context."""
        reminders = self.db.get_due_reminders(date)
        
        # Enrich reminders with conversation context
        for reminder in reminders:
            contact_history = self.db.get_contact_history(reminder['contact_id'])
            if contact_history and contact_history.get('conversations'):
                # Get the most recent conversation
                recent_convo = contact_history['conversations'][0]
                reminder['last_conversation'] = {
                    'date': recent_convo['conversation_date'],
                    'topic': recent_convo['topic'],
                    'medium': recent_convo['medium'],
                    'notes': recent_convo['notes'][:100] + '...' if len(recent_convo.get('notes', '')) > 100 else recent_convo.get('notes', '')
                }
        
        return reminders
    
    def update_relationship_strength(self, contact_id: int, new_strength: int) -> bool:
        """Update relationship strength and adjust follow-up interval accordingly."""
        strength = self._validate_strength(new_strength)
        
        # Get current contact to determine new interval
        contact_history = self.db.get_contact_history(contact_id)
        if not contact_history or not contact_history.get('contact'):
            return False
        
        contact = contact_history['contact']
        relationship_type = contact['relationship_type']
        
        # Calculate new follow-up interval
        base_interval = self.default_intervals.get(relationship_type, 30)
        
        if strength >= 4:  # Strong relationship
            new_interval = max(base_interval // 2, 7)
        elif strength <= 2:  # Weak relationship
            new_interval = min(base_interval * 2, 90)
        else:
            new_interval = base_interval
        
        # Update both strength and interval
        updates = {
            'relationship_strength': strength,
            'follow_up_interval_days': new_interval
        }
        
        return self.db.update_contact(contact_id, updates)
    
    def search_contacts(self, query: str = "", **filters) -> List[Dict[str, Any]]:
        """Search contacts with additional filtering options."""
        # Convert filters to database format
        db_filters = {}
        
        if filters.get('relationship_type'):
            db_filters['relationship_type'] = filters['relationship_type']
        
        if filters.get('company'):
            db_filters['company'] = filters['company']
        
        if filters.get('overdue_only'):
            db_filters['follow_up_overdue'] = True
        
        return self.db.search_contacts(query, db_filters)
    
    def get_overdue_contacts(self) -> List[Dict[str, Any]]:
        """Get all contacts with overdue follow-ups."""
        return self.search_contacts(overdue_only=True)
    
    def snooze_reminder(self, reminder_id: int, days: int = 7) -> bool:
        """Snooze a reminder by a specified number of days."""
        with self.db.db_path as db_path:
            import sqlite3
            with sqlite3.connect(db_path) as conn:
                cursor = conn.cursor()
                
                # Get current reminder
                cursor.execute('SELECT * FROM reminders WHERE id = ?', (reminder_id,))
                reminder = cursor.fetchone()
                if not reminder:
                    return False
                
                # Update reminder date
                new_date = datetime.now().date() + timedelta(days=days)
                cursor.execute('''
                    UPDATE reminders 
                    SET reminder_date = ?, updated_at = CURRENT_TIMESTAMP
                    WHERE id = ?
                ''', (new_date, reminder_id))
                
                conn.commit()
                return cursor.rowcount > 0
    
    def complete_followup(self, reminder_id: int, conversation_logged: bool = False) -> bool:
        """Mark a follow-up as complete and optionally prompt for conversation logging."""
        success = self.db.complete_reminder(reminder_id)
        
        if success and not conversation_logged:
            # Could extend this to prompt user to log the conversation
            pass
        
        return success
    
    def get_networking_insights(self) -> Dict[str, Any]:
        """Get insights and recommendations for networking improvement."""
        analytics = self.db.get_analytics()
        contacts = self.db.search_contacts()
        
        insights = {
            'summary': analytics,
            'recommendations': []
        }
        
        # Analyze networking patterns and provide insights
        if analytics['overdue_followups'] > 5:
            insights['recommendations'].append({
                'type': 'urgent',
                'message': f"You have {analytics['overdue_followups']} overdue follow-ups. Consider reaching out today!"
            })
        
        if analytics['conversations_this_month'] < 10:
            insights['recommendations'].append({
                'type': 'improvement',
                'message': "Try to have at least 10 meaningful conversations per month to maintain your network."
            })
        
        # Relationship strength analysis
        weak_relationships = len([c for c in contacts if c['relationship_strength'] <= 2])
        if weak_relationships > analytics['total_contacts'] * 0.5:
            insights['recommendations'].append({
                'type': 'relationship',
                'message': f"You have {weak_relationships} weak relationships. Focus on strengthening key connections."
            })
        
        return insights
    
    # Helper methods
    def _clean_email(self, email: str) -> str:
        """Clean and validate email address."""
        email = email.strip().lower()
        if email and not re.match(r'^[^@]+@[^@]+\.[^@]+$', email):
            return ""  # Return empty if invalid
        return email
    
    def _clean_phone(self, phone: str) -> str:
        """Clean phone number."""
        # Remove all non-digit characters except + and ()
        cleaned = re.sub(r'[^\d\+\(\)\-\s]', '', phone.strip())
        return cleaned
    
    def _clean_linkedin(self, linkedin: str) -> str:
        """Clean LinkedIn URL."""
        linkedin = linkedin.strip()
        if linkedin and not linkedin.startswith('http'):
            if not linkedin.startswith('linkedin.com'):
                linkedin = f'linkedin.com/in/{linkedin}'
            linkedin = f'https://{linkedin}'
        return linkedin
    
    def _validate_strength(self, strength: Any) -> int:
        """Validate and normalize relationship strength (1-5)."""
        try:
            strength = int(strength)
            return max(1, min(5, strength))
        except (ValueError, TypeError):
            return 1
    
    def get_contact_details(self, contact_id: int) -> Dict[str, Any]:
        """Get detailed contact information with full history."""
        return self.db.get_contact_history(contact_id)
    
    def suggest_follow_up_message(self, contact_id: int) -> str:
        """Suggest a follow-up message based on conversation history."""
        history = self.db.get_contact_history(contact_id)
        if not history or not history.get('conversations'):
            return "Hi! Hope you're doing well. Would love to catch up soon."
        
        recent_convo = history['conversations'][0]
        topic = recent_convo.get('topic', '').lower()
        name = history['contact']['name'].split()[0]  # First name
        
        # Generate contextual message based on last conversation
        if 'job' in topic or 'opportunity' in topic:
            return f"Hi {name}! Following up on our conversation about job opportunities. Any updates on your end?"
        elif 'coffee' in topic or 'lunch' in topic:
            return f"Hi {name}! Really enjoyed our coffee chat. Would love to grab lunch sometime soon."
        elif 'project' in topic or 'work' in topic:
            return f"Hi {name}! Hope your projects are going well. Wanted to check in and see how things are progressing."
        else:
            return f"Hi {name}! Hope you're doing well. Wanted to follow up on our recent conversation and see how things are going."
