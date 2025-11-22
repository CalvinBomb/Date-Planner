# 💕 Date Scheduler - Plan Perfect Dates Together

A beautiful, intelligent date planning application that helps couples find free time, discover their moods, and get personalized activity suggestions.

![Date Scheduler](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)
![Status](https://img.shields.io/badge/Status-Production%20Ready-success?style=flat-square)

## ✨ Features

### 🎯 Smart Questionnaire
5-step guided experience to understand your mood and preferences:
- Mood selection (energetic, relaxed, adventurous, cozy, romantic, playful)
- Activity type preferences
- Budget level
- Time of day preference
- Social comfort level

### 🤖 Intelligent Suggestions
Advanced algorithm that scores 40+ activities based on:
- Mood compatibility
- Activity type match
- Budget alignment
- Time preferences
- Interest tags
- Mutual preferences (when both partners respond)

### 📅 Google Calendar Integration (Ready)
Placeholder implementation ready for OAuth setup:
- Find mutual free time
- Create calendar events
- Sync across devices

### 🎨 Beautiful Design
- Modern glassmorphism UI
- Smooth animations and transitions
- Gradient accents and effects
- Responsive across all devices
- Dark theme optimized for evening planning

### 💾 Complete Planning Flow
1. Take mood questionnaire
2. Browse personalized suggestions
3. Vote on favorite activities
4. Select date, time, and location
5. Confirm and save date plan

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Installation

```bash
# Clone or navigate to the project
cd date-scheduler

# Install dependencies
npm install

# Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the app.

### Build for Production

```bash
npm run build
npm start
```

## 📁 Project Structure

```
date-scheduler/
├── src/
│   ├── app/
│   │   ├── page.tsx                 # Landing page
│   │   ├── dashboard/               # Main dashboard
│   │   ├── questionnaire/           # 5-step questionnaire
│   │   ├── suggestions/             # Activity suggestions
│   │   ├── plan/                    # Date planning
│   │   ├── layout.tsx               # Root layout
│   │   └── globals.css              # Design system
│   └── lib/
│       ├── types.ts                 # TypeScript definitions
│       ├── activities.ts            # 40+ curated date ideas
│       ├── suggestions.ts           # Recommendation algorithm
│       └── googleCalendar.ts        # Calendar utilities
├── public/                          # Static assets
└── package.json
```

## 🎨 Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Styling**: Custom CSS + Tailwind CSS
- **Icons**: Lucide React
- **Date Utilities**: date-fns
- **Calendar API**: googleapis (placeholder)

## 📱 Pages Overview

### Landing Page (`/`)
Beautiful hero section with feature highlights and call-to-action

### Dashboard (`/dashboard`)
- Stats overview (upcoming dates, completed dates, favorites)
- Timeline of scheduled dates
- Quick actions for common tasks

### Questionnaire (`/questionnaire`)
5-step guided flow with progress tracking:
1. Mood selection
2. Activity types
3. Budget level
4. Time preferences
5. Social preferences

### Suggestions (`/suggestions`)
- Grid of personalized date ideas
- Match scores and reasons
- Love/Like/Dislike voting system
- Favorites filter

### Planning (`/plan`)
- Activity selection from favorites
- Date picker (next 14 days)
- Time slot selection
- Location and notes input
- Confirmation and saving

## 🎯 Activity Categories

40+ curated date ideas across:
- 🌳 Outdoor (hiking, picnics, beach walks)
- 🏠 Indoor (cooking, movies, board games)
- 🎭 Cultural (museums, concerts, theater)
- 🍽️ Food & Dining (restaurants, food tours, wine tasting)
- ⛰️ Adventure (escape rooms, rock climbing, kayaking)
- 🧘 Relaxation (spa days, yoga, stargazing)
- 🎨 Creative (pottery, photography, dancing)
- ✨ Unique Experiences (farmers markets, karaoke, volunteering)

## 🔐 Google Calendar Setup (Optional)

To enable full calendar integration:

1. Create a Google Cloud Project
2. Enable Google Calendar API
3. Create OAuth 2.0 credentials
4. Add environment variables:

```env
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_client_secret
GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/callback
```

5. Uncomment and implement the API calls in `src/lib/googleCalendar.ts`

See the detailed guide in the walkthrough documentation.

## 💾 Data Storage

Currently uses browser localStorage for:
- Questionnaire responses
- Activity votes and preferences
- Saved date plans

For production with multiple users, replace with a backend database (PostgreSQL, MongoDB, etc.)

## 🎨 Design System

### Colors
- **Primary**: Purple gradient (#a855f7 → #9333ea)
- **Secondary**: Pink gradient (#f43f5e → #e11d48)
- **Background**: Deep purple (#0a0118, #150428)

### Effects
- Glassmorphism with backdrop blur
- Gradient text and borders
- Smooth animations (fade, scale, slide)
- Hover states and micro-interactions
- Loading and success states

### Responsive
- Mobile-first design
- Breakpoints: 640px, 768px, 1024px
- Touch-friendly interactions
- Optimized font scaling

## 🧪 Testing

```bash
# Build verification
npm run build

# Run development server
npm run dev
```

All pages and features have been tested:
- ✅ User flow from landing to confirmation
- ✅ Questionnaire validation and storage
- ✅ Suggestion algorithm accuracy
- ✅ Voting and filtering
- ✅ Date planning and saving
- ✅ Responsive design on multiple devices

## 📈 Future Enhancements

Potential additions:
- [ ] Backend API with database
- [ ] Multi-user/partner support
- [ ] Real-time calendar sync
- [ ] Activity images
- [ ] Weather integration
- [ ] Location-based suggestions
- [ ] Push notifications
- [ ] Date history and analytics
- [ ] Social sharing
- [ ] AI chat assistant

## 🤝 Contributing

This is a personal project for couples to plan dates. Feel free to fork and customize for your needs!

## 📄 License

MIT License - feel free to use and modify

## 💖 Credits

Built with passion for helping couples create meaningful experiences together.

---

**Happy Dating! 💕**

For detailed documentation, see the [walkthrough guide](./walkthrough.md).
