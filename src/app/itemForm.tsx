"use client"
import { useState } from 'react'
import {supabase} from "@/app/supabase/supabase";
import {useRouter} from "next/navigation";
import {submitRating} from "@/app/supabase/api/PostProductRating";

export default function ItemForm() {
    const [brand, setBrand] = useState('')
    const [name, setName] = useState('')
    const [rating, setRating] = useState(1)
    const [image, setImage] = useState(null)
    const [loading, setLoading] = useState(false)
    const [preview, setPreview] = useState(null)
    const router = useRouter();

    // Convert image to WebP format
    const convertToWebP = (file, quality = 0.8) => {
        return new Promise((resolve) => {
            const canvas = document.createElement('canvas')
            const ctx = canvas.getContext('2d')
            const img = new Image()

            img.onload = () => {
                // Set canvas dimensions
                canvas.width = img.width
                canvas.height = img.height

                // Draw image on canvas
                ctx.drawImage(img, 0, 0)

                // Convert to WebP blob
                canvas.toBlob(
                    (blob) => {
                        resolve(blob)
                    },
                    'image/webp',
                    quality
                )
            }

            img.src = URL.createObjectURL(file)
        })
    }

    // Resize image if too large (optional)
    const resizeImage = (file, maxWidth = 430, maxHeight = 932, quality = 0.8) => {
        return new Promise((resolve) => {
            const canvas = document.createElement('canvas')
            const ctx = canvas.getContext('2d')
            const img = new Image()

            img.onload = () => {
                // Calculate new dimensions
                let { width, height } = img

                if (width > height) {
                    if (width > maxWidth) {
                        height = (height * maxWidth) / width
                        width = maxWidth
                    }
                } else {
                    if (height > maxHeight) {
                        width = (width * maxHeight) / height
                        height = maxHeight
                    }
                }

                // Set canvas dimensions
                canvas.width = width
                canvas.height = height

                // Draw resized image
                ctx.drawImage(img, 0, 0, width, height)

                // Convert to WebP blob
                canvas.toBlob(
                    (blob) => {
                        resolve(blob)
                    },
                    'image/webp',
                    quality
                )
            }

            img.src = URL.createObjectURL(file)
        })
    }

    // Handle file selection
    const handleFileChange = async (e) => {
        const file = e.target.files[0]
        if (!file) return

        // Validate file type
        if (!file.type.startsWith('image/')) {
            alert('Please select a valid image file')
            return
        }

        // Create preview
        const previewUrl = URL.createObjectURL(file)
        setPreview(previewUrl)

        try {
            // Convert to WebP (with optional resizing)
            const webpBlob = await resizeImage(file, 1920, 1080, 0.8)

            // Create a File object from the blob
            const webpFile = new File([webpBlob], `${file.name.split('.')[0]}.webp`, {
                type: 'image/webp'
            })

            setImage(webpFile)
        } catch (error) {
            console.error('Error converting image:', error)
            alert('Error processing image')
        }
    }

    const uploadImage = async (file) => {
        const fileExt = 'webp' // Always webp now
        const fileName = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}.${fileExt}`
        const filePath = `images/${fileName}`

        const { error: uploadError } = await supabase.storage
            .from('energy-drink-img')
            .upload(filePath, file, {
                contentType: 'image/webp'
            })

        if (uploadError) throw uploadError

        const { data } = supabase.storage
            .from('energy-drink-img')
            .getPublicUrl(filePath)

        return data.publicUrl
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setLoading(true)

        try {
            let imageUrl = null

            if (image) {
                imageUrl = await uploadImage(image)
            }

            const { data, error } = await supabase
                .from('products')
                .insert([{
                    brand,
                    name,
                    image_url: imageUrl
                }])
                .select() // Ensure you get the inserted rows back

            if (error) throw error

            const productId = data && data.length > 0 ? data[0].product_id : null
            await submitRating(productId, rating)

            // Reset form
            setBrand('')
            setName('')
            setRating(1)
            setImage(null)
            setPreview(null)

            // Clear file input
            const fileInput = document.getElementById('image-input')
            if (fileInput) fileInput.value = ''

            router.push("/");
        } catch (error) {
            alert('Error: ' + error.message)
        } finally {
            setLoading(false)
        }
    }

    const getImageInfo = () => {
        if (!image) return null
        return `${(image.size / 1024 / 1024).toFixed(2)} MB (WebP optimized)`
    }

    return (
        <form onSubmit={handleSubmit} className="max-w-md mx-auto p-6 space-y-4">
            <div>
                <label className="block text-sm font-bold mb-2">
                    Brand:
                    <input
                        type="text"
                        value={brand}
                        onChange={(e) => setBrand(e.target.value)}
                        required
                        className="w-full p-2 border rounded mt-1"
                    />
                </label>
            </div>

            <div>
                <label className="block text-sm font-bold mb-2">
                    Name:
                    <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        className="w-full p-2 border rounded mt-1"
                    />
                </label>
            </div>

            <div>
                <label className="block text-sm font-bold mb-2">
                    Rating:
                    <select
                        value={rating}
                        onChange={(e) => setRating(Number(e.target.value))}
                        className="w-full p-2 border rounded mt-1"
                    >
                        {[1, 2, 3, 4, 5, 6].map(num => (
                            <option key={num} value={num}>
                                {'★'.repeat(num)}{'☆'.repeat(6-num)} ({num})
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            <div>
                <label className="block text-sm font-bold mb-2">
                    Image:
                    <input
                        id="image-input"
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="w-full p-2 border rounded mt-1"
                    />
                </label>

                {image && (
                    <p className="text-xs text-green-600 mt-1">
                        {getImageInfo()}
                    </p>
                )}
            </div>

            {preview && (
                <div className="mt-4">
                    <p className="text-sm font-bold mb-2">Preview:</p>
                    <img
                        src={preview}
                        alt="Preview"
                        className="w-auto max-h-64 rounded border mx-auto"
                    />
                </div>
            )}

            <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-500 text-white p-2 rounded hover:bg-blue-600 disabled:opacity-50 font-medium"
            >
                {loading ? 'Adding...' : 'Add Item'}
            </button>
        </form>
    )
}