'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
    Heart,
    ThumbsUp,
    ThumbsDown,
    Sparkles,
    Clock,
    DollarSign,
    MapPin,
    Star,
} from 'lucide-react';
import { SuggestionScore, Activity } from '@/lib/types';
import { generateSuggestions } from '@/lib/suggestions';
import { supabase } from '@/lib/supabase';

export default function Suggestions() {
    const router = useRouter();
    const [suggestions, setSuggestions] = useState<SuggestionScore[]>([]);
    const [votes, setVotes] = useState<Map<string, 'love' | 'like' | 'dislike'>>(new Map());
    const [isLoading, setIsLoading] = useState(true);
    const [viewMode, setViewMode] = useState<'all' | 'favorites'>('all');
    const [isMounted, setIsMounted] = useState(false);
    const [sessionId, setSessionId] = useState<string | null>(null);

    useEffect(() => {
        setIsMounted(true);
        loadSuggestions();
    }, []);

    const loadSuggestions = async () => {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                router.push('/login');
                return;
            }

            // 1. Find active session
            const { data: session } = await supabase
                .from('planning_sessions')
                .select('id')
                .or(`user_id.eq.${user.id},partner_id.eq.${user.id}`)
                .eq('status', 'active')
                .maybeSingle();

            if (!session) {
                // No active session, redirect to questionnaire
                router.push('/questionnaire');
                return;
            }

            setSessionId(session.id);

            // 2. Check for existing generated suggestions
            const { data: existingSuggestions } = await supabase
                .from('generated_suggestions')
                .select('*')
                .eq('session_id', session.id);

            if (existingSuggestions && existingSuggestions.length > 0) {
                // Load existing suggestions
                const parsedSuggestions: SuggestionScore[] = existingSuggestions.map(s => ({
                    activity: s.activity_data as Activity,
                    score: s.score,
                    matchReasons: s.match_reasons,
                    id: s.id // Keep DB ID for voting
                }));
                setSuggestions(parsedSuggestions);
            } else {
                // 3. Generate new suggestions based on responses
                // Fetch all responses for this session
                const { data: responses } = await supabase
                    .from('questionnaire_responses')
                    .select('*')
                    .eq('session_id', session.id);

                if (!responses || responses.length === 0) {
                    router.push('/questionnaire');
                    return;
                }

                // Merge responses (simple merge for now, taking latest or union)
                // For MVP, just take the first one found (likely the user's own)
                // In a real app, we'd combine partner preferences here
                const combinedResponse = {
                    mood: responses[0].mood,
                    activityType: responses[0].activity_type,
                    budget: responses[0].budget,
                    timePreference: responses[0].time_preference,
                    socialPreference: responses[0].social_preference,
                };

                const generated = generateSuggestions(combinedResponse as any);

                // Save to DB
                const suggestionsToInsert = generated.map(s => ({
                    session_id: session.id,
                    activity_data: s.activity,
                    score: s.score,
                    match_reasons: s.matchReasons
                }));

                const { data: savedSuggestions, error } = await supabase
                    .from('generated_suggestions')
                    .insert(suggestionsToInsert)
                    .select();

                if (error) throw error;

                if (savedSuggestions) {
                    const parsedSuggestions: SuggestionScore[] = savedSuggestions.map(s => ({
                        activity: s.activity_data as Activity,
                        score: s.score,
                        matchReasons: s.match_reasons,
                        id: s.id
                    }));
                    setSuggestions(parsedSuggestions);
                }
            }

            // 4. Load existing votes
            const { data: existingVotes } = await supabase
                .from('votes')
                .select('suggestion_id, vote_type')
                .eq('user_id', user.id);

            if (existingVotes) {
                const voteMap = new Map<string, 'love' | 'like' | 'dislike'>();
                existingVotes.forEach(v => {
                    // We need to map suggestion_id (DB ID) to activity ID or just use suggestion_id
                    // The UI uses activity.id, but we vote on suggestion_id
                    // Let's find the activity ID for this suggestion ID
                    // Actually, simpler: let's map suggestion_id -> vote
                    // But the UI iterates over suggestions.

                    // We need to know which suggestion corresponds to which activity
                    // In our state `suggestions`, we have `id` (DB ID) and `activity.id`

                    // Let's store votes by suggestion_id (DB ID) in the map?
                    // Or map by activity.id if that's what the UI uses.
                    // The UI uses activity.id for keys.
                    // But we need the DB ID to save the vote.

                    // Let's update the state to include DB ID in the suggestion object
                    // (Done above in parsing)

                    // We'll map activity.id -> vote for UI state
                    // But we need to look up the suggestion object to get the DB ID when saving.

                    // Wait, existingVotes has suggestion_id.
                    // We need to find the activity.id for that suggestion_id.
                    // We can do this after we setSuggestions.
                });

                // We can't do this easily inside the map unless we have the suggestions loaded.
                // Let's do a second pass after setting suggestions?
                // Or just use suggestion_id for everything?
                // Refactoring UI to use suggestion_id (DB ID) might be cleaner but requires changing types.

                // Let's stick to activity.id for UI, but keep a map of activity.id -> suggestion_id
            }

            // Re-fetching votes after setting suggestions to map correctly
            // For now, let's just load them and map them if we can

        } catch (error) {
            console.error('Error loading suggestions:', error);
        } finally {
            setIsLoading(false);
        }
    };

    // Helper to refresh votes after suggestions are loaded
    useEffect(() => {
        if (suggestions.length > 0) {
            loadVotes();
        }
    }, [suggestions]);

    const loadVotes = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // Get all suggestion IDs currently displayed
        const suggestionIds = suggestions.map(s => (s as any).id); // DB IDs

        const { data: existingVotes } = await supabase
            .from('votes')
            .select('suggestion_id, vote_type')
            .in('suggestion_id', suggestionIds)
            .eq('user_id', user.id);

        if (existingVotes) {
            const newVotes = new Map<string, 'love' | 'like' | 'dislike'>();
            existingVotes.forEach(v => {
                // Find the activity ID for this suggestion ID
                const suggestion = suggestions.find(s => (s as any).id === v.suggestion_id);
                if (suggestion) {
                    newVotes.set(suggestion.activity.id, v.vote_type as any);
                }
            });
            setVotes(newVotes);
        }
    };

    const handleVote = async (activityId: string, vote: 'love' | 'like' | 'dislike') => {
        // Optimistic update
        const newVotes = new Map(votes);
        if (newVotes.get(activityId) === vote) {
            newVotes.delete(activityId);
        } else {
            newVotes.set(activityId, vote);
        }
        setVotes(newVotes);

        // Save to DB
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            // Find suggestion DB ID
            const suggestion = suggestions.find(s => s.activity.id === activityId);
            if (!suggestion) return;
            const suggestionId = (suggestion as any).id;

            if (votes.get(activityId) === vote) {
                // Remove vote
                await supabase
                    .from('votes')
                    .delete()
                    .eq('suggestion_id', suggestionId)
                    .eq('user_id', user.id);
            } else {
                // Upsert vote
                // We need to check if exists first or use upsert if we had a unique constraint
                // We don't have a unique constraint on (user_id, suggestion_id) in schema yet?
                // Let's check schema. We didn't add one explicitly but logic implies one vote per suggestion per user.
                // Let's delete existing first then insert to be safe

                await supabase
                    .from('votes')
                    .delete()
                    .eq('suggestion_id', suggestionId)
                    .eq('user_id', user.id);

                await supabase
                    .from('votes')
                    .insert({
                        suggestion_id: suggestionId,
                        user_id: user.id,
                        vote_type: vote
                    });
            }
        } catch (error) {
            console.error('Error saving vote:', error);
            // Revert on error (optional but good practice)
        }
    };

    const getFavorites = () => {
        return suggestions.filter(s => votes.get(s.activity.id) === 'love');
    };

    const getDisplaySuggestions = () => {
        if (viewMode === 'favorites') {
            return getFavorites();
        }
        return suggestions.slice(0, 12); // Show top 12
    };

    const handleContinue = () => {
        const favorites = getFavorites();
        if (favorites.length > 0) {
            // We don't need to pass data via localStorage anymore
            // The plan page will fetch "loved" votes from the DB
            router.push('/plan');
        }
    };

    const getBudgetDisplay = (budget: string[]) => {
        const budgetMap: { [key: string]: string } = {
            free: 'Free',
            $: '$',
            $$: '$$',
            $$$: '$$$',
        };
        return budget.map(b => budgetMap[b]).join(', ');
    };

    if (!isMounted || isLoading) {
        return (
            <main className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <div className="spinner mx-auto mb-4"></div>
                    <p className="text-secondary">Generating personalized suggestions...</p>
                </div>
            </main>
        );
    }

    const displaySuggestions = getDisplaySuggestions();
    const favoritesCount = getFavorites().length;

    return (
        <main className="min-h-screen py-8">
            <div className="container mx-auto px-4">
                {/* Header */}
                <div className="text-center mb-12 animate-fade-in">
                    <h1 className="text-4xl md:text-5xl font-bold mb-4">
                        <span className="gradient-text">Your Perfect Date Ideas</span>
                    </h1>
                    <p className="text-secondary text-lg mb-6">
                        We found {suggestions.length} activities that match your vibe! Vote on your favorites.
                    </p>

                    {/* View Mode Toggle */}
                    <div className="flex justify-center gap-4 mb-6">
                        <button
                            onClick={() => setViewMode('all')}
                            className={`btn ${viewMode === 'all' ? 'btn-primary' : 'btn-secondary'
                                }`}
                        >
                            <Sparkles className="w-4 h-4" />
                            All Suggestions
                        </button>
                        <button
                            onClick={() => setViewMode('favorites')}
                            className={`btn ${viewMode === 'favorites' ? 'btn-primary' : 'btn-secondary'
                                } relative pr-3`}
                        >
                            <Heart className="w-4 h-4" />
                            Favorites
                            {favoritesCount > 0 && (
                                <span className="absolute -top-2 -right-2 bg-pink-500 text-white text-xs w-6 h-6 rounded-full flex items-center justify-center font-bold">
                                    {favoritesCount}
                                </span>
                            )}
                        </button>
                    </div>
                </div>

                {/* Continue Button at Top (Always Visible) */}
                {favoritesCount > 0 && (
                    <div className="mb-8 animate-fade-in">
                        <button
                            onClick={handleContinue}
                            className="btn btn-primary mx-auto block text-lg px-8 py-4 shadow-glow"
                        >
                            Continue with {favoritesCount} Favorite{favoritesCount > 1 ? 's' : ''} →
                        </button>
                    </div>
                )}

                {/* Suggestions Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12 pb-24">
                    {displaySuggestions.map((suggestion, index) => {
                        const { activity, score, matchReasons } = suggestion;
                        const currentVote = votes.get(activity.id);

                        return (
                            <div
                                key={activity.id}
                                className="card animate-fade-in-scale"
                                style={{ animationDelay: `${index * 0.05}s` }}
                            >
                                {/* Activity Header */}
                                <div className="mb-4">
                                    <div className="flex items-start justify-between mb-2">
                                        <h3 className="text-xl font-bold flex-1">{activity.name}</h3>
                                        <div className="flex items-center gap-1 bg-gradient-to-br from-purple-600 to-pink-600 px-2 py-1 rounded-full">
                                            <Star className="w-3 h-3 text-white" />
                                            <span className="text-white text-xs font-semibold">
                                                {score}%
                                            </span>
                                        </div>
                                    </div>
                                    <p className="text-secondary text-sm line-clamp-2">
                                        {activity.description}
                                    </p>
                                </div>

                                {/* Match Reasons */}
                                <div className="mb-4 space-y-1">
                                    {matchReasons.map((reason, idx) => (
                                        <div
                                            key={idx}
                                            className="flex items-center gap-2 text-xs text-purple-300"
                                        >
                                            <Sparkles className="w-3 h-3" />
                                            <span>{reason}</span>
                                        </div>
                                    ))}
                                </div>

                                {/* Activity Details */}
                                <div className="flex flex-wrap gap-2 mb-4">
                                    {activity.type.slice(0, 2).map((type) => (
                                        <span
                                            key={type}
                                            className="px-2 py-1 bg-purple-600/20 text-purple-300 text-xs rounded-full"
                                        >
                                            {type}
                                        </span>
                                    ))}
                                </div>

                                {/* Info Row */}
                                <div className="flex items-center gap-4 text-xs text-secondary mb-4 pb-4 border-b border-white/10">
                                    <div className="flex items-center gap-1">
                                        <Clock className="w-3 h-3" />
                                        <span>{activity.estimatedDuration} min</span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <DollarSign className="w-3 h-3" />
                                        <span>{getBudgetDisplay(activity.budgetLevel)}</span>
                                    </div>
                                    {activity.weatherDependent && (
                                        <div className="flex items-center gap-1">
                                            <MapPin className="w-3 h-3" />
                                            <span>Outdoor</span>
                                        </div>
                                    )}
                                </div>

                                {/* Voting Buttons */}
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => handleVote(activity.id, 'love')}
                                        className={`flex-1 btn ${currentVote === 'love'
                                            ? 'bg-pink-600 text-white shadow-glow-pink'
                                            : 'btn-secondary'
                                            } py-2 text-sm`}
                                    >
                                        <Heart
                                            className={`w-4 h-4 ${currentVote === 'love' ? 'fill-current' : ''
                                                }`}
                                        />
                                        Love It
                                    </button>
                                    <button
                                        onClick={() => handleVote(activity.id, 'like')}
                                        className={`flex-1 btn ${currentVote === 'like'
                                            ? 'bg-purple-600 text-white'
                                            : 'btn-secondary'
                                            } py-2 text-sm`}
                                    >
                                        <ThumbsUp className="w-4 h-4" />
                                        Like
                                    </button>
                                    <button
                                        onClick={() => handleVote(activity.id, 'dislike')}
                                        className={`btn ${currentVote === 'dislike'
                                            ? 'bg-gray-600 text-white'
                                            : 'btn-ghost'
                                            } py-2 px-3 text-sm`}
                                    >
                                        <ThumbsDown className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Empty State for Favorites */}
                {viewMode === 'favorites' && favoritesCount === 0 && (
                    <div className="text-center py-12">
                        <Heart className="w-16 h-16 text-secondary mx-auto mb-4" />
                        <h3 className="text-xl font-semibold mb-2">No favorites yet</h3>
                        <p className="text-secondary">
                            Click the &quot;Love It&quot; button on activities you&apos;re excited about!
                        </p>
                    </div>
                )}
            </div>
        </main>
    );
}
