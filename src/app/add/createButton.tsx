'use client'



import {useAuthGuard} from "@/app/hooks/useAuthGuard";
import AuthGuardPopup from "@/app/auth/AuthGuardPopup";

interface CreateButtonProps {
    onCreateClick: () => void
    className?: string
    children: React.ReactNode
}

export function CreateButton({ onCreateClick, className = '', children }: CreateButtonProps) {
    const { requireAuth, showAuthPopup, closeAuthPopup } = useAuthGuard()

    const handleClick = () => {
        requireAuth(() => {
            onCreateClick()
        })
    }

    return (
        <>
            <button
                role="button"
                onClick={handleClick}
                className={`${className}`}
            >
                {children}

            </button>

            <AuthGuardPopup
                isOpen={showAuthPopup}
                onClose={closeAuthPopup}
            />
        </>
    )
}