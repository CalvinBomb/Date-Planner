'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
    Heart,
    Sparkles,
    Sun,
    Moon,
    Coffee,
    DollarSign,
    Users,
    Zap,
    Home,
    Mountain,
    Utensils,
    Palette,
    ChevronRight,
    ChevronLeft,
    Loader2
} from 'lucide-react';
import { QuestionnaireResponse, MoodType, ActivityType, BudgetLevel, TimeOfDay, SocialPreference } from '@/lib/types';
import { supabase } from '@/lib/supabase';

export default function Questionnaire() {
    const router = useRouter();
    const [currentStep, setCurrentStep] = useState(0);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [responses, setResponses] = useState<Partial<QuestionnaireResponse>>({
        mood: [],
        activityType: [],
        timePreference: [],
    });

    const totalSteps = 5;

    // Step 1: Mood Selection
    const moodOptions: { value: MoodType; icon: any; label: string; color: string }[] = [
        { value: 'energetic', icon: Zap, label: 'Energetic', color: 'from-yellow-500 to-orange-500' },
        { value: 'relaxed', icon: Coffee, label: 'Relaxed', color: 'from-blue-500 to-cyan-500' },
        { value: 'adventurous', icon: Mountain, label: 'Adventurous', color: 'from-green-500 to-emerald-500' },
        { value: 'cozy', icon: Home, label: 'Cozy', color: 'from-orange-500 to-red-500' },
        { value: 'romantic', icon: Heart, label: 'Romantic', color: 'from-pink-500 to-rose-500' },
        { value: 'playful', icon: Sparkles, label: 'Playful', color: 'from-purple-500 to-pink-500' },
    ];

    // Step 2: Activity Type
    const activityOptions: { value: ActivityType; icon: any; label: string; color: string }[] = [
        { value: 'outdoor', icon: Sun, label: 'Outdoor', color: 'from-green-500 to-teal-500' },
        { value: 'indoor', icon: Home, label: 'Indoor', color: 'from-blue-500 to-indigo-500' },
        { value: 'food', icon: Utensils, label: 'Food & Dining', color: 'from-orange-500 to-red-500' },
        { value: 'cultural', icon: Palette, label: 'Cultural', color: 'from-purple-500 to-pink-500' },
        { value: 'entertainment', icon: Sparkles, label: 'Entertainment', color: 'from-pink-500 to-rose-500' },
        { value: 'adventure', icon: Mountain, label: 'Adventure', color: 'from-yellow-500 to-orange-500' },
        { value: 'sports', icon: Zap, label: 'Sports', color: 'from-cyan-500 to-blue-500' },
        { value: 'creative', icon: Palette, label: 'Creative', color: 'from-violet-500 to-purple-500' },
    ];

    // Step 3: Budget
    const budgetOptions: { value: BudgetLevel; icon: any; label: string; description: string }[] = [
        { value: 'free', icon: Heart, label: 'Free', description: 'No cost activities' },
        { value: '$', icon: DollarSign, label: '$', description: 'Budget friendly' },
        { value: '$$', icon: DollarSign, label: '$$', description: 'Moderate spending' },
        { value: '$$$', icon: DollarSign, label: '$$$', description: 'Special occasion' },
    ];

    // Step 4: Time Preference
    const timeOptions: { value: TimeOfDay; icon: any; label: string; color: string }[] = [
        { value: 'morning', icon: Coffee, label: 'Morning', color: 'from-yellow-400 to-orange-400' },
        { value: 'afternoon', icon: Sun, label: 'Afternoon', color: 'from-orange-400 to-amber-400' },
        { value: 'evening', icon: Sun, label: 'Evening', color: 'from-purple-400 to-pink-400' },
        { value: 'night', icon: Moon, label: 'Night', color: 'from-indigo-500 to-purple-500' },
    ];

    // Step 5: Social Preference
    const socialOptions: { value: SocialPreference; icon: any; label: string; description: string }[] = [
        { value: 'just-us', icon: Heart, label: 'Just Us Two', description: 'Private, intimate setting' },
        { value: 'small-group', icon: Users, label: 'Small Group', description: 'With close friends' },
        { value: 'public-venue', icon: Users, label: 'Public Venue', description: "Don't mind crowds" },
    ];

    const handleMoodSelect = (mood: MoodType) => {
        const currentMoods = responses.mood || [];
        if (currentMoods.includes(mood)) {
            setResponses({
                ...responses,
                mood: currentMoods.filter(m => m !== mood),
            });
        } else {
            setResponses({
                ...responses,
                mood: [...currentMoods, mood],
            });
        }
    };

    const handleActivitySelect = (activity: ActivityType) => {
        const currentActivities = responses.activityType || [];
        if (currentActivities.includes(activity)) {
            setResponses({
                ...responses,
                activityType: currentActivities.filter(a => a !== activity),
            });
        } else {
            setResponses({
                ...responses,
                activityType: [...currentActivities, activity],
            });
        }
    };

    const handleTimeSelect = (time: TimeOfDay) => {
        const currentTimes = responses.timePreference || [];
        if (currentTimes.includes(time)) {
            setResponses({
                ...responses,
                timePreference: currentTimes.filter(t => t !== time),
            });
        } else {
            setResponses({
                ...responses,
                timePreference: [...currentTimes, time],
            });
        }
    };

    const handleNext = () => {
        if (currentStep < totalSteps - 1) {
            setCurrentStep(currentStep + 1);
        }
    };

    const handleBack = () => {
        if (currentStep > 0) {
            setCurrentStep(currentStep - 1);
        }
    };

    const handleSubmit = async () => {
        setIsSubmitting(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                // Fallback for dev/demo if not logged in, though middleware should catch this
                router.push('/login');
                return;
            }

            // 1. Get user profile to check for partner
            const { data: profile } = await supabase
                .from('profiles')
                .select('partner_id')
                .eq('id', user.id)
                .single();

            // 2. Find active session
            let sessionId: string;

            const { data: existingSession } = await supabase
                .from('planning_sessions')
                .select('id')
                .or(`user_id.eq.${user.id},partner_id.eq.${user.id}`)
                .eq('status', 'active')
                .maybeSingle();

            if (existingSession) {
                sessionId = existingSession.id;
            } else {
                // Create new session
                const { data: newSession, error: createError } = await supabase
                    .from('planning_sessions')
                    .insert({
                        user_id: user.id,
                        partner_id: profile?.partner_id,
                        status: 'active'
                    })
                    .select()
                    .single();

                if (createError) throw createError;
                sessionId = newSession.id;
            }

            // 3. Save Response
            const { error: responseError } = await supabase
                .from('questionnaire_responses')
                .insert({
                    session_id: sessionId,
                    user_id: user.id,
                    mood: responses.mood,
                    activity_type: responses.activityType,
                    budget: responses.budget,
                    time_preference: responses.timePreference,
                    social_preference: responses.socialPreference
                });

            if (responseError) throw responseError;

            // Navigate to suggestions
            router.push('/suggestions');

        } catch (error) {
            console.error('Error submitting questionnaire:', error);
            alert('Failed to save responses. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const canProceed = () => {
        switch (currentStep) {
            case 0:
                return (responses.mood?.length || 0) > 0;
            case 1:
                return (responses.activityType?.length || 0) > 0;
            case 2:
                return !!responses.budget;
            case 3:
                return (responses.timePreference?.length || 0) > 0;
            case 4:
                return !!responses.socialPreference;
            default:
                return false;
        }
    };

    return (
        <main className="min-h-screen py-8">
            <div className="container mx-auto px-4 max-w-4xl">
                {/* Header */}
                <div className="text-center mb-12 animate-fade-in">
                    <h1 className="text-4xl md:text-5xl font-bold mb-4">
                        <span className="gradient-text">Let&apos;s Find Your Perfect Date</span>
                    </h1>
                    <p className="text-secondary text-lg">
                        Answer a few questions to get personalized suggestions
                    </p>
                </div>

                {/* Progress Bar */}
                <div className="mb-12 animate-fade-in" style={{ animationDelay: '0.1s' }}>
                    <div className="flex justify-between items-center mb-2">
                        <span className="text-sm text-secondary">Progress</span>
                        <span className="text-sm font-semibold">
                            {currentStep + 1} of {totalSteps}
                        </span>
                    </div>
                    <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-500"
                            style={{ width: `${((currentStep + 1) / totalSteps) * 100}%` }}
                        ></div>
                    </div>
                </div>

                {/* Question Content */}
                <div className="mb-12">
                    {/* Step 0: Mood */}
                    {currentStep === 0 && (
                        <div className="animate-fade-in-scale">
                            <h2 className="text-2xl md:text-3xl font-bold mb-3 text-center">
                                How are you feeling today?
                            </h2>
                            <p className="text-secondary text-center mb-8">
                                Select all that apply
                            </p>
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                {moodOptions.map((option) => {
                                    const Icon = option.icon;
                                    const isSelected = responses.mood?.includes(option.value);
                                    return (
                                        <button
                                            key={option.value}
                                            onClick={() => handleMoodSelect(option.value)}
                                            className={`card card-interactive p-6 ${isSelected ? 'shadow-glow ring-2 ring-purple-500' : ''
                                                }`}
                                        >
                                            <div className="flex flex-col items-center text-center gap-3">
                                                <div className={`bg-gradient-to-br ${option.color} p-4 rounded-xl`}>
                                                    <Icon className="w-8 h-8 text-white" />
                                                </div>
                                                <span className="font-semibold">{option.label}</span>
                                                {isSelected && (
                                                    <div className="w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center">
                                                        <span className="text-white text-sm">✓</span>
                                                    </div>
                                                )}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Step 1: Activity Type */}
                    {currentStep === 1 && (
                        <div className="animate-fade-in-scale">
                            <h2 className="text-2xl md:text-3xl font-bold mb-3 text-center">
                                What type of activities interest you?
                            </h2>
                            <p className="text-secondary text-center mb-8">
                                Choose your preferences
                            </p>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                {activityOptions.map((option) => {
                                    const Icon = option.icon;
                                    const isSelected = responses.activityType?.includes(option.value);
                                    return (
                                        <button
                                            key={option.value}
                                            onClick={() => handleActivitySelect(option.value)}
                                            className={`card card-interactive p-6 ${isSelected ? 'shadow-glow ring-2 ring-purple-500' : ''
                                                }`}
                                        >
                                            <div className="flex flex-col items-center text-center gap-3">
                                                <div className={`bg-gradient-to-br ${option.color} p-4 rounded-xl`}>
                                                    <Icon className="w-6 h-6 text-white" />
                                                </div>
                                                <span className="font-semibold text-sm">{option.label}</span>
                                                {isSelected && (
                                                    <div className="w-5 h-5 bg-purple-500 rounded-full flex items-center justify-center">
                                                        <span className="text-white text-xs">✓</span>
                                                    </div>
                                                )}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Step 2: Budget */}
                    {currentStep === 2 && (
                        <div className="animate-fade-in-scale">
                            <h2 className="text-2xl md:text-3xl font-bold mb-3 text-center">
                                What&apos;s your budget for this date?
                            </h2>
                            <p className="text-secondary text-center mb-8">
                                Select one option
                            </p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl mx-auto">
                                {budgetOptions.map((option) => {
                                    const Icon = option.icon;
                                    const isSelected = responses.budget === option.value;
                                    return (
                                        <button
                                            key={option.value}
                                            onClick={() => setResponses({ ...responses, budget: option.value })}
                                            className={`card card-interactive p-6 ${isSelected ? 'shadow-glow ring-2 ring-purple-500' : ''
                                                }`}
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className="bg-gradient-to-br from-purple-600 to-pink-600 p-4 rounded-xl">
                                                    <Icon className="w-8 h-8 text-white" />
                                                </div>
                                                <div className="text-left flex-1">
                                                    <div className="font-bold text-xl mb-1">{option.label}</div>
                                                    <div className="text-secondary text-sm">{option.description}</div>
                                                </div>
                                                {isSelected && (
                                                    <div className="w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center">
                                                        <span className="text-white text-sm">✓</span>
                                                    </div>
                                                )}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Step 3: Time Preference */}
                    {currentStep === 3 && (
                        <div className="animate-fade-in-scale">
                            <h2 className="text-2xl md:text-3xl font-bold mb-3 text-center">
                                When do you prefer to go out?
                            </h2>
                            <p className="text-secondary text-center mb-8">
                                Select all that work for you
                            </p>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                {timeOptions.map((option) => {
                                    const Icon = option.icon;
                                    const isSelected = responses.timePreference?.includes(option.value);
                                    return (
                                        <button
                                            key={option.value}
                                            onClick={() => handleTimeSelect(option.value)}
                                            className={`card card-interactive p-6 ${isSelected ? 'shadow-glow ring-2 ring-purple-500' : ''
                                                }`}
                                        >
                                            <div className="flex flex-col items-center text-center gap-3">
                                                <div className={`bg-gradient-to-br ${option.color} p-4 rounded-xl`}>
                                                    <Icon className="w-8 h-8 text-white" />
                                                </div>
                                                <span className="font-semibold">{option.label}</span>
                                                {isSelected && (
                                                    <div className="w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center">
                                                        <span className="text-white text-sm">✓</span>
                                                    </div>
                                                )}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Step 4: Social Preference */}
                    {currentStep === 4 && (
                        <div className="animate-fade-in-scale">
                            <h2 className="text-2xl md:text-3xl font-bold mb-3 text-center">
                                How social do you want to be?
                            </h2>
                            <p className="text-secondary text-center mb-8">
                                Select your preference
                            </p>
                            <div className="grid grid-cols-1 gap-4 max-w-2xl mx-auto">
                                {socialOptions.map((option) => {
                                    const Icon = option.icon;
                                    const isSelected = responses.socialPreference === option.value;
                                    return (
                                        <button
                                            key={option.value}
                                            onClick={() =>
                                                setResponses({ ...responses, socialPreference: option.value })
                                            }
                                            className={`card card-interactive p-6 ${isSelected ? 'shadow-glow ring-2 ring-purple-500' : ''
                                                }`}
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className="bg-gradient-to-br from-purple-600 to-pink-600 p-4 rounded-xl">
                                                    <Icon className="w-8 h-8 text-white" />
                                                </div>
                                                <div className="text-left flex-1">
                                                    <div className="font-bold text-xl mb-1">{option.label}</div>
                                                    <div className="text-secondary text-sm">{option.description}</div>
                                                </div>
                                                {isSelected && (
                                                    <div className="w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center">
                                                        <span className="text-white text-sm">✓</span>
                                                    </div>
                                                )}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>

                {/* Navigation Buttons */}
                <div className="flex justify-between items-center">
                    <button
                        onClick={handleBack}
                        disabled={currentStep === 0 || isSubmitting}
                        className={`btn btn-secondary ${currentStep === 0 ? 'opacity-50 cursor-not-allowed' : ''
                            }`}
                    >
                        <ChevronLeft className="w-5 h-5" />
                        Back
                    </button>

                    {currentStep < totalSteps - 1 ? (
                        <button
                            onClick={handleNext}
                            disabled={!canProceed()}
                            className={`btn btn-primary ${!canProceed() ? 'opacity-50 cursor-not-allowed' : ''
                                }`}
                        >
                            Next
                            <ChevronRight className="w-5 h-5" />
                        </button>
                    ) : (
                        <button
                            onClick={handleSubmit}
                            disabled={!canProceed() || isSubmitting}
                            className={`btn btn-primary ${!canProceed() || isSubmitting ? 'opacity-50 cursor-not-allowed' : ''
                                }`}
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                    Saving...
                                </>
                            ) : (
                                <>
                                    See Suggestions
                                    <Sparkles className="w-5 h-5" />
                                </>
                            )}
                        </button>
                    )}
                </div>
            </div>
        </main>
    );
}
