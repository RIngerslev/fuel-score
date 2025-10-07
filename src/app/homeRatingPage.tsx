"use client"
import {useState, useEffect} from 'react'
import {supabase} from "@/app/supabase/supabase";
import Link from "next/link";
import Image from "next/image";
import Rating from "@/app/rating";
import lightningIcon from "../../public/lightningIcon.svg"

export default function ItemsList() {
    const [drinks, setItems] = useState<any[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const fetchData = async () => {
            await fetchItemsAndRatings()
        }
        fetchData()
    }, [])

    const fetchItemsAndRatings = async () => {
        try {
            setLoading(true)
            const [{data: products, error: productsError}, {data: ratings, error: ratingsError}] = await Promise.all([
                supabase.from('products').select('*').order('created_at', {ascending: false}),
                supabase.from('product_ratings').select('product_id, rating')
            ])

            if (productsError) throw productsError
            if (ratingsError) throw ratingsError

            // Group ratings by product_id
            const ratingsMap: Record<string, number[]> = {}
            ratings.forEach((r: {product_id: string, rating: number}) => {
                if (!ratingsMap[r.product_id]) ratingsMap[r.product_id] = []
                ratingsMap[r.product_id].push(r.rating)
            })

            // Add averageRating and amountRating to each product
            const drinksWithRatings = products.map((drink: any) => {
                const productRatings = ratingsMap[drink.product_id] || []
                const amountRating = productRatings.length
                const averageRating = amountRating > 0
                    ? productRatings.reduce((sum, val) => sum + val, 0) / amountRating
                    : 0
                return {...drink, amountRating, averageRating}
            })

            setItems(drinksWithRatings)
        } catch (error) {
            console.error('Error fetching products or ratings:', error)
        } finally {
            setLoading(false)
        }
    }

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
        <div className="col-span-1 pt-[85px] pb-24">
            <li className="list-none py-1"> {drinks.map((drink) => (
                <Link key={drink.product_id} href={`/product/${drink.product_id}`}>
                    <ul key={drink.product_id}
                        className="flex flex-col-2 space-x-4 justify-between bg-[white] h-30 rounded-xl shadow-xl p-3 my-4 mx-4 lg:mx-72 overflow-hidden">
                        <div className="flex-1">
                            <div className="flex mb-1 font-semibold">
                                <h2>{drink.name}</h2>
                            </div>
                            <div className="flex mb-1">
                                <h2 className="mr-2 bg-green-700 text-white rounded-lg px-2">{drink.brand}</h2>
                                <h2 className="mr-1">( {drink.amountRating} )</h2>
                            </div>
                            <div className="flex ml-0.5">
                                <Rating className="flex" count={6} value={drink.averageRating}/>
                            </div>
                        </div>
                        <div className="flex justify-end items-center h-full">
                            <div
                                className="h-full aspect-square rounded-full overflow-hidden shadow-lg p-2 bg-white flex items-center justify-center">
                                <Image
                                    src={drink.image_url}
                                    width={100}
                                    height={100}
                                    alt="Drink Image"
                                    className="h-full w-auto object-cover object-center"
                                />
                            </div>
                        </div>
                    </ul>
                </Link>
            ))}
            </li>
        </div>
    )
}
