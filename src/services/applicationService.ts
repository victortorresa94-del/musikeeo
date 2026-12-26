import {
    collection, query, where, getDocs, doc, setDoc,
    updateDoc, serverTimestamp
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { yAvisar } from './avisosService';
import { userService } from './userService';

export interface Application {
    id?: string;
    eventId: string;
    applicantId: string;
    organizerId: string;
    status: 'pending' | 'accepted' | 'rejected';
    message?: string;
    createdAt: { seconds: number } | null; // null mientras no ha llegado al servidor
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

        const suya = doc(collection(db, 'applications'));
        await yAvisar({ que: 'apuntado', solicitud: suya.id }, () => setDoc(suya, {
            eventId,
            applicantId,
            organizerId,
            status: 'pending',
            message,
            createdAt: serverTimestamp()
        }));
        return suya.id;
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

    /** La de una persona a un bolo, para ver al hablar lo que dijo al apuntarse */
    deUno: async (eventId: string, organizerId: string, applicantId: string): Promise<Application | null> => {
        const s = await getDocs(query(collection(db, 'applications'), where('organizerId', '==', organizerId), where('applicantId', '==', applicantId), where('eventId', '==', eventId)));
        return s.empty ? null : { id: s.docs[0].id, ...s.docs[0].data() } as Application;
    },

    /** Quién espera respuesta en cualquiera de los bolos que tienes publicados */
    pendientesDe: async (organizerId: string): Promise<ApplicationWithApplicant[]> => {
        const s = await getDocs(query(collection(db, 'applications'), where('organizerId', '==', organizerId), where('status', '==', 'pending')));
        return conQuien(s.docs.map(d => ({ id: d.id, ...d.data() } as Application)));
    },

    // Organizer updates application status
    updateStatus: async (applicationId: string, status: 'accepted' | 'rejected'): Promise<void> => {
        await yAvisar({ que: 'respuesta', solicitud: applicationId }, () => updateDoc(doc(db, 'applications', applicationId), { status }));
    }
};
