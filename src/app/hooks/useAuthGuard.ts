'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/app/supabase/supabase'

interface User {
    id: string
    email: string
}

export function useAuthGuard() {
    const [user, setUser] = useState<User | null>(null)
    const [loading, setLoading] = useState(true)
    const [showAuthPopup, setShowAuthPopup] = useState(false)

    useEffect(() => {
        // Get initial session
        const getSession = async () => {
            try {
                const { data: { session } } = await supabase.auth.getSession()
                setUser(session?.user ? { id: session.user.id, email: session.user.email || '' } : null)
            } catch (error) {
                console.error('Error getting session:', error)
            } finally {
                setLoading(false)
            }
        }

        getSession()

        // Listen for auth changes
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            (event, session) => {
                setUser(session?.user ? { id: session.user.id, email: session.user.email || '' } : null)
                setLoading(false)
            }
        )

        return () => subscription.unsubscribe()
    }, [])

    const requireAuth = (callback?: () => void) => {
        if (!user) {
            setShowAuthPopup(true)
            return false
        }

        if (callback) callback()
        return true
    }

    const closeAuthPopup = () => {
        setShowAuthPopup(false)
    }

    return {
        user,
        loading,
        showAuthPopup,
        requireAuth,
        closeAuthPopup,
        isAuthenticated: !!user
    }
}