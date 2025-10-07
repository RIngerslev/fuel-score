"use client"
import { useState, useEffect } from 'react'
import {supabase} from "@/app/supabase/supabase";

// Minimal user type (replace with Supabase type if available)
export type User = {
    id: string
    email: string
    // add more fields as needed
}

export type UserProfile = {
    user_id: string
    user_name: string
    // add more fields as needed
}

export type FormData = {
    email: string
    password: string
    confirmPassword: string
    username: string
}

interface Message {
    type: 'error' | 'success' | 'info' | ''
}


    export default function AuthPage() {
    const [isSignUp, setIsSignUp] = useState(false)
    const [isResetPassword, setIsResetPassword] = useState(false)
    const [loading, setLoading] = useState(false)
    const [user, setUser] = useState<User | null>(null)
    const [userProfile, setUserProfile] = useState<UserProfile | null>(null)
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        confirmPassword: '',
        username: '' // Add username field
    })
    const [message, setMessage] = useState({ type: '', text: '' })

    // Check if user is already logged in and get their profile
    useEffect(() => {
        // Get initial session
        const getSession = async () => {
            const { data: { session } } = await supabase.auth.getSession()
            setUser(session?.user ?? null)

            if (session?.user) {
                await getUserProfile(session.user.id)
            }
        }
        getSession()

        // Listen for auth changes
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            async (event, session) => {
                setUser(session?.user ?? null)

                if (session?.user) {
                    await getUserProfile(session.user.id)
                }

                if (event === 'SIGNED_IN') {
                    setMessage({ type: 'success', text: 'Successfully signed in!' })
                } else if (event === 'SIGNED_OUT') {
                    setMessage({ type: 'success', text: 'Successfully signed out!' })
                    setUserProfile(null)
                } else if (event === 'PASSWORD_RECOVERY') {
                    setMessage({ type: 'info', text: 'Check your email for password reset link' })
                }
            }
        )

        return () => subscription.unsubscribe()
    }, [])

    // Get user profile from your custom users table
    const getUserProfile = async (userId: UserProfile["user_id"]) => {
        try {
            const { data, error } = await supabase
                .from('users')
                .select('*')
                .eq('user_id', userId)
                .single()

            if (error && error.code !== 'PGRST116') {
                console.error('Error fetching user profile:', error)
                return
            }

            setUserProfile(data)
        } catch (error) {
            console.error('Error fetching user profile:', error)
        }
    }

    const handleInputChange = (e: any) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        })
    }

    const validateForm = () => {
        if (!formData.email || !formData.password) {
            setMessage({ type: 'error', text: 'Email and password are required' })
            return false
        }

        if (isSignUp && !formData.username) {
            setMessage({ type: 'error', text: 'Username is required' })
            return false
        }

        if (isSignUp && formData.username.length < 3) {
            setMessage({ type: 'error', text: 'Username must be at least 3 characters' })
            return false
        }

        if (isSignUp && formData.password !== formData.confirmPassword) {
            setMessage({ type: 'error', text: 'Passwords do not match' })
            return false
        }

        if (isSignUp && formData.password.length < 6) {
            setMessage({ type: 'error', text: 'Password must be at least 6 characters' })
            return false
        }

        return true
    }

    const checkUsernameAvailability = async (username: UserProfile["user_name"]) => {
        try {
            const { data, error } = await supabase
                .from('users')
                .select('user_name')
                .eq('user_name', username)
                .single()

            if (error && error.code === 'PGRST116') {
                // No rows found, username is available
                return true
            }

            if (error) {
                throw error
            }

            // Username exists
            return false
        } catch (error) {
            console.error('Error checking username availability:', error)
            throw error
        }
    }

    const createUserProfile = async (userId: UserProfile["user_id"], username: UserProfile["user_name"]) => {
        try {
            const { data, error } = await supabase
                .from('users')
                .insert({
                    user_id: userId,
                    user_name: username
                })
                .select()
                .single()

            if (error) throw error

            return data
        } catch (error) {
            console.error('Error creating user profile:', error)
            throw error
        }
    }

    const handleSignUp = async (e: any) => {
        e.preventDefault()
        if (!validateForm()) return

        setLoading(true)
        setMessage({ type: '', text: '' })

        try {
            // Check if username is available
            const isUsernameAvailable = await checkUsernameAvailability(formData.username)
            if (!isUsernameAvailable) {
                setMessage({ type: 'error', text: 'Username is already taken' })
                return
            }

            // Create auth user
            const { data: authData, error: authError } = await supabase.auth.signUp({
                email: formData.email,
                password: formData.password,
                options: {
                    emailRedirectTo: `${window.location.origin}/auth/callback`
                }
            })

            if (authError) throw authError

            // If user is created, create profile in users table
            if (authData.user) {
                try {
                    await createUserProfile(authData.user.id, formData.username)
                } catch (profileError) {
                    // If profile creation fails, we should clean up the auth user
                    // Note: You might want to handle this differently based on your needs
                    console.error('Failed to create user profile:', profileError)
                    setMessage({
                        type: 'error',
                        text: 'Failed to create user profile. Please try again.'
                    })
                    return
                }
            }

            if (authData.user && !authData.user.email_confirmed_at) {
                setMessage({
                    type: 'info',
                    text: 'Check your email for verification link!'
                })
            } else if (authData.user) {
                setMessage({
                    type: 'success',
                    text: 'Account created successfully!'
                })
            }
        } catch (error) {
            setMessage({ type: 'error', text: error.message })
        } finally {
            setLoading(false)
        }
    }

    const handleSignIn = async (e: any) => {
        e.preventDefault()
        if (!validateForm()) return

        setLoading(true)
        setMessage({ type: '', text: '' })

        try {
            const { error } = await supabase.auth.signInWithPassword({
                email: formData.email,
                password: formData.password,
            })

            if (error) throw error
        } catch (error) {
            setMessage({ type: 'error', text: error.message })
        } finally {
            setLoading(false)
        }
    }

    const handlePasswordReset = async (e: any) => {
        e.preventDefault()
        if (!formData.email) {
            setMessage({ type: 'error', text: 'Email is required for password reset' })
            return
        }

        setLoading(true)
        setMessage({ type: '', text: '' })

        try {
            const { error } = await supabase.auth.resetPasswordForEmail(
                formData.email,
                {
                    redirectTo: `${window.location.origin}/auth/reset-password`
                }
            )

            if (error) throw error

            setMessage({
                type: 'success',
                text: 'Password reset email sent! Check your inbox.'
            })
            setIsResetPassword(false)
        } catch (error) {
            setMessage({ type: 'error', text: error.message })
        } finally {
            setLoading(false)
        }
    }

    const handleSignOut = async () => {
        setLoading(true)
        const { error } = await supabase.auth.signOut()
        if (error) {
            setMessage({ type: 'error', text: error.message })
        }
        setLoading(false)
    }

    const resetForm = () => {
        setFormData({ email: '', password: '', confirmPassword: '', username: '' })
        setMessage({ type: '', text: '' })
    }

    const switchMode = (mode: any) => {
        resetForm()
        if (mode === 'signup') {
            setIsSignUp(true)
            setIsResetPassword(false)
        } else if (mode === 'signin') {
            setIsSignUp(false)
            setIsResetPassword(false)
        } else if (mode === 'reset') {
            setIsResetPassword(true)
            setIsSignUp(false)
        }
    }

    // If user is logged in, show dashboard
    if (user) {
        return (
            <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
                <div className="sm:mx-auto sm:w-full sm:max-w-md">
                    <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
                        <div className="text-center">
                            <h2 className="text-2xl font-bold text-gray-900 mb-4">
                                Welcome back{userProfile ? `, ${userProfile.user_name}` : ''}!
                            </h2>
                            <div className="space-y-4">
                                <div className="bg-green-50 border border-green-200 rounded-md p-4">
                                    <p className="text-sm text-green-800">
                                        <strong>Email:</strong> {user.email}
                                    </p>
                                    {userProfile && (
                                        <p className="text-sm text-green-800">
                                            <strong>Username:</strong> {userProfile.user_name}
                                        </p>
                                    )}
                                </div>

                                <button
                                    onClick={handleSignOut}
                                    disabled={loading}
                                    className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50"
                                >
                                    {loading ? 'Signing out...' : 'Sign out'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
            <div className="sm:mx-auto sm:w-full sm:max-w-md">
                <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
                    {isResetPassword
                        ? 'Reset your password'
                        : isSignUp
                            ? 'Create your account'
                            : 'Sign in to your account'
                    }
                </h2>
            </div>

            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
                <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
                    {message.text && (
                        <div className={`mb-4 p-3 rounded-md text-sm ${
                            message.type === 'error'
                                ? 'bg-red-50 text-red-800 border border-red-200'
                                : message.type === 'success'
                                    ? 'bg-green-50 text-green-800 border border-green-200'
                                    : 'bg-blue-50 text-blue-800 border border-blue-200'
                        }`}>
                            {message.text}
                        </div>
                    )}

                    <form
                        onSubmit={isResetPassword ? handlePasswordReset : isSignUp ? handleSignUp : handleSignIn}
                        className="space-y-6"
                    >
                        <div>
                            <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                                Email address
                            </label>
                            <div className="mt-1">
                                <input
                                    id="email"
                                    name="email"
                                    type="email"
                                    autoComplete="email"
                                    required
                                    value={formData.email}
                                    onChange={handleInputChange}
                                    className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                                    placeholder="Enter your email"
                                />
                            </div>
                        </div>

                        {isSignUp && !isResetPassword && (
                            <div>
                                <label htmlFor="username" className="block text-sm font-medium text-gray-700">
                                    Username
                                </label>
                                <div className="mt-1">
                                    <input
                                        id="username"
                                        name="username"
                                        type="text"
                                        autoComplete="username"
                                        required
                                        value={formData.username}
                                        onChange={handleInputChange}
                                        className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                                        placeholder="Choose a username"
                                    />
                                </div>
                            </div>
                        )}

                        {!isResetPassword && (
                            <div>
                                <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                                    Password
                                </label>
                                <div className="mt-1">
                                    <input
                                        id="password"
                                        name="password"
                                        type="password"
                                        autoComplete={isSignUp ? "new-password" : "current-password"}
                                        required
                                        value={formData.password}
                                        onChange={handleInputChange}
                                        className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                                        placeholder="Enter your password"
                                    />
                                </div>
                            </div>
                        )}

                        {isSignUp && !isResetPassword && (
                            <div>
                                <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">
                                    Confirm Password
                                </label>
                                <div className="mt-1">
                                    <input
                                        id="confirmPassword"
                                        name="confirmPassword"
                                        type="password"
                                        autoComplete="new-password"
                                        required
                                        value={formData.confirmPassword}
                                        onChange={handleInputChange}
                                        className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                                        placeholder="Confirm your password"
                                    />
                                </div>
                            </div>
                        )}

                        <div>
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
                            >
                                {loading ? 'Loading...' :
                                    isResetPassword ? 'Send Reset Email' :
                                        isSignUp ? 'Sign up' : 'Sign in'
                                }
                            </button>
                        </div>
                    </form>

                    <div className="mt-6">
                        <div className="relative">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-gray-300" />
                            </div>
                            <div className="relative flex justify-center text-sm">
                                <span className="px-2 bg-white text-gray-500">Or</span>
                            </div>
                        </div>

                        <div className="mt-6 space-y-3">
                            {!isResetPassword && (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => switchMode(isSignUp ? 'signin' : 'signup')}
                                        className="w-full text-center text-sm text-blue-600 hover:text-blue-500"
                                    >
                                        {isSignUp
                                            ? 'Already have an account? Sign in'
                                            : "Don't have an account? Sign up"
                                        }
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => switchMode('reset')}
                                        className="w-full text-center text-sm text-gray-600 hover:text-gray-500"
                                    >
                                        Forgot your password?
                                    </button>
                                </>
                            )}

                            {isResetPassword && (
                                <button
                                    type="button"
                                    onClick={() => switchMode('signin')}
                                    className="w-full text-center text-sm text-blue-600 hover:text-blue-500"
                                >
                                    Back to sign in
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}