#!/usr/bin/env python3
"""
Networking CRM CLI - Your daily networking command center
Never forget to follow up with anyone again!
"""

import argparse
import sys
from datetime import datetime, timedelta
from typing import List, Dict, Any
import json
from contact_manager import ContactManager
from tabulate import tabulate
import subprocess
import os

class NetworkingCLI:
    def __init__(self):
        self.manager = ContactManager()
        
        # Color codes for better CLI experience
        self.colors = {
            'red': '\033[91m',
            'green': '\033[92m',
            'yellow': '\033[93m',
            'blue': '\033[94m',
            'purple': '\033[95m',
            'cyan': '\033[96m',
            'white': '\033[97m',
            'bold': '\033[1m',
            'end': '\033[0m'
        }
    
    def color_text(self, text: str, color: str) -> str:
        """Add color to text for better CLI experience."""
        return f"{self.colors.get(color, '')}{text}{self.colors['end']}"
    
    def print_header(self, title: str):
        """Print a formatted header."""
        print("\n" + "="*60)
        print(f"{self.color_text(title.upper(), 'bold').center(60)}")
        print("="*60)
    
    def add_contact(self, args):
        """Add a new contact to the network."""
        print(f"\n{self.color_text('Adding New Contact', 'blue')}")
        print("-" * 30)
        
        # If interactive mode or missing required info
        if args.interactive or not args.name:
            name = input("Contact Name: ").strip()
            email = input("Email (optional): ").strip()
            phone = input("Phone (optional): ").strip()
            company = input("Company (optional): ").strip()
            position = input("Position/Title (optional): ").strip()
            linkedin = input("LinkedIn (optional): ").strip()
            
            print("\nRelationship Types:")
            rel_types = ['professional', 'mentor', 'colleague', 'client', 'close_friend', 'acquaintance', 'cold_contact', 'vendor']
            for i, rel_type in enumerate(rel_types, 1):
                print(f"  {i}. {rel_type}")
            
            rel_choice = input("Relationship Type (number or name, default: professional): ").strip()
            try:
                relationship_type = rel_types[int(rel_choice) - 1] if rel_choice.isdigit() else rel_choice
            except (IndexError, ValueError):
                relationship_type = 'professional'
            
            strength = input("Relationship Strength (1-5, default: 1): ").strip()
            try:
                strength = int(strength) if strength else 1
            except ValueError:
                strength = 1
            
            notes = input("Initial Notes (optional): ").strip()
            tags = input("Tags (comma-separated, optional): ").strip()
            
        else:
            # Use command line arguments
            name = args.name
            email = args.email or ''
            phone = args.phone or ''
            company = args.company or ''
            position = args.position or ''
            linkedin = args.linkedin or ''
            relationship_type = args.relationship_type or 'professional'
            strength = args.strength or 1
            notes = args.notes or ''
            tags = args.tags or ''
        
        try:
            contact_id = self.manager.add_contact(
                name=name,
                email=email,
                phone=phone,
                company=company,
                position=position,
                linkedin=linkedin,
                relationship_type=relationship_type,
                relationship_strength=strength,
                notes=notes,
                tags=tags
            )
            
            print(f"\n{self.color_text('✓ Contact added successfully!', 'green')}")
            print(f"Contact ID: {contact_id}")
            print(f"Next follow-up scheduled automatically based on relationship type.")
            
        except Exception as e:
            print(f"{self.color_text(f'Error: {str(e)}', 'red')}")
    
    def log_conversation(self, args):
        """Log a conversation with a contact."""
        print(f"\n{self.color_text('Logging Conversation', 'blue')}")
        print("-" * 30)
        
        if args.interactive or not args.contact_id:
            # Help find contact
            if not args.contact_id:
                search_term = input("Search for contact (name/company): ").strip()
                contacts = self.manager.search_contacts(search_term)
                
                if not contacts:
                    print(f"{self.color_text('No contacts found.', 'yellow')}")
                    return
                
                print("\nFound contacts:")
                for i, contact in enumerate(contacts[:10], 1):
                    print(f"  {i}. {contact['name']} ({contact['company']})")
                
                choice = input("Select contact (number): ").strip()
                try:
                    contact_id = contacts[int(choice) - 1]['id']
                except (IndexError, ValueError):
                    print(f"{self.color_text('Invalid selection.', 'red')}")
                    return
            else:
                contact_id = args.contact_id
            
            topic = input("Conversation topic/subject: ").strip()
            
            print("\nConversation Medium:")
            mediums = ['in-person', 'phone', 'video-call', 'email', 'linkedin', 'coffee', 'lunch', 'event', 'conference']
            for i, medium in enumerate(mediums, 1):
                print(f"  {i}. {medium}")
            
            medium_choice = input("Medium (number or name, default: in-person): ").strip()
            try:
                medium = mediums[int(medium_choice) - 1] if medium_choice.isdigit() else medium_choice
            except (IndexError, ValueError):
                medium = 'in-person'
            
            notes = input("Conversation notes: ").strip()
            action_items = input("Action items (optional): ").strip()
            
            follow_up_needed = input("Follow-up needed? (y/n, default: y): ").strip().lower()
            follow_up_needed = follow_up_needed != 'n'
            
        else:
            # Use command line arguments
            contact_id = args.contact_id
            topic = args.topic or ''
            medium = args.medium or 'in-person'
            notes = args.notes or ''
            action_items = args.action_items or ''
            follow_up_needed = args.follow_up_needed
        
        try:
            conversation_id = self.manager.log_conversation(
                contact_id=contact_id,
                topic=topic,
                medium=medium,
                notes=notes,
                action_items=action_items,
                follow_up_needed=follow_up_needed
            )
            
            print(f"\n{self.color_text('✓ Conversation logged successfully!', 'green')}")
            print(f"Conversation ID: {conversation_id}")
            
            # Show suggested follow-up message
            if follow_up_needed:
                suggestion = self.manager.suggest_follow_up_message(contact_id)
                print(f"\n{self.color_text('Suggested follow-up message:', 'cyan')}")
                print(f'"{suggestion}"')
            
        except Exception as e:
            print(f"{self.color_text(f'Error: {str(e)}', 'red')}")
    
    def show_reminders(self, args):
        """Show daily follow-up reminders."""
        date = args.date if args.date else None
        reminders = self.manager.get_daily_reminders(date)
        
        if not reminders:
            print(f"\n{self.color_text('🎉 No reminders for today! Your networking is up to date.', 'green')}")
            return
        
        self.print_header(f"Follow-up Reminders ({len(reminders)} pending)")
        
        # Group reminders by urgency
        today = datetime.now().date()
        overdue = []
        today_due = []
        upcoming = []
        
        for reminder in reminders:
            reminder_date = datetime.strptime(reminder['reminder_date'], '%Y-%m-%d').date()
            if reminder_date < today:
                overdue.append(reminder)
            elif reminder_date == today:
                today_due.append(reminder)
            else:
                upcoming.append(reminder)
        
        # Display overdue reminders
        if overdue:
            print(f"\n{self.color_text('🚨 OVERDUE REMINDERS', 'red')}")
            self._display_reminder_table(overdue, show_urgency=True)
        
        # Display today's reminders
        if today_due:
            print(f"\n{self.color_text('📅 DUE TODAY', 'yellow')}")
            self._display_reminder_table(today_due)
        
        # Display upcoming reminders
        if upcoming:
            print(f"\n{self.color_text('📋 UPCOMING', 'blue')}")
            self._display_reminder_table(upcoming)
    
    def _display_reminder_table(self, reminders: List[Dict], show_urgency: bool = False):
        """Display reminders in a formatted table."""
        table_data = []
        headers = ['ID', 'Contact', 'Company', 'Due', 'Last Talk']
        
        if show_urgency:
            headers.append('Days Overdue')
        
        for reminder in reminders:
            contact_name = reminder['name']
            company = reminder['company'] or '-'
            due_date = reminder['reminder_date']
            
            # Calculate days overdue if applicable
            if show_urgency:
                due = datetime.strptime(due_date, '%Y-%m-%d').date()
                days_overdue = (datetime.now().date() - due).days
                
            # Format last conversation info
            last_talk = '-'
            if reminder.get('last_conversation'):
                last_conv = reminder['last_conversation']
                last_talk = f"{last_conv['date']} ({last_conv['topic'][:20]}...)"
            
            row = [
                reminder['id'],
                contact_name[:20],
                company[:15],
                due_date,
                last_talk[:30]
            ]
            
            if show_urgency:
                row.append(days_overdue)
            
            table_data.append(row)
        
        print(tabulate(table_data, headers=headers, tablefmt='grid'))
        
        # Show context for recent conversations
        print(f"\n{self.color_text('💡 Quick Context:', 'cyan')}")
        for reminder in reminders[:3]:  # Show context for first 3
            if reminder.get('last_conversation'):
                last_conv = reminder['last_conversation']
                print(f"  • {reminder['name']}: \"{last_conv['topic']}\" ({last_conv['medium']}, {last_conv['date']})")
    
    def complete_reminder(self, args):
        """Mark a reminder as complete."""
        reminder_id = args.reminder_id
        
        if not reminder_id:
            print(f"{self.color_text('Please provide a reminder ID.', 'red')}")
            return
        
        success = self.manager.complete_followup(reminder_id)
        
        if success:
            print(f"{self.color_text('✓ Reminder marked as complete!', 'green')}")
            
            # Ask if they want to log a conversation
            log_convo = input("Did you have a conversation to log? (y/n): ").strip().lower()
            if log_convo == 'y':
                # Get reminder details to find contact
                reminders = self.manager.get_daily_reminders()
                reminder = next((r for r in reminders if r['id'] == reminder_id), None)
                
                if reminder:
                    # Create mock args for log_conversation
                    class MockArgs:
                        def __init__(self):
                            self.contact_id = reminder['contact_id']
                            self.interactive = True
                    
                    self.log_conversation(MockArgs())
        else:
            print(f"{self.color_text('Error: Reminder not found or already completed.', 'red')}")
    
    def search_contacts(self, args):
        """Search and display contacts."""
        query = args.query or ''
        filters = {}
        
        if args.company:
            filters['company'] = args.company
        if args.relationship_type:
            filters['relationship_type'] = args.relationship_type
        if args.overdue:
            filters['overdue_only'] = True
        
        contacts = self.manager.search_contacts(query, **filters)
        
        if not contacts:
            print(f"\n{self.color_text('No contacts found matching your criteria.', 'yellow')}")
            return
        
        self.print_header(f"Search Results ({len(contacts)} contacts)")
        
        # Prepare table data
        table_data = []
        headers = ['ID', 'Name', 'Company', 'Position', 'Relationship', 'Strength', 'Next Follow-up', 'Conversations']
        
        for contact in contacts:
            next_followup = contact['next_follow_up'] or '-'
            if contact['next_follow_up']:
                due_date = datetime.strptime(contact['next_follow_up'], '%Y-%m-%d').date()
                if due_date < datetime.now().date():
                    next_followup = f"{self.color_text(next_followup, 'red')} (overdue)"
            
            table_data.append([
                contact['id'],
                contact['name'][:25],
                contact['company'][:20] or '-',
                contact['position'][:20] or '-',
                contact['relationship_type'],
                contact['relationship_strength'],
                next_followup,
                contact['conversation_count']
            ])
        
        print(tabulate(table_data, headers=headers, tablefmt='grid'))
    
    def show_contact_details(self, args):
        """Show detailed information about a contact."""
        contact_id = args.contact_id
        
        if not contact_id:
            print(f"{self.color_text('Please provide a contact ID.', 'red')}")
            return
        
        history = self.manager.get_contact_details(contact_id)
        
        if not history or not history.get('contact'):
            print(f"{self.color_text('Contact not found.', 'red')}")
            return
        
        contact = history['contact']
        
        self.print_header(f"Contact Details: {contact['name']}")
        
        # Basic info
        print(f"{self.color_text('BASIC INFORMATION', 'blue')}")
        print(f"Name: {contact['name']}")
        print(f"Email: {contact['email'] or 'Not provided'}")
        print(f"Phone: {contact['phone'] or 'Not provided'}")
        print(f"Company: {contact['company'] or 'Not provided'}")
        print(f"Position: {contact['position'] or 'Not provided'}")
        print(f"LinkedIn: {contact['linkedin'] or 'Not provided'}")
        print(f"Relationship: {contact['relationship_type']} (Strength: {contact['relationship_strength']}/5)")
        print(f"Follow-up Interval: Every {contact['follow_up_interval_days']} days")
        print(f"Next Follow-up: {contact['next_follow_up'] or 'Not scheduled'}")
        print(f"Tags: {contact['tags'] or 'None'}")
        
        if contact['notes']:
            print(f"\n{self.color_text('NOTES', 'blue')}")
            print(contact['notes'])
        
        # Conversation history
        if history.get('conversations'):
            print(f"\n{self.color_text('CONVERSATION HISTORY', 'blue')}")
            conversations = history['conversations'][:10]  # Show last 10
            
            conv_data = []
            for conv in conversations:
                conv_data.append([
                    conv['conversation_date'],
                    conv['medium'],
                    conv['topic'][:40] + '...' if len(conv['topic']) > 40 else conv['topic'],
                    '✓' if conv['follow_up_needed'] else '✗'
                ])
            
            print(tabulate(conv_data, headers=['Date', 'Medium', 'Topic', 'Follow-up'], tablefmt='grid'))
        
        # Suggested follow-up message
        suggestion = self.manager.suggest_follow_up_message(contact_id)
        print(f"\n{self.color_text('SUGGESTED FOLLOW-UP MESSAGE', 'cyan')}")
        print(f'"{suggestion}"')
    
    def show_analytics(self, args):
        """Show networking analytics and insights."""
        insights = self.manager.get_networking_insights()
        
        self.print_header("Networking Analytics & Insights")
        
        # Summary stats
        summary = insights['summary']
        print(f"{self.color_text('SUMMARY STATISTICS', 'blue')}")
        print(f"Total Contacts: {summary['total_contacts']}")
        print(f"Conversations This Month: {summary['conversations_this_month']}")
        print(f"Overdue Follow-ups: {self.color_text(str(summary['overdue_followups']), 'red' if summary['overdue_followups'] > 0 else 'green')}")
        
        # Top companies
        if summary['top_companies']:
            print(f"\n{self.color_text('TOP COMPANIES', 'blue')}")
            for company_data in summary['top_companies']:
                print(f"  • {company_data['company']}: {company_data['count']} contacts")
        
        # Relationship distribution
        if summary['relationship_distribution']:
            print(f"\n{self.color_text('RELATIONSHIP STRENGTH DISTRIBUTION', 'blue')}")
            for rel_data in summary['relationship_distribution']:
                strength = rel_data['strength']
                count = rel_data['count']
                stars = '★' * strength + '☆' * (5 - strength)
                print(f"  {stars} ({strength}/5): {count} contacts")
        
        # Recommendations
        if insights['recommendations']:
            print(f"\n{self.color_text('RECOMMENDATIONS', 'yellow')}")
            for rec in insights['recommendations']:
                icon = {'urgent': '🚨', 'improvement': '💡', 'relationship': '🤝'}.get(rec['type'], '📋')
                print(f"  {icon} {rec['message']}")
    
    def show_overdue(self, args):
        """Show all overdue follow-ups."""
        overdue_contacts = self.manager.get_overdue_contacts()
        
        if not overdue_contacts:
            print(f"\n{self.color_text('🎉 No overdue follow-ups! You\'re on top of your networking game.', 'green')}")
            return
        
        self.print_header(f"Overdue Follow-ups ({len(overdue_contacts)} contacts)")
        
        # Calculate days overdue and sort
        for contact in overdue_contacts:
            if contact['next_follow_up']:
                due_date = datetime.strptime(contact['next_follow_up'], '%Y-%m-%d').date()
                contact['days_overdue'] = (datetime.now().date() - due_date).days
        
        overdue_contacts.sort(key=lambda x: x.get('days_overdue', 0), reverse=True)
        
        # Display table
        table_data = []
        for contact in overdue_contacts:
            table_data.append([
                contact['id'],
                contact['name'][:25],
                contact['company'][:20] or '-',
                contact['relationship_type'],
                contact['days_overdue'],
                contact['next_follow_up']
            ])
        
        headers = ['ID', 'Name', 'Company', 'Relationship', 'Days Overdue', 'Was Due']
        print(tabulate(table_data, headers=headers, tablefmt='grid'))
        
        print(f"\n{self.color_text('💡 Tip: Use \"network complete <reminder_id>\" to mark follow-ups as done.', 'cyan')}")

