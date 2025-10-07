import {UUID} from "crypto";
import {supabase} from "@/app/supabase/supabase";

export const submitRating = async (id: UUID, newRating: number, reviewText = null) => {
    try {

        // Get current user
        const { data: { user }, error: authError } = await supabase.auth.getUser()
        if (authError || !user) {
            throw new Error('User not authenticated')
        }

        // Use upsert to insert or update
        const { data, error } = await supabase
            .from('product_ratings')
            .upsert({
                product_id: id,
                user_id: user.id,
                rating: newRating,
                review_text: reviewText,
                updated_at: new Date().toISOString()
            }, {
                onConflict: 'product_id,user_id' // Specify the unique constraint columns
            })
            .select()

        if (error) throw error

        console.log('Rating submitted successfully:', data)
        return data
    } catch (error) {
        console.error('Error submitting rating:', error)
        throw error
    }
}