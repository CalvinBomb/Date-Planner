// Type definitions for the Date Scheduler app

export interface User {
    id: string;
    name: string;
    email: string;
    calendarConnected: boolean;
}

export interface CalendarEvent {
    id: string;
    summary: string;
    start: string;
    end: string;
    userId: string;
}

export interface TimeSlot {
    start: Date;
    end: Date;
    date: string;
}

export type MoodType = 'energetic' | 'relaxed' | 'adventurous' | 'cozy' | 'romantic' | 'playful';

export type ActivityType =
    | 'outdoor'
    | 'indoor'
    | 'cultural'
    | 'food'
    | 'entertainment'
    | 'adventure'
    | 'sports'
    | 'creative'
    | 'relaxation';

export type BudgetLevel = 'free' | '$' | '$$' | '$$$';

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';

export type SocialPreference = 'just-us' | 'small-group' | 'public-venue';

export interface QuestionnaireResponse {
    userId: string;
    timestamp: Date;
    mood: MoodType[];
    activityType: ActivityType[];
    budget: BudgetLevel;
    timePreference: TimeOfDay[];
    socialPreference: SocialPreference;
    specificInterests?: string[];
    notes?: string;
}

export interface Activity {
    id: string;
    name: string;
    description: string;
    type: ActivityType[];
    moodCompatibility: MoodType[];
    budgetLevel: BudgetLevel[];
    timeOfDay: TimeOfDay[];
    weatherDependent: boolean;
    location?: string;
    estimatedDuration: number; // in minutes
    tags: string[];
    imageUrl?: string;
}

export interface SuggestionScore {
    activity: Activity;
    score: number;
    matchReasons: string[];
}

export interface VoteStatus {
    userId: string;
    activityId: string;
    vote: 'love' | 'like' | 'dislike';
    timestamp: Date;
}

export interface DatePlan {
    id: string;
    activity: Activity;
    selectedTime: TimeSlot;
    location: string;
    notes: string;
    createdAt: Date;
    status: 'planned' | 'confirmed' | 'completed' | 'cancelled';
    participants: string[];
    calendarEventIds?: string[];
}

export interface UserPreferences {
    userId: string;
    favoriteActivities: string[];
    dislikedActivities: string[];
    defaultBudget: BudgetLevel;
    interests: string[];
    locationPreferences: string[];
}

// Database Types
export interface PlanningSession {
    id: string;
    user_id: string;
    partner_id?: string;
    status: 'active' | 'completed' | 'cancelled';
    created_at: string;
}

export interface DBQuestionnaireResponse {
    id: string;
    session_id: string;
    user_id: string;
    mood: MoodType[];
    activity_type: ActivityType[];
    budget: BudgetLevel;
    time_preference: TimeOfDay[];
    social_preference: SocialPreference;
    created_at: string;
}

export interface DBVote {
    id: string;
    suggestion_id: string;
    user_id: string;
    vote_type: 'love' | 'like' | 'dislike';
    created_at: string;
}
