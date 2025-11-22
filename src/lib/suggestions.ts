import { Activity, QuestionnaireResponse, SuggestionScore } from './types';
import { activities } from './activities';

export function generateSuggestions(
    response1: QuestionnaireResponse,
    response2?: QuestionnaireResponse
): SuggestionScore[] {
    const suggestions: SuggestionScore[] = [];

    for (const activity of activities) {
        const score = calculateActivityScore(activity, response1, response2);
        const matchReasons = getMatchReasons(activity, response1, response2);

        suggestions.push({
            activity,
            score,
            matchReasons,
        });
    }

    // Sort by score descending
    return suggestions.sort((a, b) => b.score - a.score);
}

function calculateActivityScore(
    activity: Activity,
    response1: QuestionnaireResponse,
    response2?: QuestionnaireResponse
): number {
    let score = 0;

    // Helper function to check if arrays have common elements
    const hasCommonElement = (arr1: any[], arr2: any[]): boolean => {
        return arr1.some(item => arr2.includes(item));
    };

    // Score for mood compatibility (30 points max)
    const moods = response2
        ? [...response1.mood, ...response2.mood]
        : response1.mood;

    const moodMatches = moods.filter(mood =>
        activity.moodCompatibility.includes(mood)
    ).length;
    score += moodMatches * 10;

    // Score for activity type (25 points max)
    const activityTypes = response2
        ? [...response1.activityType, ...response2.activityType]
        : response1.activityType;

    const typeMatches = activityTypes.filter(type =>
        activity.type.includes(type)
    ).length;
    score += typeMatches * 12;

    // Score for budget compatibility (15 points)
    const budgets = response2
        ? [response1.budget, response2.budget]
        : [response1.budget];

    if (budgets.some(budget => activity.budgetLevel.includes(budget))) {
        score += 15;
    }

    // Score for time preference (15 points)
    const timePrefs = response2
        ? [...response1.timePreference, ...response2.timePreference]
        : response1.timePreference;

    if (hasCommonElement(timePrefs, activity.timeOfDay)) {
        score += 15;
    }

    // Bonus for specific interests match (15 points max)
    const interests = response2
        ? [...(response1.specificInterests || []), ...(response2.specificInterests || [])]
        : (response1.specificInterests || []);

    const interestMatches = interests.filter(interest =>
        activity.tags.some(tag => tag.toLowerCase().includes(interest.toLowerCase()))
    ).length;
    score += Math.min(interestMatches * 5, 15);

    // Bonus if both partners have similar mood (10 points)
    if (response2) {
        const commonMoods = response1.mood.filter(mood =>
            response2.mood.includes(mood)
        );
        if (commonMoods.length > 0 && hasCommonElement(commonMoods, activity.moodCompatibility)) {
            score += 10;
        }
    }

    return score;
}

function getMatchReasons(
    activity: Activity,
    response1: QuestionnaireResponse,
    response2?: QuestionnaireResponse
): string[] {
    const reasons: string[] = [];

    // Check mood matches
    const moods = response2
        ? [...new Set([...response1.mood, ...response2.mood])]
        : response1.mood;

    const matchedMoods = moods.filter(mood =>
        activity.moodCompatibility.includes(mood)
    );

    if (matchedMoods.length > 0) {
        reasons.push(`Perfect for ${matchedMoods.join(', ')} moods`);
    }

    // Check activity type matches
    const activityTypes = response2
        ? [...new Set([...response1.activityType, ...response2.activityType])]
        : response1.activityType;

    const matchedTypes = activityTypes.filter(type =>
        activity.type.includes(type)
    );

    if (matchedTypes.length > 0) {
        reasons.push(`Matches your ${matchedTypes[0]} preference`);
    }

    // Check budget
    const budgets = response2
        ? [response1.budget, response2.budget]
        : [response1.budget];

    if (budgets.some(budget => activity.budgetLevel.includes(budget))) {
        reasons.push(`Fits your budget`);
    }

    // Check time preference
    const timePrefs = response2
        ? [...new Set([...response1.timePreference, ...response2.timePreference])]
        : response1.timePreference;

    const matchedTime = timePrefs.filter(time =>
        activity.timeOfDay.includes(time)
    );

    if (matchedTime.length > 0) {
        reasons.push(`Great for ${matchedTime[0]}`);
    }

    // If both partners responded and have similar moods
    if (response2) {
        const commonMoods = response1.mood.filter(mood =>
            response2.mood.includes(mood)
        );
        if (commonMoods.length > 0) {
            reasons.push(`Both of you are feeling ${commonMoods[0]}`);
        }
    }

    return reasons.slice(0, 3); // Return top 3 reasons
}

export function filterByVotes(
    suggestions: SuggestionScore[],
    votesUser1: Map<string, 'love' | 'like' | 'dislike'>,
    votesUser2?: Map<string, 'love' | 'like' | 'dislike'>
): SuggestionScore[] {
    return suggestions.filter(suggestion => {
        const vote1 = votesUser1.get(suggestion.activity.id);
        const vote2 = votesUser2?.get(suggestion.activity.id);

        // If single user, show anything they didn't dislike
        if (!votesUser2) {
            return vote1 !== 'dislike';
        }

        // For couples, show activities both liked or loved
        const liked1 = vote1 === 'love' || vote1 === 'like';
        const liked2 = vote2 === 'love' || vote2 === 'like';

        return liked1 && liked2;
    });
}

export function getMutualFavorites(
    suggestions: SuggestionScore[],
    votesUser1: Map<string, 'love' | 'like' | 'dislike'>,
    votesUser2: Map<string, 'love' | 'like' | 'dislike'>
): SuggestionScore[] {
    return suggestions.filter(suggestion => {
        const vote1 = votesUser1.get(suggestion.activity.id);
        const vote2 = votesUser2.get(suggestion.activity.id);

        return vote1 === 'love' && vote2 === 'love';
    });
}
