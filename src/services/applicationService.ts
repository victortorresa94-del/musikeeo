import {
    collection, query, where, getDocs, doc, addDoc,
    updateDoc, serverTimestamp
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { userService } from './userService';

export interface Application {
    id?: string;
    eventId: string;
    applicantId: string;
    organizerId: string;
    status: 'pending' | 'accepted' | 'rejected';
    message?: string;
    createdAt: any;
}

export interface ApplicationWithApplicant extends Application {
    applicant?: {
        uid: string;
        displayName?: string;
        photoURL?: string;
        primaryMode?: string;
    };
}

/** A cada postulación, el nombre y la foto de quien la manda */
const conQuien = (apps: Application[]): Promise<ApplicationWithApplicant[]> => Promise.all(apps.map(async a => {
    try {
        const u = await userService.getPublicProfile(a.applicantId);
        return u ? { ...a, applicant: { uid: a.applicantId, displayName: u.displayName, photoURL: u.photoURL, primaryMode: u.primaryMode } } : a;
    } catch (err) {
        console.error('Error loading applicant', a.applicantId, err);
        return a;
    }
}));

export const applicationService = {
    // Check if user has already applied to an event
    hasApplied: async (eventId: string, userId: string): Promise<boolean> => {
        try {
            const q = query(
                collection(db, 'applications'),
                where('eventId', '==', eventId),
                where('applicantId', '==', userId)
            );
            const snapshot = await getDocs(q);
            return !snapshot.empty;
        } catch (error) {
            console.error("Error checking application status:", error);
            return false;
        }
    },

    // Apply to an event (organizerId required so the organizer's read rule is cheap)
    apply: async (
        eventId: string,
        applicantId: string,
        organizerId: string,
        message: string = ''
    ): Promise<string> => {
        const already = await applicationService.hasApplied(eventId, applicantId);
        if (already) throw new Error("Already applied");

        const docRef = await addDoc(collection(db, 'applications'), {
            eventId,
            applicantId,
            organizerId,
            status: 'pending',
            message,
            createdAt: serverTimestamp()
        });
        return docRef.id;
    },

    /** A qué bolos me he postulado y cómo va cada uno (el id del bolo → su estado) */
    misPostulaciones: async (uid: string): Promise<Map<string, Application['status']>> => {
        const s = await getDocs(query(collection(db, 'applications'), where('applicantId', '==', uid)));
        return new Map(s.docs.map(d => { const a = d.data() as Application; return [a.eventId, a.status]; }));
    },

    // Organizer reads all applications for one of their events,
    // joined client-side with the applicant's user profile.
    // organizerId va en la consulta: las reglas solo dejan leer las propias y, sin él, Firestore
    // rechaza la consulta entera (hasta dic-2026 quien publicaba un bolo no veía ninguna)
    getApplicationsForEvent: async (eventId: string, organizerId: string): Promise<ApplicationWithApplicant[]> => {
        const q = query(
            collection(db, 'applications'),
            where('organizerId', '==', organizerId),
            where('eventId', '==', eventId)
        );
        const snap = await getDocs(q);
        const apps = snap.docs.map(d => ({ id: d.id, ...d.data() } as Application));

        return conQuien(apps);
    },

    /** Quién espera respuesta en cualquiera de los papeles que tienes colgados */
    pendientesDe: async (organizerId: string): Promise<ApplicationWithApplicant[]> => {
        const s = await getDocs(query(collection(db, 'applications'), where('organizerId', '==', organizerId), where('status', '==', 'pending')));
        return conQuien(s.docs.map(d => ({ id: d.id, ...d.data() } as Application)));
    },

    // Organizer updates application status
    updateStatus: async (applicationId: string, status: 'accepted' | 'rejected'): Promise<void> => {
        await updateDoc(doc(db, 'applications', applicationId), { status });
    }
};