def main():
    cli = NetworkingCLI()
    
    parser = argparse.ArgumentParser(
        description='Networking CRM - Never forget to follow up again!',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  network add --name "John Doe" --company "Tech Corp" --email "john@tech.com"
  network add -i  # Interactive mode
  network log --contact-id 1 --topic "Coffee chat about new project"
  network reminders  # Show today's follow-ups
  network search --query "tech" --overdue
  network analytics
  network contact 1  # Show contact details
        """
    )
    
    subparsers = parser.add_subparsers(dest='command', help='Available commands')
    
    # Add contact command
    add_parser = subparsers.add_parser('add', help='Add a new contact')
    add_parser.add_argument('--name', help='Contact name')
    add_parser.add_argument('--email', help='Email address')
    add_parser.add_argument('--phone', help='Phone number')
    add_parser.add_argument('--company', help='Company name')
    add_parser.add_argument('--position', help='Job position/title')
    add_parser.add_argument('--linkedin', help='LinkedIn profile URL')
    add_parser.add_argument('--relationship-type', help='Type of relationship')
    add_parser.add_argument('--strength', type=int, help='Relationship strength (1-5)')
    add_parser.add_argument('--notes', help='Initial notes')
    add_parser.add_argument('--tags', help='Tags (comma-separated)')
    add_parser.add_argument('-i', '--interactive', action='store_true', help='Interactive mode')
    
    # Log conversation command
    log_parser = subparsers.add_parser('log', help='Log a conversation')
    log_parser.add_argument('--contact-id', type=int, help='Contact ID')
    log_parser.add_argument('--topic', help='Conversation topic')
    log_parser.add_argument('--medium', help='Communication medium')
    log_parser.add_argument('--notes', help='Conversation notes')
    log_parser.add_argument('--action-items', help='Action items')
    log_parser.add_argument('--no-followup', dest='follow_up_needed', action='store_false', help='No follow-up needed')
    log_parser.add_argument('-i', '--interactive', action='store_true', help='Interactive mode')
    
    # Show reminders command
    rem_parser = subparsers.add_parser('reminders', help='Show follow-up reminders')
    rem_parser.add_argument('--date', help='Date (YYYY-MM-DD, default: today)')
    
    # Complete reminder command
    comp_parser = subparsers.add_parser('complete', help='Mark reminder as complete')
    comp_parser.add_argument('reminder_id', type=int, help='Reminder ID')
    
    # Search contacts command
    search_parser = subparsers.add_parser('search', help='Search contacts')
    search_parser.add_argument('--query', help='Search query')
    search_parser.add_argument('--company', help='Filter by company')
    search_parser.add_argument('--relationship-type', help='Filter by relationship type')
    search_parser.add_argument('--overdue', action='store_true', help='Show only overdue contacts')
    
    # Contact details command
    contact_parser = subparsers.add_parser('contact', help='Show contact details')
    contact_parser.add_argument('contact_id', type=int, help='Contact ID')
    
    # Analytics command
    subparsers.add_parser('analytics', help='Show networking analytics')
    
    # Overdue command
    subparsers.add_parser('overdue', help='Show overdue follow-ups')
    
    # Parse arguments and execute
    args = parser.parse_args()
    
    if not args.command:
        parser.print_help()
        return
    
    # Route to appropriate method
    command_map = {
        'add': cli.add_contact,
        'log': cli.log_conversation,
        'reminders': cli.show_reminders,
        'complete': cli.complete_reminder,
        'search': cli.search_contacts,
        'contact': cli.show_contact_details,
        'analytics': cli.show_analytics,
        'overdue': cli.show_overdue
    }
    
    if args.command in command_map:
        command_map[args.command](args)
    else:
        print(f"Unknown command: {args.command}")

if __name__ == '__main__':
    main()
