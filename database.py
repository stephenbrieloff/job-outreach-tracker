#!/usr/bin/env python3
"""
Database module for the Networking CRM System
Handles SQLite database operations for contacts, conversations, and reminders.
"""

import sqlite3
import os
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any
import json

class NetworkingDB:
    def __init__(self, db_path: str = "networking_crm.db"):
        self.db_path = db_path
        self.init_database()
    
    def init_database(self):
        """Initialize the database with required tables."""
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            
            # Contacts table
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS contacts (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    email TEXT,
                    phone TEXT,
                    company TEXT,
                    position TEXT,
                    linkedin TEXT,
                    relationship_type TEXT DEFAULT 'professional',
                    relationship_strength INTEGER DEFAULT 1,
                    follow_up_interval_days INTEGER DEFAULT 30,
                    last_contacted DATE,
                    next_follow_up DATE,
                    notes TEXT,
                    tags TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            ''')
            
            # Conversations table
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS conversations (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    contact_id INTEGER NOT NULL,
                    conversation_date DATE NOT NULL,
                    medium TEXT DEFAULT 'in-person',
                    topic TEXT,
                    notes TEXT,
                    action_items TEXT,
                    follow_up_needed BOOLEAN DEFAULT FALSE,
                    follow_up_date DATE,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (contact_id) REFERENCES contacts (id)
                )
            ''')
            
            # Reminders table
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS reminders (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    contact_id INTEGER NOT NULL,
                    reminder_date DATE NOT NULL,
                    reminder_type TEXT DEFAULT 'follow_up',
                    message TEXT,
                    is_completed BOOLEAN DEFAULT FALSE,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    completed_at TIMESTAMP,
                    FOREIGN KEY (contact_id) REFERENCES contacts (id)
                )
            ''')
            
            # Settings table for user preferences
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS settings (
                    key TEXT PRIMARY KEY,
                    value TEXT NOT NULL
                )
            ''')
            
            # Insert default settings
            default_settings = [
                ('default_follow_up_interval', '30'),
                ('notification_enabled', 'true'),
                ('notification_time', '09:00'),
                ('email_notifications', 'false'),
                ('user_email', ''),
            ]
            
            for key, value in default_settings:
                cursor.execute('''
                    INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)
                ''', (key, value))
            
            conn.commit()
    
    def add_contact(self, contact_data: Dict[str, Any]) -> int:
        """Add a new contact to the database."""
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            
            # Calculate initial follow-up date
            follow_up_interval = contact_data.get('follow_up_interval_days', 30)
            next_follow_up = datetime.now().date() + timedelta(days=follow_up_interval)
            
            cursor.execute('''
                INSERT INTO contacts (
                    name, email, phone, company, position, linkedin,
                    relationship_type, relationship_strength, follow_up_interval_days,
                    next_follow_up, notes, tags
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                contact_data['name'],
                contact_data.get('email', ''),
                contact_data.get('phone', ''),
                contact_data.get('company', ''),
                contact_data.get('position', ''),
                contact_data.get('linkedin', ''),
                contact_data.get('relationship_type', 'professional'),
                contact_data.get('relationship_strength', 1),
                follow_up_interval,
                next_follow_up,
                contact_data.get('notes', ''),
                contact_data.get('tags', '')
            ))
            
            contact_id = cursor.lastrowid
            
            # Create initial reminder
            self._create_reminder(cursor, contact_id, next_follow_up, 'follow_up', 
                                f"Follow up with {contact_data['name']}")
            
            conn.commit()
            return contact_id
    
    def update_contact(self, contact_id: int, updates: Dict[str, Any]) -> bool:
        """Update an existing contact."""
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            
            # Build dynamic update query
            set_clauses = []
            values = []
            
            for key, value in updates.items():
                if key in ['name', 'email', 'phone', 'company', 'position', 'linkedin',
                          'relationship_type', 'relationship_strength', 'follow_up_interval_days',
                          'notes', 'tags']:
                    set_clauses.append(f"{key} = ?")
                    values.append(value)
            
            if not set_clauses:
                return False
            
            # Always update the updated_at timestamp
            set_clauses.append("updated_at = CURRENT_TIMESTAMP")
            values.append(contact_id)
            
            query = f"UPDATE contacts SET {', '.join(set_clauses)} WHERE id = ?"
            cursor.execute(query, values)
            
            conn.commit()
            return cursor.rowcount > 0
    
    def log_conversation(self, conversation_data: Dict[str, Any]) -> int:
        """Log a conversation with a contact."""
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            
            cursor.execute('''
                INSERT INTO conversations (
                    contact_id, conversation_date, medium, topic, notes,
                    action_items, follow_up_needed, follow_up_date
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                conversation_data['contact_id'],
                conversation_data['conversation_date'],
                conversation_data.get('medium', 'in-person'),
                conversation_data.get('topic', ''),
                conversation_data.get('notes', ''),
                conversation_data.get('action_items', ''),
                conversation_data.get('follow_up_needed', False),
                conversation_data.get('follow_up_date')
            ))
            
            conversation_id = cursor.lastrowid
            
            # Update contact's last_contacted and next_follow_up dates
            contact_id = conversation_data['contact_id']
            conversation_date = conversation_data['conversation_date']
            
            # Get contact's follow-up interval
            cursor.execute('SELECT follow_up_interval_days FROM contacts WHERE id = ?', (contact_id,))
            result = cursor.fetchone()
            follow_up_interval = result[0] if result else 30
            
            # Calculate next follow-up date
            if isinstance(conversation_date, str):
                conv_date = datetime.strptime(conversation_date, '%Y-%m-%d').date()
            else:
                conv_date = conversation_date
            
            next_follow_up = conv_date + timedelta(days=follow_up_interval)
            
            cursor.execute('''
                UPDATE contacts 
                SET last_contacted = ?, next_follow_up = ?, updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            ''', (conv_date, next_follow_up, contact_id))
            
            # Create new reminder if needed
            if conversation_data.get('follow_up_needed', True):
                follow_up_date = conversation_data.get('follow_up_date', next_follow_up)
                self._create_reminder(cursor, contact_id, follow_up_date, 'follow_up',
                                    f"Follow up on conversation about {conversation_data.get('topic', 'recent discussion')}")
            
            conn.commit()
            return conversation_id
    
    def _create_reminder(self, cursor, contact_id: int, reminder_date, reminder_type: str, message: str):
        """Create a reminder (internal method)."""
        cursor.execute('''
            INSERT INTO reminders (contact_id, reminder_date, reminder_type, message)
            VALUES (?, ?, ?, ?)
        ''', (contact_id, reminder_date, reminder_type, message))
    
    def get_due_reminders(self, date: Optional[str] = None) -> List[Dict[str, Any]]:
        """Get all reminders due by a specific date (default: today)."""
        if date is None:
            date = datetime.now().date()
        elif isinstance(date, str):
            date = datetime.strptime(date, '%Y-%m-%d').date()
        
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute('''
                SELECT r.*, c.name, c.company, c.email, c.phone
                FROM reminders r
                JOIN contacts c ON r.contact_id = c.id
                WHERE r.reminder_date <= ? AND r.is_completed = FALSE
                ORDER BY r.reminder_date ASC
            ''', (date,))
            
            columns = [description[0] for description in cursor.description]
            return [dict(zip(columns, row)) for row in cursor.fetchall()]
    
    def complete_reminder(self, reminder_id: int) -> bool:
        """Mark a reminder as completed."""
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute('''
                UPDATE reminders 
                SET is_completed = TRUE, completed_at = CURRENT_TIMESTAMP
                WHERE id = ?
            ''', (reminder_id,))
            conn.commit()
            return cursor.rowcount > 0
    
    def search_contacts(self, query: str = "", filters: Dict[str, Any] = None) -> List[Dict[str, Any]]:
        """Search and filter contacts."""
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            
            base_query = '''
                SELECT c.*, 
                       COUNT(conv.id) as conversation_count,
                       MAX(conv.conversation_date) as last_conversation_date
                FROM contacts c
                LEFT JOIN conversations conv ON c.id = conv.contact_id
            '''
            
            where_clauses = []
            params = []
            
            if query:
                where_clauses.append('''
                    (c.name LIKE ? OR c.company LIKE ? OR c.position LIKE ? OR 
                     c.email LIKE ? OR c.notes LIKE ? OR c.tags LIKE ?)
                ''')
                search_pattern = f'%{query}%'
                params.extend([search_pattern] * 6)
            
            if filters:
                if filters.get('relationship_type'):
                    where_clauses.append('c.relationship_type = ?')
                    params.append(filters['relationship_type'])
                
                if filters.get('company'):
                    where_clauses.append('c.company LIKE ?')
                    params.append(f'%{filters["company"]}%')
                
                if filters.get('follow_up_overdue'):
                    where_clauses.append('c.next_follow_up < ?')
                    params.append(datetime.now().date())
            
            if where_clauses:
                base_query += ' WHERE ' + ' AND '.join(where_clauses)
            
            base_query += '''
                GROUP BY c.id
                ORDER BY c.name ASC
            '''
            
            cursor.execute(base_query, params)
            columns = [description[0] for description in cursor.description]
            return [dict(zip(columns, row)) for row in cursor.fetchall()]
    
    def get_contact_history(self, contact_id: int) -> Dict[str, Any]:
        """Get complete history for a contact including conversations and reminders."""
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            
            # Get contact info
            cursor.execute('SELECT * FROM contacts WHERE id = ?', (contact_id,))
            contact_row = cursor.fetchone()
            if not contact_row:
                return {}
            
            contact_columns = [description[0] for description in cursor.description]
            contact = dict(zip(contact_columns, contact_row))
            
            # Get conversations
            cursor.execute('''
                SELECT * FROM conversations 
                WHERE contact_id = ? 
                ORDER BY conversation_date DESC
            ''', (contact_id,))
            conv_columns = [description[0] for description in cursor.description]
            conversations = [dict(zip(conv_columns, row)) for row in cursor.fetchall()]
            
            # Get reminders
            cursor.execute('''
                SELECT * FROM reminders 
                WHERE contact_id = ? 
                ORDER BY reminder_date DESC
            ''', (contact_id,))
            rem_columns = [description[0] for description in cursor.description]
            reminders = [dict(zip(rem_columns, row)) for row in cursor.fetchall()]
            
            return {
                'contact': contact,
                'conversations': conversations,
                'reminders': reminders
            }
    
    def get_analytics(self) -> Dict[str, Any]:
        """Get networking analytics and statistics."""
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            
            # Total contacts
            cursor.execute('SELECT COUNT(*) FROM contacts')
            total_contacts = cursor.fetchone()[0]
            
            # Conversations this month
            cursor.execute('''
                SELECT COUNT(*) FROM conversations 
                WHERE conversation_date >= date('now', 'start of month')
            ''')
            conversations_this_month = cursor.fetchone()[0]
            
            # Overdue follow-ups
            cursor.execute('''
                SELECT COUNT(*) FROM contacts 
                WHERE next_follow_up < date('now') AND next_follow_up IS NOT NULL
            ''')
            overdue_followups = cursor.fetchone()[0]
            
            # Top companies
            cursor.execute('''
                SELECT company, COUNT(*) as count 
                FROM contacts 
                WHERE company != '' 
                GROUP BY company 
                ORDER BY count DESC 
                LIMIT 5
            ''')
            top_companies = [{'company': row[0], 'count': row[1]} for row in cursor.fetchall()]
            
            # Relationship strength distribution
            cursor.execute('''
                SELECT relationship_strength, COUNT(*) as count
                FROM contacts
                GROUP BY relationship_strength
                ORDER BY relationship_strength
            ''')
            relationship_distribution = [{'strength': row[0], 'count': row[1]} for row in cursor.fetchall()]
            
            return {
                'total_contacts': total_contacts,
                'conversations_this_month': conversations_this_month,
                'overdue_followups': overdue_followups,
                'top_companies': top_companies,
                'relationship_distribution': relationship_distribution
            }
