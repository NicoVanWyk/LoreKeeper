import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/authContext';
import { getUserProfile } from '../services/userService';

// True when the signed-in user's profile has role === 'admin'
export default function useIsAdmin() {
    const { currentUser } = useAuth();
    const [isAdmin, setIsAdmin] = useState(false);

    useEffect(() => {
        let cancelled = false;
        setIsAdmin(false);
        if (!currentUser) return;
        getUserProfile(currentUser.uid)
            .then(p => { if (!cancelled) setIsAdmin(p?.role === 'admin'); })
            .catch(() => {});
        return () => { cancelled = true; };
    }, [currentUser]);

    return isAdmin;
}
