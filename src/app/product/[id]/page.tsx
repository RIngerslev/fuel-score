"use client"
import {useState, useEffect} from 'react'
import {supabase} from "@/app/supabase/supabase";
import Link from "next/link";
import Image from "next/image";
import Rating from "@/app/rating";
import lightningIcon from "../../../../public/lightningIcon.svg"
import {useParams} from "next/navigation";


export default function ItemsList() {
    const [drink, setItem] = useState([])
    const [ratings, setRatings] = useState([])
    const [loading, setLoading] = useState(true)
    const [loadingRating, setLoadingRating] = useState(true)
    const params = useParams()
    const id = params.id as string
    const [rating, setRating] = useState<number>(0);

    useEffect(() => {
        const fetchData = async () => {
            await fetchProductAndRatings()
            const userRating = await getCurrentUserRating()
            if (userRating) {
                setRating(userRating.rating)
            }
        }
        fetchData()
    }, [])

    const fetchProductAndRatings = async () => {
        setLoading(true)
        setLoadingRating(true)
        try {
            const [productRes, ratingsRes] = await Promise.all([
                supabase
                    .from('products')
                    .select('*')
                    .eq('product_id', id)
                    .single(),
                supabase
                    .from('product_ratings')
                    .select(`
                    *,
                    users!inner(user_name)
                `)
                    .eq('product_id', id)
                    .order('created_at', { ascending: false })
            ])

            if (productRes.error) throw productRes.error
            if (ratingsRes.error) throw ratingsRes.error

            setItem(productRes.data)
            setRatings(ratingsRes.data)
        } catch (error) {
            console.error('Error fetching product or ratings:', error)
        } finally {
            setLoading(false)
            setLoadingRating(false)
        }
    }


    const getCurrentUserRating = async () => {
        try {
            const { data: { user }, error: authError } = await supabase.auth.getUser()
            if (authError || !user) return null

            const { data, error } = await supabase
                .from('product_ratings')
                .select('*')
                .eq('product_id', id)
                .eq('user_id', user.id)
                .single()

            if (error && error.code !== 'PGRST116') { // No rows found is OK
                throw error
            }
            return data
        } catch (error) {
            console.error('Error fetching user rating:', error)
            return null
        }
    }

    const submitRating = async (newRating: number, reviewText = null) => {
        try {
            setLoadingRating(true)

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

            // Refresh the ratings list and current user rating
            await fetchProductAndRatings()
            const updatedUserRating = await getCurrentUserRating()
            if (updatedUserRating) {
                setRating(updatedUserRating.rating)
            }

            console.log('Rating submitted successfully:', data)
            return data
        } catch (error) {
            console.error('Error submitting rating:', error)
            throw error
        } finally {
            setLoadingRating(false)
        }
    }

    const amountRating = ratings.length
    const averageRating = amountRating > 0
        ? ratings.reduce((sum, r) => sum + r.rating, 0) / amountRating
        : 0

    if (loading)
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="flex flex-col">
                    <Image
                        src={lightningIcon}
                        alt="lightningIcon"
                        width={150}
                        height={150}
                    />
                    <h1 className="mt-10 text-center text-primary font-bold">Loading</h1>
                </div>
            </div>
        )

    return (
        <div className="col-span-1 pt-[85px] pb-24 text-center">
            <h1 className="pt-10">{drink.brand}</h1>
            <h1 className="font-bold">{drink.name}</h1>
            <div className="flex flex-row justify-center">
                <Rating className="flex" count={6} value={
                    averageRating
                }/>
                <h2 className="mr-1">( {amountRating} )</h2>
            </div>
            <Image alt={drink.name} src={drink.image_url} width={200} height={200} className="mx-auto rounded-2xl h-[200px] w-auto"/>
            <div className="border-b w-44 mx-auto my-5">
                <h1>Add your review</h1>
                <Rating className="flex" edit={true} value={rating} onChange={(value) => setRating(value)} />
                <button
                    onClick={() => submitRating(rating)}
                    className="my-3 bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 disabled:opacity-50"
                    disabled={loadingRating}
                >
                    {loadingRating ? 'Submitting...' : 'Give vote'}
                </button>
            </div>

            {/* Ratings display */}
            {loadingRating ? (
                <div className="text-center py-4">
                    <p>Loading ratings...</p>
                </div>
            ) : (
                <div>
                    {ratings.length > 0 ? (
                        ratings.map((ratingItem) => (
                            <div key={ratingItem.product_ratings_id} className="m-4 p-2 border rounded-lg bg-gray-50">
                                <div className="flex flex-col items-center">
                                    <p className="text-gray-700 font-medium mb-1
                                    ">{ratingItem.users.user_name}</p>
                                    <div className="flex justify-center mb-1">
                                        <Rating className="flex" count={6} value={ratingItem.rating} />
                                    </div>
                                    {ratingItem.review_text && (
                                        <p className="text-gray-600 text-sm italic">"{ratingItem.review_text}"</p>
                                    )}
                                    <p className="text-xs text-gray-400 mt-1">
                                        {new Date(ratingItem.created_at).toLocaleDateString()}
                                    </p>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="text-center py-4">
                            <p className="text-gray-500">No ratings yet. Be the first to rate this product!</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}