import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/authContext';
import { getUserProfile } from '../services/userService';
import { ADMIN_UID } from '../constants/adminConstants';

// True only when the signed-in user has the admin UID AND role === 'admin'
export default function useIsSuperAdmin() {
    const { currentUser } = useAuth();
    const [isAdmin, setIsAdmin] = useState(false);

    useEffect(() => {
        let cancelled = false;
        setIsAdmin(false);
        if (!currentUser || currentUser.uid !== ADMIN_UID) return;
        getUserProfile(currentUser.uid)
            .then(profile => { if (!cancelled) setIsAdmin(profile?.role === 'admin'); })
            .catch(() => {});
        return () => { cancelled = true; };
    }, [currentUser]);

    return isAdmin;
}
