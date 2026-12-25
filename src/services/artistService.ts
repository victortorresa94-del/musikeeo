// Artist Service - Firestore Integration
// Handles artist profiles, search, and availability management

import {
    collection,
    doc,
    getDocs,
    setDoc,
    query,
    where,
    limit
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { Artist, ArtistSearchFilters } from '../types';

const ARTISTS_COLLECTION = 'artists';

// ===========================================
// ARTIST CRUD OPERATIONS
// ===========================================

/**
 * Get all artists with optional filters
 */
export async function getArtists(filters?: ArtistSearchFilters): Promise<Artist[]> {
    try {
        const artistsRef = collection(db, ARTISTS_COLLECTION);
        const q = query(artistsRef, where('isPublic', '==', true), limit(20));

        const snapshot = await getDocs(q);
        let artists: Artist[] = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as Artist));

        // Apply client-side filters
        if (filters) {
            artists = filterArtists(artists, filters);
        }

        return artists;
    } catch (error) {
        console.error('Error fetching artists:', error);
        return [];
    }
}

/**
 * Get a single artist by slug
 */
export async function getArtistBySlug(slug: string): Promise<Artist | null> {
    try {
        const artistsRef = collection(db, ARTISTS_COLLECTION);
        const q = query(artistsRef, where('slug', '==', slug), limit(1));
        const snapshot = await getDocs(q);

        if (snapshot.empty) return null;

        const doc = snapshot.docs[0];
        return { id: doc.id, ...doc.data() } as Artist;
    } catch (error) {
        console.error('Error fetching artist by slug:', error);
        return null;
    }
}

