# 🤝 Networking CRM - Never Forget to Follow Up Again

A powerful, intelligent personal networking system that helps you maintain and grow your professional relationships. This CRM automatically schedules follow-ups, remembers conversation context, and sends you reminders so you never lose touch with important contacts again.

## ✨ Key Features

### 🧠 **Intelligent Follow-up Scheduling**
- Automatically calculates optimal follow-up intervals based on relationship type and strength
- Adapts timing based on conversation content (urgent topics get faster follow-ups)
- Different cadences for mentors (bi-weekly), colleagues (monthly), acquaintances (bi-monthly), etc.

### 💭 **Context-Aware Reminders**
- Remembers what you talked about in your last conversation
- Suggests personalized follow-up messages based on conversation history
- Shows conversation context when displaying reminders

### 🔔 **Smart Notifications**
- Daily digest notifications (morning, midday, evening)
- Urgent alerts for time-sensitive follow-ups
- Weekly networking summaries
- Cross-platform system notifications (macOS, Linux, Windows)

### 📊 **Analytics & Insights**
- Track your networking activity and relationship health
- Identify overdue follow-ups and neglected connections
- Get personalized recommendations to improve your networking habits
- Visualize your network's company distribution and relationship strengths

### 🎯 **Relationship Intelligence**
- 5-level relationship strength tracking
- Conversation history with searchable notes
- Tag-based contact organization
- Action items and follow-up tracking

## 🚀 Quick Start

### 1. Installation
```bash
# Run the setup script
python setup.py
```

### 2. Add Your First Contact
```bash
# Interactive mode (recommended for first use)
python network.py add -i

# Or specify details directly
python network.py add --name "John Doe" --company "Tech Corp" --email "john@tech.com" --relationship-type "colleague"
```

### 3. Log a Conversation
```bash
# Interactive mode
python network.py log -i

# Or specify details
python network.py log --contact-id 1 --topic "Coffee chat about new AI project" --medium "coffee"
```

### 4. Check Daily Reminders
```bash
python network.py reminders
```

### 5. Set Up Automated Notifications
```bash
# Test notifications first
python notifier.py --test

# Run the notification daemon
python notifier.py --daemon
```

## 📋 Complete Command Reference

### Contact Management
```bash
# Add contacts
network.py add [-i] [--name "Name"] [--company "Company"] [--email "email"] 
               [--phone "phone"] [--position "title"] [--linkedin "url"]
               [--relationship-type "type"] [--strength 1-5] 
               [--notes "notes"] [--tags "tag1,tag2"]

# Search contacts
network.py search [--query "search term"] [--company "Company Name"] 
                  [--relationship-type "type"] [--overdue]

# View contact details
network.py contact <contact_id>

# View all overdue follow-ups
network.py overdue
```

### Conversation Tracking
```bash
# Log conversations
network.py log [-i] [--contact-id ID] [--topic "Topic"] [--medium "medium"]
               [--notes "notes"] [--action-items "items"] [--no-followup]

# Available mediums: in-person, phone, video-call, email, linkedin, 
#                   coffee, lunch, event, conference
```

### Reminders & Follow-ups
```bash
# View reminders
network.py reminders [--date YYYY-MM-DD]

# Complete a reminder
network.py complete <reminder_id>

# View analytics
network.py analytics
```

### Notifications
```bash
# Test notifications
notifier.py --test

# Run notification daemon (continuous)
notifier.py --daemon

# Manual notification checks
notifier.py --morning    # Morning digest
notifier.py --evening    # Evening summary
notifier.py --urgent     # Check urgent alerts
notifier.py --overdue    # Overdue follow-ups alert
notifier.py --weekly     # Weekly summary
```

## 🎯 Relationship Types & Follow-up Intervals

| Relationship Type | Default Interval | Description |
|------------------|------------------|-------------|
| `close_friend` | 7 days | Weekly check-ins |
| `mentor` | 14 days | Bi-weekly contact |
| `professional` | 30 days | Monthly follow-ups |
| `colleague` | 30 days | Regular workplace contacts |
| `client` | 21 days | Every 3 weeks |
| `acquaintance` | 60 days | Bi-monthly |
| `cold_contact` | 90 days | Quarterly |
| `vendor` | 45 days | Every 6 weeks |

**Note**: Intervals are automatically adjusted based on relationship strength (1-5 scale) and conversation content.

## 🧠 Intelligent Features

### Smart Follow-up Calculation
The system analyzes your conversation topics to adjust follow-up timing:

- **Urgent keywords** (urgent, ASAP, deadline, interview, offer): Follow up within 2-3 days
- **Action-oriented** (send, connect, introduce, meeting): Follow up within a week  
- **Job-related** (job, opportunity, position, hiring): Follow up within 5 days
- **Casual/social** (catch up, coffee, personal): Longer intervals

### Contextual Reminder Messages
When showing reminders, the system includes:
- Last conversation date and topic
- Communication medium used
- Relevant notes snippet
- Suggested follow-up message

### Personalized Follow-up Suggestions
Based on conversation history, the system suggests contextual messages:
- Job-focused: "Following up on our conversation about job opportunities..."
- Social: "Really enjoyed our coffee chat. Would love to grab lunch..."
- Project-based: "Hope your projects are going well. Wanted to check in..."

## 💡 Pro Tips

1. **Use the interactive mode** (`-i`) when starting out - it's much easier
2. **Add contacts immediately** after meeting someone while the context is fresh
3. **Log conversations the same day** to capture accurate details
4. **Check reminders daily** - consistency is key to relationship building
5. **Review analytics weekly** - identify patterns and areas for improvement
6. **Set up notifications** to build the daily habit

## 🚀 Get Started Now

1. **Run the setup**: `python setup.py`
2. **Add 3-5 key contacts** to start building your database
3. **Set up notifications** to build the daily habit
4. **Log conversations** as they happen to build context
5. **Check analytics weekly** to track your networking growth

**Your professional relationships are your most valuable asset. Don't let them fade away due to forgetfulness or poor timing. Take control of your networking today!** 🎯
