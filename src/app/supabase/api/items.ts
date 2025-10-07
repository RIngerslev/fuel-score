import {supabase} from "@/app/supabase/supabase";

export default async function handler(req: any, res: any) {
    if (req.method === 'GET') {
        const { data, error } = await supabase
            .from('products')
            .select('*')
            .order('created_at', { ascending: false })

        if (error) return res.status(400).json({ error: error.message })
        return res.status(200).json(data)
    }

    if (req.method === 'POST') {
        const { name, rating, image_url } = req.body

        const { data, error } = await supabase
            .from('products')
            .insert([{ name, rating, image_url }])
            .select()

        if (error) return res.status(400).json({ error: error.message })
        return res.status(201).json(data)
    }
}