/** La ficha de una cuenta, o null si no tiene. Si no se puede leer, lo dice: quien llama decide */
export async function getArtistByUserId(userId: string): Promise<Artist | null> {
    const snapshot = await getDocs(query(collection(db, ARTISTS_COLLECTION), where('userId', '==', userId), limit(1)));
    if (snapshot.empty) return null;
    return { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as Artist;
}

/**
 * Create a new artist profile
 */
export async function createArtist(userId: string, data: Partial<Artist>): Promise<Artist> {
    const artistId = `artist_${userId}`;
    const slug = generateSlug(data.artistName || 'artist');

    const artist: Artist = {
        id: artistId,
        slug,
        userId,
        artistName: data.artistName || 'Nuevo Artista',
        profilePhoto: data.profilePhoto || undefined,
        coverPhoto: data.coverPhoto || undefined,
        isVerified: false,
        city: data.city || '',
        region: data.region || undefined,
        country: data.country || 'España',
        bio: data.bio || '',
        genres: data.genres || [],
        tags: data.tags || [],
        // Lo que la persona aceptó de su web al crearse el perfil (onboarding)
        ...(data.ficha && Object.keys(data.ficha).length ? { ficha: data.ficha } : {}),
        ...(data.redes && Object.keys(data.redes).length ? { redes: data.redes } : {}),
        rating: 0,
        reviewCount: 0,
        gigsCompleted: 0,
        packages: [],
        multimedia: {
            videos: [],
            photos: []
        },
        availability: [],
        isPublic: false,
        profileCompleteness: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    // Firestore rechaza los campos undefined (foto o región vacías)
    await setDoc(doc(db, ARTISTS_COLLECTION, artistId), Object.fromEntries(Object.entries(artist).filter(([, v]) => v !== undefined)));
    return artist;
}

// ===========================================
// AVAILABILITY MANAGEMENT
// ===========================================

/**
 * Check if artist is available on a specific date
 */
export function isArtistAvailableOnDate(artist: Artist, date: string): boolean {
    const dayEntry = artist.availability.find(d => d.date === date);
    return dayEntry?.status === 'available';
}

/**
 * Check if artist is available for entire date range
 */
export function isArtistAvailableForRange(artist: Artist, startDate: string, endDate: string): boolean {
    const start = new Date(startDate);
    const end = new Date(endDate);

    for (let d = start; d <= end; d.setDate(d.getDate() + 1)) {
        const dateStr = d.toISOString().split('T')[0];
        if (!isArtistAvailableOnDate(artist, dateStr)) {
            return false;
        }
    }
    return true;
}

// ===========================================
// SEARCH & FILTERING
// ===========================================

/**
 * Filter artists based on search criteria
 */
function filterArtists(artists: Artist[], filters: ArtistSearchFilters): Artist[] {
    let result = [...artists];

    // Filter by genre
    if (filters.genres && filters.genres.length > 0) {
        result = result.filter(a =>
            filters.genres!.some(g => a.genres.includes(g))
        );
    }

    // Filter by city
    if (filters.city) {
        const cityLower = filters.city.toLowerCase();
        result = result.filter(a =>
            a.city.toLowerCase().includes(cityLower) ||
            a.region?.toLowerCase().includes(cityLower)
        );
    }

    // Filter by single date availability
    if (filters.date) {
        result = result.filter(a => isArtistAvailableOnDate(a, filters.date!));
    }

    // Filter by date range availability
    if (filters.dateRange) {
        result = result.filter(a =>
            isArtistAvailableForRange(a, filters.dateRange!.start, filters.dateRange!.end)
        );
    }

    // Filter by price range
    if (filters.priceMin !== undefined) {
        result = result.filter(a => (a.priceFrom || 0) >= filters.priceMin!);
    }
    if (filters.priceMax !== undefined) {
        result = result.filter(a => (a.priceFrom || Infinity) <= filters.priceMax!);
    }

    // Filter by verified
    if (filters.isVerified) {
        result = result.filter(a => a.isVerified);
    }

    // Sorting
    switch (filters.sortBy) {
        case 'rating':
            result.sort((a, b) => b.rating - a.rating);
            break;
        case 'price':
            result.sort((a, b) => (a.priceFrom || 0) - (b.priceFrom || 0));
            break;
        case 'relevance':
        default:
            // Sort by: has availability on date > rating > profile completeness
            result.sort((a, b) => {
                // Priority to those available on search date
                if (filters.date) {
                    const aAvail = isArtistAvailableOnDate(a, filters.date!) ? 1 : 0;
                    const bAvail = isArtistAvailableOnDate(b, filters.date!) ? 1 : 0;
                    if (aAvail !== bAvail) return bAvail - aAvail;
                }
                // Then by rating
                if (a.rating !== b.rating) return b.rating - a.rating;
                // Then by completeness
                return b.profileCompleteness - a.profileCompleteness;
            });
    }

    return result;
}

// ===========================================
// UTILITIES
// ===========================================

/**
 * Generate URL-friendly slug from artist name
 */
export function generateSlug(name: string): string {
    const base = name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') // Remove accents
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

    // Add random suffix for uniqueness
    const suffix = Math.random().toString(36).substring(2, 6);
    return `${base}-${suffix}`;
}

/**
 * Calculate profile completeness percentage
 */
export function calculateProfileCompleteness(artist: Partial<Artist>): number {
    let score = 0;
    const weights = {
        artistName: 10,
        profilePhoto: 15,
        coverPhoto: 5,
        bio: 15,
        genres: 10,
        city: 10,
        packages: 15,
        multimedia: 10,
        availability: 10,
    };

    if (artist.artistName && artist.artistName.length > 2) score += weights.artistName;
    if (artist.profilePhoto) score += weights.profilePhoto;
    if (artist.coverPhoto) score += weights.coverPhoto;
    if (artist.bio && artist.bio.length > 50) score += weights.bio;
    if (artist.genres && artist.genres.length > 0) score += weights.genres;
    if (artist.city) score += weights.city;
    if (artist.packages && artist.packages.length > 0) score += weights.packages;
    if (artist.multimedia?.videos?.length || artist.multimedia?.photos?.length) score += weights.multimedia;
    if (artist.availability && artist.availability.length > 0) score += weights.availability;

    return score;
}
